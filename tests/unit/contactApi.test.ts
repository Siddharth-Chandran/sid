import { beforeEach, describe, expect, it } from 'vitest';
import { POST } from '@/app/api/contact/route';
import { resetContactRateLimiterForTests } from '@/lib/contact';

function makeRequest(body: unknown, ip = '203.0.113.10') {
  return new Request('http://localhost:3000/api/contact', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-forwarded-for': ip,
    },
    body: JSON.stringify(body),
  });
}

describe('POST /api/contact', () => {
  beforeEach(() => {
    resetContactRateLimiterForTests();
    delete process.env.CONTACT_SMTP_URL;
    delete process.env.CONTACT_WEBHOOK_URL;
  });

  it('rejects invalid input with 400 and fieldErrors', async () => {
    const res = await POST(makeRequest({ name: 'A', email: 'bad', message: 'short' }));
    expect(res.status).toBe(400);
    const json = (await res.json()) as { ok: boolean; fieldErrors?: Record<string, string> };
    expect(json.ok).toBe(false);
    expect(json.fieldErrors?.name).toBeTruthy();
    expect(json.fieldErrors?.email).toBeTruthy();
    expect(json.fieldErrors?.message).toBeTruthy();
  });

  it('silently discards submissions that trip the honeypot field', async () => {
    const res = await POST(
      makeRequest({
        name: 'Bot User',
        email: 'bot@example.org',
        message: 'This is a spam message with honeypot filled.',
        website: 'https://spam.invalid',
      })
    );
    expect(res.status).toBe(200);
    const json = (await res.json()) as { ok: boolean; deliveryStatus: string };
    expect(json.ok).toBe(true);
    expect(json.deliveryStatus).toBe('discarded_honeypot');
  });

  it('reports honest unconfigured delivery status when SMTP env is absent', async () => {
    const res = await POST(
      makeRequest({
        name: 'Hiring Lead',
        email: 'lead@studio.com',
        message: 'Loved the systems breakdown on Thunder Warrior. Are you open to roles?',
      })
    );
    expect(res.status).toBe(200);
    const json = (await res.json()) as { ok: boolean; deliveryStatus: string };
    expect(json.ok).toBe(true);
    expect(json.deliveryStatus).toBe('validated_not_sent_no_smtp');
  });

  it('enforces sliding-window IP rate limiting with 429 on 6th request', async () => {
    const payload = {
      name: 'Studio Recruiter',
      email: 'recruiter@studio.com',
      message: 'Checking availability for a Game Designer role in Bangalore.',
    };
    for (let i = 0; i < 5; i += 1) {
      const okRes = await POST(makeRequest(payload, '198.51.100.42'));
      expect(okRes.status).toBe(200);
    }
    const blockedRes = await POST(makeRequest(payload, '198.51.100.42'));
    expect(blockedRes.status).toBe(429);
    expect(blockedRes.headers.get('Retry-After')).toBeTruthy();
  });
});
