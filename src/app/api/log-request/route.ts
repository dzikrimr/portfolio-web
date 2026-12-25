import { NextResponse } from 'next/server';
import { db } from '@/db';
import { requestLogs } from '@/db/schema';
import { checkRateLimit, getClientIp } from '@/lib/security';

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    if (!checkRateLimit(`rl:${ip}`, 60, 60 * 1000)) {
      return NextResponse.json({ error: 'Rate limit exceeded' }, { status: 429 });
    }

    const { path, statusCode, durationMs } = await req.json();

    if (
      typeof path !== 'string' ||
      !path.startsWith('/') ||
      path.length > 200 ||
      typeof statusCode !== 'number' ||
      !Number.isInteger(statusCode) ||
      statusCode < 100 ||
      statusCode > 599 ||
      typeof durationMs !== 'number' ||
      !Number.isFinite(durationMs) ||
      durationMs < 0 ||
      durationMs > 300_000
    ) {
      return NextResponse.json({ error: 'Invalid payload' }, { status: 400 });
    }

    await db.insert(requestLogs).values({
      path,
      statusCode,
      durationMs: Math.round(durationMs),
    });

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: 'Failed to log request' }, { status: 500 });
  }
}
