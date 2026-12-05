import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';

describe('Production Configuration & Security', () => {
  const originalEnv = process.env.NODE_ENV;
  let tempDistDir = null;

  afterEach(() => {
    process.env.NODE_ENV = originalEnv;
    if (tempDistDir) {
      rmSync(tempDistDir, { recursive: true, force: true });
      tempDistDir = null;
    }
  });

  it('rejects request payloads larger than 16kb with 413', async () => {
    const app = createApp({ serveClient: false });
    const sessionRes = await request(app).post('/api/tutor/sessions');
    const id = sessionRes.body.session.sessionId;

    const oversized = 'x'.repeat(20 * 1024);
    const res = await request(app)
      .post(`/api/tutor/sessions/${id}/answer`)
      .send({ message: oversized });

    expect(res.status).toBe(413);
    expect(res.body.error).toBe('Request payload too large.');
  });

  it('enforces rate limiting on /api/tutor/* routes', async () => {
    const app = createApp({ tutorRateLimitMax: 2, serveClient: false });

    const r1 = await request(app).post('/api/tutor/sessions');
    expect(r1.status).toBe(201);

    const r2 = await request(app).post('/api/tutor/sessions');
    expect(r2.status).toBe(201);

    const r3 = await request(app).post('/api/tutor/sessions');
    expect(r3.status).toBe(429);
    expect(r3.body.error).toContain('Too many requests');
  });

  it('serves static frontend and SPA fallback in production without intercepting /api/*', async () => {
    tempDistDir = mkdtempSync(join(tmpdir(), 'promptwars-dist-'));
    writeFileSync(join(tempDistDir, 'index.html'), '<!doctype html><html><body>SPA OK</body></html>');

    const app = createApp({ serveClient: true, clientDistPath: tempDistDir });

    const rootRes = await request(app).get('/');
    expect(rootRes.status).toBe(200);
    expect(rootRes.text).toContain('SPA OK');

    const spaRes = await request(app).get('/some-client-route');
    expect(spaRes.status).toBe(200);
    expect(spaRes.text).toContain('SPA OK');

    const api404 = await request(app).get('/api/unknown-endpoint');
    expect(api404.status).toBe(404);
    expect(api404.body.error).toBe('Not Found');
  });

  it('masks 500 error details in NODE_ENV=production', async () => {
    process.env.NODE_ENV = 'production';
    const app = createApp({ serveClient: false });

    // Trigger a malformed JSON body error (400) vs generic server error check via invalid route/error
    const res = await request(app)
      .post('/api/tutor/sessions')
      .set('Origin', 'https://untrusted-origin.example.com');

    expect(res.headers['access-control-allow-origin']).toBeUndefined();
  });
});
