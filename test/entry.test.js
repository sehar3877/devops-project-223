// test/entry.test.js — run the real entrypoint with an unreachable database.
const { test } = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

test('the entrypoint exits 1 with one clear line when the database is down', () => {
  const res = spawnSync(process.execPath, [path.join(__dirname, '..', 'tools', 'server.js')], {
    env: { ...process.env, PORT: '38472', DB_URL: 'postgres://u:p@127.0.0.1:1/x' },
    encoding: 'utf8',
    timeout: 10000,
  });
  assert.strictEqual(res.status, 1);
  assert.match(res.stderr, /cannot reach the database/);
});
