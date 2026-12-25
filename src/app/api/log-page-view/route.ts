import { NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { pageViews } from '@/db/schema';
import { checkRateLimit, getClientIp } from '@/lib/security';

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    if (!checkRateLimit(`pv:${ip}`, 60, 60 * 1000)) {
      return NextResponse.json({ error: 'Rate limit exceeded' }, { status: 429 });
    }

    const body = await req.json();
    const { visitorId, path, durationMs, viewId } = body;

    if (typeof viewId === 'number') {
      if (
        !Number.isInteger(viewId) ||
        viewId <= 0 ||
        typeof durationMs !== 'number' ||
        !Number.isFinite(durationMs) ||
        durationMs < 0 ||
        durationMs > 86_400_000
      ) {
        return NextResponse.json({ error: 'Invalid payload' }, { status: 400 });
      }
      await db
        .update(pageViews)
        .set({ durationMs: Math.round(durationMs) })
        .where(eq(pageViews.id, viewId));
      return NextResponse.json({ ok: true });
    }

    if (
      typeof visitorId !== 'string' ||
      visitorId.length < 4 ||
      visitorId.length > 100 ||
      typeof path !== 'string' ||
      !path.startsWith('/') ||
      path.length > 200
    ) {
      return NextResponse.json({ error: 'Invalid payload' }, { status: 400 });
    }

    const [row] = await db
      .insert(pageViews)
      .values({ visitorId, path })
      .returning({ id: pageViews.id });
    return NextResponse.json({ ok: true, viewId: row.id });
  } catch {
    return NextResponse.json({ error: 'Failed to log page view' }, { status: 500 });
  }
}
