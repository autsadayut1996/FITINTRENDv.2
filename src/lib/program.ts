export function todayStr(): string {
  return new Date().toISOString().split('T')[0];
}

function toDateStr(value: string | Date): string {
  return new Date(value).toISOString().split('T')[0];
}

export function dayNumberForProgram(
  program: { start_date: string | null; created_at: string | Date },
  totalDays: number,
  today: string = todayStr()
): number {
  const base = program.start_date || toDateStr(program.created_at);
  const diffDays = Math.round((new Date(today).getTime() - new Date(base).getTime()) / 86400000);
  const day = diffDays + 1;
  return Math.min(Math.max(day, 1), totalDays);
}
