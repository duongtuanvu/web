import type { Context } from 'hono';
import { db } from './auth';
import { sql } from 'drizzle-orm';
import { ApiError, type App, invalid, missing, uid } from './model';
function signature(b: Uint8Array) {
  if (b.length < 16) return null;
  if (
    b[0] === 255 &&
    b[1] === 216 &&
    b[2] === 255 &&
    b.at(-2) === 255 &&
    b.at(-1) === 217
  )
    return ['image/jpeg', 'jpg'] as const;
  if (
    [137, 80, 78, 71, 13, 10, 26, 10].every((v, i) => b[i] === v) &&
    new TextDecoder().decode(b.slice(12, 16)) === 'IHDR'
  )
    return ['image/png', 'png'] as const;
  if (
    new TextDecoder().decode(b.slice(0, 4)) === 'RIFF' &&
    new TextDecoder().decode(b.slice(8, 12)) === 'WEBP'
  )
    return ['image/webp', 'webp'] as const;
  return null;
}
export async function upload(c: Context<App>) {
  if (!c.env.MEDIA) throw new ApiError(503, 'Kho ảnh chưa được cấu hình.');
  const form = await c.req.formData();
  const files = [...form.getAll('file'), ...form.getAll('files')];
  if (files.length < 1 || files.length > 8) invalid('Chọn từ 1 đến 8 ảnh.');
  const buffers = [];
  for (const f of files) {
    if (typeof f === 'string') return invalid('Tệp tải lên không hợp lệ.');
    if (!f.size || f.size > 5 * 1024 * 1024)
      invalid('Ảnh phải nhỏ hơn hoặc bằng 5 MB.');
    const bytes = new Uint8Array(await f.arrayBuffer());
    const type = signature(bytes);
    if (!type || type[0] !== f.type)
      return invalid('Chỉ nhận ảnh JPEG, PNG hoặc WebP đúng định dạng.');
    buffers.push({
      key: 'images/' + uid() + '.' + type[1],
      mime: type[0],
      bytes,
    });
  }
  const uploaded: string[] = [];
  try {
    for (const b of buffers) {
      await c.env.MEDIA.put(b.key, b.bytes, {
        httpMetadata: {
          contentType: b.mime,
          cacheControl: 'public,max-age=31536000,immutable',
        },
      });
      uploaded.push(b.key);
    }
    await c.env.DB.batch(
      buffers.map((b) =>
        c.env.DB.prepare(
          'INSERT INTO media(key,mime,bytes,staff_id) VALUES(?,?,?,?)',
        ).bind(b.key, b.mime, b.bytes.length, c.get('user').id),
      ),
    );
  } catch (e) {
    if (uploaded.length) await c.env.MEDIA.delete(uploaded);
    throw e;
  }
  return c.json({ urls: uploaded.map((k) => '/api/media/' + k) }, 201);
}
export async function media(c: Context<App>) {
  const path = c.req.path.slice('/api/media/'.length);
  if (!/^images\/[a-z0-9-]{36}\.(webp|png|jpg)$/.test(path)) return missing();
  const meta = await db(c).get<{ mime: string }>(
    sql`SELECT mime FROM media WHERE key=${path}`,
  );
  if (!meta) return missing();
  const obj = await c.env.MEDIA.get(path);
  if (!obj) return missing();
  return new Response(obj.body, {
    headers: {
      'Content-Type': meta.mime,
      'Content-Length': String(obj.size),
      'Cache-Control': 'public,max-age=31536000,immutable',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'",
      ETag: obj.httpEtag,
    },
  });
}
