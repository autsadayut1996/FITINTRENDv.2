import { Resend } from 'resend';

export async function sendReminderEmail(to: string, subject: string, html: string): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return;
  const resend = new Resend(apiKey);
  const from = process.env.REMINDER_FROM_EMAIL || 'FitInTrend <onboarding@resend.dev>';
  await resend.emails.send({ from, to, subject, html });
}
