import type { ClientSummary } from '@/lib/summary';

export default function SummaryView({ summary }: { summary: ClientSummary }) {
  const maxMinutes = Math.max(1, ...summary.last_14_days.map((d) => d.minutes));

  return (
    <div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        <div className="card text-center">
          <div className="text-2xl mb-1">🏋️</div>
          <div className="text-2xl font-bold text-green-400">{summary.total_workouts}</div>
          <div className="text-xs text-gray-500">ครั้งที่ออกกำลังกาย</div>
        </div>
        <div className="card text-center">
          <div className="text-2xl mb-1">⏱️</div>
          <div className="text-2xl font-bold text-blue-400">{summary.total_minutes}</div>
          <div className="text-xs text-gray-500">นาทีรวม</div>
        </div>
        <div className="card text-center">
          <div className="text-2xl mb-1">🔥</div>
          <div className="text-2xl font-bold text-orange-400">{summary.current_streak}</div>
          <div className="text-xs text-gray-500">สตรีคปัจจุบัน (วัน)</div>
        </div>
        <div className="card text-center">
          <div className="text-2xl mb-1">🏆</div>
          <div className="text-2xl font-bold text-purple-400">{summary.longest_streak}</div>
          <div className="text-xs text-gray-500">สตรีคสูงสุด (วัน)</div>
        </div>
      </div>

      <div className="card mb-6">
        <h3 className="font-medium text-sm mb-3">นาทีออกกำลังกาย 14 วันล่าสุด</h3>
        <div className="flex items-end gap-1.5 h-32">
          {summary.last_14_days.map((d) => {
            const heightPct = Math.round((d.minutes / maxMinutes) * 100);
            const label = new Date(d.date).toLocaleDateString('th-TH', { day: 'numeric', month: 'short' });
            return (
              <div key={d.date} className="flex-1 flex flex-col items-center justify-end h-full" title={`${label}: ${d.minutes} นาที`}>
                <div
                  className="w-full bg-green-500 rounded-t"
                  style={{ height: `${Math.max(heightPct, d.minutes > 0 ? 4 : 0)}%` }}
                />
                <span className="text-[9px] text-gray-500 mt-1 rotate-0">{label}</span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="card text-center">
          <div className="text-2xl mb-1">🍽️</div>
          <div className="text-2xl font-bold text-green-400">{summary.total_food_logs}</div>
          <div className="text-xs text-gray-500">บันทึกอาหารทั้งหมด</div>
        </div>
        <div className="card text-center">
          <div className="text-2xl mb-1">📊</div>
          <div className="text-2xl font-bold text-orange-400">{summary.avg_daily_calories}</div>
          <div className="text-xs text-gray-500">แคลอรี่เฉลี่ยต่อวัน</div>
        </div>
      </div>
    </div>
  );
}
