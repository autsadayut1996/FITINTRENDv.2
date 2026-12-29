import { NextRequest, NextResponse } from 'next/server';
import { ready } from '@/lib/db';
import { getSessionFromRequest } from '@/lib/auth';
import { computeClientSummary } from '@/lib/summary';

export async function GET(req: NextRequest) {
  await ready();
  const session = await getSessionFromRequest(req);
  if (!session || session.role !== 'client') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const end = req.nextUrl.searchParams.get('end');
  if (end !== null && (!/^\d{4}-\d{2}-\d{2}$/.test(end) || !Number.isFinite(Date.parse(end)))) {
    return NextResponse.json({ error: 'Invalid date' }, { status: 400 });
  }
  const summary = await computeClientSummary(session.id, end ?? undefined);
  return NextResponse.json({ summary });
}
