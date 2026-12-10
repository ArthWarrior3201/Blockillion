// Live rarity: shared answer counters so rarity reflects what REAL players say.
// Everything here fails soft: if the counter service is unreachable the game
// silently keeps using its built-in estimates.
import { LIVE } from './config.js';

const CACHE_KEY = 'bk_live_cache_v1';
const CACHE_MS = 15 * 60 * 1000;
let failures = 0;
let cache = {};
try { cache = JSON.parse(localStorage.getItem(CACHE_KEY) || '{}'); } catch { cache = {}; }
const saveCache = () => { try { localStorage.setItem(CACHE_KEY, JSON.stringify(cache)); } catch { /* ignore */ } };

export const slug = (s) => (s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'x');

function usable() { return LIVE.enabled && failures < 4 && typeof fetch === 'function'; }

async function req(op, key) {
  if (!usable()) return null;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), LIVE.timeoutMs);
  try {
    const r = await fetch(`${LIVE.base}/${op}/${LIVE.namespace}/${key}`, { signal: ctrl.signal, cache: 'no-store' });
    if (r.status === 404) { failures = 0; return 0; }
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const j = await r.json();
    failures = 0;
    return typeof j.value === 'number' ? j.value : 0;
  } catch {
    failures++;
    return null;
  } finally {
    clearTimeout(timer);
  }
}

const hit = (key) => req('hit', key);
const get = (key) => req('get', key);

// Run async jobs with limited concurrency.
async function pool(items, n, fn) {
  const out = new Array(items.length);
  let i = 0;
  const workers = Array.from({ length: Math.min(n, items.length) }, async () => {
    while (i < items.length) { const k = i++; out[k] = await fn(items[k]); }
  });
  await Promise.all(workers);
  return out;
}

function cached(k) {
  const c = cache[k];
  return c && Date.now() - c.t < CACHE_MS ? c.v : undefined;
}
function store(k, v) { cache[k] = { t: Date.now(), v }; saveCache(); }

export const live = {
  get online() { return usable(); },

  // Total answers recorded for a category (cached).
  async total(catId) {
    const k = 'tot:' + catId;
    const c = cached(k);
    if (c !== undefined) return c;
    const v = await get(`${catId}._total`);
    if (v !== null) store(k, v);
    return v;
  },

  isLive(total) { return typeof total === 'number' && total >= LIVE.minAnswers; },

  // Count a correct answer. Resolves to { count, total } (both include this answer) or null.
  async record(catId, name) {
    const [count, total] = await Promise.all([hit(`${catId}.${slug(name)}`), hit(`${catId}._total`)]);
    hit('all._answers');
    if (count === null || total === null) return null;
    store('tot:' + catId, total);
    const ck = cached('cnt:' + catId);
    if (ck) { ck[slug(name)] = count; store('cnt:' + catId, ck); }
    return { count, total };
  },

  // Counts for every answer in a category (only fetched once a category is live).
  async counts(catId, names) {
    const k = 'cnt:' + catId;
    const c = cached(k);
    if (c) return c;
    const vals = await pool(names, 4, (n) => get(`${catId}.${slug(n)}`));
    if (vals.some((v) => v === null)) return null;
    const map = {};
    names.forEach((n, i) => { map[slug(n)] = vals[i]; });
    store(k, map);
    return map;
  },

  async globalAnswers() {
    const c = cached('all');
    if (c !== undefined) return c;
    const v = await get('all._answers');
    if (v !== null) store('all', v);
    return v;
  },

  // Record a finished dig score and return { plays, beat } (beat = fraction of players scored lower).
  async digScore(dig, score, record) {
    const bucket = Math.min(14, Math.floor(score / 50));
    if (record) await hit(`dig${dig}.s${bucket}`);
    const vals = await pool([...Array(15).keys()], 5, (b) => get(`dig${dig}.s${b}`));
    if (vals.some((v) => v === null)) return null;
    const plays = vals.reduce((a, b) => a + b, 0);
    if (!plays) return { plays: 0, beat: 0 };
    let below = 0;
    for (let b = 0; b < bucket; b++) below += vals[b];
    below += vals[bucket] / 2; // half of same-bucket players
    return { plays, beat: below / plays };
  },
};
