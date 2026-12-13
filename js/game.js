import { CATEGORIES, TIERS, tierFor, SPLASHES, TIPS } from './data.js';
import { texURL, TEX_NAMES, hashStr, rng } from './textures.js';
import { sfx } from './audio.js';
import { live } from './live.js';
import { LIVE } from './config.js';
import { ITEMS, itemIcon, drawHead, randomName } from './items.js';
import { MC_KINDS } from './mcdict.js';
import { cloud } from './cloud.js';

const $ = (id) => document.getElementById(id);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const fmtNum = (n) => n.toLocaleString('en-US');

// ---------------------------------------------------------------- textures to CSS
for (const n of TEX_NAMES) document.documentElement.style.setProperty('--tex-' + n, `url(${texURL(n)})`);

const TIER_TEX = { coal: 'ore_coal', iron: 'ore_iron', gold: 'ore_gold', diamond: 'ore_diamond', emerald: 'ore_emerald', netherite: 'ore_netherite' };
const tierById = (id) => TIERS.find((t) => t.id === id);

// Crack overlays (3 stages), drawn procedurally.
const CRACKS = [1, 2, 3].map((stage) => {
  const c = document.createElement('canvas');
  c.width = c.height = 16;
  const ctx = c.getContext('2d');
  const r = rng(77 + stage);
  ctx.fillStyle = 'rgba(0,0,0,0.75)';
  for (let w = 0; w < stage * 3; w++) {
    let x = 8, y = 8;
    const dx = r() < 0.5 ? -1 : 1, dy = r() < 0.5 ? -1 : 1;
    for (let i = 0; i < 3 + stage * 2; i++) {
      ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
      if (r() < 0.6) x += dx; else y += dy;
      if (r() < 0.2) y -= dy;
    }
  }
  return c.toDataURL();
});

// ---------------------------------------------------------------- layers (infinite digs)
const LAYERS = [
  { from: 1, name: 'Grassland', tex: { top: 'grass_top', side: 'grass_side', bottom: 'dirt' }, bg: 'grass_side', color: '#6aad3d' },
  { from: 6, name: 'Dappled Forest', tex: { top: 'autumn_grass', side: 'autumn_grass_side', bottom: 'dirt' }, bg: 'poplar_orange', color: '#f2a23a' },
  { from: 11, name: 'Pale Garden', tex: { top: 'pale_moss', side: 'pale_moss_side', bottom: 'dirt' }, bg: 'pale_leaves', color: '#d6d9de' },
  { from: 16, name: 'Stone Caves', tex: 'stone', bg: 'stone', color: '#9a9a9a' },
  { from: 21, name: 'Lush Caves', tex: 'moss', bg: 'moss', color: '#8fd14a' },
  { from: 26, name: 'Ice Caves', tex: 'packed_ice', bg: 'packed_ice', color: '#9fd0ff' },
  { from: 31, name: 'Ore Veins', tex: 'ore_iron', bg: 'stone', color: '#e8c9a8' },
  { from: 36, name: 'Sulfur Caves', tex: 'sulfur', bg: 'sulfur', color: '#f0dc5a' },
  { from: 41, name: 'Deep Dark', tex: 'deepslate', bg: 'deepslate', color: '#4ad0d0' },
  { from: 46, name: 'The Nether', tex: { top: 'nylium_top', side: 'nylium_side', bottom: 'netherrack' }, bg: 'netherrack', color: '#ff5a3a' },
  { from: 66, name: 'The End', tex: 'endstone', bg: 'endstone', color: '#e0e4a4' },
  { from: 91, name: 'The Void', tex: 'obsidian', bg: 'obsidian', color: '#b48cff' },
];
const layerFor = (n) => [...LAYERS].reverse().find((l) => n >= l.from);
const isBoss = (n) => n % 10 === 0;

function digCategories(n) {
  const r = rng(hashStr('blockillion-dig-' + n));
  let c3, c2;
  if (isBoss(n)) { c3 = 4; c2 = 3; }
  else if (n === 1) { c3 = 0; c2 = 1; }
  else { c3 = Math.min(3, Math.floor((n - 1) / 3)); c2 = Math.min(4, 1 + Math.floor((n - 1) / 2)); }
  const c1 = Math.max(0, 7 - c3 - c2);
  const byD = { 1: [], 2: [], 3: [] };
  CATEGORIES.forEach((c) => byD[c.d].push(c.id));
  const take = (arr, k) => {
    const a = [...arr], out = [];
    while (out.length < k && a.length) out.push(a.splice(Math.floor(r() * a.length), 1)[0]);
    return out;
  };
  return [...take(byD[1], c1), ...take(byD[2], c2), ...take(byD[3], c3)];
}
const starsFor = (score) => (score >= 450 ? 3 : score >= 300 ? 2 : 1);

// ---------------------------------------------------------------- save data
const SAVE_KEY = 'blockillion_save_v1';
const defaultSave = () => ({
  xp: 0, level: 1, emeralds: 0, totalEmeralds: 0,
  streak: 0, maxStreak: 0, lastPlay: null,
  digs: {}, unlocked: 1, run: null,
  endlessBest: 0, endlessBestCount: 0,
  played: 0, totalScore: 0, bestDig: 0, answers: 0, bossClears: 0, questsDone: 0,
  items: { spyglass: 2, clock: 2 }, quests: null, pid: Math.floor(Math.random() * 1e9), updatedAt: 0,
  tiers: { coal: 0, iron: 0, gold: 0, diamond: 0, emerald: 0, netherite: 0 },
  worlds: ['overworld'], world: 'overworld', ach: {}, seenHow: false,
});
let save;
try { save = Object.assign(defaultSave(), JSON.parse(localStorage.getItem(SAVE_KEY) || '{}')); } catch { save = defaultSave(); }
delete save.daily; // old daily-mode data
// The heart system is gone: drop its leftovers from older saves.
if (save.items) { if (save.items.totem) save.items.clock = (save.items.clock || 0) + save.items.totem; delete save.items.totem; }
if (save.run) delete save.run.hearts;
delete save.ach.totem; delete save.ach.flawless;
let syncReady = false;
const persist = () => {
  save.updatedAt = Date.now();
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch { /* storage blocked */ }
  if (syncReady && cloud.user) cloud.queuePush(save, cloudStats());
};
const totalStars = () => Object.values(save.digs).reduce((a, d) => a + (d.stars || 0), 0);

// ---------------------------------------------------------------- dates / streak
const pad = (n) => String(n).padStart(2, '0');
const dateKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const yesterdayKey = () => { const d = new Date(); d.setDate(d.getDate() - 1); return dateKey(d); };
function currentStreak() {
  return save.lastPlay === dateKey() || save.lastPlay === yesterdayKey() ? save.streak : 0;
}
function bumpStreak() {
  const today = dateKey();
  if (save.lastPlay === today) return false;
  save.streak = save.lastPlay === yesterdayKey() ? save.streak + 1 : 1;
  save.lastPlay = today;
  save.maxStreak = Math.max(save.maxStreak, save.streak);
  return true;
}

// ---------------------------------------------------------------- answer index
function norm(s) {
  return s.toLowerCase().replace(/&/g, 'and').replace(/['’`]/g, '').replace(/[^a-z0-9]+/g, ' ').trim()
    .replace(/^(the|a|an) /, '').replace(/ /g, '');
}
function dep(k) {
  if (k.length > 3) {
    if (k.endsWith('ies')) return k.slice(0, -3) + 'y';
    if (/(ch|sh|x|ss)es$/.test(k)) return k.slice(0, -2);
    if (k.endsWith('s') && !k.endsWith('ss')) return k.slice(0, -1);
  }
  return k;
}
const keyOf = (s) => dep(norm(s));

function lev(a, b) {
  if (Math.abs(a.length - b.length) > 2) return 99;
  const m = a.length, n = b.length;
  let prev = new Array(n + 1), cur = new Array(n + 1);
  for (let j = 0; j <= n; j++) prev[j] = j;
  for (let i = 1; i <= m; i++) {
    cur[0] = i;
    for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    [prev, cur] = [cur, prev];
  }
  return prev[n];
}
const tolerance = (len) => (len >= 9 ? 2 : len >= 5 ? 1 : 0);

const CAT = {};
// Every name in Minecraft (js/mcdict.js), used to explain wrong answers:
// "real, but doesn't fit this prompt" vs "not in Minecraft at all".
const GLOBAL = new Map();
for (const [name, kind] of Object.entries(MC_KINDS)) {
  const k = keyOf(name);
  if (k && !GLOBAL.has(k)) GLOBAL.set(k, { name, kind });
}
for (const cat of CATEGORIES) {
  const N = cat.list.length;
  const s = N <= 8 ? 2.1 : N <= 20 ? 1.5 : 1.2;
  const entries = cat.list.map((raw, i) => {
    const parts = raw.split('|');
    const name = parts[0];
    const jitter = 0.8 + (hashStr(cat.id + name) % 1000) / 1000 * 0.45;
    return { name, keys: [...new Set(parts.map(keyOf))], w: jitter / Math.pow(i + 1, s) };
  });
  const sum = entries.reduce((a, e) => a + e.w, 0);
  for (const e of entries) {
    e.share = e.w / sum;
    for (const k of e.keys) if (!GLOBAL.has(k)) GLOBAL.set(k, { name: e.name, kind: MC_KINDS[e.name] || 'thing' });
  }
  for (const e of entries) e.more = entries.reduce((a, o) => a + (o.share > e.share ? o.share : 0), 0);
  const sorted = [...entries].sort((a, b) => b.share - a.share);
  CAT[cat.id] = { ...cat, entries, top: sorted[0], rarest: sorted[sorted.length - 1] };
}

function matchAnswer(catId, input) {
  const k = keyOf(input);
  if (!k) return null;
  const cat = CAT[catId];
  for (const e of cat.entries) if (e.keys.includes(k)) return e;
  const tol = tolerance(k.length);
  if (tol) {
    let best = null, bd = 99;
    for (const e of cat.entries) for (const ek of e.keys) {
      const d = lev(k, ek);
      if (d < bd && d <= Math.min(tol, tolerance(ek.length))) { bd = d; best = e; }
    }
    if (best) return best;
  }
  return null;
}
// Returns { name, kind, typo } for anything that exists in Minecraft, or null.
function globalName(input) {
  const k = keyOf(input);
  if (!k) return null;
  if (GLOBAL.has(k)) return GLOBAL.get(k);
  const tol = tolerance(k.length);
  if (!tol) return null;
  let best = null, bd = 99;
  for (const [gk, v] of GLOBAL) {
    const d = lev(k, gk);
    if (d < bd && d <= Math.min(tol, tolerance(gk.length))) { bd = d; best = v; }
  }
  return best && { ...best, typo: true };
}
// "Name a HOSTILE mob" -> "a hostile mob"
const promptGoal = (p) => p.replace(/^Name (an?|any|something|some) /i, (m, w) => w.toLowerCase() + ' ').replace(/^Name /i, '').toLowerCase();

// ---------------------------------------------------------------- world (3D)
let world = null;
async function initWorld() {
  try {
    const { World } = await import('./world.js');
    world = new World($('world'));
    world.setTheme(save.world, 1337 + hashStr(save.world));
  } catch (e) {
    console.warn('WebGL world unavailable', e);
    document.body.classList.add('no-webgl');
  }
}

// ---------------------------------------------------------------- particles
const fx = $('fx');
const fctx = fx.getContext('2d');
let parts = [];
function resizeFx() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  fx.width = innerWidth * dpr; fx.height = innerHeight * dpr;
  fctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  fctx.imageSmoothingEnabled = false;
}
window.addEventListener('resize', resizeFx);
resizeFx();

function burst(x, y, colors, count = 24, { speed = 6, size = 7, g = 0.35, life = 60, up = 3 } = {}) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2, s = speed * (0.3 + Math.random());
    parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - up, g, life: life * (0.6 + Math.random() * 0.6), t: 0, size: size * (0.5 + Math.random()), color: colors[Math.floor(Math.random() * colors.length)], rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4 });
  }
}
function confetti(n = 120) {
  const cols = ['#ff5cf0', '#ffd83d', '#3dff6e', '#4ef2e6', '#ff7a3d', '#ffffff'];
  for (let i = 0; i < n; i++) {
    parts.push({ x: Math.random() * innerWidth, y: -20 - Math.random() * 200, vx: (Math.random() - 0.5) * 3, vy: 2 + Math.random() * 3, g: 0.05, life: 240, t: 0, size: 6 + Math.random() * 6, color: cols[i % cols.length], rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3, flutter: true });
  }
}
function homing(x, y, targetEl, color, n, onEach) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, s = 3 + Math.random() * 5;
    parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 2, g: 0, life: 400, t: -i * 2, size: 7 + Math.random() * 4, color, target: targetEl, onArrive: onEach, orb: true, idx: i });
  }
}

// Ambient particles that match the current world.
const AMBIENT = {
  overworld: { colors: ['#fff7a8', '#d8ff9a'], vy: -0.25, glow: true, rate: 0.06 },
  sunset: { colors: ['#ffd27a', '#ffb05a'], vy: -0.3, glow: true, rate: 0.08 },
  cherry: { colors: ['#ffc8e0', '#f2a6c8', '#ffe0ee'], vy: 0.7, glow: false, rate: 0.12, petal: true },
  snowy: { colors: ['#ffffff', '#e6f2ff'], vy: 0.9, glow: false, rate: 0.18 },
  nether: { colors: ['#ff8a3a', '#ffcf5a', '#ff5a2a'], vy: -0.8, glow: true, rate: 0.16 },
  end: { colors: ['#d8b4ff', '#b48cff', '#ffffff'], vy: -0.35, glow: true, rate: 0.1 },
  dappled: { colors: ['#e2603a', '#f2a23a', '#f6dc5a'], vy: 0.8, glow: false, rate: 0.12, petal: true },
  pale: { colors: ['#e3e7e1', '#c3c8c2', '#ff9a3c'], vy: -0.18, glow: true, rate: 0.08 },
  icecaves: { colors: ['#ffffff', '#bfe4ff', '#8cb6ff'], vy: 0.7, glow: true, rate: 0.16 },
  sulfur: { colors: ['#f0dc5a', '#ffe27a', '#c8423a'], vy: -0.45, glow: true, rate: 0.14 },
};
function ambient() {
  const a = AMBIENT[save.world] || AMBIENT.overworld;
  if (Math.random() > a.rate) return;
  const falling = a.vy > 0;
  parts.push({
    x: Math.random() * innerWidth, y: falling ? -10 : innerHeight + 10, vx: (Math.random() - 0.5) * 0.6, vy: a.vy * (0.6 + Math.random() * 0.8),
    g: 0, life: 900, t: 0, size: 2 + Math.random() * 3, color: a.colors[Math.floor(Math.random() * a.colors.length)],
    rot: Math.random() * 6, vr: a.petal ? 0.03 : 0, flutter: a.petal || falling, ambient: true, glow: a.glow,
  });
}

function tickParticles() {
  fctx.clearRect(0, 0, innerWidth, innerHeight);
  ambient();
  const next = [];
  for (const p of parts) {
    p.t++;
    if (p.t < 0) { next.push(p); continue; }
    if (p.target) {
      const r = p.target.getBoundingClientRect();
      const tx = r.left + r.width / 2, ty = r.top + r.height / 2;
      const dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy);
      const pull = Math.min(1.6, p.t / 18);
      p.vx = p.vx * 0.9 + (dx / d) * pull * 2.2;
      p.vy = p.vy * 0.9 + (dy / d) * pull * 2.2;
      if (d < 16 || p.t > p.life) { p.onArrive && p.onArrive(p.idx); continue; }
    } else {
      p.vy += p.g;
      if (p.flutter) p.vx += Math.sin(p.t * 0.05 + p.rot) * 0.03;
      if (p.t > p.life || p.y > innerHeight + 40 || p.y < -60) continue;
    }
    p.x += p.vx; p.y += p.vy; p.rot += p.vr || 0;
    let alpha = p.target ? 1 : clamp(1 - p.t / p.life, 0, 1);
    if (p.ambient) alpha = 0.55 + Math.sin(p.t * 0.08 + p.rot) * 0.3;
    fctx.globalAlpha = alpha;
    if (p.orb || p.glow) {
      fctx.fillStyle = p.color;
      fctx.shadowColor = p.color; fctx.shadowBlur = p.orb ? 12 : 8;
      fctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      fctx.shadowBlur = 0;
      if (p.orb) {
        fctx.fillStyle = 'rgba(255,255,255,0.8)';
        fctx.fillRect(p.x - p.size / 4, p.y - p.size / 4, p.size / 3, p.size / 3);
      }
    } else {
      fctx.save();
      fctx.translate(p.x, p.y); fctx.rotate(p.rot);
      fctx.fillStyle = p.color;
      fctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
      if (!p.ambient) {
        fctx.fillStyle = 'rgba(0,0,0,0.25)';
        fctx.fillRect(-p.size / 2, p.size / 6, p.size, p.size / 3);
      }
      fctx.restore();
    }
    next.push(p);
  }
  fctx.globalAlpha = 1;
  parts = next;
}

function floater(text, x, y, color = '#ffd83d', size = 18) {
  const el = document.createElement('div');
  el.className = 'floater';
  el.textContent = text;
  el.style.left = x + 'px'; el.style.top = y + 'px'; el.style.color = color; el.style.fontSize = size + 'px';
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 1200);
}
const centerOf = (el) => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };

// ---------------------------------------------------------------- UI helpers
function makeCube(size, faces, cls = '') {
  const f = typeof faces === 'string' ? { top: faces, side: faces, bottom: faces } : faces;
  const el = document.createElement('div');
  el.className = 'cube ' + cls;
  el.style.setProperty('--s', size + 'px');
  for (const [c, t] of [['ft', f.side], ['bk', f.side], ['rt', f.side], ['lf', f.side], ['tp', f.top], ['bt', f.bottom]]) {
    const d = document.createElement('div');
    d.className = 'f ' + c;
    d.style.backgroundImage = `url(${texURL(t)})`;
    const crack = document.createElement('div');
    crack.className = 'crack';
    d.appendChild(crack);
    el.appendChild(d);
  }
  return el;
}
function setCubeTex(cube, faces) {
  const f = typeof faces === 'string' ? { top: faces, side: faces, bottom: faces } : faces;
  cube.querySelectorAll('.f').forEach((d) => {
    const t = d.classList.contains('tp') ? f.top : d.classList.contains('bt') ? f.bottom : f.side;
    d.style.backgroundImage = `url(${texURL(t)})`;
  });
}
function setCrack(cube, stage) {
  cube.querySelectorAll('.crack').forEach((c) => { c.style.backgroundImage = stage ? `url(${CRACKS[stage - 1]})` : 'none'; });
}

function bump(el) { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }

function countUp(el, from, to, dur = 700, onStep) {
  const t0 = performance.now();
  let lastShown = from;
  const step = (now) => {
    const p = clamp((now - t0) / dur, 0, 1);
    const v = Math.round(from + (to - from) * (1 - Math.pow(1 - p, 3)));
    el.textContent = v;
    if (onStep && v !== lastShown) onStep(v);
    lastShown = v;
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

function toast(icon, title, text) {
  const t = document.createElement('div');
  t.className = 'toast';
  t.innerHTML = `<span class="ti">${icon}</span><div><small>${title}</small><b>${text}</b></div>`;
  $('toasts').appendChild(t);
  setTimeout(() => t.remove(), 4200);
}

function showScreen(id) {
  document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('active', s.id === id));
  if (id !== 'game') $('danger').classList.remove('on');
}
function openModal(id, quiet) { $(id).classList.add('open'); if (!quiet) sfx.click(); }
function closeModals() { document.querySelectorAll('.modal').forEach((m) => m.classList.remove('open')); }
document.querySelectorAll('.modal').forEach((m) => {
  m.addEventListener('click', (e) => {
    if (e.target === m || e.target.closest('[data-close]')) {
      closeModals(); sfx.click();
      if (m.id === 'howModal' && !save.seenHow) { save.seenHow = true; persist(); }
    }
  });
});

// ---------------------------------------------------------------- progression
const xpNeeded = (lvl) => 80 + lvl * 40;
function updateTopbar() {
  $('lvlNum').textContent = save.level;
  $('xpLevel').textContent = save.level;
  $('playerName').textContent = displayName();
  $('lvlBtn').classList.toggle('signed-in', !!cloud.user);
  $('xpFill').style.width = (save.xp / xpNeeded(save.level)) * 100 + '%';
  $('emeraldNum').textContent = fmtNum(save.emeralds);
  const st = currentStreak();
  $('streakNum').textContent = st;
  $('streakPill').classList.toggle('hot', st >= 3);
  $('muteBtn').textContent = sfx.muted ? '🔇' : '🔊';
  $('questDot').classList.toggle('on', questsClaimable() > 0);
  renderHotbar();
}
const levelQueue = [];
function addXP(n) {
  save.xp += Math.round(n);
  while (save.xp >= xpNeeded(save.level)) {
    save.xp -= xpNeeded(save.level);
    save.level++;
    levelQueue.push(save.level);
  }
  persist();
  updateTopbar();
  bump($('xpLevel'));
  if (levelQueue.length) playLevelUps();
}
let levelBusy = false;
async function playLevelUps() {
  if (levelBusy) return;
  levelBusy = true;
  while (levelQueue.length) {
    const lvl = levelQueue.shift();
    const reward = 10 + lvl * 5;
    $('luNum').textContent = lvl;
    $('luReward').innerHTML = `+${reward} <span class="gem"></span>`;
    const lu = $('levelup');
    lu.classList.remove('on'); void lu.offsetWidth; lu.classList.add('on');
    sfx.levelUp();
    confetti(60);
    world && world.pulse('#80ff20', 0.8);
    addEmeralds(reward, null, true);
    checkAch();
    await sleep(2400);
    lu.classList.remove('on');
  }
  levelBusy = false;
}
function addEmeralds(n, fromXY, silent = false) {
  save.emeralds += n;
  save.totalEmeralds += n;
  persist();
  if (fromXY) {
    const pill = $('emeraldPill');
    const shown = { v: save.emeralds - n };
    const count = Math.min(n, 18);
    const per = n / count;
    homing(fromXY[0], fromXY[1], pill, '#3dff6e', count, () => {
      shown.v = Math.min(save.emeralds, shown.v + per);
      $('emeraldNum').textContent = fmtNum(Math.round(shown.v));
      bump(pill); sfx.coin(Math.floor(Math.random() * 6));
    });
    setTimeout(updateTopbar, 2500);
  } else {
    updateTopbar();
    if (!silent) bump($('emeraldPill'));
  }
}

// ---------------------------------------------------------------- achievements
const ACHS = [
  { id: 'first', i: '⛏️', n: 'First Dig', d: 'Answer your first prompt', t: () => save.answers >= 1 },
  { id: 'gold', i: '🟨', n: 'Shiny!', d: 'Find a Rare (Gold) answer', t: () => save.tiers.gold > 0 },
  { id: 'diamond', i: '💎', n: 'DIAMONDS!', d: 'Find an Epic (Diamond) answer', t: () => save.tiers.diamond > 0 },
  { id: 'emerald', i: '🟩', n: 'Legendary Find', d: 'Find a Legendary (Emerald) answer', t: () => save.tiers.emerald > 0 },
  { id: 'netherite', i: '🟪', n: 'One in a Blockillion', d: 'Find a Netherite answer', t: () => save.tiers.netherite > 0 },
  { id: 'collector', i: '🧺', n: 'Ore Collector', d: 'Find every rarity tier', t: () => Object.values(save.tiers).every((v) => v > 0) },
  { id: 'quests', i: '📜', n: 'Quest Master', d: 'Complete 10 daily quests', t: () => save.questsDone >= 10 },
  { id: 'clutch', i: '⏱️', n: 'Clutch!', d: 'Answer with under 3 seconds left', t: (c) => c.clutch },
  { id: 'combo3', i: '🔥', n: 'On a Roll', d: 'Reach a 3x combo', t: (c) => c.combo >= 3 },
  { id: 'combo5', i: '☄️', n: 'Unstoppable', d: 'Reach a 5x combo', t: (c) => c.combo >= 5 },
  { id: 'dig1', i: '🕳️', n: 'Breaking Ground', d: 'Finish Dig 1', t: () => save.unlocked >= 2 },
  { id: 'dig10', i: '🪨', n: 'Going Deeper', d: 'Reach Dig 10', t: () => save.unlocked >= 10 },
  { id: 'dig25', i: '🧊', n: 'Ice Breaker', d: 'Reach the Ice Caves (Dig 26)', t: () => save.unlocked >= 26 },
  { id: 'dig50', i: '🔥', n: 'Hot Stuff', d: 'Reach the Nether (Dig 46)', t: () => save.unlocked >= 46 },
  { id: 'dig100', i: '🌌', n: 'Into the Void', d: 'Reach Dig 100', t: () => save.unlocked >= 100 },
  { id: 'boss', i: '⚡', n: 'Boss Breaker', d: 'Clear a Boss Dig', t: () => save.bossClears > 0 },
  { id: 'stars3', i: '⭐', n: 'Three Star Miner', d: 'Get 3 stars on a dig', t: () => Object.values(save.digs).some((d) => d.stars >= 3) },
  { id: 'stars30', i: '🌟', n: 'Star Collector', d: 'Collect 30 stars', t: () => totalStars() >= 30 },
  { id: 'perfect', i: '💯', n: 'Perfect Dig', d: 'Answer all 7 prompts in a dig', t: (c) => c.perfect },
  { id: 'named', i: '🪪', n: 'That\'s Me!', d: 'Log in and claim a username', t: () => !!(cloud.profile && cloud.profile.username) },
  { id: 's600', i: '🧠', n: 'Netherite Brain', d: 'Score 600+ in a dig', t: () => save.bestDig >= 600 },
  { id: 'streak3', i: '📆', n: 'Habit Forming', d: 'Reach a 3-day streak', t: () => save.maxStreak >= 3 },
  { id: 'streak7', i: '🗓️', n: 'Dedicated', d: 'Reach a 7-day streak', t: () => save.maxStreak >= 7 },
  { id: 'end10', i: '♾️', n: 'Deep Miner', d: '10 correct in one Endless run', t: (c) => c.endlessCount >= 10 },
  { id: 'end25', i: '🏔️', n: 'Bedrock Bound', d: '25 correct in one Endless run', t: (c) => c.endlessCount >= 25 },
  { id: 'speed', i: '⚡', n: 'Speedrunner', d: 'Answer within 3s in Endless', t: (c) => c.fast },
  { id: 'lvl10', i: '🌠', n: 'Veteran', d: 'Reach level 10', t: () => save.level >= 10 },
  { id: 'lvl25', i: '👑', n: 'Elder Miner', d: 'Reach level 25', t: () => save.level >= 25 },
  { id: 'rich', i: '💰', n: 'Emerald Hoarder', d: 'Earn 1,000 emeralds total', t: () => save.totalEmeralds >= 1000 },
  { id: 'explorer', i: '🧭', n: 'Explorer', d: 'Unlock a new world', t: () => save.worlds.length >= 2 },
  { id: 'allworlds', i: '🌍', n: 'World Hopper', d: 'Unlock every world', t: () => save.worlds.length >= 10 },
];
function checkAch(ctx = {}) {
  for (const a of ACHS) {
    if (save.ach[a.id]) continue;
    let ok = false;
    try { ok = a.t(ctx); } catch { ok = false; }
    if (ok) {
      save.ach[a.id] = Date.now();
      persist();
      setTimeout(() => {
        toast(a.i, 'Achievement unlocked! +15', a.n);
        sfx.achievement();
        addEmeralds(15);
      }, 300);
    }
  }
}

// ---------------------------------------------------------------- game state
let G = null;
let lastFrame = performance.now();

function newRun(n) {
  return { n, answers: [], score: 0 };
}

async function startDig(n) {
  sfx.unlock();
  closeModals();
  n = n || save.unlocked;
  if (n > save.unlocked) return;
  let run = save.run && save.run.n === n ? save.run : newRun(n);
  save.run = run;
  persist();
  const cats = digCategories(n);
  G = {
    mode: 'dig', n, cats, i: run.answers.length, score: run.score, answers: run.answers,
    combo: 0, usedKeys: new Set(run.answers.map((a) => a.cat + ':' + a.name)), boss: isBoss(n),
    replay: !!save.digs[n], record: !save.digs[n],
  };
  showScreen('game');
  $('score').textContent = G.score;
  renderSlots();
  updateCombo();
  $('card').style.display = 'none';
  $('reveal').classList.remove('on');
  if (G.i >= 7) { finishDig(); return; }
  await digIntro(n);
  if (G && G.mode === 'dig' && G.n === n) nextQuestion();
}

async function digIntro(n) {
  const L = layerFor(n);
  const el = $('digIntro');
  $('diNum').textContent = `DIG ${n}`;
  $('diLayer').textContent = (G && G.mode === 'dig' && G.answers.length ? `Continuing · ${G.answers.length}/7 · ` : '') + L.name;
  $('diLayer').style.color = L.color;
  $('diBoss').style.display = isBoss(n) ? '' : 'none';
  el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
  world && world.boost();
  world && world.pulse(isBoss(n) ? '#ffd83d' : L.color, 0.6);
  if (isBoss(n)) { sfx.fanfare(); world && world.quake(1.2); } else sfx.levelUp();
  await sleep(1500);
  el.classList.remove('on');
}

function startEndless() {
  sfx.unlock();
  G = { mode: 'endless', i: 0, score: 0, answers: [], combo: 0, count: 0, recent: [], usedKeys: new Set(), record: true };
  showScreen('game');
  $('score').textContent = 0;
  renderSlots();
  updateCombo();
  nextQuestion();
}

function renderSlots() {
  const s = $('slots');
  s.innerHTML = '';
  if (G.mode === 'endless') {
    s.innerHTML = `<div class="endless-info">MINED ${G.count}<br><span style="opacity:.6">BEST ${save.endlessBest}</span></div>`;
    return;
  }
  for (let i = 0; i < 7; i++) {
    const d = document.createElement('div');
    d.className = 'slot';
    const a = G.answers[i];
    if (a) {
      if (a.tier) { d.style.backgroundImage = `url(${texURL(TIER_TEX[a.tier])})`; d.classList.add('filled'); }
      else d.classList.add('zero');
    } else if (i === G.i) d.classList.add('current');
    s.appendChild(d);
  }
}

function comboMult() { return G.combo >= 2 ? 1 + Math.min(G.combo - 1, 6) * 0.25 : 1; }
function updateCombo() {
  const c = $('combo');
  if (G && G.combo >= 2) {
    c.textContent = `🔥 ${G.combo} COMBO · x${comboMult().toFixed(2)} ${G.mode === 'endless' ? 'SCORE' : 'XP'}`;
    c.classList.add('on');
  } else c.classList.remove('on');
}

function chooseEndlessCat() {
  const maxD = G.count < 3 ? 1 : G.count < 8 ? 2 : 3;
  const pool = CATEGORIES.filter((c) => c.d <= maxD && !G.recent.includes(c.id));
  const c = pool[Math.floor(Math.random() * pool.length)];
  G.recent.push(c.id);
  if (G.recent.length > 8) G.recent.shift();
  return c.id;
}

const formatPrompt = (p) => p.replace(/\b([A-Z][A-Z' ]{1,}[A-Z])\b/g, '<em>$1</em>');

function setChip(cls, text) {
  const c = $('liveChip');
  c.className = 'chip ' + cls;
  c.textContent = text;
}

// Check whether this prompt has live rarity yet, and prefetch per-answer counts if so.
async function refreshLive(cat) {
  setChip('', '');
  if (!live.online) return;
  const q = G;
  const total = await live.total(cat.id);
  if (G !== q || G.cat !== cat || total === null) return;
  if (live.isLive(total)) {
    setChip('live', `📡 LIVE RARITY · ${fmtNum(total)} answers`);
    G.liveTotal = total;
    G.liveCounts = await live.counts(cat.id, cat.entries.map((e) => e.name));
  }
}

function nextQuestion() {
  const catId = G.mode === 'dig' ? G.cats[G.i] : chooseEndlessCat();
  G.cat = CAT[catId];
  G.wrongTried = new Set();
  G.liveCounts = null;
  G.liveTotal = 0;
  G.busy = false;
  const card = $('card');
  $('reveal').classList.remove('on');
  card.style.display = '';
  card.classList.remove('exit', 'enter'); void card.offsetWidth; card.classList.add('enter');
  $('qnum').textContent = G.mode === 'dig' ? `${G.boss ? '⚡ BOSS ' : ''}DIG ${G.n} · ${G.i + 1}/7` : `ENDLESS · DEPTH ${G.count + 1}`;
  $('qico').textContent = G.cat.ico;
  $('prompt').innerHTML = formatPrompt(G.cat.prompt);
  setFeedback('');
  const inp = $('answer');
  inp.value = '';
  inp.disabled = false;
  $('mineBtn').disabled = false;
  setTimeout(() => inp.focus({ preventScroll: true }), 300);
  renderSlots();
  refreshLive(G.cat);
  G.spyUsed = false;
  renderHotbar();
  $('skipBtn').style.display = G.mode === 'dig' ? '' : 'none';
  $('quitBtn').textContent = G.mode === 'endless' ? 'End run' : 'Quit to menu';
  // Every prompt gets the same 25-second timer.
  G.timeMax = QTIME;
  G.timeLeft = QTIME;
  G.lastTick = QTIME;
  G.qStart = performance.now();
  $('timer').classList.add('on');
  renderClock(QTIME, 1);
}

const QTIME = 25;
function renderClock(sec, p) {
  const c = $('clock');
  c.style.setProperty('--p', clamp(p, 0, 1));
  $('clockNum').textContent = Math.max(0, Math.ceil(sec));
  c.classList.toggle('low', sec <= 5);
  c.classList.toggle('mid', sec > 5 && sec <= 10);
}

function setFeedback(text, cls = '') {
  const f = $('feedback');
  f.textContent = text;
  f.className = 'feedback ' + cls;
}

async function onSubmit(e) {
  e.preventDefault();
  if (!G || G.busy) return;
  const val = $('answer').value.trim();
  if (!val) return;
  const k = keyOf(val);
  const entry = matchAnswer(G.cat.id, val);
  if (entry) {
    const usedKey = G.cat.id + ':' + entry.name;
    if (G.usedKeys.has(usedKey)) { setFeedback('You already used that one! Try another.', 'info'); shakeCard(); return; }
    G.usedKeys.add(usedKey);
    await correct(entry);
  } else {
    if (G.wrongTried.has(k)) { setFeedback('Already tried that!', 'info'); shakeCard(); return; }
    G.wrongTried.add(k);
    const real = globalName(val);
    const goal = promptGoal(G.cat.prompt);
    if (real) {
      const kind = /^[aeiou]/i.test(real.kind) ? 'an ' + real.kind : 'a ' + real.kind;
      wrong(`${real.typo ? `Did you mean ${real.name}? ` : ''}${real.name} is ${kind} in Minecraft, but it isn't ${goal}.`);
    } else wrong(`"${val}" isn't in Minecraft. Check the spelling?`);
  }
}

function shakeCard() {
  const c = $('card');
  c.classList.remove('shake', 'enter'); void c.offsetWidth; c.classList.add('shake');
}

function saveRun() {
  if (G.mode !== 'dig') return;
  save.run = { n: G.n, answers: G.answers, score: G.score };
  persist();
}

// A wrong guess costs nothing but time: keep guessing until the clock runs out.
function wrong(msg) {
  sfx.wrong();
  shakeCard();
  setFeedback('✗ ' + msg);
  G.combo = 0;
  updateCombo();
  world && world.pulse('#ff2020', 0.4);
  const [x, y] = centerOf($('answer'));
  burst(x, y, ['#e3242b', '#ff6060', '#7a1010'], 10, { speed: 4, size: 5, life: 35 });
  $('answer').select();
}

function timeUp() {
  G.busy = true;
  $('answer').disabled = true;
  $('mineBtn').disabled = true;
  renderClock(0, 0);
  sfx.wrong();
  shakeCard();
  world && world.pulse('#ff2020', 0.8);
  world && world.quake(0.7);
  const open = G.cat.entries.filter((e) => !G.usedKeys.has(G.cat.id + ':' + e.name));
  const ex = [G.cat.top, G.cat.rarest].filter((e) => open.includes(e)).map((e) => e.name);
  setFeedback(`⏰ Time's up!${ex.length ? ` You could have said ${ex.join(' or ')}.` : ''}`);
  G.combo = 0;
  updateCombo();
  if (G.mode === 'dig') {
    G.answers.push({ cat: G.cat.id, prompt: G.cat.prompt, name: '⏰', tier: null, pts: 0, share: 0 });
    G.i++;
    saveRun();
    setTimeout(() => { if (G && G.mode === 'dig') (G.i >= 7 ? finishDig() : nextQuestion()); }, 2000);
  } else {
    setTimeout(() => { if (G && G.mode === 'endless') finishEndless(); }, 2000);
  }
}

function skip() {
  if (!G || G.busy || G.mode !== 'dig') return;
  sfx.click();
  G.combo = 0;
  updateCombo();
  G.answers.push({ cat: G.cat.id, prompt: G.cat.prompt, name: '—', tier: null, pts: 0, share: 0 });
  G.i++;
  saveRun();
  if (G.i >= 7) finishDig(); else nextQuestion();
}

// Work out rarity: live data when the prompt has enough answers, otherwise the estimate.
// Tier = how much of the prompt's answers were MORE popular than yours (Krillion-style).
function rarityFor(entry, rec) {
  if (rec && live.isLive(rec.total)) {
    const counts = G.liveCounts;
    const blend = (e, c) => (c + e.share * LIVE.prior) / (rec.total + LIVE.prior);
    const mine = blend(entry, rec.count);
    let more = 0;
    for (const e of G.cat.entries) {
      if (e === entry) continue;
      const sh = counts ? blend(e, counts[slugName(e.name)] || 0) : e.share;
      if (sh > mine) more += sh;
    }
    return { more: clamp(more, 0, 1), share: rec.count / rec.total, live: true, count: rec.count, total: rec.total };
  }
  return { more: entry.more, share: entry.share, live: false };
}

function liveInsight(entry, rec) {
  const counts = G.liveCounts;
  if (!counts || !rec) return null;
  counts[slugName(entry.name)] = rec.count;
  const list = G.cat.entries.map((e) => ({ e, c: counts[slugName(e.name)] || 0 }));
  list.sort((a, b) => b.c - a.c);
  const top = list[0];
  const zero = list.filter((x) => x.c === 0);
  const pct = (c) => fmtPct(c / rec.total);
  let s = '';
  if (entry === top.e) s = `That's the #1 most popular answer 😅`;
  else s = `Most said: <b>${top.e.name}</b> (${pct(top.c)})`;
  if (zero.length) s += ` · ${zero.length} answer${zero.length > 1 ? 's' : ''} nobody has found yet 👀`;
  else s += ` · Rarest: <b>${list[list.length - 1].e.name}</b>`;
  return s;
}
const slugName = (n) => n.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'x';

async function correct(entry) {
  G.busy = true;
  G.answeredAt = performance.now();
  $('answer').disabled = true;
  $('mineBtn').disabled = true;
  // Count the answer on the live board while the mining animation plays.
  const livePromise = G.record ? live.record(G.cat.id, entry.name) : Promise.resolve(null);

  const card = $('card');
  card.classList.remove('enter', 'shake'); card.classList.add('exit');
  await sleep(300);
  card.style.display = 'none';
  const rv = $('reveal');
  ['tierName', 'ansName', 'pct', 'pts', 'insight', 'nextBtn', 'rareNote'].forEach((id) => { $(id).className = $(id).className.replace(/\b(show|rainbow)\b/g, '').trim(); });
  $('rareNote').textContent = '';
  $('rays').classList.remove('on');
  rv.classList.add('on');
  const holder = $('revealCube');
  holder.innerHTML = '';
  holder.className = 'cube-holder';
  holder.style.removeProperty('--glow');
  const size = innerWidth < 560 ? 92 : 116;
  const L = G.mode === 'dig' ? layerFor(G.n) : null;
  const baseTex = L ? L.tex : G.count > 10 ? 'deepslate' : 'stone';
  const cube = makeCube(size, baseTex, 'idle');
  holder.appendChild(cube);
  for (let h = 1; h <= 3; h++) {
    await sleep(h === 1 ? 120 : 200);
    setCrack(cube, h);
    cube.classList.remove('hit'); void cube.offsetWidth; cube.classList.add('hit');
    sfx.dig(h);
    const [cx, cy] = centerOf(cube);
    burst(cx, cy, ['#7d7d7d', '#5a5a5a', '#9a9a9a'], 6, { speed: 4, size: 6, life: 30 });
  }
  const rec = await Promise.race([livePromise, sleep(1200).then(() => null)]);
  await sleep(120);

  // ---- scoring ----
  const rar = rarityFor(entry, rec);
  const tier = tierFor(rar.more);
  const tIdx = TIERS.indexOf(tier);
  G.combo = tIdx >= 2 ? G.combo + 1 : 0;
  const mult = comboMult();
  let pts = tier.pts;
  const elapsed = (G.answeredAt - G.qStart) / 1000;
  const left = G.timeMax - elapsed;
  const speedBonus = Math.round(clamp(1 - elapsed / G.timeMax, 0, 1) * 25);
  const fast = elapsed <= 3, clutch = left < 3;
  if (G.mode === 'endless') {
    pts = Math.round(pts * mult) + speedBonus;
    G.count++;
  }
  G.score += pts;
  G.answers.push({ cat: G.cat.id, prompt: G.cat.prompt, name: entry.name, tier: tier.id, pts, share: rar.share, live: rar.live });
  save.answers++;
  save.tiers[tier.id]++;
  if (G.mode === 'dig') G.i++;
  saveRun();
  persist();

  // ---- reveal ----
  const [cx, cy] = centerOf(cube);
  sfx.breakBlock();
  burst(cx, cy, ['#7d7d7d', '#5a5a5a', '#9a9a9a', '#6a6a6a'], 40, { speed: 9, size: 10, life: 50 });
  burst(cx, cy, [tier.color, '#ffffff'], 18 + tIdx * 10, { speed: 7 + tIdx, size: 7, life: 70, g: 0.2 });
  setCrack(cube, 0);
  setCubeTex(cube, TIER_TEX[tier.id]);
  cube.classList.remove('idle', 'hit'); void cube.offsetWidth; cube.classList.add('pop');
  if (tIdx >= 2) { holder.classList.add('glow'); holder.style.setProperty('--glow', tier.color); }
  sfx.reveal(tIdx);
  world && world.pulse(tier.color, 0.3 + tIdx * 0.15);
  if (tIdx >= 3) { world && world.quake(tIdx * 0.5); world && world.boost(); }
  if (tIdx >= 2) { $('rays').style.setProperty('--ray', hexA(tier.color, 0.35)); $('rays').classList.add('on'); }
  if (tIdx >= 5) { confetti(160); setTimeout(() => sfx.fanfare(), 600); }
  else if (tIdx >= 4) confetti(70);

  await sleep(250);
  const tn = $('tierName');
  tn.textContent = tIdx === 5 ? '★ ONE IN A BLOCKILLION ★' : `${tier.name.toUpperCase()} · ${tier.ore.toUpperCase()}`;
  tn.style.color = tier.color;
  tn.classList.add('show');
  if (tIdx === 5) tn.classList.add('rainbow');
  await sleep(180);
  $('ansName').textContent = entry.name;
  $('ansName').classList.add('show');
  await sleep(150);
  $('pct').textContent = rar.live
    ? `📡 ${fmtNum(rar.count)} of ${fmtNum(rar.total)} players said this (${fmtPct(rar.share)})`
    : tier.flavor;
  $('pct').classList.add('show');
  if (rar.live && rar.count <= 3 && rar.total >= 50) {
    $('rareNote').textContent = `🔥 Only ${rar.count} player${rar.count > 1 ? 's have' : ' has'} ever said this!`;
    $('rareNote').classList.add('show');
  }
  questEvent('answer', 1);
  questEvent('tier', tIdx);
  questEvent('combo', G.combo);
  if (elapsed <= 5) questEvent('fast', 1);
  await sleep(150);
  const ptsEl = $('pts');
  ptsEl.textContent = '+0';
  ptsEl.classList.add('show');
  countUp({ set textContent(v) { ptsEl.textContent = '+' + v; } }, 0, pts, 500 + tIdx * 80, (v) => { if (v % 10 === 0) sfx.orb(v / 10); });
  countUp($('score'), G.score - pts, G.score, 700);
  bump($('score').parentElement);
  updateCombo();
  if (G.combo >= 2) { sfx.combo(G.combo); floater(`COMBO x${G.combo}!`, cx, cy - 90, '#ff9a2e', 20); }
  if (speedBonus > 0) floater(`+${speedBonus} SPEED${G.mode === 'dig' ? ' XP' : ''}`, cx + 90, cy - 40, '#4ef2e6', 14);

  const xpGain = Math.round((tier.pts + speedBonus) * mult);
  homing(cx, cy, $('xpFill').parentElement, '#b5ff5a', clamp(Math.round(xpGain / 8), 3, 16), (i) => sfx.orb(i));
  setTimeout(() => addXP(xpGain), 900);
  setTimeout(() => addEmeralds(tier.em * (G && G.boss ? 2 : 1), [cx, cy]), 250);

  await sleep(300);
  let ins = liveInsight(entry, rec);
  if (!ins) {
    const top = G.cat.top, rare = G.cat.rarest;
    if (entry === rare) ins = `🏆 That's the <b>rarest</b> answer on the board!`;
    else if (entry === top) ins = `Everyone says that one 😅 · Rarest: <b>${rare.name}</b>`;
    else ins = `Most common: <b>${top.name}</b> · Rarest: <b>${rare.name}</b>`;
  }
  $('insight').innerHTML = ins + `<br><span style="opacity:.7">${G.cat.entries.length} valid answers${rar.live ? ' · 📡 live rarity' : ''}</span>`;
  $('insight').classList.add('show');
  await sleep(200);
  $('nextBtn').textContent = G.mode === 'dig' && G.i >= 7 ? 'RESULTS ▶' : 'NEXT ▶';
  $('nextBtn').classList.add('show');
  $('nextBtn').focus({ preventScroll: true });
  if (G.mode === 'endless') renderSlots();
  G.readyNext = true;
  checkAch({ combo: G.combo, endlessCount: G.mode === 'endless' ? G.count : 0, fast, clutch });
}

function hexA(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}
function fmtPct(s) {
  const p = s * 100;
  if (p < 0.1) return '<0.1%';
  if (p < 10) return p.toFixed(1) + '%';
  return Math.round(p) + '%';
}

function onNext() {
  if (!G || !G.readyNext) return;
  G.readyNext = false;
  sfx.click();
  if (G.mode === 'dig' && G.i >= 7) { finishDig(); return; }
  nextQuestion();
}

// ---------------------------------------------------------------- finishing
const RANKS = [
  [650, 'Netherite Legend', '#ff5cf0'], [550, 'Diamond Delver', '#4ef2e6'], [450, 'Gold Rusher', '#ffd83d'],
  [350, 'Iron Prospector', '#e8c9a8'], [250, 'Stone Miner', '#bbbbbb'], [150, 'Wood Puncher', '#c8a060'], [0, 'Dirt Digger', '#a07850'],
];
const rankFor = (score, scale = 1) => RANKS.find(([min]) => score >= min * scale);
let lastResult = null;

function finishDig() {
  const n = G.n;
  const passed = G.answers.some((a) => a.tier);
  const perfect = G.answers.length >= 7 && G.answers.every((a) => a.tier);
  while (G.answers.length < 7) {
    const c = G.cats[G.answers.length];
    G.answers.push({ cat: c, prompt: CAT[c].prompt, name: '—', tier: null, pts: 0, share: 0 });
  }
  save.run = null;
  const prev = save.digs[n];
  let stars = 0, firstClear = false, newBest = false, streakUp = false;
  if (passed) {
    stars = starsFor(G.score);
    firstClear = !prev;
    newBest = !prev || G.score > prev.best;
    save.digs[n] = { best: Math.max(prev ? prev.best : 0, G.score), stars: Math.max(prev ? prev.stars : 0, stars) };
    if (firstClear) {
      save.unlocked = Math.max(save.unlocked, n + 1);
      if (isBoss(n)) save.bossClears++;
    }
    save.played++;
    save.totalScore += G.score;
    save.bestDig = Math.max(save.bestDig, G.score);
    streakUp = bumpStreak();
    questEvent('dig', 1);
    questEvent('score', G.score);
    if (perfect) questEvent('perfect', 1);
  }
  persist();
  lastResult = { mode: 'dig', n, score: G.score, answers: G.answers, passed, stars, firstClear, newBest, record: G.record };
  if (passed) checkAch({ perfect });
  updateTopbar();
  if (streakUp && save.streak > 1) setTimeout(() => { toast('🔥', 'Streak extended!', `${save.streak} days in a row`); bump($('streakPill')); }, 1800);
  showResults();
}

function finishEndless() {
  const prevBest = save.endlessBest;
  const isBest = G.score > prevBest;
  if (isBest) save.endlessBest = G.score;
  save.endlessBestCount = Math.max(save.endlessBestCount, G.count);
  persist();
  sfx.gameOver();
  lastResult = { mode: 'endless', score: G.score, answers: G.answers, count: G.count, isBest, prevBest };
  questEvent('endless', G.count);
  showResults();
}

function renderResRow(answers) {
  const row = $('resRow');
  row.innerHTML = '';
  answers.forEach((a, i) => {
    const wrap = document.createElement('div');
    wrap.style.perspective = '300px';
    const cube = makeCube(40, a.tier ? TIER_TEX[a.tier] : 'bedrock', 'mini');
    cube.style.transform = 'rotateX(-24deg) rotateY(35deg) scale(0)';
    cube.style.transition = 'transform 0.5s cubic-bezier(.2,1.6,.4,1)';
    wrap.appendChild(cube);
    row.appendChild(wrap);
    setTimeout(() => {
      cube.style.transform = 'rotateX(-24deg) rotateY(35deg) scale(1)';
      sfx.dig(i);
      const [x, y] = centerOf(cube);
      if (a.tier) burst(x, y, [tierById(a.tier).color], 8, { speed: 4, size: 5, life: 30 });
    }, 400 + i * 160);
  });
}
function renderResList(answers) {
  $('resList').style.display = answers.length ? '' : 'none';
  $('resList').innerHTML = answers.map((a) => {
    const t = tierById(a.tier);
    const col = t ? t.color : '#888';
    return `<div class="res-item"><span class="q">${CAT[a.cat] ? CAT[a.cat].ico + ' ' : ''}${a.prompt.replace(/^Name (a |an |any )?/, '')}</span><span class="a" style="color:${col}">${a.name}${a.live ? ' 📡' : ''}</span><span class="p" style="color:${col}">${a.pts}</span></div>`;
  }).join('');
}
function renderStars(n, max = 3) {
  const el = $('resStars');
  el.innerHTML = '';
  for (let i = 0; i < max; i++) {
    const s = document.createElement('span');
    s.className = 'star' + (i < n ? ' on' : '');
    s.textContent = '★';
    el.appendChild(s);
    if (i < n) setTimeout(() => {
      s.classList.add('pop');
      sfx.reveal(i + 1);
      const [x, y] = centerOf(s);
      burst(x, y, ['#ffd83d', '#fff4a0', '#ffffff'], 16, { speed: 6, size: 6, life: 40 });
    }, 1600 + i * 380);
  }
}

function showResults() {
  const R = lastResult;
  showScreen('results');
  $('resBeat').textContent = '';
  $('tip').textContent = '💡 ' + TIPS[Math.floor(Math.random() * TIPS.length)];
  countUp($('resScore'), 0, R.score, 1400, (v) => { if (v % 25 === 0) sfx.orb(Math.floor(v / 25)); });
  if (R.mode === 'dig') {
    const L = layerFor(R.n);
    $('resTitle').textContent = R.passed ? `${isBoss(R.n) ? '⚡ BOSS ' : ''}DIG #${R.n} COMPLETE!` : `💥 DIG #${R.n} FAILED`;
    $('resTitle').style.color = R.passed ? '' : '#ff6060';
    $('resMax').textContent = '/700';
    const [, rankName, rankColor] = rankFor(R.score);
    $('resRank').textContent = R.passed ? rankName + (R.newBest && !R.firstClear ? ' · NEW BEST!' : '') : 'Find at least one answer to clear a dig';
    $('resRank').style.color = R.passed ? rankColor : '#ff9a9a';
    renderStars(R.stars);
    renderResRow(R.answers);
    renderResList(R.answers);
    setupChest(R.passed && R.firstClear ? 'dig' : null, R.score);
    $('nextDigBtn').style.display = R.passed ? '' : 'none';
    $('nextDigBtn').textContent = `⛏️ Dig #${R.n + 1} ▶`;
    $('retryBtn').style.display = '';
    $('retryBtn').textContent = R.passed ? '🔁 Replay' : '🔁 Retry';
    $('retryBtn').classList.toggle('primary', !R.passed);
    $('shareBtn').style.display = R.passed ? '' : 'none';
    $('nextDaily').textContent = R.passed
      ? (R.firstClear ? `🔓 Dig #${R.n + 1} unlocked${layerFor(R.n + 1) !== L ? ` · NEW LAYER: ${layerFor(R.n + 1).name}!` : ''}` : `Best on this dig: ${save.digs[R.n].best}`)
      : '';
    if (R.passed && R.score >= 450) setTimeout(() => { confetti(140); sfx.fanfare(); }, 1400);
    if (R.passed && R.firstClear && layerFor(R.n + 1) !== L) setTimeout(() => toast('🗺️', 'New layer reached!', layerFor(R.n + 1).name), 2600);
    if (R.passed) loadPercentile(R);
  } else {
    $('resTitle').textContent = R.isBest && R.score > 0 ? '★ NEW PERSONAL BEST! ★' : 'ENDLESS MINE · GAME OVER';
    $('resTitle').style.color = '';
    $('resMax').textContent = ' pts';
    const [, rankName, rankColor] = rankFor(R.score, 1.6);
    $('resRank').textContent = `${rankName} · ${R.count} mined`;
    $('resRank').style.color = rankColor;
    $('resStars').innerHTML = '';
    if (R.isBest && R.score > 0) setTimeout(() => { confetti(200); sfx.fanfare(); world && world.boost(); }, 1400);
    renderResRow(R.answers.slice(-10));
    renderResList(R.answers.slice(-10));
    setupChest(R.count >= 5 ? 'endless' : null, R.score);
    $('nextDigBtn').style.display = '';
    $('nextDigBtn').textContent = `⛏️ Dig #${save.unlocked} ▶`;
    $('retryBtn').style.display = '';
    $('retryBtn').textContent = '🔁 Play Again';
    $('retryBtn').classList.remove('primary');
    $('shareBtn').style.display = R.count > 0 ? '' : 'none';
    $('nextDaily').textContent = R.isBest ? `Previous best: ${R.prevBest}` : `Best: ${save.endlessBest}`;
  }
  updateMenu();
}

async function loadPercentile(R) {
  if (!live.online) return;
  const res = await live.digScore(R.n, R.score, R.record);
  if (!res || lastResult !== R) return;
  const el = $('resBeat');
  if (res.plays >= LIVE.minPlaysForPercentile) {
    const pct = Math.round(res.beat * 100);
    el.innerHTML = `🏅 You beat <b>${pct}%</b> of ${fmtNum(res.plays)} players on this dig`;
    if (pct >= 90) el.innerHTML += ' 🔥';
  } else if (res.plays > 0) {
    el.innerHTML = `📡 ${res.plays} player${res.plays > 1 ? 's have' : ' has'} finished this dig so far`;
  }
  el.classList.add('show');
}

function setupChest(kind, score) {
  const area = $('chestArea');
  const chest = $('chest');
  chest.classList.remove('open', 'shaking');
  if (!kind) { area.classList.add('hidden'); return; }
  area.classList.remove('hidden');
  $('chestHint').textContent = 'Tap the chest to open!';
  let opened = false;
  chest.onclick = async () => {
    if (opened) return;
    opened = true;
    sfx.unlock();
    chest.classList.add('shaking');
    for (let i = 0; i < 5; i++) { sfx.dig(i); await sleep(110); }
    chest.classList.remove('shaking');
    chest.classList.add('open');
    sfx.chestOpen();
    const r = Math.random();
    let amt, label;
    if (r < 0.015) { amt = 400; label = '💥 JACKPOT!'; }
    else if (r < 0.1) { amt = 100 + Math.floor(Math.random() * 60); label = '✨ Big haul!'; }
    else if (r < 0.4) { amt = 40 + Math.floor(Math.random() * 30); label = 'Nice!'; }
    else { amt = 15 + Math.floor(Math.random() * 15); label = 'Loot!'; }
    amt += Math.floor(score / (kind === 'dig' ? 25 : 40));
    if (lastResult && lastResult.n && isBoss(lastResult.n)) { amt *= 2; label = '⚡ BOSS LOOT! ' + label; }
    const [x, y] = centerOf(chest);
    burst(x, y - 20, ['#3dff6e', '#17dd62', '#ffd83d', '#ffffff'], 40 + Math.min(amt, 200) / 3, { speed: 8, size: 8, life: 60, up: 6 });
    if (amt >= 100) { confetti(amt >= 400 ? 220 : 90); sfx.fanfare(); world && world.quake(1.5); }
    $('chestHint').innerHTML = `${label} +${amt} <span class="gem"></span>`;
    addEmeralds(amt, [x, y - 20]);
    setTimeout(() => checkAch(), 2600);
  };
}

async function share() {
  sfx.click();
  const url = location.origin + location.pathname;
  const R = lastResult;
  if (!R) return;
  const blocks = R.answers.slice(-14).map((a) => (a.tier ? tierById(a.tier).emoji : '⬜')).join('');
  let text;
  if (R.mode === 'endless') {
    text = `♾️ Blockillion Endless: ${R.score} pts (${R.count} mined)\n${blocks}\nCan you beat it? ${url}`;
  } else {
    const stars = '⭐'.repeat(R.stars);
    const nether = R.answers.some((a) => a.tier === 'netherite');
    const beat = $('resBeat').textContent.match(/(\d+)%/);
    text = `⛏️ Blockillion Dig #${R.n} ${stars}\n${R.score}/700 ${blocks}\n${beat ? `Beat ${beat[1]}% of players` : ''}${nether ? '\n🟪 Found a One in a Blockillion answer!' : ''}\n${url}`;
  }
  try {
    if (navigator.share && /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent)) await navigator.share({ text });
    else { await navigator.clipboard.writeText(text); toast('📋', 'Copied to clipboard', 'Paste it to brag!'); }
  } catch {
    try { await navigator.clipboard.writeText(text); toast('📋', 'Copied to clipboard', 'Paste it to brag!'); } catch { prompt('Copy your result:', text); }
  }
}

// ---------------------------------------------------------------- menu, map & modals
function buildLogo() {
  const logo = $('logo');
  logo.innerHTML = '';
  [...'BLOCKILLION'].forEach((ch, i) => {
    const s = document.createElement('span');
    s.textContent = ch;
    if (i >= 5) s.className = 'ill';
    s.style.animationDelay = (i * 0.09) + 's';
    logo.appendChild(s);
  });
  const lc = $('logoCube');
  lc.innerHTML = '';
  lc.style.perspective = '400px';
  const wrap = document.createElement('div');
  wrap.className = 'bob';
  const cube = makeCube(64, layerFor(save.unlocked).tex, 'spin');
  wrap.appendChild(cube);
  lc.appendChild(wrap);
  let i = 0;
  const faces = [layerFor(save.unlocked).tex, 'ore_diamond', 'ore_emerald', 'ore_gold', 'ore_netherite', { top: 'log_top', side: 'log', bottom: 'log_top' }];
  lc.onclick = () => {
    i = (i + 1) % faces.length;
    setCubeTex(cube, faces[i]);
    sfx.dig(i);
    const [x, y] = centerOf(cube);
    burst(x, y, ['#7d7d7d', '#6aad3d', '#4ef2e6', '#ffd83d'], 14, { speed: 5, size: 7 });
  };
  $('splash').textContent = SPLASHES[Math.floor(Math.random() * SPLASHES.length)];
}

function updateMenu() {
  const n = save.unlocked;
  const run = save.run && save.run.n === n && save.run.answers.length ? save.run : null;
  const L = layerFor(n);
  $('digBtnTitle').textContent = run ? `Continue Dig #${n}` : `${isBoss(n) ? '⚡ Boss ' : ''}Dig #${n}`;
  $('digSub').textContent = run ? `${run.answers.length}/7 done · ${run.score} pts` : `${L.name} · ⭐ ${totalStars()} stars collected`;
  $('endlessSub').textContent = `One miss on the clock and it's over · Best: ${save.endlessBest}`;
  updateTopbar();
}

async function loadWorldCount() {
  if (!live.online) return;
  const n = await live.globalAnswers();
  if (n && n > 0) {
    $('worldCount').innerHTML = `🌍 <b>${fmtNum(n)}</b> answers mined by players worldwide`;
    $('worldCount').classList.add('show');
  }
}

function renderMap() {
  const path = $('mapPath');
  path.innerHTML = '';
  const cur = save.unlocked;
  const from = Math.max(1, cur - 40);
  const to = cur + 12;
  let section = null, lastLayer = null;
  $('mapDepth').textContent = `DEPTH ${cur}`;
  $('mapLayer').textContent = layerFor(cur).name;
  $('mapStars').textContent = `⭐ ${totalStars()}`;
  if (from > 1) {
    const more = document.createElement('div');
    more.className = 'map-more';
    more.textContent = `⬆ ${from - 1} digs above`;
    path.appendChild(more);
  }
  let curEl = null;
  for (let n = from; n <= to; n++) {
    const L = layerFor(n);
    if (L !== lastLayer) {
      section = document.createElement('div');
      section.className = 'map-section';
      section.style.setProperty('--bgtex', `url(${texURL(L.bg)})`);
      const banner = document.createElement('div');
      banner.className = 'map-banner';
      banner.style.color = L.color;
      banner.textContent = `— ${L.name.toUpperCase()} —`;
      section.appendChild(banner);
      path.appendChild(section);
      lastLayer = L;
    }
    const d = save.digs[n];
    const state = d ? 'done' : n === cur ? 'current' : 'locked';
    const node = document.createElement('button');
    node.className = `map-node ${state}${isBoss(n) ? ' boss' : ''}`;
    node.style.setProperty('--x', `${Math.round(Math.sin(n * 0.9) * Math.min(150, innerWidth * 0.28))}px`);
    const cw = document.createElement('div');
    cw.className = 'node-cube';
    const tex = d ? (d.stars >= 3 ? 'ore_diamond' : d.stars === 2 ? 'ore_gold' : L.tex) : L.tex;
    cw.appendChild(makeCube(isBoss(n) ? 54 : 44, tex, state === 'current' ? 'spin' : 'idle'));
    node.appendChild(cw);
    const label = document.createElement('div');
    label.className = 'node-label';
    label.innerHTML = `${isBoss(n) ? '⚡' : ''}${n}<span class="node-stars">${d ? '★'.repeat(d.stars) + '☆'.repeat(3 - d.stars) : state === 'current' ? 'PLAY' : '🔒'}</span>`;
    node.appendChild(label);
    node.onclick = () => {
      if (n > cur) {
        node.classList.remove('nope'); void node.offsetWidth; node.classList.add('nope');
        sfx.wrong();
        return;
      }
      sfx.click();
      startDig(n);
    };
    section.appendChild(node);
    if (n === cur) curEl = node;
  }
  const end = document.createElement('div');
  end.className = 'map-more';
  end.textContent = '⬇ ∞ the digs never end…';
  path.appendChild(end);
  requestAnimationFrame(() => curEl && curEl.scrollIntoView({ block: 'center' }));
}

let THEMES = null;
function renderItemShop() {
  const grid = $('itemGrid');
  grid.innerHTML = '';
  for (const [id, it] of Object.entries(ITEMS)) {
    const el = document.createElement('div');
    el.className = 'shop-item';
    el.innerHTML = `<img class="item-ic" src="${itemIcon(id)}" alt=""><div class="name">${it.name}</div><div class="desc">${it.desc}</div><div class="own">You have ${save.items[id] || 0}</div>`;
    const btn = document.createElement('button');
    btn.className = 'mc-btn gold';
    btn.innerHTML = `Buy ${it.price} <span class="gem"></span>`;
    btn.disabled = save.emeralds < it.price;
    btn.onclick = () => {
      if (save.emeralds < it.price) return;
      save.emeralds -= it.price;
      save.items[id] = (save.items[id] || 0) + 1;
      persist();
      sfx.coin(3);
      const [x, y] = centerOf(btn);
      burst(x, y, ['#f2c22e', '#ffffff'], 12, { speed: 4, size: 5, life: 30 });
      updateTopbar();
      renderItemShop();
      renderShop();
    };
    el.appendChild(btn);
    grid.appendChild(el);
  }
}

async function renderShop() {
  if (!THEMES) THEMES = (await import('./world.js').catch(() => ({ THEMES: null }))).THEMES;
  const grid = $('shopGrid');
  grid.innerHTML = '';
  if (!THEMES) { grid.textContent = '3D worlds need WebGL, which your browser does not support.'; return; }
  for (const [id, t] of Object.entries(THEMES)) {
    const owned = save.worlds.includes(id);
    const item = document.createElement('div');
    item.className = 'shop-item' + (save.world === id ? ' equipped' : '') + (owned ? '' : ' locked');
    const cubeTex = {
      overworld: { top: 'grass_top', side: 'grass_side', bottom: 'dirt' }, sunset: 'sand', cherry: 'cherry_leaves', snowy: { top: 'snow', side: 'snow_side', bottom: 'dirt' },
      nether: { top: 'nylium_top', side: 'nylium_side', bottom: 'netherrack' }, end: 'endstone', dappled: 'poplar_orange',
      pale: { top: 'pale_moss', side: 'pale_moss_side', bottom: 'dirt' }, icecaves: 'packed_ice', sulfur: { top: 'sulfur', side: 'cinnabar', bottom: 'sulfur' },
    }[id] || t.icon;
    const cube = document.createElement('div');
    cube.className = 'cube-wrap';
    cube.appendChild(makeCube(56, cubeTex, 'spin'));
    const name = document.createElement('div');
    name.className = 'name';
    name.textContent = t.name;
    if (t.isNew) { const nb = document.createElement('span'); nb.className = 'new-badge'; nb.textContent = 'NEW'; name.appendChild(nb); }
    const btn = document.createElement('button');
    btn.className = 'mc-btn' + (owned ? '' : ' primary');
    if (save.world === id) { btn.textContent = '✓ Equipped'; btn.disabled = true; }
    else if (owned) btn.textContent = 'Equip';
    else {
      btn.innerHTML = `Buy ${t.price} <span class="gem"></span>`;
      if (save.emeralds < t.price) btn.disabled = true;
    }
    btn.onclick = () => {
      if (!owned) {
        if (save.emeralds < t.price) return;
        save.emeralds -= t.price;
        save.worlds.push(id);
        sfx.fanfare();
        confetti(100);
        toast('🌍', 'World unlocked!', t.name);
      } else sfx.click();
      save.world = id;
      persist();
      updateTopbar();
      world && world.setTheme(id, 1337 + hashStr(id));
      world && world.boost();
      checkAch();
      renderShop();
    };
    item.append(cube, name, btn);
    grid.appendChild(item);
  }
}

function renderStats() {
  const avg = save.played ? Math.round(save.totalScore / save.played) : 0;
  const stats = [
    [save.unlocked, 'Current dig'], [totalStars(), 'Stars'], [save.bestDig, 'Best dig score'],
    [currentStreak(), 'Day streak'], [save.maxStreak, 'Best streak'], [save.endlessBest, 'Endless best'],
    [save.answers, 'Answers mined'], [avg, 'Avg dig score'], [save.questsDone, 'Quests done'],
  ];
  $('statsGrid').innerHTML = stats.map(([v, l]) => `<div class="stat"><b>${fmtNum(v)}</b><span>${l}</span></div>`).join('');
  $('oreCollection').innerHTML = TIERS.map((t) => `<div class="ore-col"><div class="ic" style="background-image:url(${texURL(TIER_TEX[t.id])})"></div><span style="color:${t.color}">${save.tiers[t.id]}</span><br><small style="opacity:.7">${t.ore}</small></div>`).join('');
  const got = ACHS.filter((a) => save.ach[a.id]).length;
  $('achCount').textContent = `${got}/${ACHS.length}`;
  $('achGrid').innerHTML = ACHS.map((a) => `<div class="ach ${save.ach[a.id] ? '' : 'locked'}"><span class="ai">${a.i}</span><div><b>${a.n}</b>${a.d}</div></div>`).join('');
}

function renderTierTable() {
  $('tierTable').innerHTML = TIERS.map((t) => `<div class="tier-cell"><div class="ic" style="background-image:url(${texURL(TIER_TEX[t.id])})"></div><div><span style="color:${t.color}">${t.id === 'netherite' ? '1 in a Blockillion' : t.name}</span><b style="color:${t.color}">${t.pts} PTS</b></div></div>`).join('');
}

function goMenu() {
  sfx.click();
  G = null;
  showScreen('menu');
  buildLogo();
  updateMenu();
}

// ---------------------------------------------------------------- items & hotbar
function renderHotbar() {
  const hb = $('hotbar');
  if (!hb) return;
  hb.innerHTML = '';
  const inGame = G && $('game').classList.contains('active') && !G.busy;
  for (const [id, it] of Object.entries(ITEMS)) {
    const n = save.items[id] || 0;
    const b = document.createElement('button');
    b.className = 'hslot' + (n ? '' : ' empty');
    const usable = n > 0 && inGame && ((id === 'spyglass' && !G.spyUsed) || id === 'clock');
    if (usable) b.classList.add('usable');
    b.innerHTML = `<span class="k">${it.key}</span><img src="${itemIcon(id)}" alt="${it.name}">${n ? `<span class="n">${n}</span>` : ''}<span class="hint-tip">${it.name}: ${it.desc}</span>`;
    b.onclick = () => useItem(id, b);
    hb.appendChild(b);
  }
  TIERS.forEach((t, i) => {
    const b = document.createElement('button');
    b.className = 'hslot' + (i === 0 ? ' sep' : '');
    const n = save.tiers[t.id] || 0;
    b.innerHTML = `<div class="ic" style="background-image:url(${texURL(TIER_TEX[t.id])});${n ? '' : 'opacity:.3;filter:grayscale(1)'}"></div>${n ? `<span class="n">${n > 999 ? '999+' : n}</span>` : ''}<span class="hint-tip">${t.ore} answers found: ${n}</span>`;
    b.onclick = () => { renderStats(); openModal('statsModal'); };
    hb.appendChild(b);
  });
}

function useItem(id, el) {
  sfx.unlock();
  const n = save.items[id] || 0;
  const inGame = G && $('game').classList.contains('active') && !G.busy;
  if (!n) { toast('🛒', 'Out of ' + ITEMS[id].name, 'Buy more in the Shop'); sfx.wrong(); return; }
  if (!inGame) { toast('🎒', ITEMS[id].name, 'Use it while answering a prompt'); return; }
  if (id === 'spyglass') {
    if (G.spyUsed) return;
    const pool = G.cat.entries.filter((e) => e.more >= 0.85 && !G.usedKeys.has(G.cat.id + ':' + e.name));
    const pick = (pool.length ? pool : G.cat.entries)[Math.floor(Math.random() * (pool.length || G.cat.entries.length))];
    const hint = pick.name.split(' ').map((w) => w[0].toUpperCase() + ' _'.repeat(Math.max(0, w.length - 1))).join('   ');
    setFeedback(`🔭 Try: ${hint}  (${pick.name.replace(/[^A-Za-z0-9]/g, '').length} letters)`, 'hint');
    G.spyUsed = true;
    questEvent('spyglass', 1);
  } else if (id === 'clock') {
    G.qStart += 10000;
    floater('+10s', ...centerOf($('clock')), '#ffd83d', 24);
  }
  save.items[id] = n - 1;
  persist();
  sfx.reveal(1);
  const [x, y] = centerOf(el);
  burst(x, y, ['#ffffff', '#f2c22e', '#9fd7ff'], 14, { speed: 5, size: 5, life: 30 });
  renderHotbar();
  $('answer').focus({ preventScroll: true });
}

// ---------------------------------------------------------------- daily quests
const QUEST_POOL = [
  { id: 'ans10', i: '⛏️', t: 'Mine 10 answers', goal: 10, ev: 'answer', r: 30 },
  { id: 'ans20', i: '⛏️', t: 'Mine 20 answers', goal: 20, ev: 'answer', r: 50 },
  { id: 'gold3', i: '🟨', t: 'Find 3 Rare (Gold) or better answers', goal: 3, ev: 'tier', min: 2, r: 40 },
  { id: 'dia2', i: '💎', t: 'Find 2 Epic (Diamond) or better answers', goal: 2, ev: 'tier', min: 3, r: 60 },
  { id: 'em1', i: '🟩', t: 'Find a Legendary (Emerald) or better answer', goal: 1, ev: 'tier', min: 4, r: 70 },
  { id: 'net1', i: '🟪', t: 'Find a One in a Blockillion answer', goal: 1, ev: 'tier', min: 5, r: 100 },
  { id: 'dig1', i: '🕳️', t: 'Clear a dig', goal: 1, ev: 'dig', r: 25 },
  { id: 'dig3', i: '🕳️', t: 'Clear 3 digs', goal: 3, ev: 'dig', r: 70 },
  { id: 'combo3', i: '🔥', t: 'Reach a 3x combo', goal: 3, ev: 'combo', max: true, r: 50 },
  { id: 's400', i: '🏅', t: 'Score 400+ in a dig', goal: 400, ev: 'score', max: true, r: 60 },
  { id: 'perf', i: '💯', t: 'Answer all 7 prompts in one dig', goal: 1, ev: 'perfect', r: 60 },
  { id: 'fast3', i: '⚡', t: 'Answer 3 prompts within 5 seconds', goal: 3, ev: 'fast', r: 40 },
  { id: 'end8', i: '♾️', t: 'Mine 8 answers in one Endless run', goal: 8, ev: 'endless', max: true, r: 50 },
  { id: 'spy', i: '🔭', t: 'Use a Spyglass', goal: 1, ev: 'spyglass', r: 20 },
];
function ensureQuests() {
  const today = dateKey();
  if (save.quests && save.quests.date === today) return;
  const r = rng(hashStr('quests-' + today + '-' + save.pid));
  const pool = [...QUEST_POOL];
  const list = [];
  while (list.length < 3) {
    const q = pool.splice(Math.floor(r() * pool.length), 1)[0];
    if (list.some((x) => x.id.slice(0, 3) === q.id.slice(0, 3))) continue;
    list.push({ id: q.id, prog: 0, claimed: false });
  }
  save.quests = { date: today, list, bonus: false };
  persist();
}
const questDef = (id) => QUEST_POOL.find((q) => q.id === id);
function questsClaimable() {
  if (!save.quests) return 0;
  return save.quests.list.filter((q) => !q.claimed && q.prog >= questDef(q.id).goal).length;
}
function questEvent(ev, val) {
  ensureQuests();
  for (const q of save.quests.list) {
    const d = questDef(q.id);
    if (d.ev !== ev || q.claimed || q.prog >= d.goal) continue;
    if (ev === 'tier') { if (val >= d.min) q.prog++; }
    else if (d.max) q.prog = Math.max(q.prog, val);
    else q.prog += val;
    if (q.prog >= d.goal) {
      setTimeout(() => { toast(d.i, 'Quest complete! Claim it in 📜', d.t); sfx.achievement(); }, 500);
    }
  }
  persist();
  $('questDot').classList.toggle('on', questsClaimable() > 0);
}
function renderQuests() {
  ensureQuests();
  const list = $('questList');
  list.innerHTML = '';
  for (const q of save.quests.list) {
    const d = questDef(q.id);
    const done = q.prog >= d.goal;
    const el = document.createElement('div');
    el.className = 'quest' + (q.claimed ? ' claimed' : '');
    const pct = Math.min(100, (q.prog / d.goal) * 100);
    el.innerHTML = `<div class="qi">${d.i}</div><div class="qt"><b>${d.t}</b><div class="qbar"><i style="width:${pct}%"></i></div><div class="qp">${Math.min(q.prog, d.goal)} / ${d.goal}</div></div>`;
    const btn = document.createElement('button');
    btn.className = 'mc-btn ' + (done && !q.claimed ? 'primary shine' : '');
    btn.innerHTML = q.claimed ? '✓ Claimed' : `${done ? 'Claim' : ''} +${d.r} <span class="gem"></span>`;
    btn.disabled = !done || q.claimed;
    btn.onclick = () => {
      if (q.claimed || !done) return;
      q.claimed = true;
      save.questsDone++;
      persist();
      sfx.chestOpen();
      addEmeralds(d.r, centerOf(btn));
      addXP(d.r);
      if (save.quests.list.every((x) => x.claimed) && !save.quests.bonus) {
        save.quests.bonus = true;
        persist();
        setTimeout(() => { toast('🎁', 'All quests done! Bonus', '+100 emeralds & 2 Clocks'); confetti(120); sfx.fanfare(); addEmeralds(100); save.items.clock = (save.items.clock || 0) + 2; persist(); renderHotbar(); }, 900);
      }
      checkAch();
      renderQuests();
      updateTopbar();
    };
    el.appendChild(btn);
    list.appendChild(el);
  }
  const now = new Date();
  const mid = new Date(now); mid.setHours(24, 0, 0, 0);
  const h = Math.floor((mid - now) / 3600000), m = Math.floor(((mid - now) % 3600000) / 60000);
  $('questFoot').textContent = save.quests.bonus ? `🎁 Bonus claimed! New quests in ${h}h ${m}m` : `Finish all 3 for a bonus +100 emeralds & 2 Clocks · New quests in ${h}h ${m}m`;
}

// ---------------------------------------------------------------- accounts, cloud sync & leaderboard
// Guests play with a random name. Logging in (Google or Discord, from the profile)
// unlocks a unique username, cloud saves across devices and the leaderboard.
function displayName() { return (cloud.profile && cloud.profile.username) || save.name; }
function cloudStats() {
  return {
    level: save.level, stars: totalStars(), deepest_dig: save.unlocked, endless_best: save.endlessBest,
    total_score: save.totalScore, answers: save.answers, head_seed: save.pid % 2147483647,
  };
}

// Combine two saves. The newer one wins for spendable things (emeralds, items, worlds equipped),
// and progress that only ever grows (digs, stars, achievements, bests) keeps the best of both.
function mergeSaves(local, remote) {
  const newer = (remote.updatedAt || 0) >= (local.updatedAt || 0) ? remote : local;
  const older = newer === remote ? local : remote;
  const m = JSON.parse(JSON.stringify(newer));
  const max = (k) => { m[k] = Math.max(local[k] || 0, remote[k] || 0); };
  ['unlocked', 'endlessBest', 'endlessBestCount', 'bestDig', 'maxStreak', 'answers', 'played', 'totalScore', 'questsDone', 'bossClears', 'totalEmeralds'].forEach(max);
  m.digs = { ...older.digs };
  for (const [n, d] of Object.entries(newer.digs || {})) {
    const o = m.digs[n];
    m.digs[n] = o ? { best: Math.max(o.best, d.best), stars: Math.max(o.stars, d.stars) } : d;
  }
  m.tiers = { ...newer.tiers };
  for (const k of Object.keys(older.tiers || {})) m.tiers[k] = Math.max(m.tiers[k] || 0, older.tiers[k] || 0);
  m.ach = { ...older.ach, ...newer.ach };
  m.worlds = [...new Set([...(newer.worlds || []), ...(older.worlds || [])])];
  if ((older.level || 1) > (m.level || 1) || (older.level === m.level && older.xp > m.xp)) { m.level = older.level; m.xp = older.xp; }
  m.seenHow = !!(local.seenHow || remote.seenHow);
  // The account keeps its own head and random name.
  m.pid = remote.pid; m.name = remote.name;
  return m;
}

let syncedUser = null;
async function syncFromCloud() {
  syncReady = false;
  setSyncState('Syncing…');
  const remote = await cloud.loadSave();
  if (remote && remote.data && remote.data.pid) {
    const r = Object.assign(defaultSave(), remote.data);
    const guestProgress = !save.owner && (save.answers > 0 || save.unlocked > 1);
    save = save.owner && save.owner !== cloud.user.id ? r : mergeSaves(save, r);
    if (guestProgress) toast('☁️', 'Progress merged', 'Your guest progress was added to your account');
  } else if (cloud.setupMissing) {
    setSyncState('Cloud saves are not set up yet');
    return;
  }
  save.owner = cloud.user.id;
  syncReady = true;
  persist();
  cloud.flush();
  setSyncState('☁️ Progress saved to your account');
  refreshAll();
}

function refreshAll() {
  drawHead($('headCv'), save.pid);
  if (world && world.themeId !== save.world) world.setTheme(save.world, 1337 + hashStr(save.world));
  ensureQuests();
  if ($('menu').classList.contains('active')) { buildLogo(); updateMenu(); } else updateTopbar();
  if ($('profileModal').classList.contains('open')) renderProfile();
}

cloud.onChange(async () => {
  if (cloud.user && syncedUser !== cloud.user.id) {
    syncedUser = cloud.user.id;
    await syncFromCloud();
    if (cloud.profile && !cloud.profile.username) { renderProfile(); openModal('profileModal', true); }
    checkAch();
  } else if (!cloud.user && syncedUser) {
    // Logged out: the progress is safe in the cloud, so this device goes back to a fresh guest.
    syncedUser = null;
    syncReady = false;
    save = defaultSave();
    save.name = randomName(save.pid);
    persist();
    ensureQuests();
    refreshAll();
    toast('👋', 'Logged out', 'Your progress is saved to your account');
  }
  updateTopbar();
  if ($('profileModal').classList.contains('open')) renderProfile();
});

function setSyncState(text) { const el = $('profSync'); if (el) el.textContent = text; }

// Prefer Google's own button; fall back to the redirect button if it can't load.
let gsiShown = false;
async function showGoogleButton() {
  if (gsiShown) return;
  const ok = await cloud.renderGoogleButton($('gsiBtn'));
  gsiShown = ok;
  $('gsiBtn').style.display = ok ? '' : 'none';
  $('googleBtn').style.display = ok ? 'none' : '';
}

const PROVIDER_NAME = { google: 'Google', discord: 'Discord' };
function renderProfile() {
  drawHead($('profHead'), save.pid);
  $('profName').textContent = displayName();
  $('profLevel').textContent = `Level ${save.level} · Dig ${save.unlocked} · ⭐ ${totalStars()}`;
  const signed = !!cloud.user;
  $('profGuest').style.display = signed ? 'none' : '';
  $('profUser').style.display = signed ? '' : 'none';
  $('logoutBtn').style.display = signed ? '' : 'none';
  $('profBadge').textContent = signed ? `Logged in with ${PROVIDER_NAME[cloud.provider] || cloud.provider || 'account'}` : 'Guest · random name';
  $('profBadge').className = 'prof-badge' + (signed ? ' on' : '');
  if (!cloud.available) {
    $('loginNote').textContent = 'Login is unavailable right now. You can still play as a guest.';
  } else if (cloud.lastError) {
    $('loginNote').textContent = 'Login failed: ' + cloud.lastError;
  } else $('loginNote').textContent = '';
  if (!signed) { showGoogleButton(); return; }
  const p = cloud.profile;
  const inp = $('unameInput');
  const lockUntil = cloud.nextChangeDate();
  if (cloud.setupMissing) {
    $('unameMsg').textContent = 'Usernames aren\'t set up on the server yet. Your progress still saves on this device.';
    $('unameMsg').className = 'uname-msg bad';
    inp.disabled = true; $('unameSave').disabled = true;
    return;
  }
  if (document.activeElement !== inp) inp.value = (p && p.username) || save.name.replace(/[^A-Za-z0-9_]/g, '').slice(0, 16);
  inp.disabled = !!lockUntil;
  $('unameSave').disabled = !!lockUntil;
  $('unameSave').textContent = p && p.username ? 'Change' : 'Claim';
  $('unameTitle').textContent = p && p.username ? 'Your username' : 'Claim your username';
  if (lockUntil) {
    $('unameMsg').textContent = `🔒 You can change it again on ${lockUntil.toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })}.`;
    $('unameMsg').className = 'uname-msg';
  } else if (!p || !p.username) {
    $('unameMsg').textContent = 'Pick a name for the leaderboard. Nobody else can use it while it\'s yours.';
    $('unameMsg').className = 'uname-msg';
  } else {
    $('unameMsg').textContent = 'You can change your username now. After that, it locks for 50 days.';
    $('unameMsg').className = 'uname-msg';
  }
}

let nameCheckTimer = null;
$('unameInput').addEventListener('input', () => {
  const v = $('unameInput').value.trim();
  const msg = $('unameMsg');
  clearTimeout(nameCheckTimer);
  if (!cloud.validName(v)) { msg.textContent = '3-16 letters, numbers or _ only'; msg.className = 'uname-msg bad'; return; }
  if (cloud.profile && cloud.profile.username && v.toLowerCase() === cloud.profile.username.toLowerCase()) { msg.textContent = 'That\'s your current name'; msg.className = 'uname-msg'; return; }
  msg.textContent = 'Checking…'; msg.className = 'uname-msg';
  nameCheckTimer = setTimeout(async () => {
    const ok = await cloud.isAvailable(v);
    if ($('unameInput').value.trim() !== v) return;
    msg.textContent = ok === null ? 'Could not check right now' : ok ? `✓ ${v} is available` : `✗ ${v} is taken`;
    msg.className = 'uname-msg ' + (ok ? 'good' : 'bad');
  }, 350);
});
$('unameForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const v = $('unameInput').value.trim();
  const had = cloud.profile && cloud.profile.username;
  if (had && v === had) return;
  if (had && v.toLowerCase() !== had.toLowerCase() && !confirm(`Change your username to "${v}"? You won't be able to change it again for 50 days, and "${had}" becomes free for anyone to take.`)) return;
  $('unameSave').disabled = true;
  try {
    await cloud.setUsername(v);
    sfx.achievement();
    toast('🪪', had ? 'Username changed' : 'Username claimed!', v);
    cloud.queuePush(save, cloudStats());
    checkAch();
  } catch (err) {
    $('unameMsg').textContent = err.message;
    $('unameMsg').className = 'uname-msg bad';
    sfx.wrong();
  }
  $('unameSave').disabled = false;
  renderProfile();
  updateTopbar();
});
$('googleBtn').onclick = async () => { sfx.click(); try { await cloud.signIn('google'); } catch (e) { $('loginNote').textContent = e.message; } };
$('discordBtn').onclick = async () => { sfx.click(); try { await cloud.signIn('discord'); } catch (e) { $('loginNote').textContent = e.message; } };
$('logoutBtn').onclick = async () => { sfx.click(); if (confirm('Log out? Your progress stays saved in your account.')) { await cloud.signOut(); closeModals(); } };
$('profStatsBtn').onclick = () => { closeModals(); renderStats(); openModal('statsModal'); };
$('profLbBtn').onclick = () => { closeModals(); openLeaderboard(); };

const LB_COLS = {
  level: { col: 'level', label: 'Level', fmt: (r) => `Lv ${fmtNum(r.level)}`, mine: () => save.level },
  deepest_dig: { col: 'deepest_dig', label: 'Deepest', fmt: (r) => `Dig ${fmtNum(r.deepest_dig)}`, mine: () => save.unlocked },
  stars: { col: 'stars', label: 'Stars', fmt: (r) => `⭐ ${fmtNum(r.stars)}`, mine: () => totalStars() },
  endless_best: { col: 'endless_best', label: 'Endless', fmt: (r) => `${fmtNum(r.endless_best)} pts`, mine: () => save.endlessBest },
};
let lbTab = 'level';
function openLeaderboard() { openModal('lbModal'); renderLeaderboard(); }
async function renderLeaderboard() {
  const def = LB_COLS[lbTab];
  document.querySelectorAll('#lbTabs button').forEach((b) => b.classList.toggle('on', b.dataset.col === lbTab));
  const list = $('lbList');
  const me = $('lbMe');
  list.innerHTML = '<div class="lb-empty">Loading…</div>';
  if (cloud.user && syncReady) await cloud.flush();
  const rows = cloud.available ? await cloud.leaderboard(def.col) : null;
  if (LB_COLS[lbTab] !== def) return;
  if (!rows) {
    list.innerHTML = `<div class="lb-empty">${cloud.setupMissing ? 'The leaderboard is being set up. Check back soon!' : 'Could not load the leaderboard right now.'}</div>`;
  } else if (!rows.length) {
    list.innerHTML = '<div class="lb-empty">Nobody here yet. Log in, claim a username and be #1!</div>';
  } else {
    list.innerHTML = '';
    rows.forEach((r, i) => {
      const row = document.createElement('div');
      row.className = 'lb-row' + (cloud.user && r.id === cloud.user.id ? ' me' : '') + (i < 3 ? ' top' + (i + 1) : '');
      const cv = document.createElement('canvas');
      cv.width = cv.height = 8;
      drawHead(cv, r.head_seed || 1);
      row.innerHTML = `<span class="lb-rank">${i < 3 ? ['🥇', '🥈', '🥉'][i] : '#' + (i + 1)}</span>`;
      row.appendChild(cv);
      const nm = document.createElement('span');
      nm.className = 'lb-name';
      nm.textContent = r.username;
      row.append(nm);
      const v = document.createElement('b');
      v.textContent = def.fmt(r);
      row.append(v);
      list.appendChild(row);
    });
  }
  if (!cloud.user) {
    me.innerHTML = 'Playing as a guest. <button class="linkbtn" id="lbLogin">Log in</button> to get on the leaderboard.';
    $('lbLogin').onclick = () => { closeModals(); renderProfile(); openModal('profileModal'); };
  } else if (!cloud.profile || !cloud.profile.username) {
    me.innerHTML = '<button class="linkbtn" id="lbLogin">Claim a username</button> to appear here.';
    $('lbLogin').onclick = () => { closeModals(); renderProfile(); openModal('profileModal'); };
  } else {
    const rank = await cloud.rankOf(def.col, def.mine());
    me.textContent = `You: ${cloud.profile.username} · ${def.fmt({ level: save.level, deepest_dig: save.unlocked, stars: totalStars(), endless_best: save.endlessBest })}${rank ? ` · Rank #${fmtNum(rank)}` : ''}`;
  }
}
document.querySelectorAll('#lbTabs button').forEach((b) => { b.onclick = () => { sfx.click(); lbTab = b.dataset.col; renderLeaderboard(); }; });
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') cloud.flush(); });

// ---------------------------------------------------------------- events
$('digBtn').onclick = () => { sfx.click(); startDig(save.unlocked); };
$('endlessBtn').onclick = () => { sfx.click(); startEndless(); };
$('mapBtn').onclick = () => { sfx.click(); showScreen('map'); renderMap(); };
$('mapBack').onclick = goMenu;
$('shopBtn').onclick = () => { renderItemShop(); renderShop(); openModal('shopModal'); };
$('statsBtn').onclick = () => { renderStats(); openModal('statsModal'); };
$('questBtn').onclick = () => { renderQuests(); openModal('questModal'); };
$('questPill').onclick = () => { renderQuests(); openModal('questModal'); };
$('lvlBtn').onclick = () => { renderProfile(); openModal('profileModal'); };
$('lbBtn').onclick = () => { sfx.click(); openLeaderboard(); };
$('emeraldPill').onclick = () => { renderItemShop(); renderShop(); openModal('shopModal'); };
$('howBtn').onclick = () => openModal('howModal');
$('howLink').onclick = () => openModal('howModal');
$('muteBtn').onclick = () => { sfx.toggle(); updateTopbar(); sfx.click(); };
$('answerForm').addEventListener('submit', onSubmit);
$('answer').addEventListener('input', () => {
  sfx.type();
  const r = $('answer').getBoundingClientRect();
  const x = Math.min(r.right - 10, r.left + 16 + $('answer').value.length * 13);
  burst(x, r.top + r.height / 2, ['#ffffff', '#cccccc', '#7d7d7d'], 3, { speed: 2, size: 4, life: 20, up: 2 });
});
$('skipBtn').onclick = skip;
$('quitBtn').onclick = () => {
  if (!G) return;
  if (G.mode === 'endless' && G.count > 0) { G.busy = true; finishEndless(); return; }
  goMenu();
};
$('nextBtn').onclick = onNext;
$('shareBtn').onclick = share;
$('nextDigBtn').onclick = () => { sfx.click(); startDig(save.unlocked); };
$('retryBtn').onclick = () => {
  sfx.click();
  if (lastResult && lastResult.mode === 'dig') { save.run = null; startDig(lastResult.n); } else startEndless();
};
$('homeBtn').onclick = goMenu;
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && document.querySelector('.modal.open')) closeModals();
  if (e.key === 'Enter' && G && G.readyNext && document.activeElement !== $('nextBtn')) { e.preventDefault(); onNext(); }
});
document.addEventListener('pointerdown', () => sfx.unlock(), { once: true });

// 3D tilt on the question card and the logo.
document.addEventListener('pointermove', (e) => {
  const rx = ((e.clientY / innerHeight) - 0.5), ry = ((e.clientX / innerWidth) - 0.5);
  if ($('game').classList.contains('active')) {
    const card = $('card');
    if (!card.classList.contains('exit')) card.style.transform = `rotateX(${rx * -8}deg) rotateY(${ry * 10}deg)`;
  } else if ($('menu').classList.contains('active')) {
    $('logoWrap').style.transform = `rotateX(${rx * -14}deg) rotateY(${ry * 18}deg)`;
  }
});

// ---------------------------------------------------------------- main loop
function loop(now) {
  const dt = Math.min(0.05, (now - lastFrame) / 1000);
  lastFrame = now;
  if (world) world.update(dt, now / 1000);
  tickParticles();
  const playing = G && !G.busy && $('game').classList.contains('active') && !document.querySelector('.modal.open');
  if (playing) {
    G.timeLeft = G.timeMax - (now - G.qStart) / 1000;
    const p = clamp(G.timeLeft / G.timeMax, 0, 1);
    const fill = $('timerFill');
    fill.style.width = p * 100 + '%';
    fill.className = 'timer-fill' + (G.timeLeft <= 5 ? ' low' : G.timeLeft <= 10 ? ' mid' : '');
    renderClock(G.timeLeft, p);
    const sec = Math.ceil(G.timeLeft);
    if (sec !== G.lastTick && sec <= 5 && sec > 0) sfx.tick(sec <= 3);
    G.lastTick = sec;
    $('danger').classList.toggle('on', G.timeLeft <= 5);
    if (G.timeLeft <= 0) { $('danger').classList.remove('on'); timeUp(); }
  } else if (G && $('game').classList.contains('active') && document.querySelector('.modal.open') && !G.busy) {
    // Pause the clock while a window is open.
    G.qStart += (now - (G.lastFrameAt || now));
  }
  if (!playing) $('danger').classList.remove('on');
  if (G) G.lastFrameAt = now;
  requestAnimationFrame(loop);
}

// ---------------------------------------------------------------- boot
if (!save.name) { save.name = randomName(save.pid).slice(0, 16); persist(); }
cloud.init();
drawHead($('headCv'), save.pid);
ensureQuests();
buildLogo();
renderTierTable();
updateMenu();
loadWorldCount();
initWorld().then(() => requestAnimationFrame(loop));
if (!save.seenHow) setTimeout(() => openModal('howModal', true), 700);
