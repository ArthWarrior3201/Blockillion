// Pixel-art item icons and player heads, drawn in code (16x16 / 8x8).
import { rng } from './textures.js';

function draw(rows, pal) {
  const c = document.createElement('canvas');
  c.width = c.height = 16;
  const ctx = c.getContext('2d');
  rows.forEach((row, y) => [...row].forEach((ch, x) => {
    if (ch === '.' || !pal[ch]) return;
    ctx.fillStyle = pal[ch];
    ctx.fillRect(x, y, 1, 1);
  }));
  return c.toDataURL();
}

const ICON_ROWS = {
  spyglass: [
    '................',
    '............kk..',
    '...........kggk.',
    '..........kgwgk.',
    '.........kcggk..',
    '........kclck...',
    '.......kclck....',
    '......kclck.....',
    '.....kclck......',
    '....kbcck.......',
    '...kbcck........',
    '..kbbck.........',
    '.kbbck..........',
    '.kbck...........',
    '..kk............',
    '................',
  ],
  totem: [
    '.....kkkkkk.....',
    '....kyyyyyyk....',
    '....kyeyyeyk....',
    '....kyyyyyyk....',
    '....koyyyyok....',
    '..kkkkyyyykkkk..',
    '.kyyyykyykyyyyk.',
    '.kyokkyyyykkoyk.',
    '..kk.kyggyk.kk..',
    '.....kyggyk.....',
    '.....kyyyyk.....',
    '....kyyyyyyk....',
    '....kyokkoyk....',
    '.....kk..kk.....',
    '................',
    '................',
  ],
  clock: [
    '................',
    '.....kkkkkk.....',
    '....kyyyyyyk....',
    '...kyssssssyk...',
    '..kyssssswssyk..',
    '..kysssssssyk...',
    '..kyssswsssyk...',
    '..kyhhhwhhhhyk..',
    '..kyhhhhwhhhyk..',
    '..kyhhhhhhhhyk..',
    '...kyhhhhhhyk...',
    '....kyyyyyyk....',
    '.....kkkkkk.....',
    '................',
    '................',
    '................',
  ],
};
const PAL = {
  k: '#1a1a1a', g: '#9fd7ff', w: '#ffffff', c: '#c8763a', l: '#e8a060', b: '#6b3d1f',
  y: '#f2c22e', o: '#b8860b', e: '#3dff6e', s: '#5aa0ff', h: '#2a2a4a',
};
const cache = {};
export function itemIcon(id) {
  if (!cache[id]) cache[id] = draw(ICON_ROWS[id], PAL);
  return cache[id];
}

export const ITEMS = {
  spyglass: { name: 'Spyglass', price: 25, desc: 'Hint: shows the first letter of a rare answer', key: 1 },
  totem: { name: 'Totem of Undying', price: 60, desc: 'Saves you once when you lose your last heart', key: 2 },
  clock: { name: 'Clock', price: 20, desc: '+10 seconds in Endless Mine', key: 3 },
};

// A little 8x8 player head from a seed.
export function drawHead(canvas, seed) {
  const r = rng(seed);
  const skins = ['#f1c27d', '#e0ac69', '#c68642', '#8d5524', '#ffdbac', '#a8705a'];
  const hairs = ['#3b2314', '#1a1a1a', '#a0522d', '#e6c35c', '#7a3b0f', '#d0d0d0', '#5a2d82', '#2e6fd8'];
  const eyes = ['#3a6fd8', '#2f8a3c', '#5a3a1a', '#6a3fa0', '#1a1a1a'];
  const skin = skins[Math.floor(r() * skins.length)];
  const hair = hairs[Math.floor(r() * hairs.length)];
  const eye = eyes[Math.floor(r() * eyes.length)];
  const ctx = canvas.getContext('2d');
  const shade = (hex, f) => {
    const n = parseInt(hex.slice(1), 16);
    return `rgb(${Math.min(255, ((n >> 16) & 255) * f)},${Math.min(255, ((n >> 8) & 255) * f)},${Math.min(255, (n & 255) * f)})`;
  };
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
    ctx.fillStyle = shade(skin, 0.92 + r() * 0.12);
    ctx.fillRect(x, y, 1, 1);
  }
  const hairLen = 1 + Math.floor(r() * 2);
  for (let x = 0; x < 8; x++) for (let y = 0; y < hairLen + (x === 0 || x === 7 ? 2 : 0); y++) {
    ctx.fillStyle = shade(hair, 0.85 + r() * 0.3);
    ctx.fillRect(x, y, 1, 1);
  }
  ctx.fillStyle = '#ffffff'; ctx.fillRect(1, 4, 1, 1); ctx.fillRect(5, 4, 1, 1);
  ctx.fillStyle = eye; ctx.fillRect(2, 4, 1, 1); ctx.fillRect(6, 4, 1, 1);
  ctx.fillStyle = shade(skin, 0.6); ctx.fillRect(3, 5, 2, 1);
  ctx.fillStyle = shade(skin, 0.45); ctx.fillRect(2, 6, 4, 1);
  if (r() < 0.35) { ctx.fillStyle = shade(hair, 0.8); ctx.fillRect(1, 6, 6, 2); ctx.fillStyle = shade(skin, 0.45); ctx.fillRect(3, 6, 2, 1); }
}

const ADJ = ['Swift', 'Lucky', 'Shiny', 'Mossy', 'Brave', 'Sneaky', 'Cosmic', 'Rusty', 'Golden', 'Frosty', 'Epic', 'Silent'];
const NOUN = ['Miner', 'Digger', 'Creeper', 'Axolotl', 'Golem', 'Fox', 'Blaze', 'Sniffer', 'Pickaxe', 'Allay', 'Warden', 'Panda'];
export function randomName(seed) {
  const r = rng(seed);
  return ADJ[Math.floor(r() * ADJ.length)] + NOUN[Math.floor(r() * NOUN.length)] + Math.floor(10 + r() * 90);
}
