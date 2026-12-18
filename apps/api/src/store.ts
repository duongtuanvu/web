import type { Context } from 'hono';
import { eq, sql, type SQL } from 'drizzle-orm';
import { settings as settingsTable } from './schema';
import { db } from './auth';
import {
  resources,
  type App,
  type Resource,
  type Doc,
  type User,
  models,
  fold,
  slugify,
  searchText,
  missing,
  uid,
  invalid,
  forbidden,
  ApiError,
  defaultSettings,
  settingsSchema,
} from './model';
export type Row = {
  id: string;
  slug: string;
  data: string;
  created_at: string;
  updated_at: string;
  hits?: number;
};
export function resource(v: string): Resource {
  if (!resources.includes(v as Resource)) return missing();
  return v as Resource;
}
const iden = (r: Resource) => sql.identifier(r);
const raw = (s: string) => sql.raw(s); // callers give literal schema names/paths only
export const unpack = (r: Row) => ({
  ...JSON.parse(r.data),
  id: r.id,
  slug: r.slug,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
  ...(typeof r.hits === 'number' ? { views: r.hits } : {}),
});
export const visible = (r: Resource) =>
  r === 'properties'
    ? raw("json_extract(data,'$.status') IN ('published','sold','rented')")
    : r === 'agents' || r === 'categories'
      ? raw('1')
      : raw("json_extract(data,'$.status')='published'");
export const scoped = (r: Resource, u?: User): SQL =>
  u?.role === 'agent' && (r === 'properties' || r === 'leads')
    ? sql`json_extract(data,'$.agentId')=${u.agentId || '__unassigned_agent__'}`
    : raw('1');
const fmt = (s: string) => s.trim().slice(0, 200);
const like = (s: string) => '%' + s.replace(/[\\%_]/g, '\\$&') + '%';
const j = (s: string) => raw("json_extract(data,'$." + s + "')");
export function paging(q: Record<string, string>) {
  const n = (v: string | undefined, d: number, max: number) =>
    v === undefined
      ? d
      : /^\d+$/.test(v) && +v >= 1 && +v <= max
        ? +v
        : invalid('Phân trang không hợp lệ.');
  return { page: n(q.page, 1, 100000), limit: n(q.limit, 24, 100) };
}
export async function list(c: Context<App>, r: Resource, admin = false) {
  const q = c.req.query(),
    { page, limit } = paging(q);
  const cond = [admin ? scoped(r, c.get('user')) : visible(r)];
  if (q.q) {
    for (const word of fold(fmt(q.q)).split(/\s+/).filter(Boolean).slice(0, 12))
      cond.push(
        sql`(search_text LIKE ${like(word)} ESCAPE char(92) OR slug LIKE ${like(word)} ESCAPE char(92))`,
      );
  }
  for (const k of [
    'type',
    'purpose',
    'city',
    'district',
    'direction',
    'furniture',
    'projectId',
    'agentId',
    'kind',
    'status',
    'category',
  ]) {
    if (q[k] && (admin || k !== 'status'))
      cond.push(sql`${j(k)}=${fmt(q[k])} COLLATE NOCASE`);
  }
  for (const [key, field, lower] of [
    ['minPrice', 'price', true],
    ['maxPrice', 'price', false],
    ['minArea', 'area', true],
    ['maxArea', 'area', false],
    ['bedrooms', 'bedrooms', true],
    ['bathrooms', 'bathrooms', true],
  ] as const) {
    if (q[key]) {
      const n = Number(q[key]);
      if (!Number.isFinite(n) || n < 0) invalid('Bộ lọc số không hợp lệ.');
      const excl = q[key + 'Exclusive'] === 'true';
      cond.push(
        sql`${j(field)} ${raw(lower ? (excl ? '>' : '>=') : excl ? '<' : '<=')} ${n}`,
      );
    }
  }
  if (q.featured === 'true')
    cond.push(raw("json_extract(data,'$.featured')=1"));
  for (const v of (q.amenities || '')
    .split(',')
    .map((x) => x.trim())
    .filter(Boolean)
    .slice(0, 15))
    cond.push(
      sql`EXISTS (SELECT 1 FROM json_each(data,'$.amenities') WHERE value=${v} COLLATE NOCASE)`,
    );
  const where = sql.join(cond, sql` AND `),
    table = iden(r);
  const orders: Record<string, SQL> = {
    'price-asc': sql`${j('price')} ASC`,
    'price-desc': sql`${j('price')} DESC`,
    'area-asc': sql`${j('area')} ASC`,
    'area-desc': sql`${j('area')} DESC`,
  };
  const order = Object.hasOwn(orders, q.sort)
    ? orders[q.sort]
    : raw('created_at DESC');
  const count = await db(c).get<{ n: number }>(
    sql`SELECT count(*) n FROM ${table} WHERE ${where}`,
  );
  const rows = await db(c).all<Row>(
    sql`SELECT * FROM ${table} WHERE ${where} ORDER BY ${order},id ASC LIMIT ${limit} OFFSET ${(page - 1) * limit}`,
  );
  return { items: rows.map(unpack), total: count?.n || 0, page, limit };
}
export async function byId(
  c: Context<App>,
  r: Resource,
  id: string,
  admin = true,
) {
  const row = await db(c).get<Row>(
    sql`SELECT * FROM ${iden(r)} WHERE id=${id} AND ${admin ? scoped(r, c.get('user')) : visible(r)}`,
  );
  return row ?? missing();
}
export async function detail(c: Context<App>, r: Resource, slug: string) {
  const row = await db(c).get<Row>(
    sql`SELECT * FROM ${iden(r)} WHERE slug=${slug} AND ${visible(r)}`,
  );
  if (!row) {
    const old = await db(c).get<{ slug: string }>(
      sql`SELECT d.slug FROM redirects x JOIN ${iden(r)} d ON d.id=x.entity_id WHERE x.resource=${r} AND x.slug=${slug} AND ${visible(r)}`,
    );
    return old ? c.redirect('/api/' + r + '/' + old.slug, 308) : missing();
  }
  if (r === 'properties') {
    const day = new Date().toISOString().slice(0, 10);
    await db(c).run(
      sql`INSERT INTO visits(day,property_id,hits) VALUES(${day},${row.id},1) ON CONFLICT(day,property_id) DO UPDATE SET hits=hits+1`,
    );
    const count = await db(c).get<{ n: number }>(
      sql`SELECT sum(hits) n FROM visits WHERE property_id=${row.id}`,
    );
    row.hits = (count?.n || 0) + Number(JSON.parse(row.data).views || 0);
  }
  return c.json(unpack(row));
}
export async function settings(c: Context<App>) {
  const row = await db(c)
    .select({ data: settingsTable.data })
    .from(settingsTable)
    .where(eq(settingsTable.id, 'site'))
    .get();
  const data: Doc = { ...defaultSettings, ...(row?.data as Doc | undefined) };
  data.demoMode = c.env.REALTY_DEMO !== 'false';
  if (data.demoMode) data.indexEnabled = false;
  return data;
}
export async function patchSettings(c: Context<App>) {
  if (c.get('user').role !== 'admin') forbidden();
  const valid = settingsSchema.parse({
    ...(await settings(c)),
    ...(await c.req.json()),
  });
  if (c.env.REALTY_DEMO !== 'false') valid.indexEnabled = false;
  await db(c).run(
    sql`INSERT INTO settings(id,data) VALUES('site',${JSON.stringify(valid)}) ON CONFLICT(id) DO UPDATE SET data=excluded.data`,
  );
  return c.json({ ...valid, demoMode: c.env.REALTY_DEMO !== 'false' });
}
export async function assertRefs(c: Context<App>, d: Doc, publicOnly = false) {
  for (const [key, t] of [
    ['agentId', 'agents'],
    ['projectId', 'projects'],
    ['propertyId', 'properties'],
  ] as const) {
    if (d[key]) {
      const found = await db(c).get(
        sql`SELECT id FROM ${iden(t)} WHERE id=${d[key]} AND ${publicOnly ? visible(t) : raw('1')}`,
      );
      if (!found) invalid('Liên kết không tồn tại: ' + key);
    }
  }
}
export function prepared(r: Resource, d: Doc, old?: Row) {
  const validated: Doc = models[r].parse(d);
  if (r === 'leads') {
    if (validated.kind === 'viewing' && !validated.viewingAt)
      invalid('Vui lòng chọn thời gian xem nhà.');
    validated.notes = old ? JSON.parse(old.data).notes || [] : [];
  }
  const name =
    validated.slug || slugify(validated.title || validated.name || 'tin');
  const id = old?.id || uid();
  const slug =
    r === 'leads'
      ? id
      : validated.slug || old?.slug || name + '-' + id.slice(0, 6);
  delete validated.slug;
  if (r === 'properties')
    validated.views = old ? Number(JSON.parse(old.data).views || 0) : 0;
  return {
    id,
    slug,
    data: JSON.stringify(validated),
    search: searchText({ ...validated, slug }),
    entity: validated,
  };
}
export async function writeDoc(
  c: Context<App>,
  r: Resource,
  input: Doc,
  old?: Row,
  publicOnly = false,
) {
  const data = { ...(old ? unpack(old) : {}), ...input };
  const user = publicOnly ? null : c.get('user');
  if (user?.role === 'agent' && (r === 'leads' || r === 'properties')) {
    if (input.agentId && input.agentId !== user.agentId) forbidden();
    data.agentId = user.agentId;
  }
  if (publicOnly) {
    data.agentId = null;
    data.status = 'new';
    if (data.propertyId) {
      const pr = await byId(c, 'properties', data.propertyId, false);
      data.agentId = JSON.parse(pr.data).agentId || null;
    }
  }
  const item = prepared(r, data, old);
  await assertRefs(c, item.entity, publicOnly);
  if (r === 'articles') {
    const cat = await db(c).get(
      sql`SELECT id FROM categories WHERE json_extract(data,'$.name')=${item.entity.category} COLLATE NOCASE`,
    );
    if (!cat) invalid('Danh mục bài viết chưa có. Hãy tạo danh mục trước.');
  }
  if (item.slug !== old?.slug) {
    const conflict = await db(c).get(
      sql`SELECT id FROM ${iden(r)} WHERE slug=${item.slug} UNION ALL SELECT entity_id FROM redirects WHERE resource=${r} AND slug=${item.slug} AND entity_id!=${item.id} LIMIT 1`,
    );
    if (conflict) throw new ApiError(409, 'Đường dẫn này đã được sử dụng.');
  }
  const now = new Date().toISOString();
  if (!old)
    await db(c).run(
      sql`INSERT INTO ${iden(r)}(id,slug,data,search_text,created_at,updated_at) VALUES(${item.id},${item.slug},${item.data},${item.search},${now},${now})`,
    );
  else {
    const changes = [
      c.env.DB.prepare(
        'UPDATE ' +
          r +
          ' SET slug=?,data=?,search_text=?,updated_at=? WHERE id=? AND data=? AND slug=?',
      ).bind(
        item.slug,
        item.data,
        item.search,
        now,
        old.id,
        old.data,
        old.slug,
      ),
    ];
    if (item.slug !== old.slug)
      changes.push(
        c.env.DB.prepare(
          'INSERT OR IGNORE INTO redirects(resource,slug,entity_id) SELECT ?,?,? WHERE EXISTS(SELECT 1 FROM ' +
            r +
            ' WHERE id=? AND slug=?)',
        ).bind(r, old.slug, old.id, old.id, item.slug),
      );
    if (r === 'categories' && JSON.parse(old.data).name !== item.entity.name) {
      const before = JSON.parse(old.data).name;
      changes.push(
        c.env.DB.prepare(
          "UPDATE articles SET data=json_set(data,'$.category',?),search_text=replace(search_text,?,?),updated_at=? WHERE json_extract(data,'$.category')=? COLLATE NOCASE AND EXISTS(SELECT 1 FROM categories WHERE id=? AND json_extract(data,'$.name')=?)",
        ).bind(
          item.entity.name,
          fold(before),
          fold(item.entity.name),
          now,
          before,
          old.id,
          item.entity.name,
        ),
      );
    }
    const [out] = await c.env.DB.batch(changes);
    if (out.meta.changes !== 1)
      throw new ApiError(
        409,
        'Dữ liệu đã thay đổi. Hãy tải lại trước khi lưu.',
      );
  }
  return {
    ...item.entity,
    id: item.id,
    slug: item.slug,
    createdAt: old?.created_at || now,
    updatedAt: now,
  };
}
export async function remove(c: Context<App>, r: Resource, id: string) {
  const current = await byId(c, r, id);
  if (
    r === 'categories' &&
    (await db(c).get(
      sql`SELECT id FROM articles WHERE json_extract(data,'$.category')=${JSON.parse(current.data).name} COLLATE NOCASE LIMIT 1`,
    ))
  )
    throw new ApiError(
      409,
      'Danh mục còn được dùng cho bài viết. Hãy chuyển các bài sang danh mục khác trước.',
    );
  if (['properties', 'projects', 'agents'].includes(r)) {
    const key =
      r === 'properties'
        ? 'propertyId'
        : r === 'projects'
          ? 'projectId'
          : 'agentId';
    const refs = await db(c).get(
      sql`SELECT id FROM leads WHERE ${j(key)}=${id} UNION ALL SELECT id FROM properties WHERE ${j(key)}=${id} LIMIT 1`,
    );
    const staff =
      r === 'agents' &&
      (await db(c).get(sql`SELECT id FROM staff WHERE agent_id=${id} LIMIT 1`));
    if (refs || staff)
      throw new ApiError(
        409,
        'Dữ liệu đang được sử dụng; hãy gỡ liên kết trước.',
      );
  }
  await c.env.DB.batch([
    c.env.DB.prepare('DELETE FROM ' + r + ' WHERE id=?').bind(id),
    c.env.DB.prepare(
      'DELETE FROM redirects WHERE resource=? AND entity_id=?',
    ).bind(r, id),
    ...(r === 'properties'
      ? [c.env.DB.prepare('DELETE FROM visits WHERE property_id=?').bind(id)]
      : []),
  ]);
  return c.json({ ok: true });
}
