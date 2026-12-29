import { NextRequest, NextResponse } from 'next/server';
import { pool, ready } from '@/lib/db';
import { getSessionFromRequest } from '@/lib/auth';
import { todayStr } from '@/lib/program';

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  await ready();
  const session = await getSessionFromRequest(req);
  if (!session || session.role !== 'trainer') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await params;
  await pool.query(
    'UPDATE programs SET start_date = $1 WHERE id = $2 AND trainer_id = $3',
    [todayStr(), id, session.id]
  );

  return NextResponse.json({ message: 'Updated' });
}
