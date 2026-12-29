'use client';
import Image from 'next/image';
import { useEffect, useState, use, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { upload } from '@vercel/blob/client';
import { useAuth } from '@/contexts/AuthContext';

interface Exercise {
  id: string;
  session: string;
  name: string;
  sets: number | null;
  reps: string | null;
  duration_minutes: number | null;
  rest_seconds: number | null;
  notes: string | null;
}

interface ProgramDay {
  id: string;
  day_number: number;
  exercises: Exercise[];
}

interface MealPlan {
  id: string;
  day_number: number;
  meal_time: string;
  description: string;
  target_calories: number | null;
}

interface WorkoutLog {
  id: string;
  day_number: number;
  workout_date: string;
  start_time: string;
  end_time: string;
  duration_minutes: number;
  notes: string;
  image_path: string | null;
  video_url: string | null;
}

interface Program {
  id: string;
  name: string;
  total_days: number;
  current_day?: number;
}

const SESSION_INFO: Record<string, { label: string; icon: string; css: string }> = {
  morning: { label: 'เช้า', icon: '🌅', css: 'session-morning' },
  noon: { label: 'กลางวัน', icon: '☀️', css: 'session-noon' },
  evening: { label: 'เย็น', icon: '🌆', css: 'session-evening' },
};

const MEAL_INFO: Record<string, { label: string; icon: string; css: string }> = {
  breakfast: { label: 'เช้า', icon: '🌅', css: 'meal-breakfast' },
  lunch: { label: 'กลางวัน', icon: '🍱', css: 'meal-lunch' },
  dinner: { label: 'เย็น', icon: '🌙', css: 'meal-dinner' },
  snack: { label: 'ของว่าง', icon: '🍎', css: 'meal-snack' },
};

export default function ClientProgramPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { user, loading } = useAuth();
  const router = useRouter();
  const [program, setProgram] = useState<Program | null>(null);
  const [days, setDays] = useState<ProgramDay[]>([]);
  const [mealPlans, setMealPlans] = useState<MealPlan[]>([]);
  const [workoutLogs, setWorkoutLogs] = useState<WorkoutLog[]>([]);
  const [selectedDay, setSelectedDay] = useState(1);
  const [activeTab, setActiveTab] = useState<'exercise' | 'diet' | 'log'>('exercise');
  const [showLogForm, setShowLogForm] = useState(false);
  const [logForm, setLogForm] = useState({
    workout_date: new Date().toISOString().split('T')[0],
    start_time: '',
    end_time: '',
    notes: '',
    image_path: '',
    video_url: '',
  });
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [videoName, setVideoName] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const MAX_VIDEO_BYTES = 200 * 1024 * 1024;

  useEffect(() => {
    if (!loading && (!user || user.role !== 'client')) router.push('/login');
  }, [user, loading, router]);

  const [revision, setRevision] = useState(0);
  const refreshProgram = () => setRevision(n => n + 1);
  useEffect(() => {
    if (user?.role !== 'client') return;
    let cancelled = false;
    fetch(`/api/client/programs/${id}`).then(async res => {
      if (cancelled) return;
      if (!res.ok) { router.push('/client'); return; }
      const data = await res.json();
      if (cancelled) return;
      setProgram(data.program);
      setDays(data.days);
      setMealPlans(data.meal_plans);
      setWorkoutLogs(data.workout_logs);
    });
    return () => { cancelled = true; };
  }, [user, id, router, revision]);

  const handleWorkoutPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPreviewUrl(URL.createObjectURL(file));
    setUploading(true);
    const fd = new FormData();
    fd.append('file', file);
    const res = await fetch('/api/upload', { method: 'POST', body: fd });
    const data = await res.json();
    if (res.ok) setLogForm(prev => ({ ...prev, image_path: data.image_path }));
    setUploading(false);
  };

  const handleWorkoutVideo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    if (file.size > MAX_VIDEO_BYTES) {
      alert('ไฟล์วิดีโอต้องมีขนาดไม่เกิน 200MB');
      if (videoInputRef.current) videoInputRef.current.value = '';
      return;
    }
    setVideoName(file.name);
    setUploadingVideo(true);
    try {
      const blob = await upload(`workout-videos/${user.id}/${Date.now()}-${file.name}`, file, {
        access: 'public',
        handleUploadUrl: '/api/upload-video',
      });
      setLogForm((prev) => ({ ...prev, video_url: blob.url }));
    } catch {
      alert('อัปโหลดวิดีโอไม่สำเร็จ');
      setVideoName(null);
    }
    setUploadingVideo(false);
  };

  const submitLog = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const res = await fetch('/api/client/workout-logs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ program_id: id, day_number: selectedDay, ...logForm }),
    });
    if (res.ok) {
      setShowLogForm(false);
      setLogForm({ workout_date: new Date().toISOString().split('T')[0], start_time: '', end_time: '', notes: '', image_path: '', video_url: '' });
      setPreviewUrl(null);
      setVideoName(null);
      refreshProgram();
    }
    setSaving(false);
  };

  if (!program) return <div className="flex items-center justify-center min-h-[60vh] text-lime-800 animate-pulse">กำลังโหลด...</div>;

  const currentDay = days.find(d => d.day_number === selectedDay);
  const exercises = currentDay?.exercises || [];
  const dayMeals = mealPlans.filter(m => m.day_number === selectedDay);
  const dayLogs = workoutLogs.filter(l => l.day_number === selectedDay);
  const completedDays = new Set(workoutLogs.map(l => l.day_number)).size;

  const exercisesBySession: Record<string, Exercise[]> = {};
  exercises.forEach(ex => {
    if (!exercisesBySession[ex.session]) exercisesBySession[ex.session] = [];
    exercisesBySession[ex.session].push(ex);
  });

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex items-center gap-4 mb-4 flex-wrap">
        <Link href="/client" className="btn-secondary text-sm py-1.5 px-3">← กลับ</Link>
        <div className="flex-1">
          <h1 className="text-xl font-bold">{program.name}</h1>
          <p className="text-gray-600 text-sm">{completedDays}/{program.total_days} วันที่ทำสำเร็จ</p>
        </div>
        {program.current_day && (
          <button onClick={() => setSelectedDay(program.current_day!)} className="btn-secondary text-sm py-1.5 px-3">
            วันนี้ (วันที่ {program.current_day})
          </button>
        )}
      </div>

      {/* Progress bar */}
      <div className="mb-6 card py-3">
        <div className="flex items-center justify-between text-xs text-gray-600 mb-1.5">
          <span>ความก้าวหน้า</span>
          <span>{Math.round((completedDays / program.total_days) * 100)}%</span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div
            className="bg-lime-400 h-2 rounded-full transition-all"
            style={{ width: `${(completedDays / program.total_days) * 100}%` }}
          />
        </div>
      </div>

      <div className="program-layout flex gap-6">
        {/* Day selector */}
        <div className="w-20 shrink-0">
          <div className="text-xs text-gray-600 mb-2 font-medium uppercase tracking-wide">วัน</div>
          <div className="flex flex-col gap-1 max-h-[65vh] overflow-y-auto pr-1">
            {days.map(day => {
              const done = workoutLogs.some(l => l.day_number === day.day_number);
              const isToday = program.current_day === day.day_number;
              return (
                <button
                  key={day.day_number}
                  onClick={() => setSelectedDay(day.day_number)}
                  className={`text-xs px-2 py-2 rounded-lg text-left font-medium transition-colors relative ${
                    selectedDay === day.day_number ? 'bg-lime-300 text-gray-950' : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                  } ${isToday ? 'ring-2 ring-orange-400' : ''}`}
                >
                  วันที่ {day.day_number}
                  {done && <span className="absolute top-0.5 right-0.5 w-1.5 h-1.5 bg-green-400 rounded-full" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-3 mb-4 flex-wrap">
            <h2 className="text-base font-semibold">วันที่ {selectedDay}</h2>
            {dayLogs.length > 0 && <span className="badge badge-green text-xs">✓ ทำแล้ว {dayLogs.length} ครั้ง</span>}
            <div className="flex border border-gray-200 rounded-lg overflow-hidden ml-auto">
              {(['exercise', 'diet', 'log'] as const).map(tab => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`px-3 py-1.5 text-xs font-medium transition-colors ${activeTab === tab ? 'bg-lime-300 text-gray-950' : 'text-gray-600 hover:text-gray-900'}`}
                >
                  {tab === 'exercise' ? 'ออกกำลังกาย' : tab === 'diet' ? 'อาหาร' : 'บันทึก'}
                </button>
              ))}
            </div>
          </div>

          {/* Exercise */}
          {activeTab === 'exercise' && (
            <div>
              {exercises.length === 0 ? (
                <div className="card text-center py-8 text-gray-600">ยังไม่มีโปรแกรมออกกำลังกายสำหรับวันนี้</div>
              ) : (
                <>
                  {['morning', 'noon', 'evening'].map(session => {
                    const exList = exercisesBySession[session] || [];
                    if (!exList.length) return null;
                    const si = SESSION_INFO[session];
                    return (
                      <div key={session} className="mb-5">
                        <div className="flex items-center gap-2 mb-2">
                          <span>{si.icon}</span>
                          <span className="font-medium text-sm">{si.label}</span>
                        </div>
                        <div className="space-y-2">
                          {exList.map((ex, i) => (
                            <div key={ex.id} className={`card ${si.css} py-3`}>
                              <div className="flex items-center gap-2">
                                <span className="text-xs text-gray-600 w-5">{i + 1}.</span>
                                <span className="font-medium text-sm">{ex.name}</span>
                              </div>
                              <div className="flex gap-3 mt-1 ml-7 flex-wrap">
                                {ex.sets && <span className="badge badge-blue text-xs">{ex.sets} เซต</span>}
                                {ex.reps && <span className="badge badge-green text-xs">{ex.reps} ครั้ง</span>}
                                {ex.duration_minutes && <span className="badge badge-orange text-xs">{ex.duration_minutes} นาที</span>}
                                {ex.rest_seconds && <span className="badge badge-gray text-xs">พัก {ex.rest_seconds}s</span>}
                              </div>
                              {ex.notes && <p className="text-xs text-gray-600 mt-1 ml-7">{ex.notes}</p>}
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </>
              )}

              <div className="mt-4">
                <button onClick={() => { setActiveTab('log'); setShowLogForm(true); }} className="btn-primary w-full py-3">
                  บันทึกการฝึกวันที่ {selectedDay}
                </button>
              </div>
            </div>
          )}

          {/* Diet */}
          {activeTab === 'diet' && (
            <div>
              {dayMeals.length === 0 ? (
                <div className="card text-center py-8 text-gray-600">ยังไม่มีแผนอาหารสำหรับวันนี้</div>
              ) : (
                <div className="space-y-4">
                  {['breakfast', 'lunch', 'dinner', 'snack'].map(mealTime => {
                    const meals = dayMeals.filter(m => m.meal_time === mealTime);
                    if (!meals.length) return null;
                    const mi = MEAL_INFO[mealTime];
                    return (
                      <div key={mealTime}>
                        <div className="flex items-center gap-2 mb-2">
                          <span>{mi.icon}</span>
                          <span className="font-medium text-sm">{mi.label}</span>
                        </div>
                        <div className="space-y-2">
                          {meals.map(meal => (
                            <div key={meal.id} className={`card ${mi.css} py-3`}>
                              <p className="text-sm">{meal.description}</p>
                              {meal.target_calories && (
                                <p className="text-xs text-lime-800 mt-1">🎯 เป้าหมาย {meal.target_calories} cal</p>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="mt-4">
                <Link href="/client/food" className="btn-secondary block text-center py-2.5">📸 บันทึกอาหารที่กินวันนี้</Link>
              </div>
            </div>
          )}

          {/* Log */}
          {activeTab === 'log' && (
            <div>
              {dayLogs.length > 0 && (
                <div className="space-y-3 mb-4">
                  <h3 className="text-sm font-medium text-gray-600">ประวัติการออกกำลังกาย</h3>
                  {dayLogs.map(log => (
                    <div key={log.id} className="card border-green-800">
                      <div className="flex gap-3">
                        {log.image_path && (
                          <Image width={80} height={80} src={log.image_path} alt="" className="w-20 h-20 rounded-lg object-cover shrink-0" />
                        )}
                        <div className="flex-1">
                          <div className="flex items-center justify-between">
                            <span className="text-sm font-medium">{log.workout_date}</span>
                            {log.duration_minutes && <span className="badge badge-green">{log.duration_minutes} นาที</span>}
                          </div>
                          {log.start_time && log.end_time && (
                            <p className="text-xs text-gray-600 mt-1">⏰ {log.start_time} - {log.end_time}</p>
                          )}
                          {log.notes && <p className="text-xs text-gray-600 mt-1">{log.notes}</p>}
                        </div>
                      </div>
                      {log.video_url && (
                        <video src={log.video_url} controls className="w-full rounded-lg mt-3 max-h-64" />
                      )}
                    </div>
                  ))}
                </div>
              )}

              {showLogForm ? (
                <form onSubmit={submitLog} className="card space-y-4">
                  <h3 className="font-medium">บันทึก วันที่ {selectedDay}</h3>

                  {/* Photo upload */}
                  <div>
                    <label className="label">📸 รูปการออกกำลังกาย</label>
                    <div
                      onClick={() => fileInputRef.current?.click()}
                      className="border-2 border-dashed border-gray-300 rounded-xl p-4 text-center cursor-pointer hover:border-lime-500 transition-colors"
                    >
                      {previewUrl ? (
                        <div className="relative">
                          <Image width={460} height={160} src={previewUrl} alt="" className="w-full max-h-40 object-cover rounded-lg" />
                          {uploading && (
                            <div className="absolute inset-0 flex items-center justify-center bg-black/60 rounded-lg">
                              <span className="text-white text-sm">กำลังอัพโหลด...</span>
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="py-3">
                          <div className="text-3xl mb-1">📷</div>
                          <p className="text-gray-600 text-sm">กดเพื่อถ่ายหรือเลือกรูป</p>
                        </div>
                      )}
                    </div>
                    <input ref={fileInputRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={handleWorkoutPhoto} />
                  </div>

                  <div>
                    <label className="label">🎥 วิดีโอการออกกำลังกาย (ไม่เกิน 200MB)</label>
                    <div
                      onClick={() => videoInputRef.current?.click()}
                      className="border-2 border-dashed border-gray-300 rounded-xl p-4 text-center cursor-pointer hover:border-lime-500 transition-colors"
                    >
                      {videoName ? (
                        <p className="text-sm text-gray-700">{uploadingVideo ? '⏳ กำลังอัปโหลดวิดีโอ...' : `✅ ${videoName}`}</p>
                      ) : (
                        <div className="py-3">
                          <div className="text-3xl mb-1">🎥</div>
                          <p className="text-gray-600 text-sm">กดเพื่อเลือกวิดีโอ</p>
                        </div>
                      )}
                    </div>
                    <input ref={videoInputRef} type="file" accept="video/mp4,video/webm,video/quicktime" className="hidden" onChange={handleWorkoutVideo} />
                  </div>

                  <div>
                    <label className="label">วันที่ออกกำลังกาย *</label>
                    <input type="date" className="input" value={logForm.workout_date} onChange={e => setLogForm({ ...logForm, workout_date: e.target.value })} required />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="label">เวลาเริ่ม</label>
                      <input type="time" className="input" value={logForm.start_time} onChange={e => setLogForm({ ...logForm, start_time: e.target.value })} />
                    </div>
                    <div>
                      <label className="label">เวลาเสร็จ</label>
                      <input type="time" className="input" value={logForm.end_time} onChange={e => setLogForm({ ...logForm, end_time: e.target.value })} />
                    </div>
                  </div>
                  <div>
                    <label className="label">หมายเหตุ</label>
                    <textarea className="input" rows={2} value={logForm.notes} onChange={e => setLogForm({ ...logForm, notes: e.target.value })} placeholder="ความรู้สึก, ความยาก, etc." />
                  </div>
                  <div className="flex gap-3">
                    <button type="submit" className="btn-primary flex-1" disabled={saving || uploading || uploadingVideo}>{saving ? 'กำลังบันทึก...' : 'บันทึก'}</button>
                    <button type="button" onClick={() => { setShowLogForm(false); setPreviewUrl(null); setVideoName(null); }} className="btn-secondary">ยกเลิก</button>
                  </div>
                </form>
              ) : (
                <button onClick={() => setShowLogForm(true)} className="btn-primary w-full py-3">
                  + บันทึกการออกกำลังกาย วันที่ {selectedDay}
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
