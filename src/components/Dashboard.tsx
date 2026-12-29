'use client';

import { useEffect, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, ArrowUpRight, CalendarDays, ChevronLeft, Dumbbell, Plus, UserRound } from 'lucide-react';
import { dayNumberForProgram, todayStr } from '@/lib/program';
import { shiftDate, thaiDate, type FoodLog, type Meal, type Program } from '@/lib/dashboard';
import { sampleMeals, sampleProgram, sampleSummary } from '@/lib/demo';
import type { ClientSummary } from '@/lib/summary';
import SummaryView from './SummaryView';
import { Calendar, Metrics, Progress, WeeklyChart } from './Activity';
import { FoodDiary, MealEditor, Meals } from './Food';

export function Loading() {
  return <div className="min-h-[60vh] flex items-center justify-center animate-pulse" role="status">กำลังโหลด…</div>;
}

function Programs({ programs, demo, expanded }: { programs: Program[]; demo: boolean; expanded: boolean }) {
  return <section className="programs">
    <div className="section-row">
      <h2>โปรแกรมของฉัน</h2>
      {!expanded && <Link href="?view=programs" className="see-all">ดูทั้งหมด <ArrowRight size={16}/></Link>}
    </div>
    {!programs.length && <div className="card text-center text-sm text-gray-500">ยังไม่มีโปรแกรมจากเทรนเนอร์</div>}
    {programs.slice(0, expanded ? undefined : 1).map(p => {
      const day = dayNumberForProgram(p,p.total_days);
      const content = <>
        {demo ? <Image src="/demo/strength.webp" alt="" width={86} height={86}/> : <span className="symbol mint"><Dumbbell/></span>}
        <div className="flex-1 min-w-0">
          <h3>{p.name}</h3>
          <p>วันที่ {day} จาก {p.total_days} วัน · {p.trainer_name}</p>
          <progress value={day} max={p.total_days}/>
        </div>
        {!expanded && <span className="round"><ArrowUpRight size={20}/></span>}
      </>;
      return demo && expanded ? <div className="card" key={p.id}>
        <div className="program">{content}</div>
        <h3 className="mt-6 mb-2 font-semibold">ท่าฝึกวันนี้</h3>
        {['Squat', 'Push-up', 'Dumbbell Row'].map(name => <div key={name} className="section-row border-t border-gray-100 py-4">
          {name}<span className="text-sm text-gray-500">3 เซต × 10 ครั้ง</span>
        </div>)}
        <Link href="/register" className="btn-primary mt-4 w-full">สมัครสมาชิกเพื่อรับโปรแกรมจากเทรนเนอร์</Link>
      </div> : <Link key={p.id} href={demo ? '/?view=programs' : '/client/programs/'+p.id} className="panel program">{content}</Link>;
    })}
    {expanded && !demo && <Link className="btn-secondary mt-4" href="/exercise-library">คลังท่าออกกำลังกาย <ArrowRight size={17}/></Link>}
  </section>;
}

async function readData(url: string, signal: AbortSignal) {
  const res = await fetch(url,{signal});
  if (!res.ok) throw new Error();
  return res.json();
}

export default function Dashboard({ client }: { client?: { name: string } }) {
  const params = useSearchParams();
  const router = useRouter();
  const path = usePathname();
  const demo = !client;
  const home = demo ? '/' : '/client';
  const view = path === '/client/food' ? 'food' : params.get('view');
  const today = todayStr();
  const requested = params.get('date') || '';
  const initialDate = /^\d{4}-\d{2}-\d{2}$/.test(requested) && Number.isFinite(Date.parse(requested)) ? requested : today;
  const [date, setDate] = useState(initialDate);
  const [meal, setMeal] = useState<Meal | null>(null);
  const [summary, setSummary] = useState<ClientSummary>();
  const [programs, setPrograms] = useState<Program[]>(() => demo ? [sampleProgram(today)] : []);
  const [logs, setLogs] = useState<FoodLog[]>(() => demo ? sampleMeals(today) : []);
  const [loadedDate, setLoadedDate] = useState('');
  const [error, setError] = useState(false);
  const [revision, setRevision] = useState(0);
  const age = Math.round((Date.parse(today)-Date.parse(date))/86400000);
  const end = shiftDate(today, -Math.floor(age/7)*7);
  const activeMeal = meal ?? (params.has('add') ? 'breakfast' : null);
  const foodUrl = (demo ? '/?view=food&' : '/client/food?') + 'date=' + date;

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [view]);

  useEffect(() => {
    if (demo || view === 'food') return;
    const ctrl = new AbortController();
    readData('/api/client/programs', ctrl.signal).then(data => setPrograms(data.programs))
      .catch(() => { if (!ctrl.signal.aborted) setError(true); });
    return () => ctrl.abort();
  }, [demo, view]);

  useEffect(() => {
    if (demo || view === 'programs') return;
    const ctrl = new AbortController();
    readData('/api/client/food-logs?date='+date, ctrl.signal).then(data => {
      setLogs(data.logs);
      setLoadedDate(date);
    }).catch(() => { if (!ctrl.signal.aborted) setError(true); });
    return () => ctrl.abort();
  }, [demo, date, view]);

  useEffect(() => {
    if (demo || view === 'food' || view === 'programs') return;
    const ctrl = new AbortController();
    readData('/api/client/summary?end='+end, ctrl.signal).then(data => setSummary(data.summary))
      .catch(() => { if (!ctrl.signal.aborted) setError(true); });
    return () => ctrl.abort();
  }, [demo, end, view, revision]);

  const stats = demo ? sampleSummary(today, end, logs) : summary;
  const days = stats?.last_14_days.slice(-7);
  const entries = logs.filter(l => l.log_date === date);
  const close = () => {
    setMeal(null);
    if (params.has('add')) router.replace(foodUrl, {scroll:false});
  };
  function saved(log: FoodLog) {
    setLogs(prev => [...prev, log]);
    setRevision(v => v+1);
    close();
  }
  async function remove(id: string) {
    if (!confirm('ลบรายการนี้?')) return;
    try {
      if (!demo) {
        const res = await fetch('/api/client/food-logs', {
          method:'DELETE', headers:{'Content-Type':'application/json'}, body:JSON.stringify({id}),
        });
        if (!res.ok) throw new Error();
      }
      setLogs(prev => prev.filter(l => l.id !== id));
      setRevision(v => v+1);
    } catch { alert('ลบไม่สำเร็จ กรุณาลองอีกครั้ง'); }
  }
  if (error) return <div role="alert" className="text-center py-24">โหลดข้อมูลไม่สำเร็จ <button className="btn-secondary" onClick={() => location.reload()}>ลองอีกครั้ง</button></div>;

  const badge = demo && <span className="demo-mark">ข้อมูลตัวอย่าง</span>;
  const editor = activeMeal && <MealEditor meal={activeMeal} date={date} demo={demo} close={close} saved={saved}/>;
  if (view === 'programs' || (demo && view === 'stats' && stats)) {
    return <div className="wrap subpage">
      <div className="flex items-center gap-3 mb-6">
        <Link className="round" aria-label="กลับ" href={home}><ChevronLeft/></Link>
        <h1 className="text-2xl font-bold">{view === 'stats' ? 'สถิติของฉัน' : 'ออกกำลังกาย'}</h1>{badge}
      </div>
      {view === 'stats' && stats ? <SummaryView summary={stats}/> : <Programs programs={programs} demo={demo} expanded/>}
    </div>;
  }
  if (view === 'food') return <div className="wrap subpage">
    {demo && <div className="mb-4 text-center">{badge}</div>}
    <FoodDiary logs={entries} date={date} changeDate={setDate} back={home+'?date='+date} add={setMeal} remove={remove}/>
    {editor}
  </div>;
  if (!stats || !days || !days.some(d => d.date === date)) return <Loading/>;
  const week = { days, selected:date, select:setDate };
  return <div className="wrap dashboard">
    <div className="greeting">
      {demo ? <Image className="portrait" src="/demo/profile.webp" alt="" width={58} height={58} priority/> :
        <span className="portrait">{client.name.trim()[0] || <UserRound/>}</span>}
      <div className="greeting-copy">
        <h1>สวัสดี, {client?.name ?? 'ณิชา'} <span>👋</span></h1>
        <p>{thaiDate(date,{dateStyle:'full'})}</p>
      </div>
      {badge}
      {date !== today && <button className="today" onClick={() => setDate(today)}>วันนี้</button>}
      <label className="date-trigger round" title="เลือกวันที่">
        <CalendarDays size={20}/>
        <input aria-label="เลือกวันที่" type="date" value={date}
          onChange={e => { if (e.target.value) setDate(e.target.value); }}/>
      </label>
      <button className="dark-btn add-food" onClick={() => setMeal('breakfast')}><Plus size={19}/>เพิ่มอาหาร</button>
    </div>
    <div className="dashboard-grid">
      <div className="dash-side">
        <Progress days={days} href={demo ? '/?view=stats' : '/client/summary'}/>
        <Metrics {...week}/>
        {demo || loadedDate === date ? <Meals logs={entries} add={setMeal} date={date} today={today} href={foodUrl}/> : <div className="meals">กำลังโหลด…</div>}
      </div>
      <div className="dash-side">
        <Calendar {...week} move={n => setDate(shiftDate(date,n))} current={end>=today}/>
        <WeeklyChart {...week} days={stats.last_14_days}/>
        <Programs programs={programs} demo={demo} expanded={false}/>
      </div>
    </div>
    {editor}
  </div>;
}
