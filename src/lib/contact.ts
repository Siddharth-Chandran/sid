import { z } from 'zod';

export const contactSchema = z.object({
  name: z.string().trim().min(2, 'Please enter your name (at least 2 characters).').max(120),
  email: z.string().trim().email('Please enter a valid email address.').max(200),
  message: z
    .string()
    .trim()
    .min(10, 'Please include a short message (at least 10 characters).')
    .max(4000),
  // Honeypot field: must remain empty
  website: z.string().optional().default(''),
});

// Sliding-window IP rate limiter (5 requests per 10 minutes per IP)
const WINDOW_MS = 10 * 60 * 1000;
const MAX_REQUESTS_PER_WINDOW = 5;
const ipBuckets = new Map<string, number[]>();

export function resetContactRateLimiterForTests(): void {
  ipBuckets.clear();
}

export function checkRateLimit(
  ip: string,
  now = Date.now()
): { allowed: boolean; retryAfterSec: number } {
  const history = ipBuckets.get(ip) ?? [];
  const valid = history.filter((ts) => now - ts < WINDOW_MS);

  if (valid.length >= MAX_REQUESTS_PER_WINDOW) {
    const oldest = valid[0] ?? now;
    const retryAfterSec = Math.max(1, Math.ceil((WINDOW_MS - (now - oldest)) / 1000));
    ipBuckets.set(ip, valid);
    return { allowed: false, retryAfterSec };
  }

  valid.push(now);
  ipBuckets.set(ip, valid);
  return { allowed: true, retryAfterSec: 0 };
}
