import { Resend } from 'resend';
import { NextResponse } from 'next/server';
import { db } from '@/db';
import { contactSubmissions } from '@/db/schema';
import {
  checkRateLimit,
  escapeHtml,
  getClientIp,
  sanitizeHeaderValue,
} from '@/lib/security';

const resend = new Resend(process.env.RESEND_API_KEY);
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    if (!checkRateLimit(`contact:${ip}`, 5, 10 * 60 * 1000)) {
      return NextResponse.json(
        { error: 'Too many messages. Please try again later.' },
        { status: 429 }
      );
    }

    const body = await req.json();
    const name = typeof body?.name === 'string' ? body.name.trim() : '';
    const email = typeof body?.email === 'string' ? body.email.trim() : '';
    const message = typeof body?.message === 'string' ? body.message.trim() : '';

    if (name.length < 1 || name.length > 100) {
      return NextResponse.json({ error: 'Invalid name.' }, { status: 400 });
    }
    if (!EMAIL_RE.test(email) || email.length > 150) {
      return NextResponse.json({ error: 'Invalid email address.' }, { status: 400 });
    }
    if (message.length < 2 || message.length > 2000) {
      return NextResponse.json({ error: 'Invalid message length.' }, { status: 400 });
    }

    await db.insert(contactSubmissions).values({ name, email, message }).catch(() => {});

    const safeName = escapeHtml(name);
    const safeEmail = escapeHtml(email);
    const safeMessage = escapeHtml(message).replace(/\n/g, '<br />');

    const { error } = await resend.emails.send({
      from: process.env.CONTACT_FROM!,
      to: [process.env.CONTACT_TO!],
      subject: `New Message from ${sanitizeHeaderValue(name)}`,
      replyTo: sanitizeHeaderValue(email),
      html: `
        <div style="font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; background-color: #0a0a0b; color: #f7f7f4; padding: 24px; border-radius: 16px;">
          <h3 style="color: #ffffff; border-bottom: 1px solid #27272a; padding-bottom: 12px; margin-top: 0;">New Portfolio Message</h3>
          <p><strong>Name:</strong> ${safeName}</p>
          <p><strong>Email:</strong> ${safeEmail}</p>
          <div style="margin-top: 20px; border-left: 2px solid #f7f7f4; padding-left: 15px;">
            <p style="color: #e4e4e7; line-height: 1.6;">${safeMessage}</p>
          </div>
          <hr style="border: 0; border-top: 1px solid #27272a; margin-top: 28px;" />
          <p style="font-size: 11px; color: #71717a;">Sent from dzikrimr.site</p>
        </div>
      `,
    });

    if (error) {
      return NextResponse.json({ error: 'Failed to send message.' }, { status: 500 });
    }
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 });
  }
}
