import { CATEGORIES, TIERS, tierFor, SPLASHES, TIPS } from './data.js';
import { texURL, TEX_NAMES, hashStr, rng } from './textures.js';
import { sfx } from './audio.js';

const $ = (id) => document.getElementById(id);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ---------------------------------------------------------------- textures to CSS
for (const n of TEX_NAMES) document.documentElement.style.setProperty('--tex-' + n, `url(${texURL(n)})`);

const TIER_TEX = { coal: 'ore_coal', iron: 'ore_iron', gold: 'ore_gold', diamond: 'ore_diamond', emerald: 'ore_emerald', netherite: 'ore_netherite' };

// Crack overlays (3 stages), drawn procedurally.
const CRACKS = [1, 2, 3].map((stage) => {
  const c = document.createElement('canvas');
  c.width = c.height = 16;
  const ctx = c.getContext('2d');
  const r = rng(77 + stage);
  ctx.fillStyle = 'rgba(0,0,0,0.75)';
  const walkers = stage * 3;
  for (let w = 0; w < walkers; w++) {
    let x = 8, y = 8;
    const len = 3 + stage * 2;
    const dx = r() < 0.5 ? -1 : 1, dy = r() < 0.5 ? -1 : 1;
    for (let i = 0; i < len; i++) {
      ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
      if (r() < 0.6) x += dx; else y += dy;
      if (r() < 0.2) y -= dy;
    }
  }
  return c.toDataURL();
});

// ---------------------------------------------------------------- save data
const SAVE_KEY = 'blockillion_save_v1';
const defaultSave = () => ({
  xp: 0, level: 1, emeralds: 0, totalEmeralds: 0,
  streak: 0, maxStreak: 0, lastDaily: null,
  daily: {}, endlessBest: 0, endlessBestCount: 0,
  played: 0, totalScore: 0, bestDaily: 0, answers: 0,
  tiers: { coal: 0, iron: 0, gold: 0, diamond: 0, emerald: 0, netherite: 0 },
  worlds: ['overworld'], world: 'overworld', ach: {}, seenHow: false,
});
let save;
try { save = Object.assign(defaultSave(), JSON.parse(localStorage.getItem(SAVE_KEY) || '{}')); } catch { save = defaultSave(); }
const persist = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch { /* storage full or blocked */ } };

// ---------------------------------------------------------------- dates
const pad = (n) => String(n).padStart(2, '0');
const dateKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const todayKey = () => dateKey();
const yesterdayKey = () => { const d = new Date(); d.setDate(d.getDate() - 1); return dateKey(d); };
function dailyNumber() {
  const d = new Date();
  return Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(2026, 11, 8)) / 864e5) + 1;
}
function currentStreak() {
  if (save.lastDaily === todayKey() || save.lastDaily === yesterdayKey()) return save.streak;
  return 0;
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
const GLOBAL = new Map();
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
    e.tier = tierFor(e.share);
    for (const k of e.keys) if (!GLOBAL.has(k)) GLOBAL.set(k, e.name);
  }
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
function globalName(input) {
  const k = keyOf(input);
  if (GLOBAL.has(k)) return GLOBAL.get(k);
  const tol = tolerance(k.length);
  if (!tol) return null;
  for (const [gk, name] of GLOBAL) if (lev(k, gk) <= tol) return name;
  return null;
}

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
function homing(x, y, targetEl, color, n, onEach, glow = true) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, s = 3 + Math.random() * 5;
    parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 2, g: 0, life: 400, t: -i * 2, size: 7 + Math.random() * 4, color, target: targetEl, onArrive: onEach, orb: glow, idx: i });
  }
}
function tickParticles() {
  fctx.clearRect(0, 0, innerWidth, innerHeight);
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
      if (p.flutter) p.vx += Math.sin(p.t * 0.1 + p.rot) * 0.1;
      if (p.t > p.life || p.y > innerHeight + 40) continue;
    }
    p.x += p.vx; p.y += p.vy; p.rot += p.vr || 0;
    const alpha = p.target ? 1 : clamp(1 - p.t / p.life, 0, 1);
    fctx.globalAlpha = alpha;
    if (p.orb) {
      fctx.fillStyle = p.color;
      fctx.shadowColor = p.color; fctx.shadowBlur = 12;
      fctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      fctx.shadowBlur = 0;
      fctx.fillStyle = 'rgba(255,255,255,0.8)';
      fctx.fillRect(p.x - p.size / 4, p.y - p.size / 4, p.size / 3, p.size / 3);
    } else {
      fctx.save();
      fctx.translate(p.x, p.y); fctx.rotate(p.rot);
      fctx.fillStyle = p.color;
      fctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
      fctx.fillStyle = 'rgba(0,0,0,0.25)';
      fctx.fillRect(-p.size / 2, p.size / 6, p.size, p.size / 3);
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

function heartSVG(full) {
  const shape = ['.XX.XX.', 'XXXXXXX', 'XXXXXXX', '.XXXXX.', '..XXX..', '...X...'];
  const W = 9, H = 8, cells = new Set();
  shape.forEach((row, y) => [...row].forEach((ch, x) => ch === 'X' && cells.add(`${x + 1},${y + 1}`)));
  let rects = '';
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const k = `${x},${y}`;
    if (cells.has(k)) {
      let col = full ? '#e3242b' : '#3a1414';
      if (full && ((x === 2 && y === 2) || (x === 3 && y === 2) || (x === 2 && y === 3))) col = '#ffb3b3';
      if (full && y >= 4 && (x >= 5)) col = '#a8141a';
      rects += `<rect x='${x}' y='${y}' width='1' height='1' fill='${col}'/>`;
    } else if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => cells.has(`${x + dx},${y + dy}`))) {
      rects += `<rect x='${x}' y='${y}' width='1' height='1' fill='#000'/>`;
    }
  }
  return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 9 8' shape-rendering='crispEdges'>${rects}</svg>`)}`;
}
const HEART_FULL = heartSVG(true), HEART_EMPTY = heartSVG(false);

function renderHearts(cur, max = 3, changed = -1, kind = '') {
  const h = $('hearts');
  h.innerHTML = '';
  for (let i = 0; i < max; i++) {
    const img = document.createElement('img');
    img.className = 'heart' + (i === changed ? ' ' + kind : '');
    img.src = i < cur ? HEART_FULL : HEART_EMPTY;
    img.alt = '';
    h.appendChild(img);
  }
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
}
function openModal(id, quiet) { $(id).classList.add('open'); if (!quiet) sfx.click(); }
function closeModals() { document.querySelectorAll('.modal').forEach((m) => m.classList.remove('open')); }
document.querySelectorAll('.modal').forEach((m) => {
  m.addEventListener('click', (e) => { if (e.target === m || e.target.closest('[data-close]')) { closeModals(); sfx.click(); onModalClosed(m.id); } });
});
function onModalClosed(id) {
  if (id === 'howModal' && !save.seenHow) { save.seenHow = true; persist(); }
}

// ---------------------------------------------------------------- progression
const xpNeeded = (lvl) => 80 + lvl * 40;
function updateTopbar() {
  $('lvlNum').textContent = save.level;
  $('xpFill').style.width = (save.xp / xpNeeded(save.level)) * 100 + '%';
  $('emeraldNum').textContent = save.emeralds;
  $('streakNum').textContent = currentStreak();
  $('muteBtn').textContent = sfx.muted ? '🔇' : '🔊';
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
  bump($('lvlBtn'));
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
      $('emeraldNum').textContent = Math.round(shown.v);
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
  { id: 'combo3', i: '🔥', n: 'On a Roll', d: 'Reach a 3x combo', t: (c) => c.combo >= 3 },
  { id: 'combo5', i: '☄️', n: 'Unstoppable', d: 'Reach a 5x combo', t: (c) => c.combo >= 5 },
  { id: 'daily1', i: '📅', n: 'Daily Digger', d: 'Finish a Daily Dig', t: () => save.played >= 1 },
  { id: 'flawless', i: '❤️', n: 'Flawless', d: 'Finish a Daily with all 3 hearts', t: (c) => c.flawless },
  { id: 's400', i: '🏅', n: 'Gold Rush', d: 'Score 400+ in a Daily', t: () => save.bestDaily >= 400 },
  { id: 's600', i: '🧠', n: 'Netherite Brain', d: 'Score 600+ in a Daily', t: () => save.bestDaily >= 600 },
  { id: 'streak3', i: '📆', n: 'Habit Forming', d: 'Reach a 3-day streak', t: () => save.maxStreak >= 3 },
  { id: 'streak7', i: '🗓️', n: 'Dedicated', d: 'Reach a 7-day streak', t: () => save.maxStreak >= 7 },
  { id: 'end10', i: '🕳️', n: 'Deep Miner', d: '10 correct in one Endless run', t: (c) => c.endlessCount >= 10 },
  { id: 'end25', i: '🪨', n: 'Bedrock Bound', d: '25 correct in one Endless run', t: (c) => c.endlessCount >= 25 },
  { id: 'speed', i: '⚡', n: 'Speedrunner', d: 'Answer within 3s in Endless', t: (c) => c.fast },
  { id: 'lvl5', i: '⭐', n: 'Experienced', d: 'Reach level 5', t: () => save.level >= 5 },
  { id: 'lvl10', i: '🌟', n: 'Veteran', d: 'Reach level 10', t: () => save.level >= 10 },
  { id: 'lvl25', i: '👑', n: 'Elder Miner', d: 'Reach level 25', t: () => save.level >= 25 },
  { id: 'rich', i: '💰', n: 'Emerald Hoarder', d: 'Earn 1,000 emeralds total', t: () => save.totalEmeralds >= 1000 },
  { id: 'explorer', i: '🧭', n: 'Explorer', d: 'Unlock a new world', t: () => save.worlds.length >= 2 },
  { id: 'allworlds', i: '🌍', n: 'World Hopper', d: 'Unlock every world', t: () => save.worlds.length >= 6 },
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

function pickDailyCategories() {
  const r = rng(hashStr('blockillion-' + todayKey()));
  const byD = { 1: [], 2: [], 3: [] };
  CATEGORIES.forEach((c) => byD[c.d].push(c.id));
  const take = (arr, n) => {
    const a = [...arr], out = [];
    while (out.length < n && a.length) out.push(a.splice(Math.floor(r() * a.length), 1)[0]);
    return out;
  };
  return [...take(byD[1], 2), ...take(byD[2], 3), ...take(byD[3], 2)];
}

function startDaily() {
  sfx.unlock();
  const key = todayKey();
  const rec = save.daily[key];
  if (rec && rec.done) { showResults(); return; }
  const cats = pickDailyCategories();
  G = {
    mode: 'daily', cats, i: rec ? rec.answers.length : 0, hearts: rec ? rec.hearts : 3,
    score: rec ? rec.score : 0, answers: rec ? rec.answers : [], combo: 0, wrongTried: new Set(), usedKeys: new Set(),
  };
  if (!rec) save.daily[key] = { answers: [], hearts: 3, score: 0, done: false };
  persist();
  showScreen('game');
  $('score').textContent = G.score;
  renderHearts(G.hearts);
  renderSlots();
  updateCombo();
  if (G.hearts <= 0 || G.i >= 7) { finishDaily(); return; }
  nextQuestion();
}

function startEndless() {
  sfx.unlock();
  G = {
    mode: 'endless', i: 0, hearts: 3, score: 0, answers: [], combo: 0, count: 0, recent: [],
    wrongTried: new Set(), usedKeys: new Set(),
  };
  showScreen('game');
  $('score').textContent = 0;
  renderHearts(3);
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
    c.textContent = G.mode === 'endless' ? `🔥 ${G.combo} COMBO · x${comboMult().toFixed(2)} SCORE` : `🔥 ${G.combo} COMBO · x${comboMult().toFixed(2)} XP`;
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

function formatPrompt(p) {
  return p.replace(/\b([A-Z][A-Z' ]{1,}[A-Z])\b/g, '<em>$1</em>');
}

function nextQuestion() {
  const catId = G.mode === 'daily' ? G.cats[G.i] : chooseEndlessCat();
  G.cat = CAT[catId];
  G.wrongTried = new Set();
  G.busy = false;
  const card = $('card');
  $('reveal').classList.remove('on');
  card.style.display = '';
  card.classList.remove('exit', 'enter'); void card.offsetWidth; card.classList.add('enter');
  $('qnum').textContent = G.mode === 'daily' ? `PROMPT ${G.i + 1} / 7` : `ENDLESS · DEPTH ${G.count + 1}`;
  $('qico').textContent = G.cat.ico;
  $('prompt').innerHTML = formatPrompt(G.cat.prompt);
  $('feedback').textContent = '';
  $('feedback').className = 'feedback';
  const inp = $('answer');
  inp.value = '';
  inp.disabled = false;
  $('mineBtn').disabled = false;
  setTimeout(() => inp.focus({ preventScroll: true }), 300);
  renderSlots();
  // Timer
  const timer = $('timer');
  if (G.mode === 'endless') {
    G.timeMax = Math.max(9, 20 - Math.floor(G.count / 4));
    G.timeLeft = G.timeMax;
    G.lastTick = Math.ceil(G.timeLeft);
    G.qStart = performance.now();
    timer.classList.add('on');
  } else timer.classList.remove('on');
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
    wrong(real ? `"${real}" exists, but it doesn't fit this prompt!` : `"${val}"? Never heard of it!`);
  }
}

function shakeCard() {
  const c = $('card');
  c.classList.remove('shake', 'enter'); void c.offsetWidth; c.classList.add('shake');
}

function wrong(msg, timeout = false) {
  sfx.wrong();
  shakeCard();
  setFeedback(msg);
  G.hearts--;
  G.combo = 0;
  updateCombo();
  renderHearts(G.hearts, 3, G.hearts, 'lost');
  world && world.pulse('#ff2020', 0.7);
  world && world.quake(0.6);
  if (G.mode === 'daily') {
    const rec = save.daily[todayKey()];
    rec.hearts = G.hearts;
    persist();
  }
  $('answer').select();
  if (G.hearts <= 0) {
    G.busy = true;
    $('answer').disabled = true;
    setTimeout(() => (G.mode === 'daily' ? finishDaily() : finishEndless()), 1300);
  } else if (timeout) {
    G.busy = true;
    setTimeout(() => { if (G && G.mode === 'endless') nextQuestion(); }, 1600);
  }
}

function skip() {
  if (!G || G.busy) return;
  sfx.click();
  G.combo = 0;
  updateCombo();
  if (G.mode === 'daily') {
    G.answers.push({ cat: G.cat.id, prompt: G.cat.prompt, name: '—', tier: null, pts: 0, share: 0 });
    const rec = save.daily[todayKey()];
    rec.answers = G.answers;
    persist();
    G.i++;
    if (G.i >= 7) finishDaily(); else nextQuestion();
  } else {
    G.hearts--;
    renderHearts(G.hearts, 3, G.hearts, 'lost');
    sfx.wrong();
    if (G.hearts <= 0) finishEndless(); else nextQuestion();
  }
}

async function correct(entry) {
  G.busy = true;
  $('answer').disabled = true;
  $('mineBtn').disabled = true;
  const tier = entry.tier;
  const tIdx = TIERS.indexOf(tier);
  const isGood = tIdx >= 2;
  G.combo = isGood ? G.combo + 1 : 0;
  const mult = comboMult();
  let pts = tier.pts;
  let speedBonus = 0;
  let fast = false;
  if (G.mode === 'endless') {
    const elapsed = (performance.now() - G.qStart) / 1000;
    speedBonus = Math.round(clamp(1 - elapsed / G.timeMax, 0, 1) * 25);
    fast = elapsed <= 3;
    pts = Math.round(pts * mult) + speedBonus;
    G.count++;
  }
  G.score += pts;
  G.answers.push({ cat: G.cat.id, prompt: G.cat.prompt, name: entry.name, tier: tier.id, pts, share: entry.share });
  save.answers++;
  save.tiers[tier.id]++;
  if (G.mode === 'daily') {
    const rec = save.daily[todayKey()];
    rec.answers = G.answers; rec.score = G.score; rec.hearts = G.hearts;
    G.i++;
  }
  persist();

  // ---- animation sequence ----
  const card = $('card');
  card.classList.remove('enter', 'shake'); card.classList.add('exit');
  await sleep(300);
  card.style.display = 'none';
  const rv = $('reveal');
  ['tierName', 'ansName', 'pct', 'pts', 'insight', 'nextBtn'].forEach((id) => { $(id).className = $(id).className.replace(/\b(show|rainbow)\b/g, '').trim(); });
  $('rays').classList.remove('on');
  rv.classList.add('on');
  const holder = $('revealCube');
  holder.innerHTML = '';
  holder.className = 'cube-holder';
  holder.style.removeProperty('--glow');
  const size = innerWidth < 560 ? 92 : 116;
  const cube = makeCube(size, G.mode === 'endless' && G.count > 10 ? 'deepslate' : 'stone', 'idle');
  holder.appendChild(cube);
  // Mining hits build anticipation.
  for (let h = 1; h <= 3; h++) {
    await sleep(h === 1 ? 120 : 200);
    setCrack(cube, h);
    cube.classList.remove('hit'); void cube.offsetWidth; cube.classList.add('hit');
    sfx.dig(h);
    const [cx, cy] = centerOf(cube);
    burst(cx, cy, ['#7d7d7d', '#5a5a5a', '#9a9a9a'], 6, { speed: 4, size: 6, life: 30 });
  }
  await sleep(220);
  // Break!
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
  if (tIdx >= 2) {
    const rays = $('rays');
    rays.style.setProperty('--ray', hexA(tier.color, 0.35));
    rays.classList.add('on');
  }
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
  const pctTxt = fmtPct(entry.share);
  $('pct').textContent = tIdx >= 3 ? `Only ${pctTxt} of players would say this!` : `${pctTxt} of players would say this`;
  $('pct').classList.add('show');
  await sleep(150);
  const ptsEl = $('pts');
  ptsEl.textContent = '+0';
  ptsEl.classList.add('show');
  const base = tier.pts;
  const ptsTarget = pts;
  countUp({ set textContent(v) { ptsEl.textContent = '+' + v; } }, 0, ptsTarget, 500 + tIdx * 80, (v) => { if (v % 10 === 0) sfx.orb(v / 10); });
  const scoreEl = $('score');
  countUp(scoreEl, G.score - pts, G.score, 700);
  bump($('scorebox') || scoreEl.parentElement);
  if (G.combo >= 2) { sfx.combo(G.combo); updateCombo(); floater(`COMBO x${G.combo}!`, cx, cy - 90, '#ff9a2e', 20); }
  else updateCombo();
  if (speedBonus > 0) floater(`+${speedBonus} SPEED`, cx + 90, cy - 40, '#4ef2e6', 14);

  // XP + emeralds
  const xpGain = Math.round((base + speedBonus) * mult);
  const orbCount = clamp(Math.round(xpGain / 8), 3, 16);
  homing(cx, cy, $('xpFill').parentElement, '#b5ff5a', orbCount, (i) => sfx.orb(i));
  setTimeout(() => addXP(xpGain), 900);
  const em = tier.em;
  setTimeout(() => addEmeralds(em, [cx, cy]), 250);

  // Insight
  await sleep(300);
  const top = G.cat.top, rare = G.cat.rarest;
  let ins = '';
  if (entry === rare) ins = `🏆 That's the <b>rarest</b> answer on the board!`;
  else if (entry === top) ins = `Everyone says that one 😅 · Rarest: <b>${rare.name}</b> (${fmtPct(rare.share)})`;
  else ins = `Most said: <b>${top.name}</b> (${fmtPct(top.share)}) · Rarest: <b>${rare.name}</b> (${fmtPct(rare.share)})`;
  $('insight').innerHTML = ins + `<br><span style="opacity:.7">${G.cat.entries.length} valid answers</span>`;
  $('insight').classList.add('show');
  await sleep(200);
  $('nextBtn').textContent = G.mode === 'daily' && G.i >= 7 ? 'RESULTS ▶' : 'NEXT ▶';
  $('nextBtn').classList.add('show');
  $('nextBtn').focus({ preventScroll: true });
  if (G.mode === 'endless') {
    renderSlots();
    if (G.count % 5 === 0 && G.hearts < 3) {
      G.hearts++;
      renderHearts(G.hearts, 3, G.hearts - 1, 'gain');
      floater('+1 ❤', ...centerOf($('hearts')), '#ff6060', 16);
      sfx.levelUp();
    }
  }
  G.readyNext = true;
  checkAch({ combo: G.combo, endlessCount: G.mode === 'endless' ? G.count : 0, fast: G.mode === 'endless' && fast });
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
  if (G.mode === 'daily' && G.i >= 7) { finishDaily(); return; }
  nextQuestion();
}

// ---------------------------------------------------------------- finishing
const RANKS = [
  [650, 'Netherite Legend', '#ff5cf0'], [550, 'Diamond Delver', '#4ef2e6'], [450, 'Gold Rusher', '#ffd83d'],
  [350, 'Iron Prospector', '#e8c9a8'], [250, 'Stone Miner', '#bbbbbb'], [150, 'Wood Puncher', '#c8a060'], [0, 'Dirt Digger', '#a07850'],
];
const rankFor = (score, scale = 1) => RANKS.find(([min]) => score >= min * scale);

function finishDaily() {
  const key = todayKey();
  const rec = save.daily[key];
  // Fill skipped prompts if hearts ran out early.
  while (G.answers.length < 7) G.answers.push({ cat: G.cats[G.answers.length], prompt: CAT[G.cats[G.answers.length]].prompt, name: '—', tier: null, pts: 0, share: 0 });
  rec.answers = G.answers;
  rec.score = G.score;
  rec.hearts = Math.max(0, G.hearts);
  if (!rec.done) {
    rec.done = true;
    save.played++;
    save.totalScore += G.score;
    save.bestDaily = Math.max(save.bestDaily, G.score);
    if (save.lastDaily === yesterdayKey()) save.streak++;
    else if (save.lastDaily !== key) save.streak = 1;
    save.lastDaily = key;
    save.maxStreak = Math.max(save.maxStreak, save.streak);
    persist();
    checkAch({ flawless: rec.hearts === 3 });
  }
  updateTopbar();
  showResults(true);
}

function finishEndless() {
  const prevBest = save.endlessBest;
  const isBest = G.score > prevBest;
  if (isBest) save.endlessBest = G.score;
  save.endlessBestCount = Math.max(save.endlessBestCount, G.count);
  persist();
  sfx.gameOver();
  showEndlessResults(isBest, prevBest);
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
      if (a.tier) burst(x, y, [TIERS.find((t) => t.id === a.tier).color], 8, { speed: 4, size: 5, life: 30 });
    }, 400 + i * 160);
  });
}
function renderResList(answers) {
  $('resList').style.display = answers.length ? '' : 'none';
  $('resList').innerHTML = answers.map((a) => {
    const t = TIERS.find((x) => x.id === a.tier);
    return `<div class="res-item"><span class="q">${CAT[a.cat] ? CAT[a.cat].ico + ' ' : ''}${a.prompt.replace(/^Name (a |an |any )?/, '')}</span><span class="a" style="color:${t ? t.color : '#888'}">${a.name}</span><span class="p" style="color:${t ? t.color : '#888'}">${a.pts}</span></div>`;
  }).join('');
}

let countdownTimer = null;
function showResults(fresh = false) {
  const key = todayKey();
  const rec = save.daily[key];
  if (!rec) return;
  showScreen('results');
  $('resTitle').textContent = `DAILY DIG #${dailyNumber()} ${fresh ? 'COMPLETE' : 'RESULTS'}`;
  $('resMax').textContent = '/700';
  const [, rankName, rankColor] = rankFor(rec.score);
  $('resRank').textContent = rankName;
  $('resRank').style.color = rankColor;
  if (fresh) {
    countUp($('resScore'), 0, rec.score, 1400, (v) => { if (v % 25 === 0) sfx.orb(Math.floor(v / 25)); });
    if (rec.score >= 450) { setTimeout(() => { confetti(140); sfx.fanfare(); }, 1400); }
  } else $('resScore').textContent = rec.score;
  renderResRow(rec.answers);
  renderResList(rec.answers);
  setupChest(rec.chestOpened ? null : 'daily', rec.score);
  $('shareBtn').style.display = '';
  $('againBtn').textContent = '♾️ Play Endless';
  $('tip').textContent = '💡 ' + TIPS[Math.floor(Math.random() * TIPS.length)];
  clearInterval(countdownTimer);
  const tick = () => {
    const now = new Date();
    const mid = new Date(now); mid.setHours(24, 0, 0, 0);
    const s = Math.floor((mid - now) / 1000);
    $('nextDaily').textContent = `Next Daily Dig in ${pad(Math.floor(s / 3600))}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)} · 🔥 ${currentStreak()} day streak`;
  };
  tick();
  countdownTimer = setInterval(tick, 1000);
  updateMenu();
}

function showEndlessResults(isBest, prevBest) {
  showScreen('results');
  $('resTitle').textContent = isBest ? '★ NEW PERSONAL BEST! ★' : 'ENDLESS MINE · GAME OVER';
  $('resMax').textContent = ` pts`;
  countUp($('resScore'), 0, G.score, 1400, (v) => { if (v % 30 === 0) sfx.orb(Math.floor(v / 30)); });
  const [, rankName, rankColor] = rankFor(G.score, 1.6);
  $('resRank').textContent = `${rankName} · ${G.count} mined`;
  $('resRank').style.color = rankColor;
  if (isBest && G.score > 0) setTimeout(() => { confetti(200); sfx.fanfare(); world && world.boost(); }, 1400);
  renderResRow(G.answers.slice(-10));
  renderResList(G.answers.slice(-10));
  setupChest(G.count >= 5 ? 'endless' : null, G.score);
  $('shareBtn').style.display = G.count > 0 ? '' : 'none';
  $('againBtn').textContent = '🔁 Play Again';
  clearInterval(countdownTimer);
  $('nextDaily').textContent = isBest ? `Previous best: ${prevBest}` : `Best: ${save.endlessBest}`;
  $('tip').textContent = '💡 ' + TIPS[Math.floor(Math.random() * TIPS.length)];
  updateMenu();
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
    amt += Math.floor(score / (kind === 'daily' ? 20 : 40));
    const [x, y] = centerOf(chest);
    burst(x, y - 20, ['#3dff6e', '#17dd62', '#ffd83d', '#ffffff'], 40 + Math.min(amt, 200) / 3, { speed: 8, size: 8, life: 60, up: 6 });
    if (amt >= 100) { confetti(amt >= 400 ? 220 : 90); sfx.fanfare(); world && world.quake(1.5); }
    $('chestHint').innerHTML = `${label} +${amt} <span class="gem"></span>`;
    addEmeralds(amt, [x, y - 20]);
    if (kind === 'daily') { save.daily[todayKey()].chestOpened = true; persist(); }
    setTimeout(() => checkAch(), 2600);
  };
}

async function share() {
  sfx.click();
  const url = location.origin + location.pathname;
  let text;
  if (G && G.mode === 'endless' && $('results').classList.contains('active') && !$('resTitle').textContent.startsWith('DAILY')) {
    const blocks = G.answers.slice(-14).map((a) => (a.tier ? TIERS.find((t) => t.id === a.tier).emoji : '⬜')).join('');
    text = `♾️ Blockillion Endless: ${G.score} pts (${G.count} mined)\n${blocks}\n${url}`;
  } else {
    const rec = save.daily[todayKey()];
    const blocks = rec.answers.map((a) => (a.tier ? TIERS.find((t) => t.id === a.tier).emoji : '⬜')).join('');
    const hearts = '❤️'.repeat(rec.hearts) + '🖤'.repeat(3 - rec.hearts);
    const best = rec.answers.filter((a) => a.tier).sort((a, b) => a.share - b.share)[0];
    text = `⛏️ Blockillion #${dailyNumber()}: ${rec.score}/700\n${blocks}\n${hearts} · 🔥${currentStreak()}${best && best.tier === 'netherite' ? '\n🟪 Found a One in a Blockillion answer!' : ''}\n${url}`;
  }
  try {
    if (navigator.share && /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent)) await navigator.share({ text });
    else { await navigator.clipboard.writeText(text); toast('📋', 'Copied to clipboard', 'Paste it to brag!'); }
  } catch {
    try { await navigator.clipboard.writeText(text); toast('📋', 'Copied to clipboard', 'Paste it to brag!'); } catch { prompt('Copy your result:', text); }
  }
}

// ---------------------------------------------------------------- menu & modals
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
  const cube = makeCube(64, { top: 'grass_top', side: 'grass_side', bottom: 'dirt' }, 'spin');
  wrap.appendChild(cube);
  lc.appendChild(wrap);
  let i = 0;
  const faces = [
    { top: 'grass_top', side: 'grass_side', bottom: 'dirt' }, 'ore_diamond', 'ore_emerald', 'ore_gold', 'ore_netherite', { top: 'log_top', side: 'log', bottom: 'log_top' },
  ];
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
  $('dailyNo').textContent = '#' + dailyNumber();
  const rec = save.daily[todayKey()];
  const db = $('dailyBtn');
  db.querySelector('.badge')?.remove();
  if (rec && rec.done) {
    $('dailySub').textContent = `✓ Done: ${rec.score}/700 · tap to view`;
    db.classList.add('done');
  } else if (rec && rec.answers.length) {
    $('dailySub').textContent = `In progress: ${rec.answers.length}/7 · tap to continue`;
    db.classList.remove('done');
  } else {
    $('dailySub').textContent = '7 prompts · rarest answers win';
    db.classList.remove('done');
    const b = document.createElement('span');
    b.className = 'badge';
    b.textContent = 'NEW';
    db.appendChild(b);
  }
  $('endlessSub').textContent = `Beat the clock · Best: ${save.endlessBest}`;
  updateTopbar();
}

let THEMES = null;
async function renderShop() {
  if (!THEMES) THEMES = (await import('./world.js').catch(() => ({ THEMES: null }))).THEMES;
  const grid = $('shopGrid');
  grid.innerHTML = '';
  if (!THEMES) { grid.textContent = '3D worlds need WebGL, which your browser does not support.'; return; }
  for (const [id, t] of Object.entries(THEMES)) {
    const owned = save.worlds.includes(id);
    const item = document.createElement('div');
    item.className = 'shop-item' + (save.world === id ? ' equipped' : '') + (owned ? '' : ' locked');
    const cubeTex = { overworld: { top: 'grass_top', side: 'grass_side', bottom: 'dirt' }, sunset: 'sand', cherry: 'cherry_leaves', snowy: { top: 'snow', side: 'snow_side', bottom: 'dirt' }, nether: { top: 'nylium_top', side: 'nylium_side', bottom: 'netherrack' }, end: 'endstone' }[id];
    const cube = document.createElement('div');
    cube.className = 'cube-wrap';
    cube.appendChild(makeCube(56, cubeTex, 'spin'));
    const name = document.createElement('div');
    name.className = 'name';
    name.textContent = t.name;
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
    [save.played, 'Dailies played'], [avg, 'Avg daily score'], [save.bestDaily, 'Best daily'],
    [currentStreak(), 'Current streak'], [save.maxStreak, 'Best streak'], [save.endlessBest, 'Endless best'],
    [save.answers, 'Answers mined'], [save.level, 'Level'], [save.totalEmeralds, 'Emeralds earned'],
  ];
  $('statsGrid').innerHTML = stats.map(([v, l]) => `<div class="stat"><b>${v}</b><span>${l}</span></div>`).join('');
  $('oreCollection').innerHTML = TIERS.map((t) => `<div class="ore-col"><div class="ic" style="background-image:url(${texURL(TIER_TEX[t.id])})"></div><span style="color:${t.color}">${save.tiers[t.id]}</span><br><small style="opacity:.7">${t.ore}</small></div>`).join('');
  const got = ACHS.filter((a) => save.ach[a.id]).length;
  $('achCount').textContent = `${got}/${ACHS.length}`;
  $('achGrid').innerHTML = ACHS.map((a) => `<div class="ach ${save.ach[a.id] ? '' : 'locked'}"><span class="ai">${a.i}</span><div><b>${a.n}</b>${a.d}</div></div>`).join('');
}

function renderTierTable() {
  $('tierTable').innerHTML = TIERS.map((t) => `<div class="tier-cell"><div class="ic" style="background-image:url(${texURL(TIER_TEX[t.id])})"></div><div><span style="color:${t.color}">${t.id === 'netherite' ? '1 in a Blockillion' : t.name}</span><b style="color:${t.color}">${t.pts} PTS</b></div></div>`).join('');
}

// ---------------------------------------------------------------- events
$('dailyBtn').onclick = () => { sfx.click(); startDaily(); };
$('endlessBtn').onclick = () => { sfx.click(); startEndless(); };
$('shopBtn').onclick = () => { renderShop(); openModal('shopModal'); };
$('statsBtn').onclick = () => { renderStats(); openModal('statsModal'); };
$('lvlBtn').onclick = () => { renderStats(); openModal('statsModal'); };
$('emeraldPill').onclick = () => { renderShop(); openModal('shopModal'); };
$('howBtn').onclick = () => openModal('howModal');
$('muteBtn').onclick = () => { sfx.toggle(); updateTopbar(); sfx.click(); };
$('answerForm').addEventListener('submit', onSubmit);
$('answer').addEventListener('input', () => sfx.type());
$('skipBtn').onclick = skip;
$('quitBtn').onclick = () => {
  if (!G) return;
  sfx.click();
  if (G.mode === 'endless' && G.count > 0) { G.busy = true; finishEndless(); return; }
  G = null; showScreen('menu'); updateMenu();
};
$('nextBtn').onclick = onNext;
$('shareBtn').onclick = share;
$('againBtn').onclick = () => { sfx.click(); startEndless(); };
$('homeBtn').onclick = () => { sfx.click(); clearInterval(countdownTimer); G = null; showScreen('menu'); updateMenu(); };
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { if (document.querySelector('.modal.open')) closeModals(); }
  if (e.key === 'Enter' && G && G.readyNext && document.activeElement !== $('nextBtn')) { e.preventDefault(); onNext(); }
});
document.addEventListener('pointerdown', () => sfx.unlock(), { once: true });

// 3D tilt on the question card.
document.addEventListener('pointermove', (e) => {
  const card = $('card');
  if (!$('game').classList.contains('active') || card.classList.contains('exit')) return;
  const rx = ((e.clientY / innerHeight) - 0.5) * -8;
  const ry = ((e.clientX / innerWidth) - 0.5) * 10;
  card.style.transform = `rotateX(${rx}deg) rotateY(${ry}deg)`;
});

// ---------------------------------------------------------------- main loop
function loop(now) {
  const dt = Math.min(0.05, (now - lastFrame) / 1000);
  lastFrame = now;
  if (world) world.update(dt, now / 1000);
  tickParticles();
  if (G && G.mode === 'endless' && !G.busy && $('game').classList.contains('active')) {
    G.timeLeft = G.timeMax - (now - G.qStart) / 1000;
    const fill = $('timerFill');
    const p = clamp(G.timeLeft / G.timeMax, 0, 1);
    fill.style.width = p * 100 + '%';
    fill.className = 'timer-fill' + (p < 0.25 ? ' low' : p < 0.5 ? ' mid' : '');
    const sec = Math.ceil(G.timeLeft);
    if (sec !== G.lastTick && sec <= 5 && sec > 0) sfx.tick(sec <= 3);
    G.lastTick = sec;
    if (G.timeLeft <= 0) {
      const ex = G.cat.entries.slice(0, 2).map((e) => e.name).join(' or ');
      $('answer').disabled = true;
      wrong(`⏰ Time's up! You could have said ${ex}.`, true);
    }
  }
  requestAnimationFrame(loop);
}

// ---------------------------------------------------------------- boot
buildLogo();
renderTierTable();
updateMenu();
initWorld().then(() => requestAnimationFrame(loop));
if (!save.seenHow) setTimeout(() => openModal('howModal', true), 700);
