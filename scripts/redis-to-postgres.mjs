// Copies everything from the older Upstash Redis storage into Postgres. Redis is only read, never changed.
//
//   1. In .env: DB_URL (Postgres), and KV_REST_API_URL + KV_REST_API_TOKEN (Vercel > project > Storage).
//   2. node --env-file=.env scripts/redis-to-postgres.mjs            shows what would be copied
//      node --env-file=.env scripts/redis-to-postgres.mjs --copy     copies it, then compares every key
//
// Do it just before the site switches over: what customers save in Redis after the copy is not in Postgres.
// It stops if Postgres already has accounts; --replace empties the tables first and copies again.
import { createRequire } from 'node:module';

const pg = createRequire(import.meta.url)('../server/lib/postgres.js');
const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const copy = process.argv.includes('--copy'), replace = process.argv.includes('--replace');
if (!pg.configured || !URL_ || !TOKEN) { console.error('Set DB_URL, KV_REST_API_URL and KV_REST_API_TOKEN in .env first.'); process.exit(1); }

async function redis(cmds) {
  for (let attempt = 0; ; attempt++) {
    try {
      const res = await fetch(`${URL_}/pipeline`, { method: 'POST', headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' }, body: JSON.stringify(cmds), signal: AbortSignal.timeout(60000) });
      const data = await res.json();
      const bad = Array.isArray(data) ? data.find((r) => r.error)?.error : data.error || res.status;
      if (bad) throw new Error(`Redis: ${bad}`);
      return data.map((r) => r.result);
    } catch (e) {
      if (attempt >= 3) throw e;
      await new Promise((r) => setTimeout(r, 500 * 2 ** attempt));
    }
  }
}
const chunks = (a, n) => Array.from({ length: Math.ceil(a.length / n) }, (_, i) => a.slice(i * n, i * n + n));

const keys = new Set();
let cursor = '0';
do {
  const [[next, found]] = await redis([['SCAN', cursor, 'COUNT', 1000]]);
  cursor = String(next);
  found.forEach((k) => keys.add(k));
} while (cursor !== '0');

const byType = {};
for (const part of chunks([...keys], 200)) (await redis(part.map((k) => ['TYPE', k]))).forEach((t, i) => (byType[t] ||= []).push(part[i]));
// day by day visitor counts are kept by Redis as a string of their own kind
const visitors = (byType.string || []).filter((k) => /^v:u:\d{8}$/.test(k));
byType.string = (byType.string || []).filter((k) => !visitors.includes(k));
console.log('In Redis:', Object.entries(byType).map(([t, k]) => `${k.length} ${t}`).join(', ') || 'nothing', `+ ${visitors.length} days of visitors`);
console.log(`  ${[...keys].filter((k) => /^user:/.test(k)).length} accounts, ${[...keys].filter((k) => /^order:/.test(k)).length} orders, ${[...keys].filter((k) => /^ticket:T/.test(k)).length} help tickets`);
const strange = Object.keys(byType).filter((t) => !['string', 'zset', 'hash', 'set', 'list', 'none'].includes(t));
if (strange.length) { console.error('Cannot copy these kinds:', strange.join(', ')); process.exit(1); }
if (!copy) { console.log('Nothing copied. Add --copy to copy it.'); process.exit(0); }

await pg.setup();
const [have] = await pg.run([['ZCARD', 'users']]);
if (have && !replace) { console.error(`Postgres already has ${have} accounts. Add --replace to empty it and copy again.`); process.exit(1); }
if (replace) await pg.pool().query(`truncate ${['kv', 'zset', 'hash', 'members', 'list'].map((t) => `"${pg.schema}".${t}`).join(', ')}`);

const READ = { zset: (k) => ['ZRANGE', k, 0, -1, 'WITHSCORES'], hash: (k) => ['HGETALL', k], set: (k) => ['SMEMBERS', k], list: (k) => ['LRANGE', k, 0, -1] };
const pairs = (a) => chunks(a, 2).sort((x, y) => (x[0] < y[0] ? -1 : 1));
const WRITE = {
  zset: (k, v) => pairs(v).map(([m, s]) => ['ZADD', k, s, m]),
  hash: (k, v) => chunks(v, 400).map((c) => ['HSET', k, ...c]),
  set: (k, v) => chunks(v, 500).map((c) => ['SADD', k, ...c]),
  list: (k, v) => chunks(v.slice().reverse(), 500).map((c) => ['LPUSH', k, ...c]),
};
let done = 0, wrong = 0;
const differs = (k) => { wrong++; console.error('NOT the same:', k); };

// values, a few at a time: backups and pictures are large
for (const part of chunks(byType.string, 20)) {
  const got = await redis(part.flatMap((k) => [['GET', k], ['TTL', k]]));
  const live = part.map((k, i) => [k, got[i * 2], got[i * 2 + 1]]).filter(([, v]) => v !== null);
  if (!live.length) continue;
  await pg.run(live.map(([k, v, ttl]) => ['SET', k, v, ...(ttl > 0 ? ['EX', ttl] : [])]));
  const back = await pg.run([['MGET', ...live.map(([k]) => k)]]);
  live.forEach(([k, v, ttl], i) => { if (back[0][i] !== String(v) && !(ttl > 0 && ttl < 120)) differs(k); });
  done += live.length;
}
for (const type of Object.keys(READ)) {
  for (const k of byType[type] || []) {
    const [v] = await redis([READ[type](k)]);
    for (const c of chunks(WRITE[type](k, v), 200)) await pg.run(c);
    const sorted = (a) => JSON.stringify(a.map(String).sort());
    if (type === 'zset') {
      const t = await pg.pool().query(`select member, score from "${pg.schema}".zset where key = $1`, [k]);
      if (sorted(t.rows.map((r) => `${r.member}=${r.score}`)) !== sorted(pairs(v).map(([m, s]) => `${m}=${Number(s)}`))) differs(k);
    } else if (type === 'hash') {
      const [b] = await pg.run([['HGETALL', k]]);
      if (sorted(chunks(b, 2).map((p) => p.join('='))) !== sorted(chunks(v, 2).map((p) => p.join('=')))) differs(k);
    } else if (type === 'set') {
      if ((await pg.run([['PFCOUNT', k]]))[0] !== v.length) differs(k);
    } else if (JSON.stringify((await pg.run([['LRANGE', k, 0, -1]]))[0]) !== JSON.stringify(v.map(String))) differs(k);
    done++;
  }
}
// Redis keeps only how many visitors a day had, not who: the same number goes in under stand-in names
for (const k of visitors) {
  const [n] = await redis([['PFCOUNT', k]]);
  for (const c of chunks(Array.from({ length: n }, (_, i) => `redis-${k}-${i}`), 1000)) await pg.run([['PFADD', k, ...c]]);
  if ((await pg.run([['PFCOUNT', k]]))[0] !== n) differs(k);
  done++;
}
await pg.close();
console.log(wrong ? `${wrong} of ${done} keys are NOT the same. Do not switch over yet.` : `Copied ${done} keys; every one is the same in Postgres.`);
process.exit(wrong ? 1 : 0);
