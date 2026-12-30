import type { Query } from '../../services/types';
export const apiUrl = import.meta.env.VITE_API_URL;
const root = apiUrl + '/admin/';
type Options = {
  query?: Query;
  signal?: AbortSignal;
  blob?: boolean;
  body?: unknown;
  key?: string;
};
type Renewal = { csrfToken: string };
type Issue = { field: string; message: string; code: string };
export class ApiError extends Error {
  status: number;
  fields: Record<string, string>;
  constructor(status: number, message: string, issues: Issue[] = []) {
    super(message);
    this.status = status;
    this.fields = Object.fromEntries(issues.map((i) => [i.field, i.message]));
  }
}
export const messageOf = (e: unknown) =>
  e instanceof ApiError ? e.message : 'เชื่อมต่อไม่ได้ กรุณาลองอีกครั้ง';
let session = 0,
  generation = 0,
  loggedOut = false;
let refresh: Promise<void> | undefined, csrfRequest: Promise<string> | undefined;
const listeners = new Set<() => void>();
function clear() {
  session++;
  loggedOut = true;
  csrfRequest = undefined;
  listeners.forEach((fn) => fn());
}
function assertCurrent(epoch: number) {
  if (epoch !== session) throw new ApiError(401, 'เซสชันหมดอายุ');
}
async function decode<T>(res: Response, blob = false): Promise<T> {
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    const message = [data.message, data.error].find(
      (x) => typeof x === 'string' && /[ก-๙]/.test(x),
    );
    throw new ApiError(
      res.status,
      message ??
        (res.status === 403
          ? 'ไม่มีสิทธิ์ดำเนินการ'
          : res.status === 401
            ? 'กรุณาเข้าสู่ระบบอีกครั้ง'
            : 'ดำเนินการไม่สำเร็จ กรุณาลองอีกครั้ง'),
      [data.errors, data.fields, data.fieldErrors].find(Array.isArray),
    );
  }
  return blob ? ((await res.blob()) as T) : res.json();
}
async function send(path: string, opts: Options = {}) {
  const url = new URL(root + path);
  for (const [key, value] of Object.entries(opts.query ?? {}))
    if (value !== '') url.searchParams.set(key, String(value));
  const headers = new Headers();
  if (opts.body !== undefined) {
    const token = await csrf();
    headers.set('X-Visitly-CSRF', token);
    headers.set('Content-Type', 'application/json');
    if (opts.key) headers.set('Idempotency-Key', opts.key);
  }
  const timeout = AbortSignal.timeout(opts.blob ? 90000 : 20000);
  return fetch(url, {
    method: opts.body === undefined ? 'GET' : 'POST',
    body: JSON.stringify(opts.body),
    credentials: 'include',
    keepalive: path === 'logout',
    cache: 'no-store',
    headers,
    signal: opts.signal ? AbortSignal.any([timeout, opts.signal]) : timeout,
  });
}
function csrf() {
  return (csrfRequest ??= send('csrf')
    .then((r) => decode<Renewal>(r))
    .then((r) => r.csrfToken)
    .catch((e) => {
      csrfRequest = undefined;
      throw e;
    }));
}
async function renew(epoch: number) {
  try {
    const result = await decode<Renewal>(await send('refresh', { body: {} }));
    assertCurrent(epoch);
    csrfRequest = Promise.resolve(result.csrfToken);
    generation++;
  } catch {
    if (epoch === session) clear();
    throw new ApiError(401, 'เซสชันหมดอายุ กรุณาเข้าสู่ระบบอีกครั้ง');
  } finally {
    refresh = undefined;
  }
}
async function request<T>(path: string, opts: Options) {
  const epoch = session;
  if (loggedOut) throw new ApiError(401, 'กรุณาเข้าสู่ระบบ');
  if (refresh) await refresh;
  assertCurrent(epoch);
  opts.signal?.throwIfAborted();
  const original = generation;
  let res = await send(path, opts);
  assertCurrent(epoch);
  if (res.status === 401) {
    opts.signal?.throwIfAborted();
    if (original === generation) await (refresh ??= renew(epoch));
    assertCurrent(epoch);
    opts.signal?.throwIfAborted();
    res = await send(path, opts);
    assertCurrent(epoch);
    if (res.status === 401) clear();
  }
  return decode<T>(res, opts.blob);
}
export const http = {
  get: <T>(path: string, options: Options = {}) => request<T>(path, options),
  post: <T>(path: string, body: unknown, key: string) => request<T>(path, { body, key }),
  prepareLogout: () => csrf().then(() => undefined),
  onUnauthorized(fn: () => void) {
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  },
  async login(password: string) {
    const epoch = ++session;
    csrfRequest = undefined;
    const result = await decode<Renewal>(await send('session', { body: { password } }));
    assertCurrent(epoch);
    csrfRequest = Promise.resolve(result.csrfToken);
    loggedOut = false;
    generation++;
  },
  async logout() {
    const pending = refresh;
    session++;
    loggedOut = true;
    if (pending) await pending.catch(() => {});
    try {
      await decode(await send('logout', { body: {} }));
    } finally {
      csrfRequest = undefined;
    }
  },
};
