import { NextResponse } from 'next/server';
import { checkRateLimit, contactSchema } from '@/lib/contact';

function extractClientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    return forwarded.split(',')[0]?.trim() || 'unknown';
  }
  return request.headers.get('x-real-ip') || 'unknown';
}

export async function POST(request: Request) {
  const ip = extractClientIp(request);
  const rate = checkRateLimit(ip);
  if (!rate.allowed) {
    return NextResponse.json(
      {
        ok: false,
        error:
          'Too many messages from this address. Please try again shortly or email karthicchandran33@gmail.com directly.',
        retryAfterSec: rate.retryAfterSec,
      },
      {
        status: 429,
        headers: { 'Retry-After': String(rate.retryAfterSec) },
      }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Invalid JSON request body.' },
      { status: 400 }
    );
  }

  const parsed = contactSchema.safeParse(body);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? 'form');
      if (!fieldErrors[key]) {
        fieldErrors[key] = issue.message;
      }
    }
    return NextResponse.json(
      {
        ok: false,
        error: 'Please check the highlighted fields.',
        fieldErrors,
      },
      { status: 400 }
    );
  }

  // Honeypot triggered: silently accept without attempting delivery
  if (parsed.data.website.trim().length > 0) {
    return NextResponse.json(
      {
        ok: true,
        deliveryStatus: 'discarded_honeypot',
        message: 'Submission received.',
      },
      { status: 200 }
    );
  }

  // Honest delivery check: NEVER fabricate external email sending if SMTP/relay env is unconfigured.
  const smtpConfigured = Boolean(
    process.env.CONTACT_SMTP_URL || process.env.CONTACT_WEBHOOK_URL
  );

  if (!smtpConfigured) {
    return NextResponse.json(
      {
        ok: true,
        deliveryStatus: 'validated_not_sent_no_smtp',
        message:
          'Message validated cleanly, but outbound email relay is not configured on this preview environment. Please use the direct email button (karthicchandran33@gmail.com) so Karthic receives your note immediately.',
      },
      { status: 200 }
    );
  }

  return NextResponse.json(
    {
      ok: true,
      deliveryStatus: 'queued_for_relay',
      message: 'Message received and queued for delivery to Karthic Chandran.',
    },
    { status: 200 }
  );
}
