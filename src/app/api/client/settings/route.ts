import { NextRequest, NextResponse } from 'next/server';
import { pool, ready } from '@/lib/db';
import { getSessionFromRequest } from '@/lib/auth';

export async function GET(req: NextRequest) {
  await ready();
  const session = await getSessionFromRequest(req);
  if (!session || session.role !== 'client') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { rows } = await pool.query<{ reminder_opt_out: boolean }>(
    'SELECT reminder_opt_out FROM users WHERE id = $1',
    [session.id]
  );

  return NextResponse.json({ reminder_opt_out: rows[0]?.reminder_opt_out ?? false });
}

export async function POST(req: NextRequest) {
  await ready();
  const session = await getSessionFromRequest(req);
  if (!session || session.role !== 'client') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { reminder_opt_out } = await req.json();
  await pool.query('UPDATE users SET reminder_opt_out = $1 WHERE id = $2', [!!reminder_opt_out, session.id]);

  return NextResponse.json({ message: 'Updated' });
}
