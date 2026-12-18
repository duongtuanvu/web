/** Only touches the local emulator. Never accepts a remote database target. */
import { randomBytes, randomUUID, pbkdf2Sync } from 'node:crypto';
import {
  existsSync,
  readFileSync,
  writeFileSync,
  mkdtempSync,
  rmSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
const app = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const req = createRequire(import.meta.url);
const wrangler = join(
  dirname(req.resolve('wrangler/package.json')),
  'bin/wrangler.js',
);
const temp = mkdtempSync(join(tmpdir(), 'realty-local-'));
const persist = process.env.REALTY_TEST_PERSIST
  ? ['--persist-to', resolve(process.env.REALTY_TEST_PERSIST)]
  : [];
const testDir = process.env.REALTY_TEST_PERSIST || app;
const credsFile = join(testDir, '.local-admin.json');
const secret = () => randomBytes(32).toString('base64url');
const literal = (v) => "'" + v.replaceAll("'", "''") + "'";
function run(args) {
  const result = spawnSync(process.execPath, [wrangler, ...args], {
    cwd: app,
    stdio: 'inherit',
    env: { ...process.env, CI: '1', WRANGLER_SEND_METRICS: 'false' },
  });
  if (result.status !== 0)
    throw new Error('Local database setup did not finish.');
}
try {
  if (!process.env.REALTY_TEST_PERSIST && !existsSync(join(app, '.dev.vars')))
    writeFileSync(
      join(app, '.dev.vars'),
      'PUBLIC_ORIGIN=http://localhost:3000\nREALTY_DEMO=true\nJWT_SECRET=' +
        secret() +
        '\n',
      { mode: 0o600 },
    );
  const creds = existsSync(credsFile)
    ? JSON.parse(readFileSync(credsFile, 'utf8'))
    : { email: 'admin@realty.test', password: secret() };
  if (!existsSync(credsFile))
    writeFileSync(credsFile, JSON.stringify(creds, null, 2) + '\n', {
      mode: 0o600,
    });
  const salt = randomBytes(16);
  const hash =
    'pbkdf2$100000$' +
    salt.toString('base64') +
    '$' +
    pbkdf2Sync(creds.password, salt, 100000, 32, 'sha256').toString('base64');
  const file = join(temp, 'bootstrap.sql');
  writeFileSync(
    file,
    'INSERT INTO staff(id,name,email,role,password_hash) VALUES(' +
      [randomUUID(), 'Quản trị demo', creds.email, 'admin', hash]
        .map(literal)
        .join(',') +
      ') ON CONFLICT(email) DO NOTHING;\n',
    { mode: 0o600 },
  );
  run(['d1', 'migrations', 'apply', 'realty', '--local', ...persist]);
  run(['d1', 'execute', 'realty', '--local', ...persist, '--file', 'seed.sql']);
  run(['d1', 'execute', 'realty', '--local', ...persist, '--file', file]);
  console.log(
    'Local demo ready. Login email:',
    creds.email,
    '• Password: see',
    credsFile,
  );
} finally {
  rmSync(temp, { recursive: true, force: true });
}
