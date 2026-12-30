import { afterEach, describe, expect, it, vi } from 'vitest';

const json = (status: number, data: object = {}) => Response.json(data, { status });

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

describe('cookie session client', () => {
  it('deduplicates concurrent refresh, holds new requests, replays old generations once and preserves cancellation', async () => {
    const { http } = await import('../src/core/http');
    let allow!: () => void, late!: () => void;
    const gate = new Promise<void>((r) => (allow = r));
    const delayed = new Promise<void>((r) => (late = r));
    const calls: string[] = [];
    let refreshed = false;
    vi.stubGlobal('fetch', async (url: URL, opts: RequestInit) => {
      expect(opts.credentials).toBe('include');
      const name = url.pathname.split('/').at(-1)!;
      calls.push(name);
      if (name === 'csrf') return json(200, { csrfToken: 'csrf-original' });
      if (name === 'refresh') {
        expect(new Headers(opts.headers).get('X-Visitly-CSRF')).toEqual('csrf-original');
        await gate;
        refreshed = true;
        return json(200, { csrfToken: 'csrf-renewed' });
      }
      if (name === 'late' && !refreshed) {
        await delayed;
        return json(401);
      }
      return json(refreshed ? 200 : 401, { ok: refreshed });
    });
    const slow = http.get('late');
    const active = [http.get('one'), http.get('two')];
    await vi.waitFor(() => expect(calls).toContain('refresh'));
    const abort = new AbortController();
    const cancelled = http.get('cancelled', { signal: abort.signal }).catch((e) => e);
    const next = http.get('queued');
    expect(calls).not.toContain('queued');
    abort.abort();
    allow();
    await Promise.all([...active, next]);
    late();
    await slow;
    expect((await cancelled).name).toBe('AbortError');
    expect(calls.filter((name) => name === 'refresh')).toHaveLength(1);
    expect(calls.filter((name) => name === 'queued')).toHaveLength(1);
    expect(calls.filter((name) => name === 'late')).toHaveLength(2);
    expect(calls).not.toContain('cancelled');
  });
  it('retains the idempotency key and body while using the latest CSRF value', async () => {
    const { http } = await import('../src/core/http');
    const writes: RequestInit[] = [];
    vi.stubGlobal('fetch', async (url: URL, init: RequestInit) => {
      if (url.pathname.endsWith('/csrf')) return json(200, { csrfToken: 'before' });
      if (url.pathname.endsWith('/refresh')) return json(200, { csrfToken: 'after' });
      writes.push(init);
      return json(writes.length === 1 ? 401 : 200);
    });
    await http.post('sites', { name: 'test' }, 'stable-key');
    expect(writes).toHaveLength(2);
    expect(writes[0].body).toEqual(writes[1].body);
    expect(writes.map((w) => new Headers(w.headers).get('Idempotency-Key'))).toEqual([
      'stable-key',
      'stable-key',
    ]);
    expect(writes.map((w) => new Headers(w.headers).get('X-Visitly-CSRF'))).toEqual([
      'before',
      'after',
    ]);
  });
  it('does not attempt a refresh on permission denial or rejected login', async () => {
    const { http } = await import('../src/core/http');
    const requests = vi.fn(async (url: URL) => {
      if (url.pathname.endsWith('/csrf')) return json(200, { csrfToken: 'csrf' });
      return json(url.pathname.endsWith('/session') ? 401 : 403);
    });
    vi.stubGlobal('fetch', requests);
    await expect(http.login(' test ')).rejects.toMatchObject({ status: 401 });
    await expect(http.get('sites')).rejects.toMatchObject({ status: 403 });
    expect(requests).toHaveBeenCalledTimes(3);
  });
  it('expires the UI once if refresh credentials are invalid', async () => {
    const { http } = await import('../src/core/http');
    const expired = vi.fn();
    http.onUnauthorized(expired);
    vi.stubGlobal('fetch', async (url: URL) =>
      url.pathname.endsWith('/csrf') ? json(200, { csrfToken: 'test' }) : json(401),
    );
    const result = await Promise.allSettled([http.get('sites'), http.get('history')]);
    expect(result.every((item) => item.status === 'rejected')).toBe(true);
    expect(expired).toHaveBeenCalledTimes(1);
  });
});

it('reuses the signed token on logout and allows the browser to finish the request after navigation', async () => {
  const { http } = await import('../src/core/http');
  const calls: URL[] = [];
  let logout: RequestInit | undefined;
  vi.stubGlobal('fetch', async (url: URL, options: RequestInit) => {
    calls.push(url);
    if (url.pathname.endsWith('/csrf')) return json(200, { csrfToken: 'anon' });
    if (url.pathname.endsWith('/session')) return json(200, { csrfToken: 'signed' });
    logout = options;
    return json(200);
  });
  await http.login(' pass ');
  await http.logout();
  expect(calls.map((c) => c.pathname.split('/').at(-1))).toEqual(['csrf', 'session', 'logout']);
  expect(logout?.keepalive).toBe(true);
  expect(new Headers(logout?.headers).get('X-Visitly-CSRF')).toBe('signed');
  await expect(http.get('sites')).rejects.toMatchObject({ status: 401 });
});
