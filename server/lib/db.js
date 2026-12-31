// Storage: Postgres (DB_URL), see postgres.js.
// PB_DEV_MEMORY_DB=1 swaps in an in-memory store for local testing only.
const postgres = require('./postgres');

const MEMORY = process.env.PB_DEV_MEMORY_DB === '1';

function configured() {
  return MEMORY || postgres.configured;
}

// Minimal in-memory version of the commands used here.
// Kept on globalThis: Next.js loads this file once per API route, and all of them must see the same data.
const mem = globalThis.__pbMemoryDb || (globalThis.__pbMemoryDb = { kv: new Map(), exp: new Map(), z: new Map() });
// Score limit: '-inf', '+inf', '(123' (exclusive) or '123'.
function bound(b, low) {
  const t = String(b);
  if (t === '-inf') return () => true;
  if (t === '+inf') return () => true;
  const ex = t.startsWith('('), n = Number(ex ? t.slice(1) : t);
  return low ? (v) => (ex ? v > n : v >= n) : (v) => (ex ? v < n : v <= n);
}
function memAlive(k) {
  const e = mem.exp.get(k);
  if (e && e <= Date.now()) {
    mem.kv.delete(k);
    mem.exp.delete(k);
  }
  return mem.kv.has(k);
}
async function memory([op, ...a]) {
  switch (op.toUpperCase()) {
    case 'GET':
      return memAlive(a[0]) ? mem.kv.get(a[0]) : null;
    case 'MGET':
      return a.map((k) => (memAlive(k) ? mem.kv.get(k) : null));
    case 'SET': {
      const [k, v, ...opts] = a;
      const up = opts.map((o) => String(o).toUpperCase());
      if (up.includes('NX') && memAlive(k)) return null;
      mem.kv.set(k, String(v));
      mem.exp.delete(k);
      const ex = up.indexOf('EX');
      if (ex >= 0) mem.exp.set(k, Date.now() + Number(opts[ex + 1]) * 1000);
      return 'OK';
    }
    case 'DEL':
      return [...new Set(a)].reduce((n, k) => {
        const had = memAlive(k) || ['', 'hash:', 'hll:', 'list:', 'set:'].some((t) => { const x = mem.z.get(t + k); return x && (x.size ?? x.length) > 0; });
        mem.kv.delete(k); mem.exp.delete(k);
        ['', 'hash:', 'hll:', 'list:', 'set:'].forEach((t) => mem.z.delete(t + k));
        return n + (had ? 1 : 0);
      }, 0);
    case 'INCR':
    case 'DECR': {
      const v = (memAlive(a[0]) ? Number(mem.kv.get(a[0])) : 0) + (op.toUpperCase() === 'INCR' ? 1 : -1);
      mem.kv.set(a[0], String(v));
      return v;
    }
    case 'TTL':
      if (!memAlive(a[0])) return -2;
      return mem.exp.has(a[0]) ? Math.ceil((mem.exp.get(a[0]) - Date.now()) / 1000) : -1;
    case 'PING':
      return 'PONG';
    case 'EXPIRE':
      if (!memAlive(a[0])) return 0;
      mem.exp.set(a[0], Date.now() + Number(a[1]) * 1000);
      return 1;
    case 'ZADD': {
      const z = mem.z.get(a[0]) || new Map();
      z.set(a[2], Number(a[1]));
      mem.z.set(a[0], z);
      return 1;
    }
    case 'ZREM': {
      const z = mem.z.get(a[0]);
      return z ? a.slice(1).reduce((n, m) => n + (z.delete(m) ? 1 : 0), 0) : 0;
    }
    case 'SADD': {
      const s = mem.z.get('set:' + a[0]) || new Map();
      const before = s.size;
      a.slice(1).forEach((m) => s.set(String(m), 1));
      mem.z.set('set:' + a[0], s);
      return s.size - before;
    }
    case 'SISMEMBER':
      return (mem.z.get('set:' + a[0]) || new Map()).has(String(a[1])) ? 1 : 0;
    case 'ZCOUNT': {
      const [lo, hi] = [bound(a[1], true), bound(a[2], false)];
      return [...(mem.z.get(a[0]) || new Map()).values()].filter((v) => lo(v) && hi(v)).length;
    }
    case 'ZRANGEBYSCORE':
    case 'ZREVRANGEBYSCORE': {
      const rev = op.toUpperCase() === 'ZREVRANGEBYSCORE';
      const [lo, hi] = rev ? [bound(a[2], true), bound(a[1], false)] : [bound(a[1], true), bound(a[2], false)];
      let z = [...(mem.z.get(a[0]) || new Map()).entries()].filter((e) => lo(e[1]) && hi(e[1])).sort((x, y) => (rev ? y[1] - x[1] : x[1] - y[1])).map((e) => e[0]);
      const li = a.findIndex((x) => String(x).toUpperCase() === 'LIMIT');
      if (li > 0) z = z.slice(Number(a[li + 1]), Number(a[li + 1]) + Number(a[li + 2]));
      return z;
    }
    case 'ZSCORE': {
      const z = mem.z.get(a[0]);
      return z && z.has(a[1]) ? String(z.get(a[1])) : null;
    }
    case 'HSET': {
      const h = mem.z.get('hash:' + a[0]) || new Map();
      let n = 0;
      for (let i = 1; i < a.length; i += 2) { if (!h.has(a[i])) n++; h.set(String(a[i]), String(a[i + 1])); }
      mem.z.set('hash:' + a[0], h);
      return n;
    }
    case 'HGETALL':
      return [...(mem.z.get('hash:' + a[0]) || new Map()).entries()].flat();
    case 'HDEL': {
      const h = mem.z.get('hash:' + a[0]);
      return h ? a.slice(1).reduce((n, k) => n + (h.delete(k) ? 1 : 0), 0) : 0;
    }
    case 'HLEN':
      return (mem.z.get('hash:' + a[0]) || new Map()).size;
    case 'LPUSH': {
      const l = mem.z.get('list:' + a[0]) || [];
      a.slice(1).forEach((v) => l.unshift(String(v)));
      mem.z.set('list:' + a[0], l);
      return l.length;
    }
    case 'LTRIM': {
      const l = mem.z.get('list:' + a[0]) || [];
      mem.z.set('list:' + a[0], l.slice(Number(a[1]), Number(a[2]) < 0 ? l.length + Number(a[2]) + 1 : Number(a[2]) + 1));
      return 'OK';
    }
    case 'LRANGE': {
      const l = mem.z.get('list:' + a[0]) || [];
      return l.slice(Number(a[1]), Number(a[2]) < 0 ? l.length + Number(a[2]) + 1 : Number(a[2]) + 1);
    }
    case 'PFADD': {
      const st = mem.z.get('hll:' + a[0]) || new Map();
      const before = st.size;
      a.slice(1).forEach((m) => st.set(String(m), 1));
      mem.z.set('hll:' + a[0], st);
      return st.size > before ? 1 : 0;
    }
    case 'PFCOUNT': {
      const u = new Set();
      a.forEach((k) => (mem.z.get('hll:' + k) || new Map()).forEach((_, m) => u.add(m)));
      return u.size;
    }
    case 'HINCRBY': {
      const h = mem.z.get('hash:' + a[0]) || new Map();
      const v = Number(h.get(String(a[1])) || 0) + Number(a[2]);
      h.set(String(a[1]), String(v));
      mem.z.set('hash:' + a[0], h);
      return v;
    }
    case 'HGET':
      return (mem.z.get('hash:' + a[0]) || new Map()).get(String(a[1])) ?? null;
    case 'ZCARD':
      return (mem.z.get(a[0]) || new Map()).size;
    case 'ZREVRANGE': {
      const z = [...(mem.z.get(a[0]) || new Map()).entries()].sort((x, y) => y[1] - x[1]).map((e) => e[0]);
      const stop = Number(a[2]) < 0 ? z.length : Number(a[2]) + 1;
      return z.slice(Number(a[1]), stop);
    }
    default:
      throw new Error(`memory db: ${op} not supported`);
  }
}

const cmd = async (c) => (MEMORY ? memory(c) : (await postgres.run([c]))[0]);
// Several commands in one round trip; returns their results in order.
async function pipe(cmds) {
  if (!MEMORY) return postgres.run(cmds);
  const out = [];
  for (const c of cmds) out.push(await memory(c));
  return out;
}
// Daily clean-up of values whose time is over.
const sweep = async () => (MEMORY ? 0 : postgres.sweep());

async function getJSON(key) {
  const v = await cmd(['GET', key]);
  return v ? JSON.parse(v) : null;
}
async function setJSON(key, value, ttlSeconds) {
  const c = ['SET', key, JSON.stringify(value)];
  if (ttlSeconds) c.push('EX', ttlSeconds);
  return cmd(c);
}
// Reads many keys, 100 per call, a few calls at a time (fast even with thousands of accounts).
async function mgetJSON(keys) {
  const chunks = [];
  for (let i = 0; i < keys.length; i += 100) chunks.push(keys.slice(i, i + 100));
  const out = new Array(chunks.length);
  for (let i = 0; i < chunks.length; i += 6) {
    await Promise.all(chunks.slice(i, i + 6).map(async (chunk, j) => {
      out[i + j] = (await cmd(['MGET', ...chunk])).map((v) => (v ? JSON.parse(v) : null));
    }));
  }
  return out.flat();
}

module.exports = { configured, sweep, cmd, pipe, getJSON, setJSON, mgetJSON };
