import { NextRequest, NextResponse } from 'next/server';
import { pool, ready } from '@/lib/db';
import { getSessionFromRequest } from '@/lib/auth';
import { computeClientSummary } from '@/lib/summary';

export async function GET(req: NextRequest) {
  await ready();
  const session = await getSessionFromRequest(req);
  if (!session || session.role !== 'trainer') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const clientId = searchParams.get('client_id');
  if (!clientId) return NextResponse.json({ error: 'Missing client_id' }, { status: 400 });

  const { rows } = await pool.query(
    'SELECT 1 FROM programs WHERE trainer_id = $1 AND client_id = $2 LIMIT 1',
    [session.id, clientId]
  );
  if (rows.length === 0) {
    return NextResponse.json({ error: 'ไม่พบลูกค้ารายนี้' }, { status: 404 });
  }

  const summary = await computeClientSummary(clientId);
  return NextResponse.json({ summary });
}
