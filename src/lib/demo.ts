import { shiftDate, type Meal, type FoodLog, type Program } from './dashboard';
import type { ClientSummary } from './summary';

export function sampleProgram(today: string): Program {
  return {
    id: 'sample', name: 'Full Body Strength', trainer_name: 'โค้ชต้น',
    start_date: shiftDate(today, -11), created_at: shiftDate(today, -11), total_days: 30,
  };
}

const menu: [Meal, string, number, string][] = [
  ['breakfast','ขนมปังไข่ดาว', 260, 'toast'],
  ['breakfast','ข้าวโอ๊ตผลไม้', 160, 'oats'],
  ['lunch','ข้าวหน้าไก่ย่าง', 450, 'bowl'],
  ['lunch','สลัดอะโวคาโด', 130, 'salad'],
  ['dinner','แซลมอนย่าง', 320, 'salmon'],
  ['dinner','ข้าวกล้องกับผัก', 140, 'rice'],
  ['snack','ผลไม้รวม', 120, 'fruit'],
];

const minutes = [25, 37, 19, 45, 0, 25, 30, 30, 0, 45, 25, 0, 60, 45];
const portions = [1, .85, 1.2, .7, 1, .9, .65, .92, .57, 1.12, .83, .65, 1.23, 1];

export function sampleMeals(today: string): FoodLog[] {
  return portions.flatMap((scale, i) => menu.map(([meal_time, food_name, kcal, image], j) => ({
    id: 'example-' + i + '-' + j, meal_time, food_name, calories: Math.round(kcal * scale),
    image_path: '/demo/' + image + '.webp', notes: null, log_date: shiftDate(today, i - 13),
  })));
}

export function sampleSummary(today: string, end: string, logs: FoodLog[]): ClientSummary {
  const byDate = new Map<string, number>();
  for (const log of logs) byDate.set(log.log_date, (byDate.get(log.log_date) || 0) + (log.calories || 0));
  const last_14_days = minutes.map((_, i) => {
    const date = shiftDate(end, i - 13);
    const index = 13 + Math.round((Date.parse(date) - Date.parse(today)) / 86400000);
    return { date, minutes: minutes[index] || 0, workouts: minutes[index] ? 1 : 0, calories: byDate.get(date) || 0 };
  });
  return {
    last_14_days, total_workouts: minutes.filter(Boolean).length,
    total_minutes: minutes.reduce((a,b) => a + b, 0), programs_count: 1,
    current_streak: 2, longest_streak: 4, total_food_logs: logs.length,
    avg_daily_calories: Math.round([...byDate.values()].reduce((a,b) => a + b, 0) / (byDate.size || 1)),
  };
}
