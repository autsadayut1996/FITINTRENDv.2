'use client';
import { useState } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, Dumbbell, Flame, Zap } from 'lucide-react';
import Link from 'next/link';
import { number, thaiDate, weekday } from '@/lib/dashboard';
import type { ActivityDay } from '@/lib/summary';

type WeekProps = {
  days: ActivityDay[];
  selected: string;
  select: (date: string) => void;
};

export function Calendar({ days, selected, select, move, current }: WeekProps & {
  move: (offset: number) => void;
  current: boolean;
}) {
  return <section className="panel week">
    <div className="section-row">
      <h2>{thaiDate(selected, {month:'long', year:'numeric'})}</h2>
      <div className="flex gap-2">
        <button className="round" aria-label="สัปดาห์ก่อน" onClick={() => move(-7)}><ChevronLeft size={18}/></button>
        <button className="round" aria-label="สัปดาห์ถัดไป" disabled={current} onClick={() => move(7)}><ChevronRight size={18}/></button>
      </div>
    </div>
    <div className="weekdays">
      {days.map(({date}) => <button key={date} aria-pressed={date === selected}
        aria-label={thaiDate(date, {dateStyle:'full'})} onClick={() => select(date)}>
        <span>{weekday(date)}</span><strong>{date.slice(-2)}</strong>
      </button>)}
    </div>
  </section>;
}

export function Progress({ days, href }: { days: ActivityDay[]; href: string }) {
  const active = days.filter(day => day.workouts > 0).length;
  return <Link href={href} className="panel progress-banner" aria-label={`ออกกำลังกาย ${active} จาก 7 วัน ดูสถิติ`}>
    <svg className="waves" viewBox="0 0 600 200" preserveAspectRatio="none" aria-hidden>
      {Array.from({length:22}, (_, i) =>
        <path key={i} d={`M ${90+i*10} 220 C ${340+i*2} ${200-i*6} ${325+i*5} ${56+i*7} 620 ${-26+i*5}`}/>)}
    </svg>
    <div className="relative">
      <div className="progress-tag"><span><Zap size={17} fill="white"/></span>วันออกกำลังกาย</div>
      <h2>ความก้าวหน้า<br/>รายสัปดาห์</h2>
    </div>
    <div className="progress-ring">
      <svg viewBox="0 0 120 120" aria-hidden>
        <circle cx="60" cy="60" r="52" stroke="white" strokeOpacity=".84"/>
        {active > 0 && <circle cx="60" cy="60" r="52" stroke="#91cd21" pathLength="7" strokeDasharray={active+' 7'} strokeLinecap="round" transform="rotate(-90 60 60)"/>}
      </svg>
      <div><b>{active}</b>วัน</div>
    </div>
  </Link>;
}

function Sparkline({ values, bars }: { values: number[]; bars: boolean }) {
  const max = Math.max(1, ...values);
  const points = values.map((v,i) => [2 + i*96/(values.length-1), 37 - v/max*33]);
  const path = points.map(([x,y],i) => i === 0 ? `M${x} ${y}` :
    `C${x-8} ${points[i-1][1]} ${x-8} ${y} ${x} ${y}`).join(' ');
  return <svg className="spark" viewBox="0 0 100 42" aria-hidden>
    {bars ? points.map(([x,y],i) => <rect key={i} x={x*.94+1} y={y} width="7" height={40-y} rx="3.5" fill={values[i] ? '#45c59e' : '#cfefe4'}/>) :
      <>
        <defs><linearGradient id="peach" x1="0" x2="0" y1="0" y2="1">
          <stop stopColor="#ff9a53" stopOpacity=".35"/><stop offset="1" stopColor="#ff9a53" stopOpacity="0"/>
        </linearGradient></defs>
        <path d={path+' L98 42 H2Z'} fill="url(#peach)"/>
        <path d={path} stroke="#ff8b39" strokeWidth="3" fill="none" strokeLinecap="round"/>
      </>}
  </svg>;
}

export function Metrics({ days, selected }: Pick<WeekProps, 'days'|'selected'>) {
  const day = days.find(d => d.date === selected)!;
  return <div className="metrics">
    {(['calories', 'minutes'] as const).map(key => {
      const exercise = key === 'minutes';
      return <div className="panel metric" key={key}>
        <div className="metric-top">
          <span className={exercise ? 'symbol mint' : 'symbol peach'}>
            {exercise ? <Dumbbell size={20}/> : <Flame size={20} fill="currentColor"/>}
          </span>
          {exercise ? 'ออกกำลังกาย' : 'แคลอรีที่ได้รับ'}
        </div>
        <div className="metric-base">
          <div><strong>{number(day[key])}</strong> <small>{exercise ? 'นาที' : 'kcal'}</small></div>
          <Sparkline values={days.map(d => d[key])} bars={exercise}/>
        </div>
      </div>;
    })}
  </div>;
}

export function WeeklyChart({ days, selected, select }: WeekProps) {
  const [metric, setMetric] = useState<'calories'|'minutes'>(() =>
    days.some(d => d.minutes > 0) && !days.some(d => d.calories > 0) ? 'minutes' : 'calories'
  );
  const week = days.slice(-7);
  const average = Math.round(week.reduce((sum,d) => sum + d[metric], 0) / 7);
  const empty = !days.some(d => d[metric] > 0);
  const max = Math.max(1,...days.map(d => d[metric]));
  const unit = metric === 'calories' ? 'kcal' : 'นาที';
  return <section className="panel chart">
    <div className="section-row">
      <h2>สถิติรายสัปดาห์</h2>
      <label className="chart-select">
        <select aria-label="เลือกข้อมูลสถิติ" value={metric} onChange={e => setMetric(e.target.value === 'minutes' ? 'minutes' : 'calories')}>
          <option value="calories">แคลอรี</option><option value="minutes">เวลาฝึก</option>
        </select><ChevronDown size={15}/>
      </label>
    </div>
    <div className="chart-avg"><strong>{number(average)}</strong> <small>{unit} / วัน</small></div>
    <div className="plot">
      {empty && <p className="plot-empty">ยังไม่มีข้อมูล{metric === 'calories' ? 'แคลอรี' : 'เวลาออกกำลังกาย'}ในช่วงนี้</p>}
      {week.map((day,i) => {
        const current = day[metric], prior = days[i][metric];
        const title = thaiDate(day.date,{day:'numeric',month:'short'}) + ' · ' + number(current)+' '+unit+' (สัปดาห์ก่อน '+number(prior)+')';
        return <button key={day.date} title={title} aria-label={title} aria-pressed={selected===day.date}
          onClick={() => select(day.date)}>
          <span className="columns">
            <span className="prior" style={{height: prior/max*100+'%'}}/>
            <span className="now" style={{height: current/max*100+'%'}}><b>{number(current)}</b></span>
          </span>
          <span>{weekday(day.date)}</span>
        </button>;
      })}
    </div>
    <div className="legend"><span>7 วันที่เลือก</span><span>7 วันก่อนหน้า</span></div>
  </section>;
}
