import { NextRequest, NextResponse } from 'next/server';
import { pool, ready } from '@/lib/db';
import { dayNumberForProgram } from '@/lib/program';
import { sendReminderEmail } from '@/lib/email';

const SESSION_LABEL: Record<string, string> = { morning: 'เช้า', noon: 'กลางวัน', evening: 'เย็น' };
const MEAL_LABEL: Record<string, string> = { breakfast: 'เช้า', lunch: 'กลางวัน', dinner: 'เย็น', snack: 'ของว่าง' };

export async function GET(req: NextRequest) {
  await ready();

  const authHeader = req.headers.get('authorization');
  if (process.env.CRON_SECRET && authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { rows: clients } = await pool.query<{ id: string; name: string; email: string }>(
    `SELECT id, name, email FROM users WHERE role = 'client' AND reminder_opt_out = false`
  );

  let sent = 0;
  let failed = 0;

  for (const client of clients) {
    try {
      const { rows: programs } = await pool.query(
        `SELECT * FROM programs WHERE client_id = $1 AND is_active = 1`,
        [client.id]
      );
      if (programs.length === 0) continue;

      const sections: string[] = [];
      for (const program of programs) {
        const dayNumber = dayNumberForProgram(program, program.total_days);

        const { rows: days } = await pool.query(
          'SELECT id FROM program_days WHERE program_id = $1 AND day_number = $2',
          [program.id, dayNumber]
        );
        const dayId = days[0]?.id;

        const { rows: exercises } = dayId
          ? await pool.query(
              'SELECT * FROM exercises WHERE day_id = $1 ORDER BY session, order_index',
              [dayId]
            )
          : { rows: [] };

        const { rows: meals } = await pool.query(
          'SELECT * FROM meal_plans WHERE program_id = $1 AND day_number = $2 ORDER BY meal_time',
          [program.id, dayNumber]
        );

        let exHtml = '<p style="color:#888;">ยังไม่มีท่าออกกำลังกายสำหรับวันนี้</p>';
        if (exercises.length > 0) {
          exHtml = '<ul>' + exercises.map((ex) =>
            `<li>[${SESSION_LABEL[ex.session] || ex.session}] ${ex.name}${ex.sets ? ` — ${ex.sets} เซต` : ''}${ex.reps ? ` x ${ex.reps} ครั้ง` : ''}</li>`
          ).join('') + '</ul>';
        }

        let mealHtml = '<p style="color:#888;">ยังไม่มีแผนอาหารสำหรับวันนี้</p>';
        if (meals.length > 0) {
          mealHtml = '<ul>' + meals.map((m) =>
            `<li>[${MEAL_LABEL[m.meal_time] || m.meal_time}] ${m.description}${m.target_calories ? ` (${m.target_calories} cal)` : ''}</li>`
          ).join('') + '</ul>';
        }

        sections.push(
          `<h3>${program.name} — Day ${dayNumber}/${program.total_days}</h3>` +
          `<p><strong>🏋️ ออกกำลังกาย</strong></p>${exHtml}` +
          `<p><strong>🍽️ แผนอาหาร</strong></p>${mealHtml}`
        );
      }

      if (sections.length === 0) continue;

      const html = `<div>สวัสดี ${client.name} 👋<p>นี่คือกำหนดการของคุณวันนี้</p>${sections.join('<hr/>')}</div>`;
      await sendReminderEmail(client.email, 'กำหนดการวันนี้ — FitInTrend', html);
      sent++;
    } catch (err) {
      failed++;
      console.error('daily-reminders failed for', client.email, err);
    }
  }

  return NextResponse.json({ sent, failed, total: clients.length });
}
