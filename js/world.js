// The 3D voxel world rendered behind the UI. Uses three.js.
import * as THREE from '../vendor/three.module.min.js';
import { buildAtlas, rng } from './textures.js';

export const THEMES = {
  overworld: { name: 'Overworld', sky: '#8ec5ff', fog: '#b4d8ff', tint: [1, 1, 1], price: 0, icon: 'grass_side' },
  sunset: { name: 'Golden Hour', sky: '#f7a072', fog: '#f9c08f', tint: [1.08, 0.9, 0.8], price: 150, icon: 'sand' },
  cherry: { name: 'Cherry Grove', sky: '#bfe3ff', fog: '#f5d5e6', tint: [1.04, 0.98, 1.02], price: 300, icon: 'cherry_leaves' },
  snowy: { name: 'Frozen Peaks', sky: '#b9d3ea', fog: '#dce9f5', tint: [0.96, 1, 1.06], price: 450, icon: 'snow_side' },
  nether: { name: 'The Nether', sky: '#3a0b0b', fog: '#5c1410', tint: [1.1, 0.85, 0.8], price: 700, icon: 'nylium_side' },
  end: { name: 'The End', sky: '#120a1f', fog: '#1d1230', tint: [0.95, 0.9, 1.1], price: 1000, icon: 'endstone' },
  dappled: { name: 'Dappled Forest', sky: '#9fc8f0', fog: '#f2d6a8', tint: [1.06, 0.98, 0.9], price: 350, icon: 'poplar_orange', isNew: true },
  pale: { name: 'Pale Garden', sky: '#b9bec6', fog: '#d6d9de', tint: [0.96, 0.97, 1.0], price: 500, icon: 'pale_moss_side', isNew: true },
  icecaves: { name: 'Ice Caves', sky: '#0f2238', fog: '#2b4f78', tint: [0.9, 0.98, 1.12], price: 800, icon: 'packed_ice', isNew: true },
  sulfur: { name: 'Sulfur Caves', sky: '#231a0c', fog: '#5a4614', tint: [1.1, 1.0, 0.82], price: 900, icon: 'sulfur', isNew: true },
};
// Sky gradient (zenith colour) per theme; the horizon uses the fog colour.
const ZENITH = {
  overworld: '#3f8ef0', sunset: '#5a6fd0', cherry: '#6aa8f0', snowy: '#6f9ccc', nether: '#1a0404', end: '#05020c',
  dappled: '#4a8fe0', pale: '#8a9098', icecaves: '#050c18', sulfur: '#0e0904',
};

const BLOCKS = {
  grass: { t: 'grass_top', s: 'grass_side', b: 'dirt' },
  dirt: { t: 'dirt', s: 'dirt', b: 'dirt' },
  stone: { t: 'stone', s: 'stone', b: 'stone' },
  deepslate: { t: 'deepslate', s: 'deepslate', b: 'deepslate' },
  sand: { t: 'sand', s: 'sand', b: 'sand' },
  snowgrass: { t: 'snow', s: 'snow_side', b: 'dirt' },
  snow: { t: 'snow', s: 'snow', b: 'snow' },
  log: { t: 'log_top', s: 'log', b: 'log_top' },
  leaves: { t: 'leaves', s: 'leaves', b: 'leaves' },
  cherry_log: { t: 'cherry_log', s: 'cherry_log', b: 'cherry_log' },
  cherry_leaves: { t: 'cherry_leaves', s: 'cherry_leaves', b: 'cherry_leaves' },
  spruce_leaves: { t: 'spruce_leaves', s: 'spruce_leaves', b: 'spruce_leaves' },
  netherrack: { t: 'netherrack', s: 'netherrack', b: 'netherrack' },
  nylium: { t: 'nylium_top', s: 'nylium_side', b: 'netherrack' },
  warped: { t: 'warped_top', s: 'warped_side', b: 'netherrack' },
  glowstone: { t: 'glowstone', s: 'glowstone', b: 'glowstone' },
  endstone: { t: 'endstone', s: 'endstone', b: 'endstone' },
  obsidian: { t: 'obsidian', s: 'obsidian', b: 'obsidian' },
  purpur: { t: 'purpur', s: 'purpur', b: 'purpur' },
  ice: { t: 'ice', s: 'ice', b: 'ice' },
  pale_moss: { t: 'pale_moss', s: 'pale_moss_side', b: 'dirt' },
  pale_log: { t: 'log_top', s: 'pale_log', b: 'log_top' },
  pale_leaves: { t: 'pale_leaves', s: 'pale_leaves', b: 'pale_leaves' },
  eyeblossom: { t: 'eyeblossom', s: 'eyeblossom', b: 'eyeblossom' },
  autumn_grass: { t: 'autumn_grass', s: 'autumn_grass_side', b: 'dirt' },
  poplar_log: { t: 'log_top', s: 'poplar_log', b: 'log_top' },
  poplar_red_leaves: { t: 'poplar_red', s: 'poplar_red', b: 'poplar_red' },
  poplar_orange_leaves: { t: 'poplar_orange', s: 'poplar_orange', b: 'poplar_orange' },
  poplar_yellow_leaves: { t: 'poplar_yellow', s: 'poplar_yellow', b: 'poplar_yellow' },
  packed_ice: { t: 'packed_ice', s: 'packed_ice', b: 'packed_ice' },
  blue_ice: { t: 'blue_ice', s: 'blue_ice', b: 'blue_ice' },
  sulfur: { t: 'sulfur', s: 'sulfur', b: 'sulfur' },
  cinnabar: { t: 'cinnabar', s: 'cinnabar', b: 'cinnabar' },
  moss: { t: 'moss', s: 'moss', b: 'moss' },
  ore_coal: { t: 'ore_coal', s: 'ore_coal', b: 'ore_coal' },
  ore_iron: { t: 'ore_iron', s: 'ore_iron', b: 'ore_iron' },
  ore_gold: { t: 'ore_gold', s: 'ore_gold', b: 'ore_gold' },
  ore_diamond: { t: 'ore_diamond', s: 'ore_diamond', b: 'ore_diamond' },
  ore_emerald: { t: 'ore_emerald', s: 'ore_emerald', b: 'ore_emerald' },
  ore_redstone: { t: 'ore_redstone', s: 'ore_redstone', b: 'ore_redstone' },
  ore_lapis: { t: 'ore_lapis', s: 'ore_lapis', b: 'ore_lapis' },
  ore_netherite: { t: 'ore_netherite', s: 'ore_netherite', b: 'ore_netherite' },
};

// Face definitions: corners BL, BR, TR, TL; shade factor.
const FACES = [
  { dir: [1, 0, 0], c: [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]], f: 0.8, k: 's' },
  { dir: [-1, 0, 0], c: [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]], f: 0.8, k: 's' },
  { dir: [0, 0, 1], c: [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]], f: 0.65, k: 's' },
  { dir: [0, 0, -1], c: [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]], f: 0.65, k: 's' },
  { dir: [0, 1, 0], c: [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]], f: 1.0, k: 't' },
  { dir: [0, -1, 0], c: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]], f: 0.5, k: 'b' },
];

// Smooth value noise.
function makeNoise(seed) {
  const r = rng(seed);
  const P = 256;
  const vals = new Float32Array(P * P);
  for (let i = 0; i < vals.length; i++) vals[i] = r();
  const at = (x, y) => vals[((y & (P - 1)) * P) + (x & (P - 1))];
  const sm = (t) => t * t * (3 - 2 * t);
  const n2 = (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y);
    const xf = sm(x - xi), yf = sm(y - yi);
    const a = at(xi, yi), b = at(xi + 1, yi), c = at(xi, yi + 1), d = at(xi + 1, yi + 1);
    return a + (b - a) * xf + (c - a) * yf + (a - b - c + d) * xf * yf;
  };
  return (x, y, oct = 4) => {
    let v = 0, amp = 1, f = 1, tot = 0;
    for (let i = 0; i < oct; i++) { v += n2(x * f, y * f) * amp; tot += amp; amp *= 0.5; f *= 2; }
    return v / tot;
  };
}

class Voxels {
  constructor(n, h) {
    this.n = n; this.h = h;
    this.data = new Array(n * n * h).fill(null);
  }
  i(x, y, z) { return (y * this.n + z) * this.n + x; }
  get(x, y, z) {
    if (x < 0 || z < 0 || y < 0 || x >= this.n || z >= this.n || y >= this.h) return null;
    return this.data[this.i(x, y, z)];
  }
  set(x, y, z, v) {
    if (x < 0 || z < 0 || y < 0 || x >= this.n || z >= this.n || y >= this.h) return;
    this.data[this.i(x, y, z)] = v;
  }
}

function generate(themeId, seed) {
  const N = 60, H = 40;
  const vox = new Voxels(N, H);
  const noise = makeNoise(seed);
  const noise2 = makeNoise(seed + 99);
  const r = rng(seed + 7);
  const sea = themeId === 'end' ? -1 : 7;
  const fluid = []; // [x, z, y] fluid top cells
  const heights = [];

  for (let z = 0; z < N; z++) {
    heights[z] = [];
    for (let x = 0; x < N; x++) {
      const dx = (x - N / 2) / (N / 2), dz = (z - N / 2) / (N / 2);
      const dist = Math.sqrt(dx * dx + dz * dz);
      const fall = Math.max(0, 1 - Math.pow(dist, 2.2));
      let h = noise(x * 0.045, z * 0.045, 4);
      let m = noise2(x * 0.03, z * 0.03, 3);
      let height;
      if (themeId === 'snowy' || themeId === 'icecaves') height = 4 + h * 30 * fall + m * 10 * fall;
      else if (themeId === 'sulfur') height = 3 + h * 24 * fall + m * 8 * fall;
      else if (themeId === 'nether') height = 3 + h * 22 * fall + m * 6;
      else if (themeId === 'end') height = dist < 0.95 ? 10 + h * 8 * fall : 0;
      else height = 3 + h * 20 * fall + m * 6 * fall;
      height = Math.max(1, Math.min(H - 12, Math.floor(height)));
      if (themeId === 'end' && fall < 0.12) height = 0;
      heights[z][x] = height;
    }
  }

  const treeSpots = [];
  for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
    const h = heights[z][x];
    if (h <= 0) continue;
    const start = themeId === 'end' ? Math.max(0, h - 5 - Math.floor(noise2(x * 0.2, z * 0.2) * 6)) : 0;
    for (let y = start; y < h; y++) {
      const depth = h - 1 - y;
      let b;
      if (themeId === 'nether') {
        const biome = noise2(x * 0.05 + 40, z * 0.05);
        b = depth === 0 ? (biome > 0.58 ? 'warped' : biome < 0.4 ? 'nylium' : 'netherrack') : 'netherrack';
        if (depth > 0 && r() < 0.02) b = 'ore_gold';
      } else if (themeId === 'end') {
        b = 'endstone';
      } else if (themeId === 'icecaves') {
        const v = noise2(x * 0.09 + 11, z * 0.09 + y * 0.2);
        b = depth === 0 ? (h > 14 ? 'snow' : v > 0.55 ? 'blue_ice' : 'packed_ice') : depth < 3 ? 'packed_ice' : (v > 0.6 ? 'blue_ice' : 'stone');
      } else if (themeId === 'sulfur') {
        const v = noise2(x * 0.08 + 31, z * 0.08 + y * 0.15);
        b = v > 0.6 ? 'cinnabar' : depth < 4 || v > 0.42 ? 'sulfur' : 'deepslate';
      } else {
        const beach = h <= sea + 1 && themeId !== 'snowy';
        if (depth === 0) {
          if (beach) b = 'sand';
          else if (themeId === 'snowy') b = h > 12 ? 'snow' : 'snowgrass';
          else if (themeId === 'pale') b = h > 21 ? 'stone' : r() < 0.12 ? 'moss' : 'pale_moss';
          else if (themeId === 'dappled') b = h > 21 ? 'stone' : 'autumn_grass';
          else b = h > 21 ? 'stone' : 'grass';
        } else if (depth < 3) b = beach ? 'sand' : (h > 21 && themeId !== 'snowy' ? 'stone' : 'dirt');
        else if (y < 3) b = 'deepslate';
        else {
          b = 'stone';
          const q = r();
          if (q < 0.04) b = 'ore_coal';
          else if (q < 0.06) b = 'ore_iron';
          else if (q < 0.07) b = 'ore_redstone';
          else if (q < 0.075) b = 'ore_lapis';
          else if (q < 0.078) b = 'ore_diamond';
          else if (q < 0.0795) b = 'ore_emerald';
        }
      }
      vox.set(x, y, z, b);
    }
    if (h < sea) {
      fluid.push([x, z, sea]);
    } else if (h >= sea + 1 && r() < ({ nether: 0.008, end: 0.004, icecaves: 0.007, sulfur: 0.007, pale: 0.016, dappled: 0.018 }[themeId] || 0.011)) {
      treeSpots.push([x, h, z]);
    }
  }

  // Decorations
  for (const [x, h, z] of treeSpots) {
    if (x < 3 || z < 3 || x > N - 4 || z > N - 4) continue;
    if (themeId === 'nether') {
      // Glowstone clusters and fungus stalks
      const stalk = 3 + Math.floor(r() * 3);
      const warped = vox.get(x, h - 1, z) === 'warped';
      for (let y = 0; y < stalk; y++) vox.set(x, h + y, z, 'cherry_log');
      for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++)
        vox.set(x + dx, h + stalk, z + dz, warped ? 'warped' : 'nylium');
      if (r() < 0.5) vox.set(x, h + stalk + 1, z, 'glowstone');
      continue;
    }
    if (themeId === 'end') {
      const ph = 8 + Math.floor(r() * 10);
      for (let y = 0; y < ph; y++) for (let dx = 0; dx < 2; dx++) for (let dz = 0; dz < 2; dz++) vox.set(x + dx, h + y, z + dz, 'obsidian');
      continue;
    }
    if (themeId === 'icecaves' || themeId === 'sulfur') {
      // Ice spikes / sulfur spikes
      const ph = 4 + Math.floor(r() * 9);
      const mat = themeId === 'icecaves' ? (r() < 0.5 ? 'blue_ice' : 'packed_ice') : (r() < 0.25 ? 'cinnabar' : 'sulfur');
      for (let y = 0; y < ph; y++) {
        vox.set(x, h + y, z, mat);
        if (y < ph / 3) for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) vox.set(x + dx, h + y, z + dz, mat);
      }
      continue;
    }
    if (h > 20) continue;
    if (themeId === 'pale' || themeId === 'dappled') {
      const pale = themeId === 'pale';
      const trunk = pale ? 5 + Math.floor(r() * 2) : 6 + Math.floor(r() * 3);
      const logB = pale ? 'pale_log' : 'poplar_log';
      const leafB = pale ? 'pale_leaves' : ['poplar_red_leaves', 'poplar_orange_leaves', 'poplar_yellow_leaves'][Math.floor(r() * 3)];
      if (pale) { for (let y = 0; y < trunk; y++) for (let dx = 0; dx < 2; dx++) for (let dz = 0; dz < 2; dz++) vox.set(x + dx, h + y, z + dz, logB); }
      else for (let y = 0; y < trunk; y++) vox.set(x, h + y, z, logB);
      if (pale) {
        for (let dy = -1; dy <= 1; dy++) {
          const rad = dy === 1 ? 2 : 3;
          for (let dx = -rad; dx <= rad + 1; dx++) for (let dz = -rad; dz <= rad + 1; dz++) {
            if (Math.abs(dx - 0.5) + Math.abs(dz - 0.5) > rad + 1.2 || r() < 0.12) continue;
            const yy = h + trunk + dy;
            if (!vox.get(x + dx, yy, z + dz)) vox.set(x + dx, yy, z + dz, r() < 0.04 ? 'eyeblossom' : leafB);
          }
        }
        // hanging moss
        for (let k = 0; k < 4; k++) { const hx = x - 2 + Math.floor(r() * 5), hz = z - 2 + Math.floor(r() * 5); vox.set(hx, h + trunk - 2, hz, leafB); }
      } else {
        // Tall narrow poplar crown
        for (let dy = 2; dy <= trunk + 2; dy++) {
          const rad = dy < 4 || dy > trunk ? 1 : 2;
          for (let dx = -rad; dx <= rad; dx++) for (let dz = -rad; dz <= rad; dz++) {
            if (Math.abs(dx) + Math.abs(dz) > rad + (rad === 2 ? 0 : 1) || r() < 0.08) continue;
            const yy = h + dy;
            if (!vox.get(x + dx, yy, z + dz)) vox.set(x + dx, yy, z + dz, leafB);
          }
        }
      }
      continue;
    }
    const isCherry = themeId === 'cherry';
    const isSpruce = themeId === 'snowy';
    const trunk = 4 + Math.floor(r() * 2);
    const logB = isCherry ? 'cherry_log' : 'log';
    const leafB = isCherry ? 'cherry_leaves' : isSpruce ? 'spruce_leaves' : 'leaves';
    for (let y = 0; y < trunk; y++) vox.set(x, h + y, z, logB);
    if (isSpruce) {
      for (let layer = 0; layer < 4; layer++) {
        const rad = 2 - Math.floor(layer / 2);
        const yy = h + 2 + layer;
        for (let dx = -rad; dx <= rad; dx++) for (let dz = -rad; dz <= rad; dz++)
          if (Math.abs(dx) + Math.abs(dz) <= rad + 1 && !vox.get(x + dx, yy, z + dz)) vox.set(x + dx, yy, z + dz, leafB);
      }
      vox.set(x, h + trunk + 1, z, leafB);
      vox.set(x, h + trunk + 2, z, 'snow');
    } else {
      for (let dy = -2; dy <= 1; dy++) {
        const rad = dy >= 0 ? 1 : 2;
        for (let dx = -rad; dx <= rad; dx++) for (let dz = -rad; dz <= rad; dz++) {
          if (Math.abs(dx) === rad && Math.abs(dz) === rad && r() < 0.6) continue;
          const yy = h + trunk + dy;
          if (!vox.get(x + dx, yy, z + dz)) vox.set(x + dx, yy, z + dz, leafB);
        }
      }
    }
  }

  if (themeId === 'end') {
    // Purpur "city" tower near the center
    const cx = Math.floor(N / 2) + 6, cz = Math.floor(N / 2) - 4;
    const base = heights[cz][cx];
    for (let y = 0; y < 12; y++) for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++)
      if (y % 4 !== 3 || (dx === 0 || dz === 0)) vox.set(cx + dx, base + y, cz + dz, 'purpur');
  }

  return { vox, fluid, N, H, sea };
}

const AO_LEVELS = [0.5, 0.68, 0.84, 1];
const solid = (vox, p) => (vox.get(p[0], p[1], p[2]) ? 1 : 0);

function buildMesh(vox, atlas, tint, themeId) {
  const pos = [], uv = [], col = [], idx = [];
  const { n, h } = vox;
  const count = atlas.count;
  const eps = 0.002;
  for (let y = 0; y < h; y++) for (let z = 0; z < n; z++) for (let x = 0; x < n; x++) {
    const b = vox.get(x, y, z);
    if (!b) continue;
    const def = BLOCKS[b];
    const isLeaf = b.includes('leaves');
    for (const face of FACES) {
      const nb = vox.get(x + face.dir[0], y + face.dir[1], z + face.dir[2]);
      if (nb && !(nb.includes('leaves') && !isLeaf)) continue;
      const ti = atlas.index[def[face.k]];
      const u0 = ti / count + eps, u1 = (ti + 1) / count - eps;
      const base = pos.length / 3;
      const uvs = [[u0, 0], [u1, 0], [u1, 1], [u0, 1]];
      let f = face.f;
      if (b === 'glowstone') f = 1.25;
      // Smooth per-vertex ambient occlusion: corners tucked against other blocks get darker.
      const aos = [];
      const ax = face.dir[0] ? [1, 2] : face.dir[1] ? [0, 2] : [0, 1];
      for (let k = 0; k < 4; k++) {
        const c = face.c[k];
        const p = [x + face.dir[0], y + face.dir[1], z + face.dir[2]];
        const s1 = [...p], s2 = [...p];
        s1[ax[0]] += c[ax[0]] * 2 - 1;
        s2[ax[1]] += c[ax[1]] * 2 - 1;
        const cr = [...s1]; cr[ax[1]] += c[ax[1]] * 2 - 1;
        const a = solid(vox, s1), bb = solid(vox, s2), cc = solid(vox, cr);
        const lvl = a && bb ? 0 : 3 - (a + bb + cc);
        aos.push(AO_LEVELS[lvl]);
        pos.push(x + c[0], y + c[1], z + c[2]);
        uv.push(uvs[k][0], uvs[k][1]);
        const lf = f * AO_LEVELS[lvl];
        col.push(lf * tint[0], lf * tint[1], lf * tint[2]);
      }
      // Flip the quad's diagonal so the shading doesn't streak.
      if (aos[0] + aos[2] < aos[1] + aos[3]) idx.push(base + 1, base + 2, base + 3, base + 1, base + 3, base);
      else idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  return g;
}

function buildFluid(fluid, atlas, themeId) {
  const pos = [], uv = [], idx = [];
  const tex = themeId === 'nether' ? 'lava' : themeId === 'snowy' || themeId === 'icecaves' ? 'ice' : 'water';
  const ti = atlas.index[tex];
  const u0 = ti / atlas.count + 0.002, u1 = (ti + 1) / atlas.count - 0.002;
  for (const [x, z, y] of fluid) {
    const base = pos.length / 3;
    const yy = y - 0.15;
    pos.push(x, yy, z + 1, x + 1, yy, z + 1, x + 1, yy, z, x, yy, z);
    uv.push(u0, 0, u1, 0, u1, 1, u0, 1);
    idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

export class World {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'low-power' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(55, 1, 0.5, 400);
    this.atlas = buildAtlas();
    const tex = new THREE.CanvasTexture(this.atlas.canvas);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
    tex.colorSpace = THREE.SRGBColorSpace;
    this.tex = tex;
    this.mat = new THREE.MeshBasicMaterial({ map: tex, vertexColors: true });
    this.fluidMat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.82, depthWrite: false });
    this.cloudMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75 });
    this.angle = Math.random() * Math.PI * 2;
    this.mouse = { x: 0, y: 0 };
    this.shake = 0;
    this.flash = 0;
    this.flashColor = new THREE.Color('#ffffff');
    this.speedBoost = 0;
    this.group = null;
    window.addEventListener('resize', () => this.resize());
    window.addEventListener('pointermove', (e) => {
      this.mouse.x = (e.clientX / window.innerWidth - 0.5) * 2;
      this.mouse.y = (e.clientY / window.innerHeight - 0.5) * 2;
    });
    this.resize();
  }

  setTheme(themeId, seed = 1337) {
    const theme = THEMES[themeId] || THEMES.overworld;
    this.themeId = themeId;
    if (this.group) {
      this.scene.remove(this.group);
      this.group.traverse((o) => o.geometry && o.geometry.dispose());
    }
    const { vox, fluid, N, sea } = generate(themeId, seed);
    this.N = N;
    const group = new THREE.Group();
    const mesh = new THREE.Mesh(buildMesh(vox, this.atlas, theme.tint, themeId), this.mat);
    group.add(mesh);
    if (fluid.length) {
      const fm = new THREE.Mesh(buildFluid(fluid, this.atlas, themeId), themeId === 'nether' ? this.mat.clone() : this.fluidMat);
      if (themeId === 'nether') { fm.material.vertexColors = false; fm.material.color = new THREE.Color(1.3, 1.1, 1); }
      group.add(fm);
      this.fluid = fm;
    } else this.fluid = null;

    // Clouds / ash
    this.clouds = new THREE.Group();
    const cr = rng(seed + 3);
    const cloudColor = { nether: 0x8a3a2a, end: 0x6a4a9a, icecaves: 0x9fc8ff, sulfur: 0xbfa040, pale: 0xe6e8ec }[themeId] || 0xffffff;
    const cm = this.cloudMat.clone();
    cm.color = new THREE.Color(cloudColor);
    cm.opacity = ['end', 'nether', 'icecaves', 'sulfur'].includes(themeId) ? 0.3 : 0.8;
    for (let i = 0; i < 14; i++) {
      const w = 4 + Math.floor(cr() * 10), d = 3 + Math.floor(cr() * 7);
      const c = new THREE.Mesh(new THREE.BoxGeometry(w, 1, d), cm);
      c.position.set((cr() - 0.5) * 120, 34 + cr() * 4, (cr() - 0.5) * 120);
      this.clouds.add(c);
    }
    group.add(this.clouds);

    // End: stars
    if (themeId === 'end' || themeId === 'nether' || themeId === 'icecaves' || themeId === 'sulfur') {
      const sp = [];
      for (let i = 0; i < 400; i++) sp.push((cr() - 0.5) * 300, (cr() - 0.2) * 150, (cr() - 0.5) * 300);
      const sg = new THREE.BufferGeometry();
      sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
      const stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: { end: 0xe0c8ff, icecaves: 0xbfe4ff, sulfur: 0xffe27a }[themeId] || 0xff9a50, size: 0.6 }));
      group.add(stars);
    }

    group.position.set(-N / 2, 0, -N / 2);
    this.clouds.position.set(N / 2, 0, N / 2);
    this.scene.add(group);
    this.group = group;
    this.sky = new THREE.Color(theme.sky);
    this.fogColor = new THREE.Color(theme.fog);
    this.scene.background = this.sky.clone();
    this.scene.fog = new THREE.Fog(this.fogColor.clone(), 55, 140);
    // Gradient sky dome with a soft sun glow.
    if (!this.dome) {
      this.domeMat = new THREE.ShaderMaterial({
        side: THREE.BackSide, depthWrite: false, fog: false,
        uniforms: { top: { value: new THREE.Color() }, horizon: { value: new THREE.Color() }, sun: { value: new THREE.Color() }, flash: { value: new THREE.Color() }, flashAmt: { value: 0 } },
        vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `uniform vec3 top; uniform vec3 horizon; uniform vec3 sun; uniform vec3 flash; uniform float flashAmt; varying vec3 vDir;
          void main(){ float h = clamp(vDir.y, -0.2, 1.0); vec3 c = mix(horizon, top, pow(max(h, 0.0), 0.55));
          vec3 sd = normalize(vec3(0.55, 0.42, -0.72)); float s = max(dot(normalize(vDir), sd), 0.0);
          c += sun * (pow(s, 64.0) * 0.9 + pow(s, 6.0) * 0.22); c = mix(c, flash, flashAmt); gl_FragColor = vec4(c, 1.0); }`,
      });
      this.dome = new THREE.Mesh(new THREE.SphereGeometry(320, 32, 16), this.domeMat);
      this.dome.renderOrder = -1;
      this.dome.frustumCulled = false;
      this.scene.add(this.dome);
    }
    const night = themeId === 'nether' || themeId === 'end' || themeId === 'icecaves' || themeId === 'sulfur';
    this.domeMat.uniforms.top.value.set(ZENITH[themeId] || theme.sky);
    this.domeMat.uniforms.horizon.value.set(theme.fog);
    this.domeMat.uniforms.sun.value.set(night ? '#000000' : themeId === 'sunset' ? '#ffb070' : '#fff4d6');
    this.sea = sea;
  }

  resize() {
    const w = window.innerWidth, h = window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  pulse(color, strength = 1) {
    this.flashColor = new THREE.Color(color);
    this.flash = Math.min(1, strength);
  }

  quake(amount = 1) { this.shake = Math.max(this.shake, amount); }

  boost() { this.speedBoost = 1; }

  update(dt, t) {
    const spd = 0.05 + this.speedBoost * 0.6;
    this.speedBoost = Math.max(0, this.speedBoost - dt * 0.8);
    this.angle += dt * spd;
    const R = 50;
    const cx = Math.cos(this.angle) * R, cz = Math.sin(this.angle) * R;
    const sx = (Math.random() - 0.5) * this.shake, sy = (Math.random() - 0.5) * this.shake;
    this.shake = Math.max(0, this.shake - dt * 2.5);
    this.camera.position.set(cx + sx + this.mouse.x * 2, 33 + sy - this.mouse.y * 2 + Math.sin(t * 0.3) * 1.2, cz);
    this.camera.lookAt(0, 9, 0);
    if (this.clouds) this.clouds.children.forEach((c, i) => {
      c.position.x += dt * (0.6 + (i % 3) * 0.2);
      if (c.position.x > 70) c.position.x = -70;
    });
    if (this.fluid) this.fluid.position.y = Math.sin(t * 1.5) * 0.06;
    if (this.flash > 0) {
      this.flash = Math.max(0, this.flash - dt * 1.6);
      this.scene.background.copy(this.sky).lerp(this.flashColor, this.flash * 0.55);
      this.scene.fog.color.copy(this.fogColor).lerp(this.flashColor, this.flash * 0.55);
    }
    if (this.domeMat) {
      this.domeMat.uniforms.flash.value.copy(this.flashColor);
      this.domeMat.uniforms.flashAmt.value = this.flash * 0.55;
      this.dome.position.copy(this.camera.position);
    }
    this.renderer.render(this.scene, this.camera);
  }
}
