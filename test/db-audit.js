// Checks of the Postgres storage against the real database in .env (DB_URL), in a schema of its own that
// is removed at the end: the site's data is not touched. Run: node test/db-audit.js   (skipped without DB_URL)
'use strict';
const path = require('path');
try { process.loadEnvFile(path.join(__dirname, '..', '.env')); } catch { /* no .env */ }
if (!process.env.DB_URL && !process.env.DATABASE_URL) { console.log('skipped: no DB_URL'); process.exit(0); }
process.env.DB_SCHEMA = `pb_test_${Date.now().toString(36)}`;
process.env.PB_DEV_MEMORY_DB = '1';
const memory = require('../server/lib/db');
const pg = require('../server/lib/postgres');

let checks = 0, fails = 0;
const eq = (a, b, what) => { checks++; const A = JSON.stringify(a), B = JSON.stringify(b); if (A !== B) { fails++; if (fails < 15) console.log(`FAIL  ${what}  expected ${B?.slice(0, 200)}, got ${A?.slice(0, 200)}`); } };
let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
const pick = (a) => a[Math.floor(rnd() * a.length)];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const cmd = async (c) => (await pg.run([c]))[0];

(async () => {
  // several first requests at once, with no tables yet
  eq(await Promise.all([1, 2, 3, 4].map((i) => cmd(['INCR', `first${i}`]))), [1, 1, 1, 1], 'the tables are made on first use');

  // the same random commands to both stores
  const NASTY = ['plain', "it's; drop table kv; --", 'back\\slash \\\' "q"', '₹ हिन्दी 🙂\nline', '{"a":"\\u0000"}', '$1 $$ %s', '', 'null'];
  const k = (t) => `${t}${Math.floor(rnd() * 5)}`, f = () => pick(['a', 'b', "c'", 'डी']);
  let score = 1000;
  const make = {
    SET: () => ['SET', k('kv'), pick(NASTY), ...pick([[], ['NX'], ['EX', 500], ['NX', 'EX', 500]])], GET: () => ['GET', k('kv')], MGET: () => ['MGET', k('kv'), k('kv'), 'none'],
    DEL: () => ['DEL', k(pick(['kv', 'n', 'z', 'h', 's', 'l'])), k('kv')], INCR: () => [pick(['INCR', 'DECR']), k('n')], EXPIRE: () => ['EXPIRE', k('n'), 300], TTL: () => ['TTL', k(pick(['kv', 'n']))],
    ZADD: () => ['ZADD', k('z'), pick([score += 1 + Math.floor(rnd() * 9), score += 0.5]), pick(NASTY)], ZREM: () => ['ZREM', k('z'), pick(NASTY)], ZCARD: () => ['ZCARD', k('z')], ZSCORE: () => ['ZSCORE', k('z'), pick(NASTY)],
    ZCOUNT: () => ['ZCOUNT', k('z'), pick(['-inf', 1100, '(1200']), pick(['+inf', 2000, `(${score}`])], ZREVRANGE: () => ['ZREVRANGE', k('z'), pick([0, 1]), pick([-1, 0, 3])],
    ZR: () => ['ZRANGEBYSCORE', k('z'), pick(['-inf', 1100, `(${score}`]), '+inf', ...pick([[], ['LIMIT', 1, 2]])], ZRR: () => ['ZREVRANGEBYSCORE', k('z'), pick(['+inf', score]), '-inf', ...pick([[], ['LIMIT', 0, 3]])],
    HGET: () => ['HGET', k('h'), f()], HGETALL: () => ['HGETALL', k('h')], HDEL: () => ['HDEL', k('h'), f(), 'zz'], HLEN: () => ['HLEN', k('h')], HINCRBY: () => ['HINCRBY', k('h'), f(), pick([1, 5, -2])],
    SADD: () => ['SADD', k('s'), pick(NASTY), 'x', 'x'], SISMEMBER: () => ['SISMEMBER', k('s'), pick(NASTY)], PFADD: () => ['PFADD', k('u'), pick(NASTY)], PFCOUNT: () => ['PFCOUNT', k('u'), k('u')],
    LPUSH: () => ['LPUSH', k('l'), pick(NASTY), String(checks)], LTRIM: () => ['LTRIM', k('l'), 0, 4], LRANGE: () => ['LRANGE', k('l'), pick([0, 1]), pick([-1, 2])],
  };
  const flatSorted = (a) => Array.from({ length: a.length / 2 }, (_, i) => a.slice(i * 2, i * 2 + 2).join('=')).sort();
  for (let i = 0; i < 40; i++) {
    const cmds = Array.from({ length: 60 }, () => make[pick(Object.keys(make))]());
    const [a, b] = [await pg.run(cmds), await memory.pipe(cmds)];
    cmds.forEach((c, j) => {
      if (c[0] === 'LPUSH') return; // its answer is not used
      if (c[0] === 'HGETALL') return eq(flatSorted(a[j]), flatSorted(b[j]), c.join(' '));
      if (c[0] === 'TTL' && b[j] > 0) return eq(Math.abs(a[j] - b[j]) <= 3, true, c.join(' '));
      eq(a[j], b[j], c.join(' '));
    });
  }

  // things that must happen once, however many ask at the same moment (payments, coupons, sign-ups)
  const many = (n, c) => Promise.all(Array.from({ length: n }, () => cmd(c)));
  eq((await many(20, ['SET', 'applied:1', '1', 'NX'])).filter(Boolean).length, 1, '20 at once: only one is first');
  eq((await many(20, ['INCR', 'coupon'])).sort((x, y) => x - y), Array.from({ length: 20 }, (_, i) => i + 1), '20 at once: every one is counted');
  await Promise.all(Array.from({ length: 20 }, (_, i) => pg.run((i % 2 ? ['x', 'y'] : ['y', 'x']).map((x) => ['HINCRBY', 'day', x, 1]))));
  eq(flatSorted(await cmd(['HGETALL', 'day'])), ['x=20', 'y=20'], 'requests in each other\'s way are all counted');
  // end times
  await pg.run([['SET', 'soon', '5', 'EX', 1], ['SET', 'stay', '1']]);
  eq(await cmd(['SET', 'soon', '6', 'NX']), null, 'taken while it lasts');
  await wait(1300);
  eq(await pg.run([['GET', 'soon'], ['TTL', 'soon'], ['MGET', 'soon', 'stay']]), [null, -2, [null, '1']], 'gone when its time is over');
  eq(await cmd(['INCR', 'soon']), 1, 'counting starts again at 1');
  await cmd(['SET', 'soon2', '5', 'EX', 1]); await wait(1300);
  eq(await cmd(['SET', 'soon2', '6', 'NX']), 'OK', 'free again when its time is over');
  await cmd(['SET', 'soon3', '5', 'EX', 1]); await wait(1300);
  eq(await pg.sweep() >= 1 && await cmd(['GET', 'stay']), '1', 'the clean-up removes only what is over');
  // all or nothing
  await cmd(['SET', 'word', 'abc']);
  let failed = false;
  await pg.run([['SET', 'half', '1'], ['INCR', 'word']]).catch(() => { failed = true; });
  eq([failed, await cmd(['GET', 'half'])], [true, null], 'commands sent together happen together or not at all');
  const big = 'x'.repeat(2e6);
  await cmd(['SET', 'big', big]);
  eq((await cmd(['GET', 'big'])) === big, true, 'a 2 MB value comes back the same');
  // a connection the database closed while resting
  const pid = async () => (await pg.pool().query('select pg_backend_pid() as p')).rows[0].p;
  await pg.pool().query(`select pg_terminate_backend(${await pid()})`).catch(() => {});
  eq(await cmd(['GET', 'stay']), '1', 'carries on after a dropped connection');
})().catch((e) => { fails++; console.log('FAIL ', e); }).finally(async () => {
  await pg.pool().query(`drop schema if exists "${pg.schema}" cascade`).catch((e) => { fails++; console.log('could not remove the test schema:', e.message); });
  await pg.close();
  console.log(`${checks - fails}/${checks} database checks passed`);
  process.exit(fails ? 1 : 0);
});
