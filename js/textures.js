// Procedural 16x16 pixel textures, drawn at runtime (no image assets needed).

export function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13; s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

export function hashStr(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const S = 16;

function canvas() {
  const c = document.createElement('canvas');
  c.width = c.height = S;
  return c;
}

function hex(h) {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function shade([r, g, b], f) {
  return [Math.max(0, Math.min(255, r * f)), Math.max(0, Math.min(255, g * f)), Math.max(0, Math.min(255, b * f))];
}

// Fill with a noisy base color.
function noiseFill(ctx, base, amt, seed, img) {
  const r = rng(seed);
  const d = img || ctx.createImageData(S, S);
  const c = hex(base);
  for (let i = 0; i < S * S; i++) {
    const f = 1 + (r() - 0.5) * amt;
    const [R, G, B] = shade(c, f);
    d.data[i * 4] = R; d.data[i * 4 + 1] = G; d.data[i * 4 + 2] = B; d.data[i * 4 + 3] = 255;
  }
  return d;
}

function px(d, x, y, col, a = 255) {
  if (x < 0 || y < 0 || x >= S || y >= S) return;
  const i = (y * S + x) * 4;
  d.data[i] = col[0]; d.data[i + 1] = col[1]; d.data[i + 2] = col[2]; d.data[i + 3] = a;
}

function speckles(d, colors, count, seed, size = 2) {
  const r = rng(seed);
  for (let k = 0; k < count; k++) {
    const x = Math.floor(r() * (S - size)), y = Math.floor(r() * (S - size));
    const col = hex(colors[Math.floor(r() * colors.length)]);
    for (let dx = 0; dx < size; dx++)
      for (let dy = 0; dy < size; dy++)
        if (r() > 0.25) px(d, x + dx, y + dy, shade(col, 0.85 + r() * 0.3));
  }
}

const ORE_COLORS = {
  coal: ['#1c1c1c', '#333333'],
  iron: ['#d8af93', '#e8c9a8', '#a87a5c'],
  gold: ['#fcee4b', '#ffd83d', '#e8a400'],
  diamond: ['#4ef2e6', '#a1fbe8', '#1ab5ad'],
  emerald: ['#3dff6e', '#17dd62', '#00a828'],
  redstone: ['#ff1a1a', '#aa0000'],
  lapis: ['#2a4fd0', '#1a3399'],
  copper: ['#e07a4a', '#4fb59a'],
};

const builders = {
  stone: (d) => noiseFill(null, '#7d7d7d', 0.28, 11, d),
  deepslate: (d) => noiseFill(null, '#4a4a50', 0.3, 12, d),
  dirt: (d) => { noiseFill(null, '#866043', 0.35, 13, d); speckles(d, ['#5e4029', '#9b7653'], 10, 14, 1); return d; },
  grass_top: (d) => { noiseFill(null, '#6aad3d', 0.35, 15, d); speckles(d, ['#4f8f2a', '#85c44f'], 14, 16, 1); return d; },
  grass_side: (d) => {
    builders.dirt(d);
    const r = rng(17);
    const g = hex('#6aad3d');
    for (let x = 0; x < S; x++) {
      const depth = 3 + Math.floor(r() * 3);
      for (let y = 0; y < depth; y++) px(d, x, y, shade(g, 0.85 + r() * 0.3));
    }
    return d;
  },
  snow_side: (d) => {
    builders.dirt(d);
    const r = rng(18);
    for (let x = 0; x < S; x++) {
      const depth = 3 + Math.floor(r() * 3);
      for (let y = 0; y < depth; y++) px(d, x, y, shade([245, 250, 255], 0.92 + r() * 0.08));
    }
    return d;
  },
  snow: (d) => noiseFill(null, '#f2f7ff', 0.08, 19, d),
  sand: (d) => { noiseFill(null, '#dbcf8e', 0.2, 20, d); speckles(d, ['#c9b977', '#e8dea6'], 12, 21, 1); return d; },
  water: (d) => {
    noiseFill(null, '#3a6fd8', 0.15, 22, d);
    for (let y = 0; y < S; y += 4) for (let x = 0; x < S; x++) if ((x + y) % 7 < 3) px(d, x, y, [110, 160, 245]);
    return d;
  },
  log: (d) => {
    noiseFill(null, '#6b5134', 0.2, 23, d);
    const r = rng(24);
    for (let x = 0; x < S; x++) if (x % 4 === 0 || r() < 0.15) for (let y = 0; y < S; y++) if (r() > 0.2) px(d, x, y, [78, 58, 36]);
    return d;
  },
  log_top: (d) => {
    noiseFill(null, '#b8945f', 0.15, 25, d);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const dist = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5));
      if (dist > 6.5) px(d, x, y, [107, 81, 52]);
      else if (Math.round(dist) % 3 === 0) px(d, x, y, [150, 118, 74]);
    }
    return d;
  },
  leaves: (d) => {
    noiseFill(null, '#3f8a26', 0.5, 26, d);
    speckles(d, ['#2a5e18', '#5aa83a'], 18, 27, 2);
    return d;
  },
  cherry_leaves: (d) => {
    noiseFill(null, '#f2a6c8', 0.35, 28, d);
    speckles(d, ['#e584b0', '#ffc8e0'], 18, 29, 2);
    return d;
  },
  cherry_log: (d) => { noiseFill(null, '#3b2530', 0.25, 30, d); return d; },
  spruce_leaves: (d) => { noiseFill(null, '#2d5a3a', 0.45, 31, d); speckles(d, ['#1f4029', '#3d7550'], 16, 32, 2); return d; },
  netherrack: (d) => { noiseFill(null, '#7a2b2b', 0.4, 33, d); speckles(d, ['#5a1a1a', '#9b3c3c'], 16, 34, 2); return d; },
  nylium_top: (d) => { noiseFill(null, '#a01f22', 0.4, 35, d); speckles(d, ['#c42a2a', '#7a1a1c'], 16, 36, 1); return d; },
  nylium_side: (d) => {
    builders.netherrack(d);
    const r = rng(37);
    for (let x = 0; x < S; x++) {
      const depth = 2 + Math.floor(r() * 4);
      for (let y = 0; y < depth; y++) px(d, x, y, shade([160, 31, 34], 0.85 + r() * 0.3));
    }
    return d;
  },
  warped_top: (d) => { noiseFill(null, '#16877c', 0.4, 38, d); speckles(d, ['#1fb0a0', '#0f5f57'], 16, 39, 1); return d; },
  warped_side: (d) => {
    builders.netherrack(d);
    const r = rng(40);
    for (let x = 0; x < S; x++) {
      const depth = 2 + Math.floor(r() * 4);
      for (let y = 0; y < depth; y++) px(d, x, y, shade([22, 135, 124], 0.85 + r() * 0.3));
    }
    return d;
  },
  glowstone: (d) => { noiseFill(null, '#f5c96a', 0.4, 41, d); speckles(d, ['#fff2b0', '#c08a30'], 14, 42, 2); return d; },
  lava: (d) => { noiseFill(null, '#e8631a', 0.35, 43, d); speckles(d, ['#ffb030', '#c03a00'], 16, 44, 2); return d; },
  endstone: (d) => { noiseFill(null, '#e0e4a4', 0.2, 45, d); speckles(d, ['#c8cc88', '#f0f2c0'], 14, 46, 1); return d; },
  obsidian: (d) => { noiseFill(null, '#150f22', 0.5, 47, d); speckles(d, ['#3b2a5c', '#24183a'], 10, 48, 2); return d; },
  purpur: (d) => {
    noiseFill(null, '#a77ca7', 0.2, 49, d);
    for (let i = 0; i < S; i++) { px(d, i, 0, [140, 100, 140]); px(d, 0, i, [140, 100, 140]); px(d, i, 8, [140, 100, 140]); }
    return d;
  },
  bedrock: (d) => { noiseFill(null, '#555555', 0.7, 50, d); return d; },
  cloud: (d) => noiseFill(null, '#ffffff', 0.02, 51, d),
  ice: (d) => { noiseFill(null, '#9cc4f7', 0.15, 52, d); speckles(d, ['#c8e0ff'], 8, 53, 2); return d; },
  // ---- newer biomes: Pale Garden, Dappled Forest, Ice Caves, Sulfur Caves ----
  pale_moss: (d) => { noiseFill(null, '#8d9688', 0.28, 70, d); speckles(d, ['#a7b0a2', '#6f776b'], 16, 71, 1); return d; },
  pale_moss_side: (d) => {
    noiseFill(null, '#7d746c', 0.3, 72, d);
    const r = rng(73);
    for (let x = 0; x < S; x++) { const depth = 3 + Math.floor(r() * 4); for (let y = 0; y < depth; y++) px(d, x, y, shade([141, 150, 136], 0.85 + r() * 0.3)); }
    return d;
  },
  pale_log: (d) => {
    noiseFill(null, '#d8d2cc', 0.12, 74, d);
    const r = rng(75);
    for (let x = 0; x < S; x++) if (x % 5 === 1 || r() < 0.1) for (let y = 0; y < S; y++) if (r() > 0.35) px(d, x, y, [176, 168, 160]);
    return d;
  },
  pale_leaves: (d) => { noiseFill(null, '#c3c8c2', 0.35, 76, d); speckles(d, ['#9ea59b', '#e3e7e1'], 16, 77, 2); return d; },
  eyeblossom: (d) => { noiseFill(null, '#c3c8c2', 0.35, 78, d); speckles(d, ['#ff9a3c', '#ffcf6a'], 6, 79, 2); return d; },
  autumn_grass: (d) => { noiseFill(null, '#8aa23e', 0.32, 80, d); speckles(d, ['#a7a33a', '#6f8a2e', '#c08a30'], 16, 81, 1); return d; },
  autumn_grass_side: (d) => {
    builders.dirt(d);
    const r = rng(82);
    for (let x = 0; x < S; x++) { const depth = 3 + Math.floor(r() * 3); for (let y = 0; y < depth; y++) px(d, x, y, shade([138, 162, 62], 0.85 + r() * 0.3)); }
    return d;
  },
  poplar_log: (d) => {
    noiseFill(null, '#e6e0d2', 0.1, 83, d);
    const r = rng(84);
    for (let k = 0; k < 9; k++) { const x = Math.floor(r() * 14), y = Math.floor(r() * 15); px(d, x, y, [60, 55, 50]); px(d, x + 1, y, [60, 55, 50]); }
    return d;
  },
  poplar_red: (d) => { noiseFill(null, '#c8402a', 0.4, 85, d); speckles(d, ['#e2603a', '#8f2418'], 16, 86, 2); return d; },
  poplar_orange: (d) => { noiseFill(null, '#e0812a', 0.4, 87, d); speckles(d, ['#f2a23a', '#a85a18'], 16, 88, 2); return d; },
  poplar_yellow: (d) => { noiseFill(null, '#e8c23a', 0.35, 89, d); speckles(d, ['#f6dc5a', '#b08a1a'], 16, 90, 2); return d; },
  packed_ice: (d) => {
    noiseFill(null, '#7fa8e8', 0.18, 91, d);
    const r = rng(92);
    for (let k = 0; k < 5; k++) { let x = Math.floor(r() * S), y = Math.floor(r() * S); for (let i = 0; i < 6; i++) { px(d, x, y, [200, 225, 255]); x = (x + 1) % S; if (r() < 0.5) y = (y + 1) % S; } }
    return d;
  },
  blue_ice: (d) => { noiseFill(null, '#5a8fe8', 0.2, 93, d); speckles(d, ['#8cb6ff', '#3a6ad0'], 10, 94, 2); return d; },
  sulfur: (d) => { noiseFill(null, '#d9c23a', 0.3, 95, d); speckles(d, ['#f0dc5a', '#a8921e', '#c7b02e'], 16, 96, 2); return d; },
  cinnabar: (d) => { noiseFill(null, '#8e2a2a', 0.35, 97, d); speckles(d, ['#c8423a', '#5a1414', '#e0644a'], 14, 98, 2); return d; },
  moss: (d) => { noiseFill(null, '#5a7d2a', 0.35, 99, d); speckles(d, ['#6f9a33', '#43601e'], 16, 100, 1); return d; },
};

// Ore textures: stone + colored chunks.
for (const [k, cols] of Object.entries(ORE_COLORS)) {
  builders['ore_' + k] = (d) => {
    builders.stone(d);
    speckles(d, cols, 7, hashStr(k), 3);
    return d;
  };
}
builders.ore_netherite = (d) => {
  noiseFill(null, '#5e4339', 0.35, 60, d);
  const r = rng(61);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    if ((x * 3 + y * 5) % 11 < 2 || r() < 0.08) px(d, x, y, shade([110, 80, 68], 0.8 + r() * 0.4));
  }
  for (let y = 2; y < S; y += 5) for (let x = 0; x < S; x++) if (r() < 0.6) px(d, x, y, [60, 40, 35]);
  return d;
};

export const TEX_NAMES = Object.keys(builders);

const cache = {};
export function texCanvas(name) {
  if (cache[name]) return cache[name];
  const c = canvas();
  const ctx = c.getContext('2d');
  const d = ctx.createImageData(S, S);
  builders[name](d);
  ctx.putImageData(d, 0, 0);
  cache[name] = c;
  return c;
}

const urlCache = {};
export function texURL(name) {
  if (!urlCache[name]) urlCache[name] = texCanvas(name).toDataURL();
  return urlCache[name];
}

// Atlas: all textures in a single row.
export function buildAtlas() {
  const names = TEX_NAMES;
  const c = document.createElement('canvas');
  c.width = S * names.length;
  c.height = S;
  const ctx = c.getContext('2d');
  const index = {};
  names.forEach((n, i) => {
    ctx.drawImage(texCanvas(n), i * S, 0);
    index[n] = i;
  });
  return { canvas: c, index, count: names.length };
}
