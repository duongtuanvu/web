/* End-to-end, real Worker/Miniflare D1+R2; isolated, never reads or writes production. */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { setTimeout as wait } from 'node:timers/promises';
import { createServer } from 'node:net';
const app = resolve(dirname(fileURLToPath(import.meta.url)), '..'),
  temp = mkdtempSync(join(tmpdir(), 'realty-test-')),
  wrangler = join(
    dirname(createRequire(import.meta.url).resolve('wrangler/package.json')),
    'bin/wrangler.js',
  );
let child,
  base,
  cookie,
  credentials,
  stderr = '',
  fixtures = {};
const origin = 'http://localhost:3000';
async function api(path, opt = {}) {
  const h = new Headers(opt.headers || {});
  if (opt.method && opt.method !== 'GET') {
    if (opt.origin !== false) h.set('Origin', opt.origin || origin);
    if (opt.body && !(opt.body instanceof FormData) && !h.has('Content-Type'))
      h.set('Content-Type', 'application/json');
  }
  if (opt.cookie !== undefined && opt.cookie) h.set('Cookie', opt.cookie);
  const body =
    opt.body === undefined
      ? undefined
      : h.get('content-type') === 'application/json'
        ? JSON.stringify(opt.body)
        : opt.body;
  return fetch(base + '/api' + path, {
    method: opt.method || 'GET',
    headers: h,
    body,
    redirect: 'manual',
  });
}
async function expect(res, code) {
  const raw = await res.text();
  assert.equal(res.status, code, raw);
  return raw ? JSON.parse(raw) : null;
}
before(async () => {
  const env = {
    ...process.env,
    XDG_CONFIG_HOME: join(temp, 'xdg-config'),
    XDG_STATE_HOME: join(temp, 'xdg-state'),
    XDG_CACHE_HOME: join(temp, 'xdg-cache'),
    REALTY_TEST_PERSIST: temp,
    WRANGLER_SEND_METRICS: 'false',
    CI: '1',
  };
  const p = spawnSync(process.execPath, ['scripts/setup-local.mjs'], {
    cwd: app,
    env,
    encoding: 'utf8',
    timeout: 180000,
  });
  assert.equal(p.status, 0, p.stdout + p.stderr);
  credentials = JSON.parse(
    readFileSync(join(temp, '.local-admin.json'), 'utf8'),
  );
  const getPort = async () => {
    const srv = createServer();
    await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
    const p = srv.address().port;
    await new Promise((ok) => srv.close(ok));
    return p;
  };
  const port = await getPort();
  let inspect = await getPort();
  while (inspect === port) inspect = await getPort();
  base = 'http://127.0.0.1:' + port;
  child = spawn(
    process.execPath,
    [
      wrangler,
      'dev',
      '--local',
      '--ip',
      '127.0.0.1',
      '--port',
      String(port),
      '--inspector-port',
      String(inspect),
      '--persist-to',
      temp,
      '--var',
      'JWT_SECRET:' + randomBytes(32).toString('hex'),
      '--var',
      'PUBLIC_ORIGIN:' + origin,
      '--var',
      'REALTY_DEMO:true',
    ],
    { cwd: app, env, stdio: ['ignore', 'pipe', 'pipe'] },
  );
  child.stdout.on('data', (x) => (stderr += x));
  child.stderr.on('data', (x) => (stderr += x));
  for (let n = 0; n < 150; n++) {
    try {
      const r = await api('/health');
      if (r.ok) return;
    } catch {}
    if (child.exitCode !== null) break;
    await wait(200);
  }
  throw new Error(
    'Worker unavailable: ' + stderr.replace(/JWT_SECRET[^\n]*/g, '(redacted)'),
  );
});
after(async () => {
  if (child && child.exitCode === null) {
    child.kill('SIGTERM');
    await Promise.race([
      new Promise((ok) => child.once('exit', ok)),
      wait(2500),
    ]);
  }
  rmSync(temp, { recursive: true, force: true });
});
test('Public seeded listings, unicode filters, genuine data and detail/404', async () => {
  const all = await expect(await api('/properties?limit=100'), 200);
  assert.ok(all.total >= 50);
  assert.ok(all.items.length >= 50);
  for (const [r, n] of [
    ['projects', 6],
    ['articles', 15],
    ['agents', 5],
  ]) {
    const v = await expect(await api('/' + r), 200);
    assert.ok(v.total >= n);
    assert.equal(
      (await expect(await api('/' + r + '/' + v.items[0].slug), 200)).id,
      v.items[0].id,
    );
  }
  fixtures.base = all.items[0];
  const one = fixtures.base;
  const found = await expect(
    await api(
      '/properties?purpose=' +
        one.purpose +
        '&maxPrice=' +
        one.price +
        '&limit=100',
    ),
    200,
  );
  assert.ok(found.items.some((i) => i.id === one.id));
  const strict = await expect(
    await api('/properties?maxPrice=' + one.price + '&maxPriceExclusive=true'),
    200,
  );
  assert.ok(strict.items.every((i) => i.price < one.price));
  await expect(
    await api('/properties?q=' + encodeURIComponent(one.title.split(' ')[0])),
    200,
  );
  assert.equal(
    (await expect(await api('/properties/' + one.slug), 200)).id,
    one.id,
  );
  await expect(await api('/properties/nonexistent-local-fixture'), 404);
  assert.equal((await expect(await api('/settings'), 200)).indexEnabled, false);
});
test('Login, session and CSRF enforce actual backend checks', async () => {
  await expect(await api('/admin/properties'), 401);
  await expect(
    await api('/admin/login', {
      method: 'POST',
      body: credentials,
      origin: false,
    }),
    403,
  );
  const r = await api('/admin/login', { method: 'POST', body: credentials });
  await expect(r, 200);
  const header = r.headers.get('set-cookie');
  assert.match(header, /HttpOnly/i);
  assert.match(header, /SameSite=Strict/i);
  cookie = header.split(';')[0];
  const me = await expect(await api('/admin/me', { cookie }), 200);
  assert.equal(me.user.email, credentials.email);
  assert.equal(me.user.role, 'admin');
  await expect(
    await api('/admin/settings', {
      method: 'PATCH',
      cookie,
      origin: 'https://unrelated.invalid',
      body: { theme: 'project' },
    }),
    403,
  );
});
test('Catalog CRUD/slug redirect/duplicate survive re-fetch; draft remains nonpublic', async () => {
  const r = await expect(
    await api('/admin/properties', {
      method: 'POST',
      cookie,
      body: {
        title: 'Nhà thử nghiệp vụ',
        slug: 'nha-test',
        purpose: 'sale',
        type: 'house',
        price: 1500000000,
        area: 71,
        status: 'published',
      },
    }),
    201,
  );
  fixtures.property = r;
  assert.equal(
    (await expect(await api('/properties/nha-test'), 200)).slug,
    'nha-test',
  );
  const upd = await expect(
    await api('/admin/properties/' + r.id, {
      method: 'PATCH',
      cookie,
      body: { slug: 'nha-test-2', bedrooms: 2 },
    }),
    200,
  );
  assert.equal(upd.bedrooms, 2);
  const redir = await api('/properties/nha-test');
  assert.equal(redir.status, 308);
  assert.equal(redir.headers.get('location'), '/api/properties/nha-test-2');
  const dup = await expect(
    await api('/admin/properties/' + r.id + '/duplicate', {
      method: 'POST',
      cookie,
    }),
    201,
  );
  assert.notEqual(dup.id, r.id);
  assert.equal(dup.status, 'draft');
  await expect(await api('/properties/' + dup.slug), 404);
  await expect(
    await api('/admin/properties/' + dup.id, { method: 'DELETE', cookie }),
    200,
  );
});
test('Public viewing request, CRM stage, note and analytics persisted', async () => {
  const lead = await expect(
    await api('/leads', {
      method: 'POST',
      body: {
        name: 'Khách thử',
        phone: '0900000000',
        kind: 'viewing',
        viewingAt: '2030-01-01T09:00:00Z',
        propertyId: fixtures.property.id,
      },
    }),
    201,
  );
  fixtures.lead = lead;
  await expect(
    await api('/admin/leads/' + lead.id, {
      method: 'PATCH',
      cookie,
      body: { status: 'scheduled' },
    }),
    200,
  );
  await expect(
    await api('/admin/leads/' + lead.id + '/notes', {
      method: 'POST',
      cookie,
      body: { text: 'Đã xác nhận giờ xem.' },
    }),
    201,
  );
  const info = await expect(
    await api('/admin/leads/' + lead.id, { cookie }),
    200,
  );
  assert.equal(info.status, 'scheduled');
  assert.equal(info.notes.at(-1).text, 'Đã xác nhận giờ xem.');
  const stats = await expect(await api('/admin/stats', { cookie }), 200);
  assert.ok(stats.viewings >= 1 && stats.leads >= 21);
  assert.equal(stats.daily.length, 14);
  await expect(
    await api('/admin/properties/' + fixtures.property.id, {
      method: 'DELETE',
      cookie,
    }),
    409,
  );
});
test('Staff and server-side roles, broker row scope and session revocation', async () => {
  const agents = await expect(await api('/agents'), 200);
  const password = randomBytes(20).toString('hex');
  const user = await expect(
    await api('/admin/staff', {
      method: 'POST',
      cookie,
      body: {
        name: 'Môi giới thử',
        email: 'scoped@realty.test',
        role: 'agent',
        password,
        agentId: agents.items[0].id,
      },
    }),
    201,
  );
  const login = await api('/admin/login', {
    method: 'POST',
    body: { email: user.email, password },
  });
  await expect(login, 200);
  const sid = login.headers.get('set-cookie').split(';')[0];
  const rows = await expect(
    await api('/admin/properties?limit=100', { cookie: sid }),
    200,
  );
  assert.ok(rows.items.every((x) => x.agentId === agents.items[0].id));
  await expect(
    await api('/admin/leads/' + fixtures.lead.id, { cookie: sid }),
    404,
  );
  await expect(await api('/admin/staff', { cookie: sid }), 403);
  await expect(
    await api('/admin/settings', {
      method: 'PATCH',
      cookie: sid,
      body: { theme: 'project' },
    }),
    403,
  );
  const own = await expect(
    await api('/admin/properties', {
      method: 'POST',
      cookie: sid,
      body: {
        title: 'Tin môi giới',
        price: 1,
        area: 22,
        type: 'house',
        purpose: 'rent',
      },
    }),
    201,
  );
  assert.equal(own.agentId, agents.items[0].id);
  await expect(
    await api('/admin/staff/' + user.id, {
      method: 'PATCH',
      cookie,
      body: { active: false },
    }),
    200,
  );
  await expect(await api('/admin/me', { cookie: sid }), 401);
});
test('Real R2 upload, retrieval + CSV export/import, no partial invalid import', async () => {
  const form = new FormData();
  const png = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jK8sAAAAASUVORK5CYII=',
    'base64',
  );
  form.append('files', new Blob([png], { type: 'image/png' }), 'anh.png');
  const saved = await expect(
    await api('/admin/uploads', { method: 'POST', cookie, body: form }),
    201,
  );
  const media = await fetch(base + saved.urls[0]);
  assert.equal(media.headers.get('content-type'), 'image/png');
  assert.deepEqual(Buffer.from(await media.arrayBuffer()), png);
  const malformed = new FormData();
  malformed.append(
    'file',
    new Blob(['not an image'], { type: 'image/png' }),
    'anh.png',
  );
  await expect(
    await api('/admin/uploads', { method: 'POST', cookie, body: malformed }),
    400,
  );
  const csv = await api('/admin/properties/export.csv', { cookie });
  assert.equal(csv.status, 200);
  assert.match(await csv.text(), /slug,title,purpose,type/);
  const headers = { 'Content-Type': 'text/csv' };
  const text =
    'title,type,purpose,price,area\r\n"Nhà, phố",house,sale,1200000000,50';
  assert.equal(
    (
      await expect(
        await api('/admin/properties/import.csv', {
          method: 'POST',
          cookie,
          headers,
          body: text,
        }),
        201,
      )
    ).imported,
    1,
  );
  await expect(
    await api('/admin/properties/import.csv', {
      method: 'POST',
      cookie,
      headers,
      body: text + '\nKhông hợp lệ,house,sale,1000,-3',
    }),
    400,
  );
});
test('Editor category/article CRUD, cascading rename and manager restrictions', async () => {
  const password = randomBytes(18).toString('hex');
  for (const role of ['editor', 'manager']) {
    const email = role + '@realty.test';
    await expect(
      await api('/admin/staff', {
        method: 'POST',
        cookie,
        body: { name: 'Quản trị nội dung thử', email, role, password },
      }),
      201,
    );
    const login = await api('/admin/login', {
      method: 'POST',
      body: { email, password },
    });
    await expect(login, 200);
    const session = login.headers.get('set-cookie').split(';')[0];
    await expect(await api('/admin/staff', { cookie: session }), 403);
    if (role === 'manager') {
      await expect(await api('/admin/leads', { cookie: session }), 200);
      await expect(await api('/admin/settings', { cookie: session }), 403);
      continue;
    }
    await expect(await api('/admin/leads', { cookie: session }), 403);
    const cat = await expect(
      await api('/admin/categories', {
        method: 'POST',
        cookie: session,
        body: { name: 'Góc thử' },
      }),
      201,
    );
    const art = await expect(
      await api('/admin/articles', {
        method: 'POST',
        cookie: session,
        body: {
          title: 'Góc nhỏ',
          body: 'Nội dung thử riêng.',
          status: 'published',
          category: cat.name,
        },
      }),
      201,
    );
    await expect(
      await api('/admin/categories/' + cat.id, {
        method: 'PATCH',
        cookie: session,
        body: { name: 'Góc xanh' },
      }),
      200,
    );
    const got = await expect(await api('/articles/' + art.slug), 200);
    assert.equal(got.category, 'Góc xanh');
    await expect(
      await api('/admin/categories/' + cat.id, {
        method: 'DELETE',
        cookie: session,
      }),
      409,
    );
    await expect(
      await api('/admin/articles/' + art.id, {
        method: 'DELETE',
        cookie: session,
      }),
      200,
    );
    await expect(
      await api('/admin/categories/' + cat.id, {
        method: 'DELETE',
        cookie: session,
      }),
      200,
    );
  }
});
test('Server protects private lead records and limits anonymous form submissions', async () => {
  await expect(await api('/leads'), 404);
  await expect(await api('/leads/' + fixtures.lead.id), 404);
  const input = {
    name: 'Yêu cầu thử',
    phone: '0900000000',
    need: 'Xem căn hộ',
  };
  let limited = false;
  for (let i = 0; i < 16; i++) {
    const resp = await api('/leads', { method: 'POST', body: input });
    if (resp.status === 429) {
      assert.ok(Number(resp.headers.get('Retry-After')) > 0);
      limited = true;
      break;
    }
    await expect(resp, 201);
  }
  assert.ok(limited);
});
test('Brand settings save, demo lock noindex, logout invalidates session', async () => {
  const config = await expect(
    await api('/admin/settings', {
      method: 'PATCH',
      cookie,
      body: { theme: 'project', indexEnabled: true },
    }),
    200,
  );
  assert.equal(config.theme, 'project');
  assert.equal(config.indexEnabled, false);
  assert.equal((await expect(await api('/settings'), 200)).theme, 'project');
  await expect(await api('/admin/logout', { method: 'POST', cookie }), 200);
  await expect(await api('/admin/me', { cookie }), 401);
});
