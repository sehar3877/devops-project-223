// test/main.test.js — start-up: bad config, database down, database up.
const { test } = require('node:test');
const assert = require('node:assert');
const { once } = require('node:events');
const { main, shutdown } = require('../tools/server');

test('a bad PORT exits 1 before anything starts', async (t) => {
  t.mock.method(console, 'error', () => {});
  const codes = [];
  const server = await main({ PORT: 'abc' }, (c) => codes.push(c), () => null);
  assert.deepStrictEqual(codes, [1]);
  assert.strictEqual(server, null);
});

test('a database that cannot be reached exits 1 with every address tried', async (t) => {
  const lines = [];
  t.mock.method(console, 'error', (m) => lines.push(m));
  const refused = Object.assign(new Error('refused'), {
    errors: [new Error('::1 refused'), new Error('127.0.0.1 refused')],
  });
  const codes = [];
  await main({ PORT: '38471', DB_URL: 'postgres://x' }, (c) => codes.push(c),
    () => ({ query: async () => { throw refused; } }));
  assert.deepStrictEqual(codes, [1]);
  assert.match(lines[0], /::1 refused, 127\.0\.0\.1 refused/);
});

test('a plain database error is reported too', async (t) => {
  const lines = [];
  t.mock.method(console, 'error', (m) => lines.push(m));
  const codes = [];
  await main({ PORT: '38471', DB_URL: 'postgres://x' }, (c) => codes.push(c),
    () => ({ query: async () => { throw new Error('auth failed'); } }));
  assert.deepStrictEqual(codes, [1]);
  assert.match(lines[0], /cannot reach the database: auth failed/);
});

test('with a working database the server starts', async () => {
  const pool = { query: async () => ({ rows: [] }), end: async () => {} };
  const server = await main({ PORT: '38471', DB_URL: 'postgres://x' },
    () => assert.fail('must not exit'), () => pool);
  if (!server.listening) await once(server, 'listening');
  assert.ok(server.listening);
  shutdown(server, 'test');
  await once(server, 'close');
});

test('shutdown closes the database connections after the server stops', () => {
  let ended = false;
  const server = { close: (cb) => cb() };
  shutdown(server, 'test', { end: () => { ended = true; } });
  assert.strictEqual(ended, true);
});
