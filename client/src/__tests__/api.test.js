import { afterEach, describe, expect, it, vi } from 'vitest';

describe('API Service URL & Error Handling', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
    vi.restoreAllMocks();
  });

  it('uses relative /api paths in local development when VITE_API_BASE_URL is unset', async () => {
    vi.stubEnv('VITE_API_BASE_URL', '');
    vi.resetModules();

    global.fetch = vi.fn(() =>
      Promise.resolve({
        ok: true,
        status: 200,
        json: () => Promise.resolve({ session: { sessionId: 'abc' } }),
      })
    );

    const api = await import('../services/api.js');
    await api.startTutorSession();
    await api.getTutorSession('abc');
    await api.submitTutorAnswer('abc', 'hello');
    await api.requestTutorSolution('abc');
    await api.resetTutorSession('abc');

    expect(global.fetch).toHaveBeenNthCalledWith(
      1,
      '/api/tutor/sessions',
      expect.objectContaining({ method: 'POST' })
    );
    expect(global.fetch).toHaveBeenNthCalledWith(
      2,
      '/api/tutor/sessions/abc',
      expect.any(Object)
    );
    expect(global.fetch).toHaveBeenNthCalledWith(
      3,
      '/api/tutor/sessions/abc/answer',
      expect.objectContaining({ method: 'POST' })
    );
    expect(global.fetch).toHaveBeenNthCalledWith(
      4,
      '/api/tutor/sessions/abc/solution',
      expect.objectContaining({ method: 'POST' })
    );
    expect(global.fetch).toHaveBeenNthCalledWith(
      5,
      '/api/tutor/sessions/abc/reset',
      expect.objectContaining({ method: 'POST' })
    );
  });

  it('uses VITE_API_BASE_URL (stripping trailing slashes) in production', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'https://backend.example.com///');
    vi.resetModules();

    global.fetch = vi.fn(() =>
      Promise.resolve({
        ok: true,
        status: 200,
        json: () => Promise.resolve({ session: { sessionId: 'xyz' } }),
      })
    );

    const api = await import('../services/api.js');
    await api.startTutorSession();
    await api.getTutorSession('xyz');
    await api.submitTutorAnswer('xyz', 'trace');
    await api.requestTutorSolution('xyz');
    await api.resetTutorSession('xyz');

    expect(global.fetch).toHaveBeenNthCalledWith(
      1,
      'https://backend.example.com/api/tutor/sessions',
      expect.objectContaining({ method: 'POST' })
    );
    expect(global.fetch).toHaveBeenNthCalledWith(
      2,
      'https://backend.example.com/api/tutor/sessions/xyz',
      expect.any(Object)
    );
    expect(global.fetch).toHaveBeenNthCalledWith(
      3,
      'https://backend.example.com/api/tutor/sessions/xyz/answer',
      expect.objectContaining({ method: 'POST' })
    );
    expect(global.fetch).toHaveBeenNthCalledWith(
      4,
      'https://backend.example.com/api/tutor/sessions/xyz/solution',
      expect.objectContaining({ method: 'POST' })
    );
    expect(global.fetch).toHaveBeenNthCalledWith(
      5,
      'https://backend.example.com/api/tutor/sessions/xyz/reset',
      expect.objectContaining({ method: 'POST' })
    );
  });

  it('throws ApiError with status on HTTP error and status 0 on network failure', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'https://backend.example.com');
    vi.resetModules();

    global.fetch = vi.fn(() =>
      Promise.resolve({
        ok: false,
        status: 409,
        json: () => Promise.resolve({ error: 'Session is already completed.' }),
      })
    );

    const api = await import('../services/api.js');
    await expect(api.submitTutorAnswer('xyz', 'hi')).rejects.toMatchObject({
      name: 'ApiError',
      status: 409,
      message: 'Session is already completed.',
    });

    global.fetch = vi.fn(() => Promise.reject(new TypeError('Failed to fetch')));
    await expect(api.startTutorSession()).rejects.toMatchObject({
      name: 'ApiError',
      status: 0,
    });
  });
});
