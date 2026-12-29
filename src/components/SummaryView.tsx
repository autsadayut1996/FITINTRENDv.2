'use client';
import { useState } from 'react';
import { Dumbbell, Timer, Flame, Trophy, Utensils, ChartNoAxesColumn } from 'lucide-react';
import type { ClientSummary } from '@/lib/summary';
import { number, thaiDate } from '@/lib/dashboard';
import { WeeklyChart } from './Activity';

export default function SummaryView({ summary }: { summary: ClientSummary }) {
  const days = summary.last_14_days;
  const [selected, select] = useState(days[13].date);
  const active = days.findIndex(d => d.date === selected);
  const stats = [
    { icon: Dumbbell, color:'mint', label:'ออกกำลังกาย', value:summary.total_workouts, unit:'ครั้ง' },
    { icon: Timer, color:'sky', label:'เวลาฝึกรวม', value:summary.total_minutes, unit:'นาที' },
    { icon: Flame, color:'peach', label:'ฝึกต่อเนื่อง', value:summary.current_streak, unit:'วัน' },
    { icon: Trophy, color:'lilac', label:'สถิติต่อเนื่องสูงสุด', value:summary.longest_streak, unit:'วัน' },
    { icon: Utensils, color:'sky', label:'บันทึกอาหาร', value:summary.total_food_logs, unit:'รายการ' },
    { icon: ChartNoAxesColumn, color:'mint', label:'แคลอรีเฉลี่ยต่อวัน', value:summary.avg_daily_calories, unit:'kcal' },
  ];
  return <div className="summary-grid">
    <div className="summary-chart">
      <WeeklyChart days={days} selected={selected} select={select}/>
      <div className="panel comparison">
        {[days[active], days[active - 7]].map(d => <div key={d.date}>
          <strong>{thaiDate(d.date,{day:'numeric',month:'short'})}</strong>
          <span>{number(d.calories)} kcal</span><span>{number(d.minutes)} นาที</span>
        </div>)}
      </div>
    </div>
    <div className="metrics">
      {stats.map(({icon:Icon,color,label,value,unit}) =>
        <div className="panel metric" key={label}>
          <span className={'symbol '+color}><Icon size={20}/></span>
          <div className="mt-3 font-medium text-sm">{label}</div>
          <div className="metric-base"><div><strong>{number(value)}</strong> <small>{unit}</small></div></div>
        </div>)}
    </div>
  </div>;
}
