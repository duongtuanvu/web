import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { z } from 'zod';
import {
  type App,
  type Resource,
  ApiError,
  allowed,
  forbidden,
  leadInput,
  missing,
} from './model';
import { authenticate, requireOrigin, login, logout, rateLimit } from './auth';
import {
  list,
  resource,
  byId,
  unpack,
  detail,
  paging,
  settings,
  patchSettings,
  writeDoc,
  remove,
} from './store';
import {
  staffGet,
  staffList,
  saveStaff,
  deleteStaff,
  notes,
  stats,
} from './admin';
import { upload, media } from './assets';
import { exportCsv, importCsv } from './csv';
const app = new Hono<App>();
app.use('*', async (c, next) => {
  c.header('X-Content-Type-Options', 'nosniff');
  c.header('Referrer-Policy', 'same-origin');
  if (c.req.path.startsWith('/api/admin'))
    c.header('Cache-Control', 'no-store');
  else if (c.req.method === 'GET')
    c.header('Cache-Control', 'public,max-age=0,must-revalidate');
  if (!['GET', 'HEAD', 'OPTIONS'].includes(c.req.method)) {
    requireOrigin(c);
    const type = c.req.header('Content-Type') || '';
    if (
      !c.req.path.endsWith('/uploads') &&
      !c.req.path.endsWith('/import.csv') &&
      !c.req.path.endsWith('/logout') &&
      !c.req.path.endsWith('/duplicate') &&
      c.req.method !== 'DELETE' &&
      !type.toLowerCase().startsWith('application/json')
    )
      throw new ApiError(415, 'Cần gửi dữ liệu JSON.');
  }
  await next();
});
app.use('*', async (c, next) =>
  bodyLimit({
    maxSize: c.req.path.endsWith('/uploads')
      ? 12 * 1024 * 1024
      : c.req.path.endsWith('/import.csv')
        ? 1_000_000
        : 160_000,
    onError: (ctx) =>
      ctx.json({ error: 'Dữ liệu vượt giới hạn dung lượng.' }, 413),
  })(c, next),
);
app.get('/api/health', (c) => c.json({ ok: true }));
app.get('/api/settings', async (c) => c.json(await settings(c)));
app.get('/api/media/*', media);
app.post('/api/leads', async (c) => {
  if ((await settings(c)).modules?.contact === false) forbidden();
  await rateLimit(c, 'intake', 15, 600);
  const d = leadInput.parse(await c.req.json());
  const persisted = await writeDoc(c, 'leads', d, undefined, true);
  return c.json({ ok: true, id: persisted.id }, 201);
});
app.post('/api/admin/login', login);
app.get('/api/admin/session', async (c) => {
  try {
    await authenticate(c);
    return c.json({ user: c.get('user') });
  } catch (e) {
    if (e instanceof ApiError && e.status === 401)
      return c.json({ user: null });
    throw e;
  }
});
app.use('/api/admin/*', async (c, next) => {
  await authenticate(c);
  await next();
});
app.get('/api/admin/me', (c) => c.json({ user: c.get('user') }));
app.post('/api/admin/logout', logout);
app.get('/api/admin/stats', stats);
app.get('/api/admin/settings', async (c) => {
  if (c.get('user').role !== 'admin') forbidden();
  return c.json(await settings(c));
});
app.patch('/api/admin/settings', patchSettings);
app.get('/api/admin/staff', staffList);
app.get('/api/admin/staff/:id', async (c) =>
  c.json(await staffGet(c, c.req.param('id'))),
);
app.post('/api/admin/staff', (c) => saveStaff(c));
app.patch('/api/admin/staff/:id', (c) => saveStaff(c, c.req.param('id')));
app.delete('/api/admin/staff/:id', (c) => deleteStaff(c, c.req.param('id')));
app.post('/api/admin/leads/:id/notes', (c) => notes(c, c.req.param('id')));
app.post('/api/admin/uploads', upload);
app.get('/api/admin/properties/export.csv', exportCsv);
app.post('/api/admin/properties/import.csv', importCsv);
app.post('/api/admin/properties/:id/duplicate', async (c) => {
  const u = c.get('user');
  if (!allowed('properties', 'write', u)) forbidden();
  const src = unpack(await byId(c, 'properties', c.req.param('id')));
  return c.json(
    await writeDoc(c, 'properties', {
      ...src,
      slug: undefined,
      title: (src.title as string).slice(0, 230) + ' (bản sao)',
      featured: false,
      status: 'draft',
    }),
    201,
  );
});
app.get('/api/admin/:resource', async (c) => {
  const r = resource(c.req.param('resource'));
  if (!allowed(r, 'read', c.get('user'))) forbidden();
  return c.json(await list(c, r, true));
});
app.get('/api/admin/:resource/:id', async (c) => {
  const r = resource(c.req.param('resource'));
  if (!allowed(r, 'read', c.get('user'))) forbidden();
  return c.json(unpack(await byId(c, r, c.req.param('id'))));
});
app.post('/api/admin/:resource', async (c) => {
  const r = resource(c.req.param('resource'));
  if (!allowed(r, 'write', c.get('user'))) forbidden();
  return c.json(await writeDoc(c, r, await c.req.json()), 201);
});
app.patch('/api/admin/:resource/:id', async (c) => {
  const r = resource(c.req.param('resource'));
  if (!allowed(r, 'write', c.get('user'))) forbidden();
  const old = await byId(c, r, c.req.param('id'));
  return c.json(await writeDoc(c, r, await c.req.json(), old));
});
app.delete('/api/admin/:resource/:id', async (c) => {
  const r = resource(c.req.param('resource'));
  if (!allowed(r, 'delete', c.get('user'))) forbidden();
  return remove(c, r, c.req.param('id'));
});
function pub(v: string): Resource {
  const r = resource(v);
  if (r === 'leads') return missing();
  return r;
}
app.get('/api/:resource', async (c) => {
  const r = pub(c.req.param('resource'));
  if ((await settings(c)).modules?.[r] === false)
    return c.json({ items: [], total: 0, ...paging(c.req.query()) });
  return c.json(await list(c, r));
});
app.get('/api/:resource/:slug', async (c) => {
  const r = pub(c.req.param('resource'));
  if ((await settings(c)).modules?.[r] === false) return missing();
  return detail(c, r, c.req.param('slug'));
});
app.notFound((c) => c.json({ error: 'Không tìm thấy đường dẫn.' }, 404));
app.onError((e, c) => {
  if (e instanceof ApiError)
    return c.json({ error: e.message }, e.status as 400);
  if (e instanceof z.ZodError)
    return c.json(
      {
        error:
          'Vui lòng kiểm tra: ' +
          e.issues
            .slice(0, 4)
            .map((i) => i.path.join('.') || 'dữ liệu')
            .join(', '),
      },
      400,
    );
  if (e instanceof SyntaxError)
    return c.json({ error: 'Dữ liệu JSON không hợp lệ.' }, 400);
  let msg = String(e.message) + ' ' + String(e.cause);
  if (/unique constraint|constraint failed/i.test(msg))
    return c.json({ error: 'Dữ liệu trùng hoặc đang được sử dụng.' }, 409);
  console.error('Realty API error', {
    route: c.req.path.split('/').slice(0, 4).join('/'),
    name: e.name,
  });
  return c.json({ error: 'Không thể xử lý yêu cầu. Vui lòng thử lại.' }, 500);
});
export default app;
