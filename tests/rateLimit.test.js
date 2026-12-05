import { beforeEach, describe, expect, it } from 'vitest';
import turnHandler from '../api/turn.js';
import { checkRateLimit, resetRateLimits } from '../lib/rateLimit.js';

describe('per-IP rate limiter', () => {
  beforeEach(() => {
    resetRateLimits();
  });

  it('allows requests up to maxRequests and blocks excess until window resets', () => {
    const req = { headers: { 'x-forwarded-for': '203.0.113.10' } };
    const t0 = 1_000_000;

    expect(checkRateLimit(req, { scope: 'test', maxRequests: 2, windowMs: 10_000, now: t0 }).allowed).toBe(true);
    expect(checkRateLimit(req, { scope: 'test', maxRequests: 2, windowMs: 10_000, now: t0 + 100 }).allowed).toBe(true);

    const blocked = checkRateLimit(req, { scope: 'test', maxRequests: 2, windowMs: 10_000, now: t0 + 200 });
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);

    // Different IP is unaffected
    const otherReq = { headers: { 'x-forwarded-for': '203.0.113.11' } };
    expect(checkRateLimit(otherReq, { scope: 'test', maxRequests: 2, windowMs: 10_000, now: t0 + 200 }).allowed).toBe(true);

    // Resets after windowMs
    expect(checkRateLimit(req, { scope: 'test', maxRequests: 2, windowMs: 10_000, now: t0 + 10_001 }).allowed).toBe(true);
  });

  it('returns HTTP 429 on /api/turn when rate limit is exceeded', async () => {
    const ip = '198.51.100.42';
    for (let i = 0; i < 30; i++) {
      checkRateLimit({ headers: { 'x-forwarded-for': ip } }, { scope: 'turn', maxRequests: 30, windowMs: 60_000 });
    }

    const req = {
      method: 'POST',
      headers: { 'x-forwarded-for': ip },
      body: { token: 'x', message: 'hi' },
    };
    const res = {
      statusCode: 200,
      headers: {},
      payload: null,
      setHeader(k, v) { this.headers[k] = v; },
      status(code) { this.statusCode = code; return this; },
      json(obj) { this.payload = obj; return this; },
    };

    await turnHandler(req, res);
    expect(res.statusCode).toBe(429);
    expect(res.payload.code).toBe('RATE_LIMITED');
  });
});
