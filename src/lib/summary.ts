import { pool } from './db';
import { todayStr } from './program';

export interface ActivityDay {
  date: string;
  minutes: number;
  workouts: number;
  calories: number;
}

export interface ClientSummary {
  total_workouts: number;
  total_minutes: number;
  programs_count: number;
  current_streak: number;
  longest_streak: number;
  last_14_days: ActivityDay[];
  total_food_logs: number;
  avg_daily_calories: number;
}

export async function computeClientSummary(clientId: string, endDate = todayStr()): Promise<ClientSummary> {
  const { rows: workoutLogs } = await pool.query<{ workout_date: string; duration_minutes: number | null }>(
    'SELECT workout_date, duration_minutes FROM workout_logs WHERE client_id = $1',
    [clientId]
  );
  const { rows: foodLogs } = await pool.query<{ log_date: string; calories: number | null }>(
    'SELECT log_date, calories FROM food_logs WHERE client_id = $1',
    [clientId]
  );
  const { rows: programRows } = await pool.query<{ count: number }>(
    'SELECT COUNT(*)::int AS count FROM programs WHERE client_id = $1',
    [clientId]
  );

  const total_workouts = workoutLogs.length;
  const total_minutes = workoutLogs.reduce((sum, w) => sum + (w.duration_minutes || 0), 0);

  const distinctDates = Array.from(new Set(workoutLogs.map((w) => w.workout_date))).sort();

  let longest_streak = 0;
  let run = 0;
  let prevDate: Date | null = null;
  for (const d of distinctDates) {
    const dt = new Date(d);
    run = prevDate && Math.round((dt.getTime() - prevDate.getTime()) / 86400000) === 1 ? run + 1 : 1;
    longest_streak = Math.max(longest_streak, run);
    prevDate = dt;
  }

  let current_streak = 0;
  if (distinctDates.length > 0) {
    const today = new Date(todayStr());
    const last = new Date(distinctDates[distinctDates.length - 1]);
    const gapFromToday = Math.round((today.getTime() - last.getTime()) / 86400000);
    if (gapFromToday <= 1) {
      current_streak = 1;
      for (let i = distinctDates.length - 1; i > 0; i--) {
        const cur = new Date(distinctDates[i]);
        const prev = new Date(distinctDates[i - 1]);
        if (Math.round((cur.getTime() - prev.getTime()) / 86400000) === 1) current_streak++;
        else break;
      }
    }
  }

  const days = new Map<string, ActivityDay>();
  const end = new Date(endDate);
  for (let i = 13; i >= 0; i--) {
    const d = new Date(end);
    d.setUTCDate(d.getUTCDate() - i);
    const date = d.toISOString().slice(0, 10);
    days.set(date, { date, minutes: 0, workouts: 0, calories: 0 });
  }
  for (const w of workoutLogs) {
    const day = days.get(w.workout_date);
    if (day) {
      day.minutes += w.duration_minutes || 0;
      day.workouts++;
    }
  }

  const total_food_logs = foodLogs.length;
  const caloriesByDate: Record<string, number> = {};
  for (const f of foodLogs) {
    const day = days.get(f.log_date);
    if (day) day.calories += f.calories || 0;
    caloriesByDate[f.log_date] = (caloriesByDate[f.log_date] || 0) + (f.calories || 0);
  }
  const foodDateCount = Object.keys(caloriesByDate).length;
  const avg_daily_calories =
    foodDateCount > 0
      ? Math.round(Object.values(caloriesByDate).reduce((a, b) => a + b, 0) / foodDateCount)
      : 0;

  return {
    total_workouts,
    total_minutes,
    programs_count: programRows[0]?.count || 0,
    current_streak,
    longest_streak,
    last_14_days: Array.from(days.values()),
    total_food_logs,
    avg_daily_calories,
  };
}
