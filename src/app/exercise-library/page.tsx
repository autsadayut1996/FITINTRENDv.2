'use client';
import Image from 'next/image';
import { useCallback, useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { upload } from '@vercel/blob/client';
import { useAuth } from '@/contexts/AuthContext';
import type { ExerciseLibraryItem } from '@/types';

const CATEGORIES = ['อก', 'หลัง', 'ขา', 'แกนกลาง', 'คาร์ดิโอ', 'ไหล่-แขน', 'เคลื่อนไหว'];
const MAX_VIDEO_BYTES = 200 * 1024 * 1024;

export default function ExerciseLibraryPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [items, setItems] = useState<ExerciseLibraryItem[]>([]);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [fetching, setFetching] = useState(false);
  const [form, setForm] = useState({
    category: CATEGORIES[0],
    name_th: '',
    name_en: '',
    equipment: '',
    difficulty: 'ปานกลาง',
    instructions: '',
    image_path: '',
    video_url: '',
  });
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!loading && !user) router.push('/login');
  }, [user, loading, router]);

  const fetchItems = useCallback(async () => {
    setFetching(true);
    const params = new URLSearchParams();
    if (query) params.set('q', query);
    if (category) params.set('category', category);
    const res = await fetch(`/api/exercise-library?${params}`);
    const data = await res.json();
    setItems(data.items || []);
    setFetching(false);
  }, [query, category]);

  useEffect(() => {
    if (!user) return;
    const t = setTimeout(fetchItems, 250);
    return () => clearTimeout(t);
  }, [user, fetchItems]);

  const handleImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    const fd = new FormData();
    fd.append('file', file);
    const res = await fetch('/api/upload', { method: 'POST', body: fd });
    const data = await res.json();
    if (res.ok) setForm((prev) => ({ ...prev, image_path: data.image_path }));
    setUploadingImage(false);
  };

  const handleVideo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    if (file.size > MAX_VIDEO_BYTES) {
      alert('ไฟล์วิดีโอต้องมีขนาดไม่เกิน 200MB');
      return;
    }
    setUploadingVideo(true);
    try {
      const blob = await upload(`exercise-library/${user.id}/${Date.now()}-${file.name}`, file, {
        access: 'public',
        handleUploadUrl: '/api/upload-video',
      });
      setForm((prev) => ({ ...prev, video_url: blob.url }));
    } catch {
      alert('อัปโหลดวิดีโอไม่สำเร็จ');
    }
    setUploadingVideo(false);
  };

  const submitAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const instructions = form.instructions.split('\n').map((s) => s.trim()).filter(Boolean);
    const res = await fetch('/api/exercise-library', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...form, instructions }),
    });
    if (res.ok) {
      setShowAddForm(false);
      setForm({ category: CATEGORIES[0], name_th: '', name_en: '', equipment: '', difficulty: 'ปานกลาง', instructions: '', image_path: '', video_url: '' });
      fetchItems();
    }
    setSaving(false);
  };

  const deleteItem = async (id: string) => {
    if (!confirm('ลบท่านี้?')) return;
    await fetch(`/api/exercise-library/${id}`, { method: 'DELETE' });
    fetchItems();
  };

  if (loading || !user) return <div className="flex items-center justify-center min-h-[60vh] text-lime-800 animate-pulse">กำลังโหลด...</div>;

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="flex items-center gap-4 mb-6">
        <Link href={user.role === 'trainer' ? '/trainer' : '/client'} className="btn-secondary text-sm py-1.5 px-3">← กลับ</Link>
        <div>
          <h1 className="text-xl font-bold">คลังท่าออกกำลังกาย</h1>
          <p className="text-gray-600 text-sm">ท่ามาตรฐานพร้อมขั้นตอนที่ถูกต้อง และท่าที่เทรนเนอร์เพิ่มเอง</p>
        </div>
      </div>

      {/* Search + filters */}
      <div className="card mb-5 space-y-3">
        <input
          className="input"
          placeholder="ค้นหาชื่อท่า..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setCategory('')}
            className={`text-xs px-3 py-1.5 rounded-full font-medium ${category === '' ? 'bg-lime-300 text-gray-950' : 'bg-gray-100 text-gray-600'}`}
          >
            ทั้งหมด
          </button>
          {CATEGORIES.map((c) => (
            <button
              key={c}
              onClick={() => setCategory(c)}
              className={`text-xs px-3 py-1.5 rounded-full font-medium ${category === c ? 'bg-lime-300 text-gray-950' : 'bg-gray-100 text-gray-600'}`}
            >
              {c}
            </button>
          ))}
        </div>
        {user.role === 'trainer' && (
          <button onClick={() => setShowAddForm(true)} className="btn-secondary text-sm w-full">+ เพิ่มท่าของคุณเอง</button>
        )}
      </div>

      {/* Add form modal */}
      {showAddForm && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 px-4 overflow-y-auto py-8">
          <div className="card w-full max-w-lg">
            <h2 className="font-bold text-lg mb-4">เพิ่มท่าของคุณเอง</h2>
            <form onSubmit={submitAdd} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">หมวดหมู่</label>
                  <select className="input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                    {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label">ความยาก</label>
                  <select className="input" value={form.difficulty} onChange={(e) => setForm({ ...form, difficulty: e.target.value })}>
                    <option value="ง่าย">ง่าย</option>
                    <option value="ปานกลาง">ปานกลาง</option>
                    <option value="ยาก">ยาก</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="label">ชื่อท่า (ไทย) *</label>
                <input className="input" value={form.name_th} onChange={(e) => setForm({ ...form, name_th: e.target.value })} required />
              </div>
              <div>
                <label className="label">ชื่อท่า (อังกฤษ)</label>
                <input className="input" value={form.name_en} onChange={(e) => setForm({ ...form, name_en: e.target.value })} />
              </div>
              <div>
                <label className="label">อุปกรณ์ที่ใช้</label>
                <input className="input" value={form.equipment} onChange={(e) => setForm({ ...form, equipment: e.target.value })} placeholder="เช่น ดัมเบล, เสื่อโยคะ, ไม่มี" />
              </div>
              <div>
                <label className="label">ขั้นตอนการทำท่า (1 บรรทัดต่อ 1 ขั้นตอน) *</label>
                <textarea className="input" rows={4} value={form.instructions} onChange={(e) => setForm({ ...form, instructions: e.target.value })} required />
              </div>
              <div>
                <label className="label">รูปภาพประกอบ</label>
                <div onClick={() => imageInputRef.current?.click()} className="border-2 border-dashed border-gray-300 rounded-xl p-3 text-center cursor-pointer hover:border-lime-500">
                  <p className="text-sm text-gray-600">{uploadingImage ? 'กำลังอัปโหลด...' : form.image_path ? '✅ อัปโหลดแล้ว' : 'กดเพื่อเลือกรูป'}</p>
                </div>
                <input ref={imageInputRef} type="file" accept="image/*" className="hidden" onChange={handleImage} />
              </div>
              <div>
                <label className="label">วิดีโอสาธิต (ไม่เกิน 200MB)</label>
                <div onClick={() => videoInputRef.current?.click()} className="border-2 border-dashed border-gray-300 rounded-xl p-3 text-center cursor-pointer hover:border-lime-500">
                  <p className="text-sm text-gray-600">{uploadingVideo ? 'กำลังอัปโหลดวิดีโอ...' : form.video_url ? '✅ อัปโหลดแล้ว' : 'กดเพื่อเลือกวิดีโอ'}</p>
                </div>
                <input ref={videoInputRef} type="file" accept="video/mp4,video/webm,video/quicktime" className="hidden" onChange={handleVideo} />
              </div>
              <div className="flex gap-3">
                <button type="submit" className="btn-primary flex-1" disabled={saving || uploadingImage || uploadingVideo}>{saving ? 'กำลังบันทึก...' : 'บันทึก'}</button>
                <button type="button" onClick={() => setShowAddForm(false)} className="btn-secondary flex-1">ยกเลิก</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {fetching ? (
        <div className="text-center py-12 text-gray-600 animate-pulse">กำลังโหลด...</div>
      ) : items.length === 0 ? (
        <div className="card text-center py-12 text-gray-600">ไม่พบท่าออกกำลังกาย</div>
      ) : (
        <div className="space-y-3">
          {items.map((item) => {
            const expanded = expandedId === item.id;
            return (
              <div key={item.id} className="card">
                <div className="flex gap-3 items-start cursor-pointer" onClick={() => setExpandedId(expanded ? null : item.id)}>
                  {item.image_path ? (
                    <Image width={80} height={80} src={item.image_path} alt="" className="w-14 h-14 rounded-lg object-cover shrink-0" />
                  ) : (
                    <div className="w-14 h-14 bg-gray-100 rounded-lg flex items-center justify-center text-2xl shrink-0">{item.icon || '🏋️'}</div>
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-medium text-sm">{item.name_th}</span>
                      <span className={`badge text-xs ${item.source === 'builtin' ? 'badge-blue' : 'badge-purple'}`}>
                        {item.source === 'builtin' ? 'มาตรฐาน' : 'กำหนดเอง'}
                      </span>
                    </div>
                    {item.name_en && <p className="text-xs text-gray-600">{item.name_en}</p>}
                    <div className="flex gap-2 mt-1 flex-wrap">
                      <span className="badge badge-gray text-xs">{item.category}</span>
                      {item.difficulty && <span className="badge badge-orange text-xs">{item.difficulty}</span>}
                      {item.equipment && <span className="badge badge-gray text-xs">{item.equipment}</span>}
                    </div>
                  </div>
                  <span className="text-gray-600 text-xs shrink-0">{expanded ? 'ย่อ ▲' : 'ดูวิธีทำ ▼'}</span>
                </div>

                {expanded && (
                  <div className="mt-3 pt-3 border-t border-gray-200">
                    {item.gif_path && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={item.gif_path} alt="" className="w-full rounded-lg mb-3 max-h-64 object-contain bg-gray-50" />
                    )}
                    {item.muscles && item.muscles.length > 0 && (
                      <div className="flex gap-1.5 flex-wrap mb-2">
                        {item.muscles.map((m) => <span key={m} className="badge badge-blue text-xs">{m}</span>)}
                      </div>
                    )}
                    <ol className="list-decimal list-inside space-y-1 text-sm text-gray-700">
                      {item.instructions.map((step, i) => <li key={i}>{step}</li>)}
                    </ol>
                    {item.tip && <p className="text-xs text-gray-600 mt-2">💡 {item.tip}</p>}
                    {item.video_url && (
                      <video src={item.video_url} controls className="w-full rounded-lg mt-3 max-h-64" />
                    )}
                    {item.source === 'custom' && item.created_by === user.id && (
                      <button onClick={() => deleteItem(item.id)} className="text-red-700 text-xs mt-3 hover:text-red-900">ลบท่านี้</button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
