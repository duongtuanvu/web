import type { Context } from 'hono';
import { sql } from 'drizzle-orm';
import { z } from 'zod';
import { db, hashPassword } from './auth';
import {
  type App,
  type Doc,
  uid,
  invalid,
  missing,
  forbidden,
  ApiError,
  staffCreate,
  staffUpdate,
} from './model';
import { byId, paging, scoped } from './store';
const staffCols = sql.raw(
  'id,name,email,role,agent_id AS agentId,active,created_at AS createdAt',
);
const roleGuard = (c: Context<App>) => {
  if (c.get('user').role !== 'admin') forbidden();
};
export async function staffGet(c: Context<App>, id: string) {
  roleGuard(c);
  const data = await db(c).get<Doc>(
    sql`SELECT ${staffCols} FROM staff WHERE id=${id}`,
  );
  return data ? { ...data, active: !!data.active } : missing();
}
export async function staffList(c: Context<App>) {
  roleGuard(c);
  const q = c.req.query(),
    { page, limit } = paging(q);
  const key = '%' + (q.q || '').replace(/[\\%_]/g, '\\$&') + '%';
  const where = sql`(name LIKE ${key} ESCAPE char(92) OR email LIKE ${key} ESCAPE char(92))`;
  const n = await db(c).get<{ n: number }>(
    sql`SELECT count(*) n FROM staff WHERE ${where}`,
  );
  const rows = await db(c).all<Doc>(
    sql`SELECT ${staffCols} FROM staff WHERE ${where} ORDER BY name,id LIMIT ${limit} OFFSET ${(page - 1) * limit}`,
  );
  return c.json({
    items: rows.map((v) => ({ ...v, active: !!v.active })),
    total: n?.n || 0,
    page,
    limit,
  });
}
export async function saveStaff(c: Context<App>, id?: string) {
  roleGuard(c);
  const body = await c.req.json();
  const old = id ? await staffGet(c, id) : null;
  const input: Doc = old
    ? { ...old, ...staffUpdate.parse(body) }
    : staffCreate.parse(body);
  if (input.role === 'agent' && !input.agentId)
    invalid('Nhân viên môi giới phải liên kết hồ sơ môi giới.');
  if (
    input.agentId &&
    !(await db(c).get(sql`SELECT id FROM agents WHERE id=${input.agentId}`))
  )
    invalid('Hồ sơ môi giới không tồn tại.');
  if (id === c.get('user').id && (input.role !== 'admin' || !input.active))
    invalid('Không thể tự khóa quyền quản trị của bạn.');
  const staffId = id || uid();
  const hash = input.password ? await hashPassword(input.password) : null;
  if (id) {
    await db(c).run(
      sql`UPDATE staff SET email=${input.email},name=${input.name},role=${input.role},agent_id=${input.agentId || null},active=${+input.active},password_hash=COALESCE(${hash},password_hash),session_version=session_version+1 WHERE id=${id}`,
    );
  } else {
    await db(c).run(
      sql`INSERT INTO staff(id,name,email,role,agent_id,password_hash,active) VALUES(${staffId},${input.name},${input.email},${input.role},${input.agentId || null},${hash},${+input.active})`,
    );
  }
  return c.json(await staffGet(c, staffId), id ? 200 : 201);
}
export async function deleteStaff(c: Context<App>, id: string) {
  roleGuard(c);
  if (id === c.get('user').id) invalid('Không thể xóa chính bạn.');
  await staffGet(c, id);
  await db(c).run(sql`DELETE FROM staff WHERE id=${id}`);
  return c.json({ ok: true });
}
export async function notes(c: Context<App>, id: string) {
  const u = c.get('user');
  if (u.role === 'editor') forbidden();
  await byId(c, 'leads', id);
  const input = z
    .object({ text: z.string().trim().min(1).max(3000) })
    .parse(await c.req.json());
  const now = new Date().toISOString(),
    note = { text: input.text, at: now, by: u.name };
  const lead = await db(c).get<{ data: string }>(
    sql`UPDATE leads SET data=json_set(data,'$.notes',json_insert(COALESCE(json_extract(data,'$.notes'),'[]'),'$[#]',json(${JSON.stringify(note)}))), updated_at=${now} WHERE id=${id} AND ${scoped('leads', u)} RETURNING data`,
  );
  if (!lead) missing();
  return c.json({ ok: true, note, notes: JSON.parse(lead!.data).notes }, 201);
}
export async function stats(c: Context<App>) {
  const u = c.get('user'),
    leadFilter = u.role === 'editor' ? sql`0` : scoped('leads', u),
    propFilter = scoped('properties', u);
  const counts = await db(c).get<Doc>(
    sql`SELECT (SELECT count(*) FROM properties WHERE ${propFilter}) AS properties,(SELECT count(*) FROM projects) AS projects,(SELECT count(*) FROM leads WHERE ${leadFilter}) AS leads,(SELECT count(*) FROM leads WHERE ${leadFilter} AND json_extract(data,'$.kind')='consultation') AS consultations,(SELECT count(*) FROM leads WHERE ${leadFilter} AND (json_extract(data,'$.kind')='viewing' OR json_extract(data,'$.viewingAt') IS NOT NULL)) AS viewings,(SELECT COALESCE(SUM(COALESCE(json_extract(data,'$.views'),0)+(SELECT COALESCE(sum(hits),0) FROM visits WHERE property_id=properties.id)),0) FROM properties WHERE ${propFilter}) AS views`,
  );
  const by = await db(c).all<{ status: string; n: number }>(
    sql`SELECT json_extract(data,'$.status') status,count(*) n FROM leads WHERE ${leadFilter} GROUP BY 1`,
  );
  const days = await db(c).all<{ date: string; views: number; leads: number }>(
    sql`WITH RECURSIVE days(d) AS (SELECT date('now','-13 days') UNION ALL SELECT date(d,'+1 day') FROM days WHERE d<date('now')) SELECT d AS date,(SELECT COALESCE(sum(hits),0) FROM visits JOIN properties ON properties.id=visits.property_id WHERE visits.day=d AND ${propFilter}) views,(SELECT count(*) FROM leads WHERE substr(created_at,1,10)=d AND ${leadFilter}) leads FROM days ORDER BY d`,
  );
  const top = await db(c).all<Doc>(
    sql`SELECT id,json_extract(data,'$.title') title,COALESCE(json_extract(data,'$.views'),0)+(SELECT COALESCE(sum(hits),0) FROM visits WHERE property_id=properties.id) AS views FROM properties WHERE ${propFilter} ORDER BY views DESC,id LIMIT 5`,
  );
  return c.json({
    ...counts,
    byStatus: Object.fromEntries(by.map((b) => [b.status, b.n])),
    daily: days,
    topProperties: top,
  });
}
