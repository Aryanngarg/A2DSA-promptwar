import { beforeEach, describe, expect, it } from 'vitest';
import { resetRateLimits } from '../lib/rateLimit.js';
import buildCardFn from '../netlify/functions/build-card.js';
import healthFn from '../netlify/functions/health.js';
import samplesFn from '../netlify/functions/samples.js';
import sessionFn from '../netlify/functions/session.js';
import turnFn from '../netlify/functions/turn.js';

describe('Netlify Functions adapter and endpoints', () => {
  beforeEach(() => {
    resetRateLimits();
  });

  it('serves GET /api/health and rejects POST with 405', async () => {
    const okRes = await healthFn(new Request('https://example.netlify.app/api/health'));
    expect(okRes.status).toBe(200);
    expect(okRes.headers.get('content-type')).toContain('application/json');
    const body = await okRes.json();
    expect(body.ok).toBe(true);

    const badRes = await healthFn(
      new Request('https://example.netlify.app/api/health', { method: 'POST' })
    );
    expect(badRes.status).toBe(405);
    expect(badRes.headers.get('allow')).toBe('GET');
  });

  it('serves GET /api/samples with all built-in sample cards', async () => {
    const res = await samplesFn(new Request('https://example.netlify.app/api/samples'));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(Array.isArray(body.samples)).toBe(true);
    expect(body.samples.length).toBeGreaterThanOrEqual(4);
  });

  it('creates an encrypted session via POST /api/session and validates POST /api/turn', async () => {
    const sessionRes = await sessionFn(
      new Request('https://example.netlify.app/api/session', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ sampleId: 'binary-search-31' }),
      }),
      { ip: '203.0.113.55' }
    );
    expect(sessionRes.status).toBe(200);
    const sessionData = await sessionRes.json();
    expect(typeof sessionData.token).toBe('string');
    expect(sessionData.card.id).toBe('binary-search-31');

    const badTurnRes = await turnFn(
      new Request('https://example.netlify.app/api/turn', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: '{invalid-json',
      }),
      { ip: '203.0.113.55' }
    );
    expect(badTurnRes.status).toBe(400);
    expect((await badTurnRes.json()).code).toBe('BAD_JSON');
  });

  it('forwards validation errors cleanly on POST /api/build-card', async () => {
    const res = await buildCardFn(
      new Request('https://example.netlify.app/api/build-card', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ problemText: '   ' }),
      }),
      { ip: '203.0.113.56' }
    );
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.code).toBe('EMPTY_PROBLEM');
  });
});
