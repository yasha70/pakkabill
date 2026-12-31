// Postgres storage (Neon, or any other Postgres). The server asks for data with short commands such as
// ['GET', key] or ['HINCRBY', key, field, 1] (the names Redis uses); each becomes one SQL statement here.
//
//   kv      one value per key, with an optional end time: accounts, orders, tickets, settings, log-ins, backups
//   zset    lists in number order: customers by sign-up day, orders by date, Pro by end date
//   hash    named values under a key: daily counters
//   members things counted or remembered once: visitors of a day, used trials
//   list    newest-first logs
//
// The tables are made by themselves the first time they are needed.
const { Pool, escapeLiteral, escapeIdentifier } = require('pg');

const RAW = process.env.DB_URL || process.env.DATABASE_URL || '';
const NAME = process.env.DB_SCHEMA || 'pakkabill';
const T = (table) => `${escapeIdentifier(NAME)}.${table}`;

const SETUP = `
create schema if not exists ${escapeIdentifier(NAME)};
create table if not exists ${T('kv')} (key text primary key, value text not null, expires_at timestamptz);
create index if not exists kv_expires_at on ${T('kv')} (expires_at) where expires_at is not null;
create table if not exists ${T('zset')} (key text, member text collate "C", score double precision not null, primary key (key, member));
create index if not exists zset_score on ${T('zset')} (key, score, member);
create table if not exists ${T('hash')} (key text, field text, value text not null, primary key (key, field));
create table if not exists ${T('members')} (key text, member text, primary key (key, member));
create table if not exists ${T('list')} (id bigint generated always as identity primary key, key text not null, value text not null);
create index if not exists list_key on ${T('list')} (key, id desc);`;

// "require" means a checked certificate to this driver already; saying so avoids its warning.
function address() {
  const u = new URL(RAW);
  if (u.searchParams.get('sslmode') === 'require') u.searchParams.set('sslmode', 'verify-full');
  u.searchParams.delete('channel_binding');
  return u.href;
}
// Kept on globalThis: Next.js loads this file once per API route, and all of them share one pool.
function pool() {
  if (!globalThis.__pbPool) {
    const p = new Pool({ connectionString: address(), max: 5, idleTimeoutMillis: 10000, connectionTimeoutMillis: 10000, query_timeout: 15000 });
    p.on('error', (e) => console.error('idle database connection closed:', e.message)); // the pool opens a new one
    globalThis.__pbPool = p;
  }
  return globalThis.__pbPool;
}

const q = (v) => escapeLiteral(String(v));
const int = (v) => { const n = Math.trunc(Number(v)); if (!Number.isSafeInteger(n)) throw new Error(`Database: not a whole number: ${v}`); return String(n); };
const num = (v) => { const n = Number(v); if (!Number.isFinite(n)) throw new Error(`Database: not a number: ${v}`); return `${q(n)}::float8`; };
const LIVE = '(expires_at is null or expires_at > now())';
const inList = (a) => `(${a.map(q).join(', ')})`;
const uniq = (a) => [...new Set(a.map(String))];

// Score limits: '-inf', '+inf', '(123' (not 123 itself) or '123'.
function limit(b, low) {
  const t = String(b);
  if (t === '-inf' || t === '+inf') return 'true';
  const ex = t.startsWith('(');
  return `score ${low ? '>' : '<'}${ex ? '' : '='} ${num(ex ? t.slice(1) : t)}`;
}
const range = (start, stop) => {
  if (Number(start) < 0 || Number(stop) < -1) throw new Error('Database: counting from the end is not supported');
  return `offset ${int(start)}${Number(stop) === -1 ? '' : ` limit ${Math.max(0, Number(int(stop)) - Number(int(start)) + 1)}`}`;
};

const one = (field, none = null) => (r) => (r.rows.length ? r.rows[0][field] : none);
const count = (r) => Number(r.rows[0].n);
const column = (field) => (r) => r.rows.map((x) => x[field]);

// [SQL, how to read its answer]
const COMMANDS = {
  PING: () => [`select 'PONG' as v`, one('v')],
  GET: ([k]) => [`select value from ${T('kv')} where key = ${q(k)} and ${LIVE}`, one('value')],
  MGET: (keys) => [`select key, value from ${T('kv')} where key in ${inList(uniq(keys))} and ${LIVE}`, (r) => {
    const m = new Map(r.rows.map((x) => [x.key, x.value]));
    return keys.map((k) => m.get(String(k)) ?? null);
  }],
  SET: ([k, v, ...opts]) => {
    const up = opts.map((o) => String(o).toUpperCase()), ex = up.indexOf('EX');
    const until = ex >= 0 ? `now() + ${int(opts[ex + 1])} * interval '1 second'` : 'null';
    // NX: only when there is no such key, or it has run out. The answer is null when someone was first.
    return [`insert into ${T('kv')} as t (key, value, expires_at) values (${q(k)}, ${q(v)}, ${until})
      on conflict (key) do update set value = excluded.value, expires_at = excluded.expires_at
      ${up.includes('NX') ? 'where t.expires_at <= now()' : ''} returning 'OK' as v`, one('v')];
  },
  DEL: (keys) => {
    const ks = inList(uniq(keys)), tables = ['kv', 'zset', 'hash', 'members', 'list'];
    return [`with ${tables.map((t) => `d_${t} as (delete from ${T(t)} where key in ${ks} returning key)`).join(', ')}
      select count(distinct key) as n from (${tables.map((t) => `select key from d_${t}`).join(' union all ')}) x`, count];
  },
  INCR: ([k]) => add(k, 1),
  DECR: ([k]) => add(k, -1),
  TTL: ([k]) => [`select case when expires_at is null then -1 else ceil(extract(epoch from expires_at - now()))::int end as n from ${T('kv')} where key = ${q(k)} and ${LIVE}`, one('n', -2)],
  EXPIRE: ([k, s]) => [`update ${T('kv')} set expires_at = now() + ${int(s)} * interval '1 second' where key = ${q(k)} and ${LIVE}`, (r) => r.rowCount],

  ZADD: ([k, score, m]) => [`insert into ${T('zset')} (key, member, score) values (${q(k)}, ${q(m)}, ${num(score)})
    on conflict (key, member) do update set score = excluded.score returning 1`, () => 1],
  ZREM: ([k, ...ms]) => [`delete from ${T('zset')} where key = ${q(k)} and member in ${inList(ms)}`, (r) => r.rowCount],
  ZCARD: ([k]) => [`select count(*) as n from ${T('zset')} where key = ${q(k)}`, count],
  ZCOUNT: ([k, lo, hi]) => [`select count(*) as n from ${T('zset')} where key = ${q(k)} and ${limit(lo, true)} and ${limit(hi, false)}`, count],
  ZSCORE: ([k, m]) => [`select score from ${T('zset')} where key = ${q(k)} and member = ${q(m)}`, (r) => (r.rows.length ? String(r.rows[0].score) : null)],
  ZREVRANGE: ([k, start, stop]) => [`select member from ${T('zset')} where key = ${q(k)} order by score desc, member desc ${range(start, stop)}`, column('member')],
  ZRANGEBYSCORE: ([k, lo, hi, ...opts]) => byScore(k, lo, hi, opts, 'asc'),
  ZREVRANGEBYSCORE: ([k, hi, lo, ...opts]) => byScore(k, lo, hi, opts, 'desc'),

  HSET: ([k, ...pairs]) => {
    const m = new Map();
    for (let i = 0; i < pairs.length; i += 2) m.set(String(pairs[i]), String(pairs[i + 1]));
    return [`insert into ${T('hash')} (key, field, value) values ${[...m].map(([f, v]) => `(${q(k)}, ${q(f)}, ${q(v)})`).join(', ')}
      on conflict (key, field) do update set value = excluded.value`, (r) => r.rowCount];
  },
  HGET: ([k, f]) => [`select value from ${T('hash')} where key = ${q(k)} and field = ${q(f)}`, one('value')],
  HGETALL: ([k]) => [`select field, value from ${T('hash')} where key = ${q(k)}`, (r) => r.rows.flatMap((x) => [x.field, x.value])],
  HDEL: ([k, ...fs]) => [`delete from ${T('hash')} where key = ${q(k)} and field in ${inList(fs)}`, (r) => r.rowCount],
  HLEN: ([k]) => [`select count(*) as n from ${T('hash')} where key = ${q(k)}`, count],
  HINCRBY: ([k, f, by]) => [`insert into ${T('hash')} as t (key, field, value) values (${q(k)}, ${q(f)}, ${q(int(by))})
    on conflict (key, field) do update set value = (t.value::bigint + excluded.value::bigint)::text returning value`, (r) => Number(r.rows[0].value)],

  SADD: ([k, ...ms]) => [`insert into ${T('members')} (key, member) values ${uniq(ms).map((m) => `(${q(k)}, ${q(m)})`).join(', ')} on conflict do nothing`, (r) => r.rowCount],
  SISMEMBER: ([k, m]) => [`select 1 from ${T('members')} where key = ${q(k)} and member = ${q(m)}`, (r) => r.rows.length],
  // different visitors: counted exactly here
  PFADD: (a) => { const [sql, read] = COMMANDS.SADD(a); return [sql, (r) => (read(r) ? 1 : 0)]; },
  PFCOUNT: (keys) => [`select count(distinct member) as n from ${T('members')} where key in ${inList(uniq(keys))}`, count],

  LPUSH: ([k, ...vs]) => [`insert into ${T('list')} (key, value) values ${vs.map((v) => `(${q(k)}, ${q(v)})`).join(', ')}`, (r) => r.rowCount],
  LTRIM: ([k, start, stop]) => {
    if (Number(start) !== 0 || Number(stop) < 0) throw new Error('Database: LTRIM keeps the newest items only');
    return [`delete from ${T('list')} where key = ${q(k)} and id <= (select id from ${T('list')} where key = ${q(k)} order by id desc offset ${Number(int(stop)) + 1} limit 1)`, () => 'OK'];
  },
  LRANGE: ([k, start, stop]) => [`select value from ${T('list')} where key = ${q(k)} order by id desc ${range(start, stop)}`, column('value')],
};
function add(k, by) {
  return [`insert into ${T('kv')} as t (key, value) values (${q(k)}, ${q(by)}) on conflict (key) do update set
    value = case when t.expires_at <= now() then excluded.value else (t.value::bigint + ${by})::text end,
    expires_at = case when t.expires_at <= now() then null else t.expires_at end returning value`, (r) => Number(r.rows[0].value)];
}
function byScore(k, lo, hi, opts, dir) {
  const at = opts.findIndex((x) => String(x).toUpperCase() === 'LIMIT');
  return [`select member from ${T('zset')} where key = ${q(k)} and ${limit(lo, true)} and ${limit(hi, false)} order by score ${dir}, member ${dir}
    ${at >= 0 ? `offset ${int(opts[at + 1])} limit ${int(opts[at + 2])}` : ''}`, column('member')];
}

const NO_TABLES = new Set(['42P01', '3F000']);
const TRY_AGAIN = new Set(['40P01', '40001']); // two requests in each other's way: this one was undone completely
const DROPPED = /terminated|ECONNRESET|ECONNREFUSED|EPIPE|ETIMEDOUT|timeout exceeded when trying to connect/i;

// One lock, so that several first requests at once do not make the tables twice.
const setup = () => pool().query(`begin; select pg_advisory_xact_lock(727274);${SETUP} commit;`);

// Runs the commands in order, in one trip to the database. All of them happen, or none.
async function run(cmds) {
  if (!cmds.length) return [];
  const list = cmds.map(([op, ...a]) => {
    const make = COMMANDS[String(op).toUpperCase()];
    if (!make) throw new Error(`Database: ${op} is not supported`);
    return make(a);
  });
  const sql = list.map(([s]) => s).join(';\n');
  for (let attempt = 0; ; attempt++) {
    try {
      const res = await pool().query(sql);
      const all = Array.isArray(res) ? res : [res];
      return list.map(([, read], i) => read(all[i]));
    } catch (e) {
      if (attempt < 2 && NO_TABLES.has(e.code)) { await setup(); continue; }
      if (attempt < 2 && TRY_AGAIN.has(e.code)) { await new Promise((r) => setTimeout(r, 50 + Math.random() * 100)); continue; }
      // the database had closed a resting connection
      if (attempt < 1 && !e.severity && DROPPED.test(`${e.code} ${e.message}`)) { await new Promise((r) => setTimeout(r, 200)); continue; }
      throw new Error(`Database error: ${e.message}`, { cause: e });
    }
  }
}

// Removes values whose time is over (they already count as gone).
const sweep = async () => (await pool().query(`delete from ${T('kv')} where expires_at <= now()`)).rowCount;
const close = async () => { const p = globalThis.__pbPool; globalThis.__pbPool = null; if (p) await p.end(); };

module.exports = { configured: !!RAW, run, sweep, setup, close, schema: NAME, pool };
