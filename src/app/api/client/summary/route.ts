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

  const summary = await computeClientSummary(session.id);
  return NextResponse.json({ summary });
}
