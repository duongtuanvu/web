import type { Context } from 'hono';
import { sql } from 'drizzle-orm';
import { db } from './auth';
import { type App, type Doc, invalid, forbidden, ApiError } from './model';
import { prepared, unpack, type Row } from './store';
const cols = [
  'slug',
  'title',
  'purpose',
  'type',
  'price',
  'area',
  'bedrooms',
  'bathrooms',
  'city',
  'district',
  'address',
  'direction',
  'furniture',
  'legal',
  'description',
  'agentId',
  'projectId',
  'lat',
  'lng',
  'amenities',
  'images',
  'coverImage',
  'floorPlan',
  'videoUrl',
  'panoramaUrl',
  'status',
  'featured',
  'seoTitle',
  'seoDescription',
];
const numCols = new Set([
  'price',
  'area',
  'bedrooms',
  'bathrooms',
  'lat',
  'lng',
]);
function guard(c: Context<App>) {
  if (!['admin', 'manager'].includes(c.get('user').role)) forbidden();
}
function quote(value: unknown) {
  let s = Array.isArray(value) ? JSON.stringify(value) : String(value ?? '');
  if (typeof value === 'string' && /^[\s\u0000-\u001f]*[=+@\-]/.test(s))
    s = "'" + s;
  return '"' + s.replace(/"/g, '""') + '"';
}
export async function exportCsv(c: Context<App>) {
  guard(c);
  const rows = await db(c).all<Row>(
    sql`SELECT * FROM properties ORDER BY created_at DESC,id LIMIT 5001`,
  );
  if (rows.length > 5000)
    throw new ApiError(413, 'Mỗi lần chỉ xuất tối đa 5.000 tin.');
  const csv =
    '\ufeff' +
    [
      cols.join(','),
      ...rows.map((r) => {
        const d = unpack(r);
        return cols.map((k) => quote(d[k])).join(',');
      }),
    ].join('\r\n');
  return new Response(csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="bat-dong-san.csv"',
      'Cache-Control': 'no-store',
    },
  });
}
export function decodeCsv(s: string) {
  s = s.replace(/^\ufeff/, '');
  const rows: string[][] = [];
  let row: string[] = [],
    x = '',
    quoted = false,
    closed = false;
  for (let i = 0; i < s.length; i++) {
    const a = s[i];
    if (quoted) {
      if (a === '"') {
        if (s[i + 1] === '"') {
          x += '"';
          i++;
        } else {
          quoted = false;
          closed = true;
        }
      } else x += a;
      continue;
    }
    if (a === ',' || a === '\n' || a === '\r') {
      row.push(x);
      x = '';
      closed = false;
      if (a !== ',') {
        if (a === '\r' && s[i + 1] === '\n') i++;
        if (row.some(Boolean)) rows.push(row);
        row = [];
      }
      continue;
    }
    if (closed || (a === '"' && x !== '')) invalid('Cú pháp CSV không hợp lệ.');
    if (a === '"') quoted = true;
    else x += a;
    if (x.length > 60000 || row.length > 64 || rows.length > 250)
      invalid('CSV quá lớn (tối đa 250 dòng).');
  }
  if (quoted) invalid('CSV chưa đóng dấu ngoặc kép.');
  row.push(x);
  if (row.some(Boolean)) rows.push(row);
  return rows;
}
export async function importCsv(c: Context<App>) {
  guard(c);
  if (!(c.req.header('Content-Type') || '').startsWith('text/csv'))
    throw new ApiError(415, 'Cần gửi file text/csv.');
  const txt = await c.req.text();
  if (txt.length > 1_000_000)
    throw new ApiError(413, 'CSV vượt giới hạn 1 MB.');
  const [headers, ...rows] = decodeCsv(txt);
  if (!headers || rows.length < 1 || rows.length > 250)
    invalid('CSV phải có tiêu đề và 1–250 dòng.');
  if (
    new Set(headers).size !== headers.length ||
    headers.some((h) => !cols.includes(h)) ||
    !['title', 'type', 'purpose', 'price', 'area'].every((h) =>
      headers.includes(h),
    )
  )
    invalid('Cột CSV không hợp lệ. Cần title,type,purpose,price,area.');
  const seen = new Set<string>(),
    items = [];
  for (const [n, cells] of rows.entries()) {
    try {
      if (cells.length !== headers.length) invalid('Số cột không khớp.');
      const d: Doc = {};
      headers.forEach((key, i) => {
        const v = cells[i].trim();
        if (!v) return;
        if (numCols.has(key)) d[key] = Number(v);
        else if (key === 'featured') {
          if (!['true', 'false', '1', '0'].includes(v))
            invalid('featured không hợp lệ.');
          d[key] = v === 'true' || v === '1';
        } else if (key === 'images' || key === 'amenities')
          d[key] = JSON.parse(v);
        else d[key] = v;
      });
      const item = prepared('properties', d);
      if (seen.has(item.slug)) invalid('Đường dẫn trùng trong file.');
      seen.add(item.slug);
      items.push(item);
    } catch {
      throw new ApiError(
        400,
        'Dòng CSV ' + (n + 2) + ' không hợp lệ. Chưa nhập dữ liệu.',
      );
    }
  }
  // Use set operations, not one reference lookup/binding per row: the import works within Free-tier limits.
  for (const [field, table] of [
    ['agentId', 'agents'],
    ['projectId', 'projects'],
  ] as const) {
    const ids = [
      ...new Set(items.map((it) => it.entity[field]).filter(Boolean)),
    ];
    if (!ids.length) continue;
    const missing = await db(c).get(
      sql`SELECT value FROM json_each(${JSON.stringify(ids)}) WHERE value NOT IN (SELECT id FROM ${sql.identifier(table)}) LIMIT 1`,
    );
    if (missing) invalid('CSV có liên kết không tồn tại: ' + field);
  }
  const slugs = JSON.stringify(items.map((it) => it.slug));
  const alias = await db(c).get(
    sql`SELECT 1 FROM redirects WHERE resource='properties' AND slug IN (SELECT value FROM json_each(${slugs})) LIMIT 1`,
  );
  if (alias) throw new ApiError(409, 'Đường dẫn trùng với tin đã đổi tên.');
  // A single SQLite write commits or rolls back all rows, including slug uniqueness checks.
  const rowsJson = JSON.stringify(
    items.map(({ id, slug, data, search }) => ({ id, slug, data, search })),
  );
  await db(c).run(
    sql`INSERT INTO properties(id,slug,data,search_text) SELECT json_extract(value,'$.id'),json_extract(value,'$.slug'),json_extract(value,'$.data'),json_extract(value,'$.search') FROM json_each(${rowsJson})`,
  );
  return c.json({ ok: true, imported: items.length }, 201);
}
