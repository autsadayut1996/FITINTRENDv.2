'use client';
import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { ArrowRight, Camera, ChevronLeft, Flame, Plus, Trash2, Utensils, X } from 'lucide-react';
import Link from 'next/link';
import { caloriesFor, meals, mealKeys, number, thaiDate, type FoodLog, type Meal } from '@/lib/dashboard';

type FeedProps = {
  logs: FoodLog[];
  add: (meal: Meal) => void;
  date: string;
};

export function Meals({ logs, add, date, today, href }: FeedProps & { today: string; href: string }) {
  return <section className="meals">
    <div className="section-row">
      <h2>มื้ออาหาร{today === date ? 'วันนี้' : ' '+thaiDate(date, {day:'numeric',month:'short'})}</h2>
      <Link className="see-all" href={href}>ดูทั้งหมด <ArrowRight size={16}/></Link>
    </div>
    {mealKeys.map(meal => {
      const entries = logs.filter(l => l.meal_time === meal);
      const photos = entries.filter(l => l.image_path);
      return <div key={meal} className="panel meal">
        <Link className="meal-body" href={href}>
          <div>
            <h3>{meals[meal]}</h3>
            <div className="meal-total"><Flame size={15} fill="currentColor"/>
              {entries.length ? <>{number(caloriesFor(entries))} <small>kcal</small></> : <small>ยังไม่ได้บันทึก</small>}
            </div>
          </div>
          <div className="photos">
            {photos.slice(0,3).map(l => <Image key={l.id} src={l.image_path!} width={48} height={48} alt={l.food_name || ''}/>)}
            {photos.length > 3 && <span>+{photos.length - 3}</span>}
          </div>
        </Link>
        <button className="round" aria-label={'เพิ่มอาหาร'+meals[meal]} onClick={() => add(meal)}><Plus size={21}/></button>
      </div>;
    })}
  </section>;
}

export function FoodDiary({ logs, date, add, changeDate, remove, back }: FeedProps & {
  changeDate: (value: string) => void;
  remove: (id: string) => void;
  back: string;
}) {
  const total = caloriesFor(logs);
  return <div className="diary">
    <div className="section-row mb-5">
      <div className="flex items-center gap-3">
        <Link className="round" href={back} aria-label="กลับ"><ChevronLeft/></Link>
        <h1 className="text-xl font-bold">บันทึกอาหาร</h1>
      </div>
      <input type="date" className="input" value={date} aria-label="วันที่บันทึกอาหาร"
        onChange={e => { if (e.target.value) changeDate(e.target.value); }}/>
    </div>
    <div className="card nutrition">
      <div className="flex gap-2 items-center font-medium"><Flame size={18}/>พลังงานที่ได้รับ</div>
      <div className="chart-avg"><strong>{number(total)}</strong> kcal</div>
      <progress value={total} max={2000}/>
      <div className="flex justify-between text-sm"><span>{logs.length} รายการ</span><span>{Math.round(total/20)}% ของ 2,000 kcal</span></div>
    </div>
    <button className="dark-btn w-full my-5" onClick={() => add('breakfast')}><Plus size={18}/>เพิ่มอาหาร</button>
    {mealKeys.map(meal => {
      const group = logs.filter(l => l.meal_time === meal);
      return <section key={meal} className="panel mb-3 px-5 py-4">
        <div className="section-row">
          <h2>{meals[meal]}</h2>
          <div className="flex items-center gap-3 text-sm">
            {number(caloriesFor(group))} kcal
            <button className="round" aria-label={'เพิ่มอาหาร'+meals[meal]} onClick={() => add(meal)}><Plus size={17}/></button>
          </div>
        </div>
        {group.map(l => <div key={l.id} className="food-row">
          {l.image_path ? <Image src={l.image_path} width={52} height={52} alt=""/> : <span className="symbol peach"><Utensils size={17}/></span>}
          <div className="flex-1 min-w-0 wrap-anywhere">
            <div className="font-medium">{l.food_name || 'อาหาร'}</div>
            {l.notes && <p className="text-sm text-gray-500">{l.notes}</p>}
            <small>{number(l.calories ?? 0)} kcal</small>
          </div>
          <button className="round" onClick={() => remove(l.id)} aria-label={'ลบ '+l.food_name}><Trash2 size={16}/></button>
        </div>)}
      </section>;
    })}
  </div>;
}

export function MealEditor({ date, meal, demo, close, saved }: {
  date: string; meal: Meal; demo: boolean; close: () => void; saved: (log: FoodLog) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [image, setImage] = useState('');
  const [name, setName] = useState('');
  const [calories, setCalories] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);

  async function upload(file: File) {
    setBusy('กำลังอัปโหลด…');
    setError('');
    const data = new FormData();
    data.append('file', file);
    data.append('food_name', name);
    try {
      const res = await fetch('/api/upload', { method:'POST', body:data });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error);
      setImage(result.image_path);
      setCalories(String(result.calories));
      setName(prev => prev || result.detected_food);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'อัปโหลดรูปไม่สำเร็จ');
    } finally { setBusy(''); }
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fields = new FormData(e.currentTarget);
    const entry = {
      log_date: date, meal_time: fields.get('meal') as Meal,
      food_name: name.trim() || null, notes: String(fields.get('notes')) || null,
      calories: calories ? Number(calories) : null, image_path: image || null,
    };
    if (!entry.food_name && !image && !calories && !entry.notes) {
      setError('กรอกข้อมูลอาหารอย่างน้อยหนึ่งช่อง'); return;
    }
    if (demo) return saved({ ...entry, id: 'sample-' + Date.now() });
    setBusy('กำลังบันทึก…');
    try {
      const res = await fetch('/api/client/food-logs', {
        method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(entry),
      });
      if (!res.ok) throw new Error();
      saved({ ...entry, id:(await res.json()).id });
    } catch { setError('บันทึกไม่สำเร็จ กรุณาลองอีกครั้ง'); setBusy(''); }
  }

  return <dialog ref={dialog} aria-labelledby="meal-title" className="card editor" onCancel={close}>
    <div className="section-row mb-4">
      <div><h2 id="meal-title">เพิ่มรายการอาหาร</h2><small>{thaiDate(date,{dateStyle:'long'})}</small></div>
      <button className="round" aria-label="ปิด" onClick={close}><X size={18}/></button>
    </div>
    <form onSubmit={submit} className="space-y-4">
      {demo ? <p className="text-sm bg-lime-50 rounded-xl p-3">โหมดตัวอย่าง ข้อมูลจะหายเมื่อโหลดหน้าใหม่ <Link href="/login" className="underline">เข้าสู่ระบบ</Link> เพื่อแนบรูปและเก็บบันทึก</p> :
        <label className="upload-box">
          {image ? <Image width={88} height={88} alt="รูปที่อัปโหลด" src={image}/> : <Camera/>}
          {image ? 'เปลี่ยนรูป · ตรวจสอบแคลอรีที่ระบบประมาณให้' : 'เพิ่มรูปอาหารเพื่อประมาณแคลอรี'}
          <input className="sr-only" type="file" accept="image/png,image/jpeg,image/webp,image/gif" disabled={!!busy}
            onChange={e => { const file=e.target.files?.[0]; if (file) upload(file); }}/>
        </label>}
      <label className="label">ชื่ออาหาร
        <input className="input" placeholder="เช่น ข้าวผัดไก่" value={name} onChange={e => setName(e.target.value)}/>
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label className="label">มื้ออาหาร
          <select name="meal" className="input" defaultValue={meal}>{mealKeys.map(m => <option key={m} value={m}>{meals[m]}</option>)}</select>
        </label>
        <label className="label">แคลอรี (kcal)
          <input className="input" type="number" min="0" placeholder="300" value={calories} onChange={e => setCalories(e.target.value)}/>
        </label>
      </div>
      <label className="label">หมายเหตุ
        <input name="notes" className="input" placeholder="ปริมาณ ส่วนผสม ฯลฯ"/>
      </label>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <button type="submit" disabled={!!busy} className="btn-primary w-full">{busy || 'บันทึกอาหาร'}</button>
    </form>
  </dialog>;
}
