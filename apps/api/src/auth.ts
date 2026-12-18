import type { Context } from 'hono';
import { getCookie, setCookie, deleteCookie } from 'hono/cookie';
import { sign, verify } from 'hono/jwt';
import { z } from 'zod';
import { drizzle } from 'drizzle-orm/d1';
import { sql } from 'drizzle-orm';
import { ApiError, forbidden, uid, type App, type User } from './model';

export const db = (c: Context<App>) => drizzle(c.env.DB);
const encoder = new TextEncoder();
const bytesToBase64 = (bytes: ArrayBuffer | Uint8Array) =>
  btoa(String.fromCharCode(...new Uint8Array(bytes as ArrayBuffer)));
const fromBase64 = (s: string) =>
  Uint8Array.from(atob(s), (v) => v.charCodeAt(0));
async function derive(
  password: string,
  salt: Uint8Array<ArrayBuffer>,
  iterations = 100000,
) {
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveBits'],
  );
  return new Uint8Array(
    await crypto.subtle.deriveBits(
      { name: 'PBKDF2', salt, iterations, hash: 'SHA-256' },
      key,
      256,
    ),
  );
}
export async function hashPassword(password: string) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return (
    'pbkdf2$100000$' +
    bytesToBase64(salt) +
    '$' +
    bytesToBase64(await derive(password, salt))
  );
}
async function check(password: string, saved: string) {
  const [tag, iter, salt, bits] = saved.split('$');
  if (tag !== 'pbkdf2' || iter !== '100000' || !salt || !bits) return false;
  const actual = await derive(password, fromBase64(salt));
  const expect = fromBase64(bits);
  if (expect.length !== actual.length) return false;
  let diff = 0;
  for (let i = 0; i < actual.length; i++) diff |= actual[i] ^ expect[i];
  return diff === 0;
}
const secret = (c: Context<App>) => {
  const key = c.env.JWT_SECRET;
  if (!key || key.length < 32)
    throw new ApiError(503, 'Phiên đăng nhập chưa được cấu hình.');
  return key;
};
const loop = (host: string) =>
  ['localhost', '127.0.0.1', '[::1]'].includes(host);
export function requireOrigin(c: Context<App>) {
  const origin = c.req.header('Origin');
  if (!origin) throw new ApiError(403, 'Thiếu nguồn yêu cầu.');
  let input: URL, configured: URL;
  try {
    input = new URL(origin);
    configured = new URL(c.env.PUBLIC_ORIGIN || 'http://localhost:3000');
  } catch {
    throw new ApiError(403, 'Nguồn yêu cầu không hợp lệ.');
  }
  if (
    input.origin === configured.origin &&
    (input.protocol === 'https:' || loop(input.hostname))
  )
    return;
  // Local integration supports the frontend aliases ONLY at its configured port.
  if (
    loop(configured.hostname) &&
    loop(input.hostname) &&
    input.port === configured.port &&
    input.protocol === configured.protocol
  )
    return;
  forbidden();
}
export async function rateLimit(
  c: Context<App>,
  kind: string,
  cap: number,
  seconds: number,
) {
  const ip = c.req.header('CF-Connecting-IP') || 'local';
  const now = Math.floor(Date.now() / 1000);
  const keyBytes = await crypto.subtle.digest(
    'SHA-256',
    encoder.encode(kind + '|' + ip + '|' + Math.floor(now / seconds)),
  );
  const key = bytesToBase64(keyBytes);
  const row = await db(c).get<{ hits: number }>(
    sql`INSERT INTO rate_limits(key,hits,expires) VALUES(${key},1,${now + seconds}) ON CONFLICT(key) DO UPDATE SET hits=hits+1 RETURNING hits`,
  );
  if (row && row.hits > cap) {
    c.header('Retry-After', String(seconds - (now % seconds)));
    throw new ApiError(429, 'Vui lòng thử lại sau.');
  }
  if (crypto.getRandomValues(new Uint8Array(1))[0] < 5) {
    await db(c).run(sql`DELETE FROM rate_limits WHERE expires<${now}`);
    await db(c).run(sql`DELETE FROM sessions WHERE expires<${now}`);
  }
}
export const cookieName = 'realty_session';
const cookieOpts = (c: Context<App>) => ({
  httpOnly: true,
  sameSite: 'Strict' as const,
  secure: !!c.env.PUBLIC_ORIGIN?.startsWith('https://'),
  path: '/api/admin',
});
export async function authenticate(c: Context<App>) {
  const token = getCookie(c, cookieName);
  if (!token) throw new ApiError(401, 'Vui lòng đăng nhập.');
  let payload;
  const key = secret(c);
  try {
    payload = await verify(token, key, 'HS256');
  } catch {
    throw new ApiError(401, 'Phiên đăng nhập đã hết hạn.');
  }
  if (
    payload.iss !== 'linhsumi-realty' ||
    typeof payload.sub !== 'string' ||
    typeof payload.sid !== 'string' ||
    typeof payload.ver !== 'number'
  )
    throw new ApiError(401, 'Phiên đăng nhập không hợp lệ.');
  const row = await db(c).get<User>(
    sql`SELECT s.id,s.name,s.email,s.role,s.agent_id as agentId FROM sessions x JOIN staff s ON s.id=x.staff_id WHERE x.id=${payload.sid} AND s.id=${payload.sub} AND s.session_version=${payload.ver} AND s.active=1 AND x.expires>${Math.floor(Date.now() / 1000)}`,
  );
  if (!row) throw new ApiError(401, 'Phiên đăng nhập không còn hiệu lực.');
  c.set('user', row);
  c.set('sessionId', payload.sid);
}
export async function login(c: Context<App>) {
  await rateLimit(c, 'login', 20, 300);
  const { email, password } = z
    .object({ email: z.email().max(254), password: z.string().min(1).max(160) })
    .parse(await c.req.json());
  const row = await db(c).get<
    User & { hash: string; active: number; ver: number }
  >(
    sql`SELECT id,name,email,role,agent_id AS agentId,password_hash AS hash,active,session_version AS ver FROM staff WHERE email=${email.trim().toLowerCase()}`,
  );
  const valid = await check(
    password,
    row?.hash ??
      'pbkdf2$100000$MDEyMzQ1Njc4OWFiY2RlZg==$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=',
  );
  if (!row || !row.active || !valid)
    throw new ApiError(401, 'Email hoặc mật khẩu không đúng.');
  const now = Math.floor(Date.now() / 1000),
    exp = now + 8 * 3600,
    sid = uid();
  const token = await sign(
    { iss: 'linhsumi-realty', sub: row.id, sid, ver: row.ver, iat: now, exp },
    secret(c),
    'HS256',
  );
  await db(c).run(
    sql`INSERT INTO sessions(id,staff_id,expires) VALUES(${sid},${row.id},${exp})`,
  );
  setCookie(c, cookieName, token, { ...cookieOpts(c), maxAge: exp - now });
  const { hash, active, ver, ...user } = row;
  return c.json({ user });
}
export async function logout(c: Context<App>) {
  await db(c).run(sql`DELETE FROM sessions WHERE id=${c.get('sessionId')}`);
  deleteCookie(c, cookieName, cookieOpts(c));
  return c.json({ ok: true });
}
