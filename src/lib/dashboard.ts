export const meals = {
  breakfast: 'มื้อเช้า',
  lunch: 'มื้อกลางวัน',
  dinner: 'มื้อเย็น',
  snack: 'ของว่าง',
};
export type Meal = keyof typeof meals;
export const mealKeys = Object.keys(meals) as Meal[];

export interface FoodLog {
  id: string;
  meal_time: Meal;
  food_name: string | null;
  calories: number | null;
  image_path: string | null;
  notes: string | null;
  log_date: string;
}

export interface Program {
  id: string;
  name: string;
  total_days: number;
  trainer_name: string;
  created_at: string;
  start_date: string | null;
}

export function shiftDate(date: string, days: number) {
  const d = new Date(date);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function thaiDate(date: string, options: Intl.DateTimeFormatOptions) {
  return new Date(date).toLocaleDateString('th-TH', { ...options, timeZone: 'UTC' });
}

export function weekday(date: string) {
  return ['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.'][new Date(date).getUTCDay()];
}

export function number(value: number) {
  return value.toLocaleString('en-US');
}

export const caloriesFor = (logs: FoodLog[]) => logs.reduce((sum, log) => sum + (log.calories ?? 0), 0);
