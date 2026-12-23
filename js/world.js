// The forest. Everything is generated here: no models, no image files.
// Forward along the path is +u; in world space that is -z.
import * as THREE from 'three';
import { U, MAP, material, glsl } from './shaders.js';
import { makeLandmark } from './carvings.js';
import { foxStatue, lotus } from './sculpt.js';

const { sin, cos, PI, exp, max, min, abs, sqrt, hypot, floor } = Math;
const lerp = (a, b, k) => a + (b - a) * k;
const smooth = (a, b, x) => { x = max(0, min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const random = (s) => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// ---------- layout ----------
export const pathX = (u) => (2.7 * sin(u * 0.045) + 1.1 * sin(u * 0.11 + 1)) * (1 - 0.75 * smooth(122, 157, u));
const TREE_U = 138, POND_U = 175, POND_R = 11.5, END = POND_U - 12.5;
const pathY = (u) => 0.9 * sin(u * 0.045) + 0.5 * sin(u * 0.11 + 2);
const SHORE = pathY(162), WATER = SHORE - 0.42;
const POND_X = pathX(POND_U), TREE_X = pathX(TREE_U) + 5.2, GATE_U = 13, GATE_X = pathX(GATE_U) + 0.1;

// ---------- noise ----------
const lattice = (() => { const r = random(5); return Float32Array.from({ length: 65536 }, r); })();
const lat = (x, y) => lattice[((y & 255) << 8) | (x & 255)];
function noise(x, y) { const X = floor(x), Y = floor(y), a = x - X, b = y - Y, s = a * a * (3 - 2 * a), t = b * b * (3 - 2 * b); return lerp(lerp(lat(X, Y), lat(X + 1, Y), s), lerp(lat(X, Y + 1), lat(X + 1, Y + 1), s), t); }
function noiseTexture() {
  const n = 256, d = new Uint8Array(n * n * 4);
  for (let ch = 0; ch < 4; ch++) {
    const v = new Float32Array(n * n); let lo = 9, hi = -9;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      let s = 0, a = 0.5, f = 8;
      for (let o = 0; o < 5; o++, a *= 0.52, f *= 2) { const X = (x / n) * f, Y = (y / n) * f, xi = floor(X), yi = floor(Y), p = X - xi, q = Y - yi, sp = p * p * (3 - 2 * p), sq = q * q * (3 - 2 * q), L = (i, j) => lat((i % f) + ch * 61 + o * 17, (j % f) + ch * 29 + o * 43); s += a * lerp(lerp(L(xi, yi), L(xi + 1, yi), sp), lerp(L(xi, yi + 1), L(xi + 1, yi + 1), sp), sq); }
      v[y * n + x] = s; lo = min(lo, s); hi = max(hi, s);
    }
    for (let i = 0; i < n * n; i++) d[i * 4 + ch] = 255 * ((v[i] - lo) / (hi - lo));
  }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}

export function heightAt(x, u) {
  const dx = abs(x - pathX(u));
  let h = pathY(u) + (noise(x * 0.16 + 40, u * 0.16) - 0.5) * 1.5 * smooth(1.2, 6, dx) + (noise(x * 0.6, u * 0.6) - 0.5) * 0.22 + 4.2 * smooth(5, 38, dx) - 0.1 * (1 - smooth(0.8, 2.2, dx));
  const r = hypot(x - POND_X, u - POND_U) + (noise(x * 0.35, u * 0.35 + 9) - 0.5) * 2.2;
  if (r < 24) h = lerp(r < POND_R ? WATER - 1.5 * (1 - (r / POND_R) ** 2) - 0.02 : lerp(WATER, SHORE + 0.1, smooth(POND_R, POND_R + 2.2, r)), h, smooth(POND_R + 1, 22, r));
  return h;
}

// ---------- geometry helpers ----------
function build(parts) { // merge {p, n, uv, extra, idx}
  const P = [], N = [], UV = [], E = [], I = []; let o = 0, size = 0;
  for (const g of parts) { P.push(...g.p); N.push(...g.n); UV.push(...g.uv); E.push(...g.e); size = g.size; for (const i of g.i) I.push(i + o); o += g.p.length / 3; }
  const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); b.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); b.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); b.setAttribute(size === 1 ? 'aMoss' : 'aPuff', new THREE.Float32BufferAttribute(E, size)); b.setIndex(I); return b;
}
function tube(points, radii, seg, shape, moss) {
  const g = { p: [], n: [], uv: [], e: [], i: [], size: 1 }, v = points.map((q) => new THREE.Vector3(...q)), up = new THREE.Vector3(0.13, 0.05, 1).normalize(); let run = 0;
  v.forEach((c, k) => {
    const T = v[min(k + 1, v.length - 1)].clone().sub(v[max(k - 1, 0)]).normalize(), A = new THREE.Vector3().crossVectors(up, T).normalize(), B = new THREE.Vector3().crossVectors(T, A);
    if (k) run += c.distanceTo(v[k - 1]);
    for (let s = 0; s <= seg; s++) { const a = (s / seg) * PI * 2, r = radii[k] * (shape ? shape(a, c.y, k) : 1), d = A.clone().multiplyScalar(cos(a)).addScaledVector(B, sin(a)); g.p.push(c.x + d.x * r, c.y + d.y * r, c.z + d.z * r); g.n.push(d.x, d.y, d.z); g.uv.push((s / seg) * max(1, Math.round(radii[k] * 2.2)), run * 0.5); g.e.push(moss(c.y, d)); }
  });
  for (let k = 0; k < v.length - 1; k++) for (let s = 0; s < seg; s++) { const a = k * (seg + 1) + s, b = a + seg + 1; g.i.push(a, a + 1, b, b, a + 1, b + 1); }
  return g;
}
function puff(list, c, R, cards, size, r, flat = 0.75) {
  for (let k = 0; k < cards; k++) {
    const z = r() * 2 - 1, a = r() * PI * 2, q = sqrt(1 - z * z), m = R * (0.55 + 0.45 * r()), o = new THREE.Vector3(c[0] + cos(a) * q * m, c[1] + z * m * flat, c[2] + sin(a) * q * m);
    const Q = new THREE.Quaternion().setFromEuler(new THREE.Euler((r() - 0.5) * 1.5, r() * PI * 2, (r() - 0.5) * 1.2)), s = size * (0.75 + r() * 0.5), g = { p: [], n: [], uv: [], e: [], i: [0, 1, 2, 0, 2, 3], size: 3 };
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([x, y]) => { const p = new THREE.Vector3(x * s * 0.5, y * s * 0.5, 0).applyQuaternion(Q).add(o); g.p.push(p.x, p.y, p.z); g.n.push(0, 1, 0); g.uv.push(x * 0.5 + 0.5, y * 0.5 + 0.5); g.e.push(...c); });
    list.push(g);
  }
}
function tree(seed, H, R, o = {}) {
  const r = random(seed), wood = [], leaf = [], n = o.rings || 13, bx = (r() - 0.5) * 2.4, bz = (r() - 0.5) * 2.4, tw = r() * 6, k1 = 3 + floor(r() * 3), at = (f) => [bx * f * f + sin(f * 5 + tw) * 0.18 * R * 2, -0.6 + f * (H + 0.6), bz * f * f + cos(f * 4 + tw) * 0.18 * R * 2];
  const P = [], Q = []; for (let i = 0; i < n; i++) { const f = (i / (n - 1)) ** 1.55; P.push(at(f)); Q.push(R * (1 - 0.72 * f) + 0.03); }
  const flare = o.flare || 1;
  wood.push(tube(P, Q, o.seg || 13, (a, y) => { const e = exp(-max(y + 0.35, 0) * (o.decay || 1.25)); return 1 + e * flare * (0.75 + 0.8 * max(0, cos(a * k1 + tw + y * 0.6)) ** 2) + 0.09 * sin(a * 5 + y * 1.7 + tw) + 0.05 * sin(a * 9 - y); }, (y, d) => smooth(3.6, 0, y) * 0.75 + d.x * 0.18 + 0.12));
  const count = o.branches || 6;
  for (let b = 0; b < count; b++) {
    const f = lerp(o.low || 0.42, 0.95, b / count + r() * 0.06), s = at(f), a = b * 2.4 + r(), len = (o.reach || 3.4) * (1.15 - f * 0.6) * (0.8 + r() * 0.5), pts = [], rad = [];
    const bn = o.bn || 6; for (let i = 0; i < bn; i++) { const q = i / (bn - 1); pts.push([s[0] + cos(a + q * 0.5) * len * q, s[1] + len * (0.55 * q - (o.droop || 0.1) * q * q * 2) + sin(q * 6 + b) * 0.1, s[2] + sin(a + q * 0.5) * len * q]); rad.push(R * (1 - 0.72 * f) * 0.62 * (1 - q * 0.82) + 0.015); }
    wood.push(tube(pts, rad, o.bs || 6, null, (y, d) => 0.25 + d.y * 0.3)); const e = pts[bn - 1]; puff(leaf, [e[0], e[1] + 0.3, e[2]], o.puffR || 1.7, o.cards || 9, o.card || 2.3, r);
    if (o.mid) puff(leaf, [pts[(bn * 0.62) | 0][0], pts[(bn * 0.62) | 0][1] + 0.6, pts[(bn * 0.62) | 0][2]], (o.puffR || 1.7) * 0.8, o.mid, o.card || 2.3, r);
  }
  const top = at(1); puff(leaf, [top[0], top[1] + 0.4, top[2]], (o.puffR || 1.7) * 1.35, 12, o.card || 2.4, r);
  return { wood: build(wood), leaf: build(leaf) };
}
function hewn(w, h, d, seed, sx = 4, sy = 4, sz = 4, rough = 0.05) {
  const g = new THREE.BoxGeometry(1, 1, 1, sx, sy, sz), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { let x = p.getX(i) * 2, y = p.getY(i) * 2, z = p.getZ(i) * 2; const k = 1 / (abs(x) ** 9 + abs(y) ** 9 + abs(z) ** 9) ** (1 / 9), q = 1 + (noise(x * 1.7 + seed, y * 1.7 + z * 1.3 + seed) - 0.5) * rough * 4; p.setXYZ(i, x * k * q * w * 0.5, y * k * q * h * 0.5, z * k * q * d * 0.5); }
  return weld(g);
}
function weld(g) { // smooth normals across the seams of a box
  g.computeVertexNormals(); const p = g.attributes.position, n = g.attributes.normal, m = new Map(), key = (i) => `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
  for (let i = 0; i < p.count; i++) { const k = key(i), v = m.get(k) || new THREE.Vector3(); v.add(new THREE.Vector3().fromBufferAttribute(n, i)); m.set(k, v); }
  for (let i = 0; i < p.count; i++) { const v = m.get(key(i)).clone().normalize(); n.setXYZ(i, v.x, v.y, v.z); } return g;
}

// ---------- painted textures ----------
function paint(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); fn(g, w, h); const t = new THREE.CanvasTexture(c); t.anisotropy = 4; t.colorSpace = THREE.NoColorSpace; return t; }
const leafTexture = () => paint(256, 256, (g) => { const r = random(12); for (let k = 0; k < 46; k++) { const a = r() * PI * 2, d = sqrt(r()) * 92, v = 90 + r() * 165 | 0, L = 24 + r() * 16; g.save(); g.translate(128 + cos(a) * d, 128 + sin(a) * d); g.rotate(a + (r() - 0.5) * 1.6); g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.moveTo(-L * 0.5, 0); g.quadraticCurveTo(0, -L * 0.42, L * 0.62, 0); g.quadraticCurveTo(0, L * 0.42, -L * 0.5, 0); g.fill(); g.restore(); } });
const fernTexture = () => paint(256, 128, (g) => { g.strokeStyle = 'rgb(120,120,120)'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, 64); g.lineTo(250, 64); g.stroke(); for (let i = 0; i < 21; i++) { const x = 14 + i * 11.4, L = 56 * sin(PI * (0.18 + 0.82 * (1 - i / 21))) ** 0.8 * (1 - i / 26); for (const s of [-1, 1]) { const v = 130 + i * 5; g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.moveTo(x - 5, 64); g.quadraticCurveTo(x + 2, 64 + s * L * 0.6, x + 13, 64 + s * L); g.quadraticCurveTo(x + 11, 64 + s * L * 0.45, x + 6, 64); g.fill(); } } });
const flowerTexture = () => paint(128, 128, (g) => { for (let k = 0; k < 5; k++) { g.save(); g.translate(64, 64); g.rotate(k * PI * 0.4); g.fillStyle = 'rgb(235,235,235)'; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-24, -18, -20, -54, 0, -58); g.bezierCurveTo(20, -54, 24, -18, 0, 0); g.fill(); g.restore(); } g.fillStyle = 'rgb(120,120,120)'; g.beginPath(); g.arc(64, 64, 10, 0, 7); g.fill(); });
// A blue and white koi with yellow fins, after the one that lives on his GitHub profile.
const koiTexture = (base, back, cheek) => paint(512, 192, (g) => {
  const fin = (x, y, a, l, w) => { g.save(); g.translate(x, y); g.rotate(a); const q = g.createLinearGradient(0, 0, l, 0); q.addColorStop(0, '#f7f8f2'); q.addColorStop(1, '#f2d77a'); g.fillStyle = q; g.beginPath(); g.moveTo(0, -5); g.quadraticCurveTo(l * 0.6, -w, l, -w * 0.2); g.quadraticCurveTo(l * 0.8, w * 0.8, 0, 6); g.fill(); g.restore(); };
  fin(92, 96, PI + 0.42, 86, 26); fin(92, 96, PI - 0.42, 86, 26); fin(356, 66, -2.15, 74, 26); fin(356, 126, 2.15, 74, 26); fin(230, 76, -2.5, 34, 12); fin(230, 116, 2.5, 34, 12);
  const body = new Path2D(); body.moveTo(84, 96); body.bezierCurveTo(180, 70, 290, 52, 384, 58); body.bezierCurveTo(446, 62, 462, 82, 464, 96); body.bezierCurveTo(462, 110, 446, 130, 384, 134); body.bezierCurveTo(290, 140, 180, 122, 84, 96);
  g.fillStyle = base; g.fill(body); g.save(); g.clip(body); g.fillStyle = back; g.beginPath(); g.moveTo(80, 96); g.bezierCurveTo(180, 62, 300, 60, 402, 74); g.bezierCurveTo(380, 104, 300, 100, 260, 112); g.bezierCurveTo(190, 118, 130, 104, 80, 96); g.fill();
  const r = random(8); g.globalAlpha = 0.32; for (let i = 0; i < 150; i++) { g.strokeStyle = i % 2 ? '#9fe0ff' : '#0b2c55'; g.lineWidth = 1.6; g.beginPath(); g.arc(120 + r() * 260, 66 + r() * 44, 5, -1.2, 1.2); g.stroke(); } g.globalAlpha = 1;
  g.fillStyle = cheek; g.beginPath(); g.ellipse(430, 112, 11, 7, 0.4, 0, 7); g.ellipse(322, 108, 24, 5, -0.2, 0, 7); g.fill(); g.restore(); g.fillStyle = '#14222e'; for (const y of [74, 118]) { g.beginPath(); g.arc(436, y, 5, 0, 7); g.fill(); }
});

// ---------- time of day, by station ----------
const C = (h, k = 1) => { const c = new THREE.Color(h); return c.multiplyScalar(k); };
const light = (at, o) => ({ at, sun: C(o.sun, o.power), sky: C(o.sky, o.amb || 0.8), gnd: C(o.gnd, 0.6), fog: C(o.fog, o.fogK || 0.8), fogSun: C(o.fogSun, o.glow || 1.3), zenith: C(o.zenith, 0.8), ga: C(o.ga), gb: C(o.gb), den: o.den, night: o.night || 0, dapple: o.dapple ?? 0.85, shafts: o.shafts ?? 1, moon: o.moon || 0, dir: new THREE.Vector3(...o.dir).normalize() });
const DAY = [
  light(0, { sun: '#ffe3a1', power: 3.1, sky: '#9cc7ae', gnd: '#2c3f1f', fog: '#8fb898', fogSun: '#fff0b8', zenith: '#5d9c90', ga: '#456f35', gb: '#a5bd58', den: 0.019, dir: [-0.62, 0.52, -0.5] }),
  light(0.9, { sun: '#ffe9a8', power: 3.2, sky: '#97c9a6', gnd: '#2a4220', fog: '#7fb08c', fogSun: '#f6efb0', zenith: '#4f9682', ga: '#3d6e36', gb: '#9cbb55', den: 0.028, dir: [-0.3, 0.6, -0.72] }),
  light(2, { sun: '#e2f3b0', power: 2.1, sky: '#6fb3a0', gnd: '#173a30', fog: '#4f9484', fogSun: '#cdeec0', zenith: '#2c6d66', ga: '#2a6049', gb: '#7fb07c', den: 0.041, dapple: 0.7, dir: [-0.36, 0.72, -0.6] }),
  light(3, { sun: '#ffd284', power: 3.3, sky: '#b9b980', gnd: '#3c3b18', fog: '#a3a06a', fogSun: '#ffe08e', zenith: '#7f9a68', ga: '#53702d', gb: '#c0b553', den: 0.027, dir: [-0.5, 0.42, -0.76] }),
  light(4, { sun: '#ff9550', power: 3.3, sky: '#a98a92', gnd: '#3b2a22', fog: '#a8685a', fogSun: '#ffb469', zenith: '#6a5f86', ga: '#4c5a32', gb: '#bb934f', den: 0.029, dir: [-0.42, 0.2, -0.88] }),
  light(4.55, { sun: '#d99bc0', power: 1.5, sky: '#6673ab', gnd: '#1c2138', fog: '#4c5a8a', fogSun: '#e0a0a4', zenith: '#2a3468', ga: '#23514a', gb: '#6a9f88', den: 0.031, night: 0.5, shafts: 0.35, dir: [-0.3, 0.2, -0.93] }),
  light(5, { sun: '#a8d8e6', power: 1.15, sky: '#2f5f6e', gnd: '#0c1e22', fog: '#1b424b', fogSun: '#5fa3a2', zenith: '#0a1a2a', ga: '#143f31', gb: '#4a8a72', den: 0.027, night: 1, shafts: 0.5, moon: 0.6, dir: [-0.24, 0.42, -0.87] }),
  light(6, { sun: '#bfe3ec', power: 1.3, sky: '#34626f', gnd: '#0c1e22', fog: '#173a46', fogSun: '#6db0ac', zenith: '#07131f', ga: '#143f31', gb: '#4c9a76', den: 0.017, night: 1, shafts: 0.15, moon: 1, dir: [0.06, 0.25, -0.95] }),
];

// The six landmarks. Each has its own shape, drawing and light.
export const LIGHT = { about: '#ffc477', projects: '#aaffd0', written: '#a9c9ff', proven: '#e6bcff', tree: '#e6ff9a', water: '#8ff3f0' };
const breathe = () => new Promise((r) => setTimeout(r)); // lets the page answer touches while the forest grows

export async function createWorld(canvas, projects, { quality = 'high', still = false } = {}) {
  // high: a separate graphics card. mid: laptops with built-in graphics. phone, low: what they say.
  const Q = { high: { grass: 58000, tile: 38, dpr: 1.75, range: 62, motes: 520, samples: 4, rays: true, wood: 1, mirror: 0.75 }, mid: { grass: 38000, tile: 34, dpr: 1, range: 54, motes: 360, samples: 0, rays: true, wood: 1, mirror: 0.38 }, phone: { grass: 17000, tile: 25, dpr: 1.5, range: 40, motes: 150, samples: 0, rays: false, wood: 0.78, mirror: 0.4 }, low: { grass: 8000, tile: 21, dpr: 1, range: 34, motes: 90, samples: 0, rays: false, wood: 0.65, mirror: 0 } }[quality], small = quality === 'phone' || quality === 'low';
  const gl = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance', stencil: false });
  gl.outputColorSpace = THREE.LinearSRGBColorSpace; gl.autoClear = false; gl.info.autoReset = false;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(52, 1, 0.1, 400), r = random(2026);
  U.uNoise.value = noiseTexture(); U.uPond.value.set(POND_X, -POND_U, POND_R, WATER);

  // --- stations: where the walker stops and what they look at ---
  const stones = [
    { id: 'about', u: 30, side: 1, dx: 2.5, back: 6.3, eyeAt: 1.75 }, { id: 'projects', u: 56, side: -1, dx: 2.9, back: 7.1, eyeAt: 1.95 },
    { id: 'written', u: 82, side: 1, dx: 2.7, back: 6.2, eyeAt: 1.65 }, { id: 'proven', u: 108, side: -1, dx: 2.7, back: 6.6, eyeAt: 2.0 },
  ].map((s) => { const x = pathX(s.u) + s.side * s.dx; return { ...s, x, y: heightAt(x, s.u), camU: s.u - s.back, light: new THREE.Color(LIGHT[s.id]) }; });
  const spot = (u, dx, y) => new THREE.Vector3(pathX(u) + dx, y, -u);
  const stations = [
    { camU: -1.6, eye: 1.5, look: spot(GATE_U, 0.1, pathY(GATE_U) + 3.35), side: 0, hero: true },
    ...stones.map((s) => ({ camU: s.camU, eye: 1.6, look: new THREE.Vector3(s.x, s.y + s.eyeAt, -s.u), side: s.side, stone: true })),
    { camU: TREE_U - 14.5, eye: 1.5, look: new THREE.Vector3(TREE_X - 0.6, pathY(TREE_U) + 5.1, -TREE_U), side: 1, wide: true },
    { camU: POND_U - 15.6, eye: 3.1, look: new THREE.Vector3(POND_X, WATER + 1.55, -(POND_U + 2)), side: 1, pond: true },
  ];
  await breathe();

  // --- where trees and small things grow ---
  const clear = (x, u, m) => { if (abs(x - pathX(u)) < m) return false; if (abs(u - GATE_U + 0.6) < 2.6 && abs(x - GATE_X) < 5.6 + m * 0.4) return false; if (u > -3 && u < GATE_U && abs(x - lerp(pathX(-1), GATE_X, (u + 1) / 14)) < (u + 3) * 0.33 + m * 0.3) return false; if (hypot(x - POND_X, u - POND_U) < POND_R + 2.6 + m * 0.3 || (abs(x - POND_X) < 5 + (u - POND_U) * 0.1 && u > POND_U)) return false; if (hypot(x - TREE_X, u - TREE_U) < 7 + m * 0.4 || (u > TREE_U - 14 && u < TREE_U && x > pathX(u) - 1 && x < TREE_X + 4)) return false; for (const s of stones) { const k = max(0, min(1, (u - s.camU) / (s.u - s.camU))), cx = lerp(pathX(s.camU), s.x, k), cu = lerp(s.camU, s.u, k); if (hypot(x - cx, u - cu) < 1.9 + m * 0.42) return false; } return true; };
  const trees = [], bushes = [], ferns = [], rocks = [], flowers = [], shrooms = [];
  for (let u = -32; u < POND_U + 34; u += 4.1) for (let x = -41; x < 41; x += 4.1) {
    const X = x + (r() - 0.5) * 3.8, W = u + (r() - 0.5) * 3.8, d = abs(X - pathX(W)); if (r() > 0.66 * Q.wood || !clear(X, W, 3.3)) continue;
    const big = d < 9 && r() < 0.34; trees.push({ x: X, u: W, s: (big ? 1.55 : 0.8) + r() * 0.45, a: r() * PI * 2, k: floor(r() * 4), tilt: (r() - 0.5) * 0.09 });
  }
  const scatter = (list, n, spread, m, make) => { for (let i = 0; i < n * 0.54; i++) { const u = -14 + r() * (POND_U + 39), X = pathX(u) + (r() < 0.5 ? -1 : 1) * (m + r() ** 1.7 * spread); if (clear(X, u, m)) list.push({ x: X, u, a: r() * PI * 2, k: 0, tilt: (r() - 0.5) * 0.2, ...make() }); } };
  scatter(ferns, 2600, 15, 1.75, () => ({ s: 0.55 + r() * 0.75 })); scatter(bushes, 620, 22, 3, () => ({ s: 0.6 + r() * 0.9 })); scatter(rocks, 460, 17, 1.7, () => ({ s: 0.14 + r() ** 3 * 1.1, tilt: r() * 2 }));
  for (let i = 0; i < 64; i++) { const a = r() * PI * 2, q = POND_R + 0.1 + (r() - 0.3) * 1.5, x = POND_X + cos(a) * q, u = POND_U + sin(a) * q; if (abs(x - pathX(u)) < 2.6 && u < POND_U) continue; rocks.push({ x, u, s: 0.16 + r() ** 2.4 * 0.85, a: r() * 6, k: 0, tilt: r() * 2 }); }
  scatter(flowers, 2600, 7, 1.35, () => ({ s: 0.09 + r() * 0.09, k: 0 }));
  for (const s of stones) for (let i = 0; i < 9; i++) { const a = r() * PI * 2, q = 1.7 + r() * 0.9; shrooms.push({ x: s.x + cos(a) * q, u: s.u + sin(a) * q * 0.7, s: 0.5 + r() * 0.9, a: r() * 6, k: 0, tilt: (r() - 0.5) * 0.3 }); }
  for (let i = 0; i < 70; i++) { const a = r() * PI * 2, q = 3.4 + r() * 3.5; shrooms.push({ x: TREE_X + cos(a) * q, u: TREE_U + sin(a) * q, s: 0.7 + r() * 1.7, a: r() * 6, k: 0, tilt: (r() - 0.5) * 0.3 }); }
  scatter(shrooms, 260, 9, 1.9, () => ({ s: 0.5 + r() }));

  await breathe();
  // --- the ground texture: height, path, contact shade, grass ---
  { const w = 176, h = MAP.len * 2, d = new Uint16Array(w * h * 4), H = THREE.DataUtils.toHalfFloat, ao = new Float32Array(w * h).fill(1);
    const shade = (x, u, R, k) => { const i0 = floor((x - MAP.x0) * 2), j0 = floor((u - MAP.u0) * 2), m = Math.ceil(R * 5); for (let j = max(0, j0 - m); j < min(h, j0 + m); j++) for (let i = max(0, i0 - m); i < min(w, i0 + m); i++) { const q = hypot(i - i0, j - j0) / 2 / R; ao[j * w + i] *= 1 - k * exp(-q * q); } };
    trees.forEach((t) => shade(t.x, t.u, t.s * 1.5, 0.62)); rocks.forEach((t) => t.s > 0.4 && shade(t.x, t.u, t.s * 1.2, 0.5)); stones.forEach((s) => shade(s.x, s.u, 2, 0.55)); shade(TREE_X, TREE_U, 6, 0.6);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const x = MAP.x0 + ((i + 0.5) / w) * MAP.w, u = MAP.u0 + ((j + 0.5) / h) * MAP.len, y = heightAt(x, u), dx = abs(x - pathX(u)), end = 1 - smooth(END - 1, END + 2, u), k = (j * w + i) * 4, pond = hypot(x - POND_X, u - POND_U), mud = smooth(POND_R + 1.4, POND_R - 0.5, pond);
      d[k] = H(y); d[k + 1] = H(max((1 - smooth(0.5, 1.9, dx)) * end, mud)); d[k + 2] = H(ao[j * w + i]); d[k + 3] = H(smooth(0.75, 2.1, dx + (1 - end) * 3) * smooth(0.02, 0.3, y - WATER + (pond > 16 ? 1 : 0)) * (0.45 + 0.55 * smooth(0.28, 0.5, noise(x * 0.23 + 7, u * 0.23)))); }
    const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; U.uMap.value = t; }

  await breathe();
  // --- floor, in strips so that only the near ones are drawn ---
  const floorM = material(glsl.floorV, glsl.floorF);
  for (let c = 0; c < 7; c++) { const nx = small ? 52 : 70, nu = 32, L = (MAP.len - 1.2) / 7, g = new THREE.PlaneGeometry(1, 1, nx, nu), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const f = p.getX(i) * 2, x = Math.sign(f) * abs(f) ** 1.5 * 43, u = MAP.u0 + 0.6 + (c + p.getY(i) + 0.5) * L; p.setXYZ(i, x, heightAt(x, u), -u); } g.computeVertexNormals(); scene.add(new THREE.Mesh(g, floorM)); }

  // --- plants, streamed around the walker ---
  const fields = [], M = new THREE.Matrix4(), E = new THREE.Euler(), K = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3();
  const field = (items, geos, mat, { ahead = Q.range, cap = 260, sink = 0, a2c = false } = {}) => { items.sort((a, b) => a.u - b.u); const ms = geos.map((g) => { const m = new THREE.InstancedMesh(g, mat, cap); m.frustumCulled = false; m.count = 0; scene.add(m); return m; }); fields.push({ items, ms, ahead, cap, sink }); return ms; };
  // Every plant gets its place once, while loading. On the walk the nearby ones are only copied, one kind of plant per picture, so no step stutters.
  const root = async () => { for (const f of fields) { f.at = 1e9; f.rows = f.ms.map((_, k) => { const L = f.items.filter((t) => t.k === k), A = new Float32Array(L.length * 16); L.forEach((t, i) => { K.setFromEuler(E.set(t.tilt, t.a, t.tilt * 0.7)); M.compose(V.set(t.x, heightAt(t.x, t.u) - f.sink * t.s, -t.u), K, S.setScalar(t.s)).toArray(A, i * 16); }); return { U: Float32Array.from(L, (t) => t.u), A }; }); await breathe(); } };
  const first = (U, u) => { let a = 0, b = U.length; while (a < b) { const m = (a + b) >> 1; if (U[m] < u) a = m + 1; else b = m; } return a; };
  const plant = (u) => { let worst = null, far = 1.4; for (const f of fields) { const d = abs(u - f.at); if (d > 8) sow(f, u); else if (d > far) { far = d; worst = f; } } if (worst) sow(worst, u); };
  const sow = (f, u) => { f.at = u; f.ms.forEach((m, k) => { const { U: at, A } = f.rows[k], a = first(at, u - 8), n = min(f.cap, first(at, u + f.ahead + 1) - a), q = m.instanceMatrix; m.count = n; if (!n) return; q.array.set(A.subarray(a * 16, (a + n) * 16)); q.clearUpdateRanges(); q.addUpdateRange(0, n * 16); q.needsUpdate = true; }); };
  const leafT = leafTexture(), leaves = (a, b, tex = leafT, tint = 0.35) => material(glsl.leafV, glsl.leafF, { uTex: { value: tex }, uLeafA: { value: C(a) }, uLeafB: { value: C(b) }, uTint: { value: tint }, uCut: { value: Q.samples > 0 ? 0.04 : 0.5 } }, { side: THREE.DoubleSide, alphaToCoverage: Q.samples > 0 });
  await breathe();
  const bark = material(glsl.barkV, glsl.barkF, { uBark: { value: C('#7a6248') } }), canopy = leaves('#1f4522', '#82a848');
  const kinds = [tree(11, 13, 0.36), tree(24, 15, 0.44, { branches: 7 }), tree(37, 12, 0.32, { branches: 5, low: 0.35 }), tree(52, 16, 0.5, { branches: 7, low: 0.3, reach: 4 })];
  field(trees, kinds.map((k) => k.wood), bark, { cap: 90 }); field(trees, kinds.map((k) => k.leaf), canopy, { cap: 90 });
  { const L = [], q = random(5); puff(L, [0, 0.45, 0], 0.7, 11, 1.05, q); puff(L, [0.6, 0.3, 0.2], 0.5, 7, 0.85, q); puff(L, [-0.4, 0.3, -0.5], 0.5, 7, 0.85, q); field(bushes, [build(L)], leaves('#1d4426', '#75a046'), { cap: 150 }); }
  { const L = [], q = random(6); for (let f = 0; f < 8; f++) { const a = (f / 8) * PI * 2 + q(), len = 0.75 + q() * 0.35, up = 0.7 + q() * 0.4, g = { p: [], n: [], uv: [], e: [], i: [], size: 3 }; for (let i = 0; i <= 5; i++) { const t = i / 5, d = len * t, y = up * (t - t * t * 0.95) * 0.95, w = 0.21; for (const s of [-1, 1]) { g.p.push(cos(a) * d - sin(a) * w * s, y - 0.04 * abs(s), sin(a) * d + cos(a) * w * s); g.n.push(0, 1, 0); g.uv.push(t, s * 0.5 + 0.5); g.e.push(0, -0.5, 0); } if (i < 5) { const o = i * 2; g.i.push(o, o + 1, o + 2, o + 2, o + 1, o + 3); } } L.push(g); } field(ferns, [build(L)], leaves('#1f4d29', '#83ad50', fernTexture()), { ahead: min(36, Q.range), cap: 420 }); }
  { const L = []; for (let k = 0; k < 2; k++) { const g = { p: [], n: [], uv: [], e: [], i: [0, 1, 2, 0, 2, 3], size: 3 }, a = k * 1.3; [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([x, y]) => { g.p.push(x * cos(a) * 0.6, 3.1 + y * 0.42 + (k ? 0.1 : 0), x * sin(a) * 0.6 + y * 0.42); g.n.push(0, 1, 0); g.uv.push(x * 0.5 + 0.5, y * 0.5 + 0.5); g.e.push(0, 1.5, 0); }); L.push(g); } field(flowers, [build(L)], leaves('#e8d27a', '#ffffff', flowerTexture(), 0), { ahead: 26, cap: 460 }); }
  const rockM = material(glsl.stoneV, glsl.stoneF, {}, { defines: {} });
  { const g = new THREE.IcosahedronGeometry(1, 3), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 0.72 + 0.55 * noise(x * 1.3 + 9, y * 1.3 + z * 1.1 + 4); p.setXYZ(i, x * k, y * k * 0.72, z * k); } field(rocks, [weld(g)], rockM, { cap: 170, sink: 0.12 }); }
  { const g = new THREE.LatheGeometry([[0.018, -0.05], [0.014, 0.08], [0.016, 0.115], [0.07, 0.105], [0.075, 0.122], [0.055, 0.155], [0.02, 0.176], [0, 0.18]].map((q) => new THREE.Vector2(...q)), 9); field(shrooms, [g], material(glsl.shroomV, glsl.shroomF), { ahead: 32, cap: 200 }); }

  await breathe();
  // --- grass, wrapped around the camera ---
  const grass = new THREE.InstancedBufferGeometry(); grass.setAttribute('position', new THREE.Float32BufferAttribute([-0.05, 0, 0, 0.05, 0, 0, -0.042, 0.4, 0, 0.042, 0.4, 0, -0.026, 0.75, 0, 0.026, 0.75, 0, 0, 1, 0], 3)); grass.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4, 4, 3, 5, 4, 5, 6]);
  grass.setAttribute('aSeed', new THREE.InstancedBufferAttribute(Float32Array.from({ length: Q.grass * 4 }, r), 4)); grass.instanceCount = Q.grass;
  const grassMesh = new THREE.Mesh(grass, material(glsl.grassV, glsl.grassF, { uTile: { value: Q.tile } }, { side: THREE.DoubleSide })); grassMesh.frustumCulled = false; scene.add(grassMesh);

  // --- ruins: an arch to enter, another beyond the water, fallen blocks between ---
  { const blocks = [], put = (x, y, z, w, h, d, ry = 0, rz = 0, rx = 0) => blocks.push([x, y, z, w, h, d, rx, ry, rz]);
    const arch = (u, x0, R, legs, missing, yaw = 0) => { const y0 = heightAt(x0, u) - 0.3; const add = (x, y, w, h, d, rz) => put(x0 + x * cos(yaw), y0 + y, -u - x * sin(yaw), w, h, d, yaw + (r() - 0.5) * 0.06, rz); for (const s of [-1, 1]) for (let i = 0; i < legs; i++) add(s * R + (r() - 0.5) * 0.08, 0.3 + i * 0.62, 1.05 - i * 0.03, 0.64, 1.15, 0); const n = 13; for (let i = 0; i < n; i++) { if (missing.includes(i)) continue; const a = PI * ((i + 0.5) / n); add(cos(a) * R, legs * 0.62 + 0.05 + sin(a) * R, 0.86, (PI * R) / n + 0.1, 1.05, a); } };
    arch(POND_U + 14.5, POND_X - 1.2, 3.3, 5, [8, 9, 10], 0.16);
    for (const u of [21, 45, 70, 96, 121, 127]) { const s = r() < 0.5 ? -1 : 1, x = pathX(u) + s * (2.6 + r() * 2.4), n = 1 + floor(r() * 4); for (let i = 0; i < n; i++) put(x + (r() - 0.5) * 0.12, heightAt(x, u) + 0.2 + i * 0.6, -u, 0.95 - i * 0.04, 0.62, 0.95 - i * 0.04, r(), 0); put(x + 1.2, heightAt(x + 1.2, u) + 0.12, -u + 0.7, 0.9, 0.5, 0.8, r() * 3, r()); }
    for (let u = -4; u < END - 1; u += 1.7 + r() * 1.5) { const x = pathX(u) + (r() - 0.5) * 0.9; if (noise(u * 0.09, 3) > 0.36) put(x, heightAt(x, u) - 0.035, -u, 0.75 + r() * 0.6, 0.14, 0.6 + r() * 0.5, r() * 0.7, (r() - 0.5) * 0.05); }
    { // the gate: two pillars, a ring of cut stones with a crest at the top, one stone long fallen
      const y0 = heightAt(GATE_X, GATE_U) - 0.35, R = 2.7, top = 2.95, at = (x, y, w, h, d, rz = 0, z = 0) => put(GATE_X + x, y0 + y, -GATE_U + z, w, h, d, (r() - 0.5) * 0.05, rz);
      for (const q of [-1, 1]) { at(q * R, 0.25, 1.95, 0.5, 1.95); at(q * R, 0.66, 1.62, 0.36, 1.62); for (let i = 0; i < 3; i++) at(q * R, 1.2 + i * 0.62, 1.16, 0.62, 1.16); at(q * R, top - 0.02, 1.62, 0.3, 1.5); at(q * R, top + 0.22, 1.34, 0.24, 1.3); }
      for (let i = 0; i < 13; i++) { if (i === 6 || i === 3) continue; const a = PI * ((i + 0.5) / 13); at(cos(a) * R, top + 0.34 + sin(a) * R, 1.0 + (i % 2) * 0.14, (PI * R) / 13 + 0.07, 1.1, a); }
      put(GATE_X + 3.95, heightAt(GATE_X + 3.95, 9.6) + 0.18, -9.6, 1.05, 0.68, 1.05, 0.6, 0.35, 0.2);
      for (const q of [-1, 1]) { const x = GATE_X + q * 4.55, z = -GATE_U + 1.5, y = heightAt(x, GATE_U - 1.5); put(x, y + 0.12, z, 1.95, 0.5, 1.95, -q * 0.22); put(x, y + 0.92, z, 1.42, 1.15, 1.42, -q * 0.22); put(x, y + 1.55, z, 1.72, 0.2, 1.72, -q * 0.22); }
    }
    const m = new THREE.InstancedMesh(hewn(1, 1, 1, 3, 5, 5, 5, 0.035), rockM, blocks.length); blocks.forEach((b, i) => { K.setFromEuler(E.set(b[6], b[7], b[8])); m.setMatrixAt(i, M.compose(V.set(b[0], b[1], b[2]), K, S.set(b[3], b[4], b[5]))); }); m.frustumCulled = false; scene.add(m); }

  // --- the gate's drawings, its two guardians, and the ivy that holds it together ---
  const gate = new THREE.Group(), gateWake = { value: 0.2 }, gateArt = []; scene.add(gate);
  { const y0 = heightAt(GATE_X, GATE_U) - 0.35, glow = { value: C('#ffe9a0', 0.9) }, art = (id) => { const c = makeLandmark(id, projects), t = new THREE.CanvasTexture(c.canvas); t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; c.draw(1); gateArt.push({ c, t }); return t; }, crest = art('crest'), vine = art('vine');
    const face = (g, tex, box, cut) => material(glsl.faceV, glsl.faceF, { uCarve: { value: tex }, uWake: gateWake, uGlow: glow, uBox: { value: new THREE.Vector4(...box) }, uCut2: { value: new THREE.Vector4(...cut) } });
    const slab = hewn(0.62, 1.74, 0.2, 71, 6, 12, 3, 0.02), slabM = face(slab, vine, [0.46, 1.6, 0, 0], [1, 0, 0.31, 0.87]); for (const q of [-1, 1]) { const o = new THREE.Mesh(slab, slabM); o.position.set(GATE_X + q * 2.7, y0 + 1.82, -GATE_U + 0.6); gate.add(o); }
    const disc = new THREE.CylinderGeometry(0.72, 0.78, 0.34, 40, 2).rotateX(PI / 2), key = new THREE.Mesh(weld(disc), face(disc, crest, [1.36, 1.36, 0, 1], [1, 0, 0.72, 0.72])); key.position.set(GATE_X, y0 + 2.95 + 0.34 + 2.72, -GATE_U + 0.42); gate.add(key);
    await breathe();
    const fox = foxStatue(small ? 40 : 60), ember = material(glsl.lanternV, glsl.emberF, { uGlow: glow, uWake: gateWake }), slit = new THREE.CapsuleGeometry(0.011, 0.07, 3, 6).rotateZ(PI / 2), badge = hewn(0.95, 0.72, 0.12, 77, 8, 8, 2, 0.01), badgeM = face(badge, crest, [0.7, 0.7, 0, 1], [1, 0, 0.47, 0.36]);
    for (const q of [-1, 1]) { const o = new THREE.Group(), x = GATE_X + q * 4.55, y = heightAt(x, GATE_U - 1.5); o.position.set(x, y + 1.64, -GATE_U + 1.5); o.rotation.y = -q * 0.42; o.scale.set(q * 1.18, 1.18, 1.18); const f = new THREE.Mesh(fox, rockM); o.add(f); for (const e of [-1, 1]) { const m = new THREE.Mesh(slit, ember); m.position.set(e * 0.155, 1.468, 0.425); m.rotation.set(0, e * 0.62, e * 0.3); m.scale.setScalar(1.25); o.add(m); } gate.add(o); const b = new THREE.Mesh(badge, badgeM); b.position.set(x - q * 0.16, y + 0.92, -GATE_U + 1.5 + 0.7); b.rotation.y = -q * 0.22; gate.add(b); }
    const ivy = [], q = random(44), on = (a, z) => [cos(a) * 3.05, 2.95 + 0.34 + sin(a) * 3.05, z];
    for (let i = 0; i < 26; i++) { const a = PI * (0.03 + 0.94 * q()); if (abs(a - PI / 2) < 0.34) continue; const c = on(a, (q() - 0.4) * 1.0); puff(ivy, c, 0.34, 6, 0.5, q); }
    for (const [x, len] of [[-2.05, 1.5], [-1.5, 0.9], [-0.9, 1.25], [0.95, 0.7], [1.55, 1.35], [2.1, 1.9], [2.4, 1.1]]) { const a = Math.acos(x / 2.45), y = 2.95 + 0.34 + sin(a) * 2.35; for (let k = 0; k < len / 0.17; k++) puff(ivy, [x + sin(k * 0.8 + x) * 0.05, y - k * 0.17, 0.25 + cos(k + x) * 0.06], 0.07, 2, 0.24 * (1 - k * 0.05), q); }
    for (const [x, y] of [[-2.7, 0.9], [-3.2, 1.7], [-2.2, 2.6], [2.35, 0.8], [3.2, 2.4], [-4.9, 1.3], [4.9, 1.5], [4.2, 0.7]]) puff(ivy, [x, y, 0.62 + (abs(x) > 4 ? 1.1 : 0)], 0.3, 6, 0.44, q);
    const leavesM = new THREE.InstancedMesh(build(ivy), canopy, 1); leavesM.setMatrixAt(0, M.makeTranslation(GATE_X, y0, -GATE_U)); leavesM.frustumCulled = false; gate.add(leavesM); }
  const petals = (() => { const n = small ? 26 : 54, g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 0, -1, 0, 1, -1, 0, -1, 1, 0, 0, 1, 0, 1, 1, 0], 3)); g.setIndex([0, 1, 3, 3, 1, 4, 1, 2, 4, 4, 2, 5]); g.setAttribute('aM', new THREE.InstancedBufferAttribute(Float32Array.from({ length: n * 4 }, r), 4)); g.instanceCount = n; const o = new THREE.Mesh(g, material(glsl.petalV, glsl.petalF, { uShow: { value: 1 } }, { side: THREE.DoubleSide, transparent: true, depthWrite: false })); o.frustumCulled = false; o.renderOrder = 4.5; scene.add(o); return o; })();
  await breathe();

  // --- the four stones that carry drawings ---
  const spirits = [], round = (w, h, d, seed, pow = 2.7, rough = 0.06, n = 12) => { const g = new THREE.BoxGeometry(1, 1, 1, n, n, n), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) * 2, y = p.getY(i) * 2, z = p.getZ(i) * 2, k = (1 / (abs(x) ** pow + abs(y) ** pow + abs(z) ** pow) ** (1 / pow)) * (1 + (noise(x * 1.4 + seed, y * 1.4 + z * 1.2 + seed) - 0.5) * rough * 4); p.setXYZ(i, x * k * w * 0.5, y * k * h * 0.5, z * k * d * 0.5); } return weld(g); };
  const jag = (g, h, from, fn) => { const p = g.attributes.position; for (let k = 0; k < p.count; k++) { const f = p.getY(k) / h + 0.5, x = p.getX(k); p.setXYZ(k, x * (1 + 0.08 * (1 - f)), p.getY(k) + smooth(from, 1, f) * fn(x), p.getZ(k) * (1 + 0.2 * (1 - f))); } return weld(g); };
  const spiritEye = new THREE.SphereGeometry(0.052, 8, 6), spiritBody = round(0.62, 0.56, 0.56, 4, 2.2, 0.09, 8), sprout = new THREE.ConeGeometry(0.055, 0.34, 6).translate(0, 0.17, 0);
  const spirit = (parent, x, y, z, s, station) => {
    const o = new THREE.Group(), m = material(glsl.spiritV, glsl.spiritF, { uLit: { value: 0 }, uEye: { value: 0 } }), e = material(glsl.spiritV, glsl.spiritF, { uLit: m.uniforms.uLit, uEye: { value: 1 } });
    o.add(new THREE.Mesh(spiritBody, m)); const eyes = [-1, 1].map((k) => { const q = new THREE.Mesh(spiritEye, e); q.position.set(k * 0.105, 0.05, 0.27); o.add(q); const t = new THREE.Mesh(sprout, m); t.position.set(k * 0.1, 0.24, 0); t.rotation.z = -k * 0.42; o.add(t); return q; });
    o.position.set(x, y, z); o.scale.setScalar(s); parent.add(o); spirits.push({ o, eyes, m, station, s, x, y, z, found: 0, t: 0, lit: 0 });
  };
  for (const s of stones) {
    const o = new THREE.Group(); o.position.set(s.x, s.y, -s.u); o.rotation.y = Math.atan2(pathX(s.camU) - s.x, s.u - s.camU) * 0.94; scene.add(o);
    const carving = makeLandmark(s.id, projects), tex = new THREE.CanvasTexture(carving.canvas); tex.colorSpace = THREE.NoColorSpace; tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter;
    const wake = { value: 0 }, glow = { value: s.light }, add = (g, x, y, z, ry = 0, rz = 0, rx = 0, box) => { const m = new THREE.Mesh(g, box ? material(glsl.faceV, glsl.faceF, { uCarve: { value: tex }, uWake: wake, uGlow: glow, uBox: { value: new THREE.Vector4(...box[0]) }, uCut2: { value: new THREE.Vector4(...box[1]) } }) : rockM); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); o.add(m); return m; };
    if (s.id === 'about') { // a cairn, and a lantern left burning beside it
      add(round(2.5, 1.75, 1.7, 3, 3.4, 0.03, 16), 0, 0.72, 0, 0, 0.02, 0, [[1.7, 1.13, 0.02, 0], [1, 0, 1.2, 0.86]]);
      add(round(1.8, 0.98, 1.35, 8), 0.1, 1.98, -0.05, 0.4, -0.05); add(round(1.3, 0.72, 1.05, 12), -0.08, 2.74, 0, 1, 0.07); add(round(0.88, 0.52, 0.74, 15), 0.07, 3.28, 0, 0.3, -0.06); add(round(0.5, 0.38, 0.44, 19, 2.4, 0.06, 8), 0, 3.68, 0);
      const staff = new THREE.InstancedMesh(build([tube([[1.62, -0.3, 0.5], [1.56, 0.8, 0.52], [1.6, 1.9, 0.5], [1.5, 2.75, 0.5], [1.32, 3.1, 0.52], [1.08, 3.12, 0.55], [0.98, 2.95, 0.56]], [0.07, 0.06, 0.055, 0.05, 0.045, 0.035, 0.025], 7, null, () => 0.1)]), bark, 1); o.updateMatrix(); staff.setMatrixAt(0, o.matrix); staff.frustumCulled = false; scene.add(staff); s.extra = staff;
      const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.17, 0.36, 8), material(glsl.lanternV, glsl.lanternF, { uGlow: glow, uWake: wake })); lamp.position.set(0.98, 2.68, 0.56); o.add(lamp); s.lamp = lamp;
      spirit(o, -1.42, 0.34, -0.12, 0.95, 1);
    } else if (s.id === 'projects') { // one wide stone with two shoulders, and sixteen drawings
      add(jag(hewn(3.5, 4, 0.85, 21, 20, 22, 5, 0.025), 4, 0.72, (x) => 0.09 * cos((abs(x) - 0.95) * 2.6) + (noise(x * 1.9, 6) - 0.5) * 0.3), 0, 1.78, 0, 0, 0.012, 0, [[2.96, 2.96, 0.0, 0], [1, 0, 1.75, 2]]);
      add(jag(hewn(1, 2.3, 0.6, 31, 7, 10, 4, 0.04), 2.3, 0.6, (x) => x * 0.6), -2.42, 0.8, -0.35, 0.3, 0.07); add(jag(hewn(0.85, 1.5, 0.55, 37, 7, 8, 4, 0.04), 1.5, 0.6, (x) => -x * 0.6), 2.36, 0.45, -0.1, -0.35, -0.08);
    } else if (s.id === 'written') { // a book of stone, open
      for (const k of [-1, 1]) add(jag(hewn(1.66, 2.55, 0.3, 40 + k, 10, 14, 4, 0.02), 2.55, 0.8, (x) => -k * x * 0.12 + (noise(x * 2.4 + k * 5, 3) - 0.5) * 0.22), k * 0.83, 1.95, 0.02, -k * 0.3, -k * 0.015, -0.13, [[1.4, 2.0, -0.05, 0], [0.5, k < 0 ? 0 : 0.5, 0.83, 1.28]]);
      add(hewn(3.1, 0.95, 1.45, 47, 12, 5, 6, 0.03), 0, 0.28, -0.1); add(round(0.8, 0.5, 0.7, 51, 2.7, 0.08, 7), 1.95, 0.1, 0.5, 0.5);
    } else { // a stone ring, one notch for every course finished
      const sh = new THREE.Shape(), R = 1.76; for (let i = 0; i <= 72; i++) { const a = (i / 72) * PI * 2, q = R * (1 + (noise(cos(a) * 2 + 8, sin(a) * 2 + 8) - 0.5) * 0.09); sh[i ? 'lineTo' : 'moveTo'](cos(a) * q, sin(a) * q); } const hole = new THREE.Path(); hole.absarc(0, 0, 0.56, 0, PI * 2, true); sh.holes.push(hole);
      const g = new THREE.ExtrudeGeometry(sh, { depth: 0.34, bevelSize: 0.09, bevelThickness: 0.09, bevelSegments: 3, curveSegments: 30 }).translate(0, 0, -0.17); add(weld(g), 0, 2.02, 0, 0, 0, 0, [[3.5, 3.5, 0, 1], [1, 0, 1.8, 1.8]]);
      add(hewn(2.3, 0.85, 1.15, 61, 9, 5, 5, 0.04), 0, 0.12, 0); add(round(0.7, 0.55, 0.6, 66, 2.7, 0.08, 7), -1.6, 0.12, 0.35);
      spirit(o, 0.02, 1.84, -0.12, 0.92, 4);
    }
    Object.assign(s, { group: o, wakeU: wake, carving, tex, wake: 0, drawn: -1, clock: 2 }); s.carving.draw(1.5); s.tex.needsUpdate = true; await breathe();
  }
  spirit(scene, POND_X + 1.5, WATER + 0.2, -POND_U + 5.2, 1.05, 6);

  await breathe();
  // --- the great tree and its lights ---
  const great = tree(90, 24, 2.15, { seg: 34, rings: 26, flare: 1.15, decay: 0.55, branches: small ? 11 : 15, low: 0.2, reach: 9.5, droop: 0.12, bn: 14, bs: 11, puffR: 2.7, cards: 22, mid: 16, card: 2.5 });
  { const place = new THREE.Matrix4().setPosition(TREE_X, heightAt(TREE_X, TREE_U) - 0.2, -TREE_U); for (const [g, m] of [[great.wood, bark], [great.leaf, canopy]]) { const o = new THREE.InstancedMesh(g, m, 1); o.setMatrixAt(0, place); o.frustumCulled = false; scene.add(o); great[g === great.wood ? 'mw' : 'ml'] = o; } }
  const points = (n, vert, frag, attr, data, extra) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute(attr, new THREE.Float32BufferAttribute(data, 4)); const o = new THREE.Points(g, material(vert, frag, { uPx: { value: 900 }, ...extra }, { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); o.frustumCulled = false; o.renderOrder = 5; scene.add(o); return o; };
  const LIGHTS = 42, lamp = points(LIGHTS, glsl.wispV, glsl.wispF, 'aW', Float32Array.from({ length: LIGHTS * 4 }, (_, i) => [r(), 0.5 + r() * 0.35, 0.7, floor(i / 4) % 6][i % 4]), { uShow: { value: 1 } }); const lampHome = [];
  { const p = lamp.geometry.attributes.position, line = []; for (let i = 0; i < LIGHTS; i++) { const a = PI * 0.5 + (r() - 0.5) * 3.5, d = 2.8 + r() * 5, x = TREE_X + cos(a) * d, z = -TREE_U + sin(a) * d * 0.8, y = heightAt(TREE_X, TREE_U) + 2.7 + r() * 5.2; lampHome.push([x, y, z]); p.setXYZ(i, x, y, z); line.push(x, y + 0.06, z, x + (r() - 0.5) * 0.2, y + 3.2 + r() * 2, z - 0.3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(line, 3)); great.strings = new THREE.LineSegments(g, material(`varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }`, `varying vec3 vP; void main(){ gl_FragColor = vec4(mist(uGrassA * 0.35, vP), 1.0); }`)); scene.add(great.strings); }

  // --- light in the air ---
  const SH = 34, sg = new THREE.BufferGeometry(), sa = [], sq = [], si = []; for (let i = 0; i < SH; i++) { const u = -10 + (i / SH) * 160 + r() * 4; let x = pathX(u) + (r() - 0.5) * 15; for (const s of stones) if (u > s.camU - 1 && u < s.u + 5 && abs(x - s.x) < 5.5) x = pathX(u) - s.side * (3 + r() * 6); const w = 0.7 + r() * 2.3, k = r(); for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { sa.push(x, -u, w, k); sq.push(a, b); } const o = i * 4; si.push(o, o + 1, o + 2, o, o + 2, o + 3); }
  sg.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(SH * 12), 3)); sg.setAttribute('aShaft', new THREE.Float32BufferAttribute(sa, 4)); sg.setAttribute('aQ', new THREE.Float32BufferAttribute(sq, 2)); sg.setIndex(si);
  const shafts = new THREE.Mesh(sg, material(glsl.shaftV, glsl.shaftF, { uShafts: { value: 1 } }, { transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); shafts.frustumCulled = false; shafts.renderOrder = 4; scene.add(shafts);
  const motes = points(Q.motes, glsl.moteV, glsl.moteF, 'aM', Float32Array.from({ length: Q.motes * 4 }, r), { uBox: { value: 22 }, uFest: { value: 0 } });
  const WISPS = 7, wisps = points(WISPS, glsl.wispV, glsl.wispF, 'aW', Float32Array.from({ length: WISPS * 4 }, (_, i) => [r(), i < 4 ? 0.3 : 0.17 + r() * 0.08, 1, 0][i % 4]), { uShow: { value: 1 } }), wp = Array.from({ length: WISPS }, () => new THREE.Vector3(pathX(2), 2, -2));

  await breathe();
  // --- the pond and its koi ---
  const rings = Array.from({ length: 9 }, () => new THREE.Vector4(0, 0, 9, 0)); let ringAt = 0; const splash = (x, z, k) => { rings[ringAt].set(x, z, 0, k); ringAt = (ringAt + 1) % 9; };
  // The water is a real mirror: the forest is drawn once more, upside down, at a lower resolution.
  const mirror = Q.mirror ? new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }) : null, sheen = { uMirror: { value: mirror?.texture || null }, uRes: { value: new THREE.Vector2(1, 1) }, uMir: { value: mirror ? 1 : 0 }, uRings: { value: rings } };
  const water = new THREE.Mesh(new THREE.CircleGeometry(POND_R + 3.4, 64).rotateX(-PI / 2), material(glsl.waterV, glsl.waterF, sheen, { transparent: true })); water.position.set(POND_X, WATER, -POND_U); water.renderOrder = 3; scene.add(water);
  const koi = [['#f4f7fb', '#1f86d6', '#ff6a4a', 1], ['#f7f3ea', '#e8623a', '#d8432a', 0.76], ['#f3f6f8', '#31507e', '#ffb03a', 0.68]].map(([a, b, c, s], i) => { const g = new THREE.PlaneGeometry(1.75, 0.66, 18, 2).rotateX(-PI / 2), tex = { value: koiTexture(a, b, c) }, swim = { value: 0 }, m = new THREE.Mesh(g, material(glsl.koiV, glsl.koiF, { ...sheen, uTex: tex, uSwim: swim, uShade: { value: 0 }, uBend: { value: 0 }, uDive: { value: 0 } }, { transparent: true, side: THREE.DoubleSide })), sh = new THREE.Mesh(g, material(glsl.koiV, glsl.koiF, { ...sheen, uTex: tex, uSwim: swim, uShade: { value: 1 }, uBend: { value: 0 }, uDive: { value: 0 } }, { transparent: true, side: THREE.DoubleSide })); m.scale.setScalar(s); sh.scale.setScalar(s * 1.05); m.renderOrder = 3.5; sh.renderOrder = 3.4; scene.add(m, sh); return { m, sh, x: POND_X + i * 2 - 2, z: -POND_U + 6 + i, a: i * 2, s, swim: i, sp: 0.6, bend: 0, dive: 0, wait: 0, fear: 0, calm: 0, flee: 0, burst: 0, look: 0, bites: 0, next: 0, spot: null }; });
  // Koi feel a splash through the water. Close by, they whip round, burst away and sink; further off they only grow curious.
  // When it is quiet again they come back, one after another, and mouth at the place to see whether it was food.
  const SAFE = POND_R - 1.8, centre = (x, z) => hypot(x - POND_X, z + POND_U), said = new THREE.Vector3(); let heard = null; // heard(kind, loudness, left to right): the page makes the sound
  const say = (kind, k, x, z) => { if (!heard || pos < stations.length - 1.5) return; said.set(x, WATER, z); const d = said.distanceTo(camera.position); said.project(camera); heard(kind, k / (0.6 + d * 0.07), max(-0.9, min(0.9, said.x))); };
  const frighten = (x, z) => koi.forEach((k, n) => {
    const dx = k.x - x, dz = k.z - z, d = hypot(dx, dz), near = 1 - d / 4.4; k.spot = [x, z]; k.look = 8; k.bites = 1 + floor(Math.random() * 2.6); k.next = 0.2; if (near <= 0) { k.calm = 0.8 + Math.random() * 1.5; return; }
    let best = -99; const from = Math.atan2(-dz, dx); for (const o of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.3]) { const t = from + o + (Math.random() - 0.5) * 0.4, ex = k.x + cos(t) * 3, ez = k.z - sin(t) * 3, v = hypot(ex - x, ez - z) - max(0, centre(ex, ez) - SAFE) * 3; if (v > best) { best = v; k.flee = t; } }
    k.wait = 0.03 + d * 0.05; k.fear = 0.45 + near * 0.5; k.burst = 2.8 + near * 3; k.calm = 1.8 + Math.random() * 1.8 + n * 0.7; });
  function swim(k, n, dt, hit) {
    const side = n % 2 ? -1 : 1, hx = k.x + cos(k.a) * k.s * 0.8, hz = k.z - sin(k.a) * k.s * 0.8; let gx = POND_X + cos(now * 0.16 * side + n * 2.2) * (3.8 - n * 0.3), gz = -POND_U + 5.6 + sin(now * 0.16 * side + n * 2.2) * 2.5, turn = 1.5, pace = 0, ease = 1.4, dive = 0;
    if (k.wait > 0 && (k.wait -= dt) <= 0) { splash(k.x - cos(k.a) * k.s * 0.7, k.z + sin(k.a) * k.s * 0.7, 0.9); say('flick', 0.5 + k.burst * 0.1, k.x, k.z); }
    if (k.wait <= 0 && k.fear > 0) { k.fear -= dt; if (centre(k.x + cos(k.flee) * 1.5, k.z - sin(k.flee) * 1.5) > SAFE + 0.4) k.flee += dt * 5 * side; gx = k.x + cos(k.flee) * 4; gz = k.z - sin(k.flee) * 4; turn = 13; pace = k.burst; ease = 15; dive = 1; }
    else if (k.spot && k.calm > 0) { k.calm -= dt; turn = 0.9; pace = 0.45; ease = 1.7; dive = 0.8; }
    else if (k.spot) { k.look -= dt; [gx, gz] = k.spot; const d = hypot(gx - hx, gz - hz); turn = 2.2; pace = min(1.3, 0.08 + d * 0.7); ease = 2.6; if (d < 0.5 && (k.next -= dt) <= 0) { k.next = 0.55 + Math.random() * 0.8; splash(hx, hz, 0.5); say('bite', 0.8, hx, hz); if (--k.bites < 1) k.spot = null; } if (k.look < 0) k.spot = null; }
    else if (hit && centre(hit.x, hit.z) < POND_R - 1.5) { gx = lerp(gx, hit.x, n ? 0.6 : 1); gz = lerp(gz, hit.z, n ? 0.6 : 1); }
    if (!(k.fear > 0)) { for (const o of koi) { if (o === k) continue; const dx = k.x - o.x, dz = k.z - o.z, q = max(0.3, hypot(dx, dz)), room = k.spot ? 1.2 : 2.8; if (q < room) { gx += (dx / q) * (room - q) * 3; gz += (dz / q) * (room - q) * 3; } } const out = centre(gx, gz); if (out > SAFE) { gx = POND_X + ((gx - POND_X) * SAFE) / out; gz = -POND_U + ((gz + POND_U) * SAFE) / out; } }
    const want = Math.atan2(-(gz - k.z), gx - k.x), far = hypot(gx - k.x, gz - k.z), dA = ((want - k.a + PI * 5) % (PI * 2)) - PI, da = dA * (1 - exp(-dt * turn)); k.a += da; k.bend += (max(-1, min(1, (da / max(dt, 0.001)) * 0.16)) - k.bend) * (1 - exp(-dt * 16));
    k.sp += ((pace || min(1.7, 0.35 + far * 0.28)) - k.sp) * (1 - exp(-dt * ease)); k.x += cos(k.a) * k.sp * dt; k.z -= sin(k.a) * k.sp * dt; const c = centre(k.x, k.z); if (c > SAFE + 0.8) { k.x = POND_X + ((k.x - POND_X) * (SAFE + 0.8)) / c; k.z = -POND_U + ((k.z + POND_U) * (SAFE + 0.8)) / c; }
    k.dive += (dive - k.dive) * (1 - exp(-dt * (dive > k.dive ? 5 : 0.9))); k.swim += dt * (0.6 + k.sp); const f = k.m.material.uniforms, g = k.sh.material.uniforms; f.uSwim.value = k.swim; f.uBend.value = g.uBend.value = k.bend; f.uDive.value = g.uDive.value = k.dive; k.m.scale.setScalar(k.s * (1 - 0.1 * k.dive)); const low = 1 - 0.6 * k.dive;
    k.m.position.set(k.x, WATER + 0.012 + n * 0.004, k.z); k.m.rotation.y = k.a; k.sh.position.set(k.x + 0.16 * low, WATER + 0.008, k.z - 0.3 * low); k.sh.rotation.y = k.a;
    if (!k.spot && Math.random() < dt * 0.09) { splash(hx, hz, 0.6); say('bite', 0.4, hx, hz); }
  }
  // drops thrown up by a touch: they fly, fall back, and each leaves its own small ring
  const DROPS = small ? 36 : 60, drops = points(DROPS, glsl.dropV, glsl.dropF, 'aW', new Float32Array(DROPS * 4), {}), fly = Array.from({ length: DROPS }, () => [0, 0, 0, 0]); let dropAt = 0, falling = 0; drops.renderOrder = 3.8;
  const burst = (x, z, k) => { const P = drops.geometry.attributes.position, A = drops.geometry.attributes.aW, n = floor((small ? 12 : 18) * k); for (let i = 0; i < n; i++) { const t = Math.random() * PI * 2, o = 0.25 + Math.random() * 0.95, up = (1.3 + Math.random() * 1.9) * sqrt(k), d = dropAt = (dropAt + 1) % DROPS; P.setXYZ(d, x + cos(t) * 0.07, WATER + 0.03, z + sin(t) * 0.07); fly[d] = [cos(t) * o, up, sin(t) * o, i < 3 ? 1 : 0]; A.setXYZW(d, 0, 0.022 + Math.random() ** 2 * 0.05, 1, 0); } falling = 1.5; };
  function rain(dt) { drops.visible = falling > 0; if (falling <= 0) return; falling -= dt; const P = drops.geometry.attributes.position, A = drops.geometry.attributes.aW; for (let i = 0; i < DROPS; i++) { if (!A.getZ(i)) continue; const f = fly[i]; f[1] -= 9.8 * dt; const y = P.getY(i) + f[1] * dt; P.setXYZ(i, P.getX(i) + f[0] * dt, y, P.getZ(i) + f[2] * dt); if (y < WATER) { A.setZ(i, 0); if (f[3]) splash(P.getX(i), P.getZ(i), 0.3); } } P.needsUpdate = A.needsUpdate = true; }
  const trail = new THREE.Vector3(0, 0, 0);
  const flora = [];
  { // lily pads in drifts, a few flowers among them
    const pads = [], blooms = [], q = random(77), g = new THREE.CircleGeometry(0.5, 40, 0.16, PI * 2 - 0.32).rotateX(-PI / 2), P = []; { const pos = [], idx = [], S = 36, R = 5; for (let i = 0; i <= S; i++) for (let k = 0; k <= R; k++) { const a = 0.16 + (i / S) * (PI * 2 - 0.32), d = (k / R) * 0.5; pos.push(cos(a) * d, 0, sin(a) * d); } for (let i = 0; i < S; i++) for (let k = 0; k < R; k++) { const a = i * (R + 1) + k, b = a + R + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); } g.deleteAttribute('uv'); g.deleteAttribute('normal'); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); }
    for (const [a0, d0, n] of [[1.05, 8.0, 9], [0.45, 7.2, 6], [2.35, 7.9, 9], [2.9, 6.2, 5], [3.9, 7.4, 6], [5.4, 7.6, 7], [1.75, 4.6, 3]]) for (let i = 0; i < n * (small ? 0.7 : 1); i++) { const a = q() * PI * 2, d = sqrt(q()) * (0.7 + n * 0.17), x = POND_X + cos(a0) * d0 + cos(a) * d, z = -POND_U + sin(a0) * d0 + sin(a) * d, w = 0.42 + q() * 0.75; if (hypot(x - POND_X, z + POND_U) > POND_R - 1.1 || pads.some((p) => hypot(p[0] - x, p[1] - z) < (p[2] + w) * 0.42)) continue; pads.push([x, z, w, q() * 6]); if (i % 4 === 1) blooms.push([x + w * 0.42, z + w * 0.1, 0.62 + q() * 0.4, q() * 6]); }
    pads.push([POND_X + 1.5, -POND_U + 5.2, 1.5, 2]); blooms.push([POND_X + 2.5, -POND_U + 5.75, 0.95, 1]);
    const lay = (geo, mat, list, y, order) => { const o = new THREE.InstancedMesh(geo, mat, list.length); list.forEach((e, i) => o.setMatrixAt(i, M.compose(V.set(e[0], WATER + y, e[1]), K.setFromEuler(E.set(0, e[3], 0)), S.setScalar(e[2])))); o.renderOrder = order; o.frustumCulled = false; scene.add(o); flora.push(o); return o; };
    lay(g, material(glsl.padV, glsl.padF, {}, { side: THREE.DoubleSide }), pads, 0.018, 3.6); lay(lotus(), material(glsl.lotusV, glsl.lotusF, {}, { side: THREE.DoubleSide }), blooms, 0.03, 3.7);
    // reeds and bulrushes around the shore, open where the path arrives
    const pos = [], nor = [], tone = [], idx = []; for (let b = 0; b < 9; b++) { const a = q() * 6.28, h = 1.1 + q() * 0.8, lean = 0.12 + q() * 0.34, ox = (q() - 0.5) * 0.34, oz = (q() - 0.5) * 0.34, w = 0.022 + q() * 0.014, o = pos.length / 3; for (let i = 0; i <= 5; i++) { const t = i / 5, y = h * t, d = lean * t * t * h; for (const e of [-1, 1]) { pos.push(ox + cos(a) * d - sin(a) * w * e * (1 - t * 0.92), y, oz + sin(a) * d + cos(a) * w * e * (1 - t * 0.92)); nor.push(cos(a), 0.2, sin(a)); tone.push(0); } if (i < 5) { const c = o + i * 2; idx.push(c, c + 1, c + 2, c + 2, c + 1, c + 3); } } }
    for (let b = 0; b < 2; b++) { const ox = (b - 0.5) * 0.3, oz = (q() - 0.5) * 0.2, h = 1.45 + b * 0.25, o = pos.length / 3; for (const [y, w, t] of [[0, 0.012, 0], [h, 0.009, 0], [h, 0.034, 1], [h + 0.03, 0.04, 1], [h + 0.24, 0.04, 1], [h + 0.27, 0.012, 1], [h + 0.42, 0.003, 1]]) for (let i = 0; i <= 6; i++) { const a = (i / 6) * PI * 2; pos.push(ox + cos(a) * w, y, oz + sin(a) * w); nor.push(cos(a), 0, sin(a)); tone.push(t); } for (let k = 0; k < 6; k++) for (let i = 0; i < 6; i++) { const c = o + k * 7 + i; idx.push(c, c + 7, c + 1, c + 1, c + 7, c + 8); } }
    const reed = new THREE.BufferGeometry(); reed.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); reed.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); reed.setAttribute('aTone', new THREE.Float32BufferAttribute(tone, 1)); reed.setIndex(idx);
    const list = []; for (let i = 0; i < (small ? 90 : 190); i++) { const a = q() * PI * 2, near = sin(a) < -0.55, d = POND_R - 0.55 + q() * 1.35; if (near && abs(cos(a)) < 0.6) continue; if (noise(cos(a) * 3 + 20, sin(a) * 3 + 20) < 0.43) continue; const x = POND_X + cos(a) * d, u = POND_U + sin(a) * d; list.push([x, u, 0.62 + q() * 0.62, q() * 6]); }
    const o = new THREE.InstancedMesh(reed, material(glsl.reedV, glsl.reedF, {}, { side: THREE.DoubleSide }), list.length); list.forEach((e, i) => o.setMatrixAt(i, M.compose(V.set(e[0], max(heightAt(e[0], e[1]), WATER - 0.35) - 0.06, -e[1]), K.setFromEuler(E.set(0, e[3], 0)), S.setScalar(e[2])))); o.frustumCulled = false; o.renderOrder = 0.3; scene.add(o); flora.push(o);
    const v = new THREE.InstancedBufferGeometry(), n = small ? 5 : 9; v.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); v.setIndex([0, 1, 2, 0, 2, 3]); v.setAttribute('aV', new THREE.InstancedBufferAttribute(Float32Array.from({ length: n * 4 }, (_, i) => { const k = floor(i / 4); return [POND_X + (q() - 0.5) * 16, -POND_U - 9 + (k / n) * 15, 3.5 + q() * 3, q()][i % 4]; }), 4)); v.instanceCount = n;
    const vapour = new THREE.Mesh(v, material(glsl.vapourV, glsl.vapourF, {}, { transparent: true, depthWrite: false })); vapour.frustumCulled = false; vapour.renderOrder = 3.9; scene.add(vapour); flora.push(vapour); water.vapour = vapour; }

  // --- sky ---
  const sky = new THREE.Mesh(new THREE.SphereGeometry(50, 24, 16), material(glsl.skyV, glsl.skyF, { uMoon: { value: 0 } }, { side: THREE.BackSide, depthWrite: false })); sky.material.depthFunc = THREE.LessEqualDepth; sky.frustumCulled = false; sky.renderOrder = 1; scene.add(sky);

  // --- finishing pass: soft bloom, rays from the sun, tone, vignette ---
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), flat = new THREE.Scene(), eye = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); flat.add(quad); quad.frustumCulled = false;
  const pass = (f, u) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: `varying vec2 vUv; ${f}`, depthTest: false, depthWrite: false });
  const rt = (s) => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: s, depthBuffer: s !== -1 }), full = rt(Q.samples), qa = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false }), qb = qa.clone(), qc = qa.clone();
  const bright = pass(`uniform sampler2D t; uniform vec2 px; void main(){ vec3 c = vec3(0.0); for (int i = 0; i < 4; i++) c += min(texture2D(t, vUv + px * (vec2(float(i / 2), mod(float(i), 2.0)) * 2.0 - 1.0)).rgb, 6.0); c *= 0.25; float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(0.75, 2.0, l), 1.0); }`, { t: { value: null }, px: { value: new THREE.Vector2() } });
  const blur = pass(`uniform sampler2D t; uniform vec2 d; void main(){ vec3 c = texture2D(t, vUv).rgb * 0.16; for (int i = 1; i < 7; i++){ float f = float(i); float w = 0.152 * exp(-f * f * 0.055); c += (texture2D(t, vUv + d * f * 1.5).rgb + texture2D(t, vUv - d * f * 1.5).rgb) * w; } gl_FragColor = vec4(c * 0.72, 1.0); }`, { t: { value: null }, d: { value: new THREE.Vector2() } });
  const rays = pass(`uniform sampler2D t; uniform vec3 sun; void main(){ vec2 d = (vUv - sun.xy) / 14.0 * 0.85; vec2 q = vUv; float w = 1.0; vec3 c = vec3(0.0); for (int i = 0; i < 14; i++){ c += texture2D(t, q).rgb * w; q -= d; w *= 0.89; } gl_FragColor = vec4(c / 14.0 * sun.z, 1.0); }`, { t: { value: null }, sun: { value: new THREE.Vector3() } });
  const final = pass(`uniform sampler2D t, b, y; uniform float time, veil, asp, yk; uniform vec2 px; vec3 film(vec3 x){ return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
    float lum(vec3 c){ float l = dot(c, vec3(0.3, 0.6, 0.1)); return sqrt(l / (1.0 + l)); }
    vec3 clean(){ vec3 m = texture2D(t, vUv).rgb;
      #if AA
      vec3 A = texture2D(t, vUv + px * vec2(-0.5, -0.5)).rgb, B = texture2D(t, vUv + px * vec2(0.5, -0.5)).rgb, C = texture2D(t, vUv + px * vec2(-0.5, 0.5)).rgb, D = texture2D(t, vUv + px * vec2(0.5, 0.5)).rgb;
      float a = lum(A), b1 = lum(B), c1 = lum(C), d = lum(D), k = lum(m), lo = min(k, min(min(a, b1), min(c1, d))), hi = max(k, max(max(a, b1), max(c1, d)));
      if (hi - lo < 0.045) return m; vec2 g = vec2(-((a + b1) - (c1 + d)), (a + c1) - (b1 + d)); g = clamp(g / (min(abs(g.x), abs(g.y)) + 0.03), -5.0, 5.0) * px;
      vec3 e = 0.5 * (texture2D(t, vUv + g * -0.1667).rgb + texture2D(t, vUv + g * 0.1667).rgb), f = e * 0.5 + 0.25 * (texture2D(t, vUv - g * 0.5).rgb + texture2D(t, vUv + g * 0.5).rgb); float q = lum(f); return q < lo || q > hi ? e : f;
      #else
      return m;
      #endif
    }
    void main(){ vec3 c = clean() + texture2D(b, vUv).rgb * 0.75 + texture2D(y, vUv).rgb * yk; vec2 q = (vUv - 0.5) * vec2(min(asp, 1.35), 1.0); c *= 1.0 - smoothstep(0.32, 0.95, length(q)) * 0.55; c = film(c * 0.62);
    float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = mix(vec3(l), c, 1.04); c = pow(max(c, 0.0), vec3(1.0 / 2.2)); c += (fract(sin(dot(gl_FragCoord.xy + time, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * 0.016; gl_FragColor = vec4(mix(c, vec3(0.165, 0.235, 0.19), veil), 1.0); }`, { t: { value: null }, b: { value: null }, y: { value: null }, time: { value: 0 }, veil: { value: 1 }, asp: { value: 1 }, yk: { value: Q.rays ? 1.5 : 0 }, px: { value: new THREE.Vector2() } }); final.defines = { AA: Q.samples ? 0 : 1 };
  const draw = (m, target) => { quad.material = m; gl.setRenderTarget(target); gl.render(flat, eye); };

  // big solid things first, then what grows on them, so hidden pixels are never shaded
  scene.children.forEach((o) => { if (o === grassMesh) o.renderOrder = 0.4; else if (o.material === floorM) o.renderOrder = 0.6; else if (o.geometry?.attributes.aPuff) o.renderOrder = 0.2; });
  if (!Q.samples) { full.texture.format = THREE.RGBFormat; full.texture.internalFormat = 'R11F_G11F_B10F'; }

  // ---------- state ----------
  let open = 0, bare = false, W = 1, H = 1, dpr = 1, now = 0, pos = -1, portrait = false; const pondLight = new THREE.Color(LIGHT.water), treeLight = new THREE.Color(LIGHT.tree), look = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), mouse = new THREE.Vector2(), drift = new THREE.Vector2(), ray = new THREE.Raycaster(); let mouseOn = 0, group = -1;
  function resize(w, h, ratio = min(devicePixelRatio || 1, Q.dpr)) { W = w; H = h; dpr = ratio; portrait = w / h < 0.85; gl.setPixelRatio(dpr); gl.setSize(w, h, false); const x = floor(w * dpr), y = floor(h * dpr); full.setSize(x, y); if (mirror) mirror.setSize(max(1, floor(x * Q.mirror)), max(1, floor(y * Q.mirror))); sheen.uRes.value.set(x, y); for (const q of [qa, qb, qc]) q.setSize(max(1, floor(x / 5)), max(1, floor(y / 5))); bright.uniforms.px.value.set(1 / x, 1 / y); final.uniforms.asp.value = w / h; final.uniforms.px.value.set(1 / x, 1 / y); lamp.material.uniforms.uPx.value = wisps.material.uniforms.uPx.value = motes.material.uniforms.uPx.value = y * 1.05; }

  const mix = { sun: U.uSun, sky: U.uSky, gnd: U.uGnd, fog: U.uFog, fogSun: U.uFogSun, zenith: U.uZenith, ga: U.uGrassA, gb: U.uGrassB };
  function setTime(p) { let i = 0; while (i < DAY.length - 2 && p > DAY[i + 1].at) i++; const A = DAY[i], B = DAY[i + 1], k = smooth(A.at, B.at, p); for (const n in mix) mix[n].value.lerpColors(A[n], B[n], k); U.uFogDen.value = lerp(A.den, B.den, k); U.uNight.value = lerp(A.night, B.night, k); U.uDapple.value = lerp(A.dapple, B.dapple, k); U.uSunDir.value.lerpVectors(A.dir, B.dir, k).normalize(); shafts.material.uniforms.uShafts.value = lerp(A.shafts, B.shafts, k); sky.material.uniforms.uMoon.value = lerp(A.moon, B.moon, k); }

  // p is the journey: 0 = first station, 1 = second, and so on, with fractions in between.
  function update(p, dt, glide = 0) { // glide: 0 on foot, 1 in full flight to a far place
    now += dt; pos = p; U.uTime.value = now; setTime(p);
    const i = min(floor(p), stations.length - 2), f = p - i, A = stations[i], B = stations[i + 1], e = lerp(f, smooth(0, 1, f), 0.5), u = lerp(A.camU, B.camU, e), near = min(1, sin(f * PI) * 1.6);
    drift.lerp(mouse, 1 - exp(-dt * 3)); const bob = small || still ? 0 : sin(u * 2.1) * 0.035 * near;
    const idle = still || p > 0.3 ? 0 : 1 - p / 0.3; // the title picture breathes a little
    camera.position.set(pathX(u) + drift.x * 0.28 + sin(now * 0.17) * 0.42 * idle, heightAt(pathX(u), u) + lerp(A.eye, B.eye, e) + bob - drift.y * 0.12 + glide * 1.5 + (sin(now * 0.23) * 0.09 + 0.05) * idle, -u);
    const ahead = b.set(pathX(u + 9), pathY(u + 9) + 1.7, -(u + 9)); const wa = (1 - smooth(0.0, 0.5, f)) * (1 - glide), wb = smooth(0.5, 1, f) * (1 - glide); look.copy(ahead).multiplyScalar(1 - wa - wb).addScaledVector(A.look, wa).addScaledVector(B.look, wb);
    look.x += drift.x * 0.35; look.y -= drift.y * 0.2; camera.lookAt(look); camera.rotateZ(sin(u * 1.05) * 0.004 * near);
    camera.fov = (portrait ? 74 : 50) + glide * 9; camera.aspect = W / H; const sh = (s) => (s.side && !portrait ? -s.side * (s.stone ? 0.2 : s.hero ? 0.215 : s.pond ? 0.2 : 0.17) : 0), sv = (s) => (portrait ? (s.stone ? 0.215 : s.pond ? 0.2 : s.hero ? -0.035 : s.wide ? 0.2 : 0) : s.hero ? -0.085 : 0);
    open += ((bare ? 1 : 0) - open) * (still ? 1 : 1 - exp(-dt * 2.6)); const room = 1 - open; camera.setViewOffset(W, H, (sh(A) * wa + sh(B) * wb) * W * (0.25 + 0.75 * room), (sv(A) * wa + sv(B) * wb) * H * (0.12 + 0.88 * room), W, H); camera.updateMatrixWorld();
    plant(u);

    // stones wake as you come near
    U.uFox.value.w = 0; const st0 = Math.round(p), tint = st0 >= stations.length - 1 ? pondLight : st0 === stations.length - 2 ? treeLight : stones[max(0, st0 - 1)].light; U.uFoxCol.value.lerp(tint, still ? 1 : 1 - exp(-dt * 2.2));
    stones.forEach((s, k) => { const d = abs(p - (k + 1)), on = 1 - smooth(0.3, 0.62, d), beat = (small ? 0.09 : 0.046) * (d > 0.25 ? 3 : 1); s.group.visible = d < (small ? 1.5 : 2.4); if (s.extra) s.extra.visible = s.group.visible; if (!s.group.visible) return; s.wake += (on - s.wake) * (1 - exp(-dt * 1.7)); if (still) s.wake = on; s.wakeU.value = s.wake; if (d < 0.8 && now - s.drawn > beat && !(still && s.drawn > 0)) { s.clock += min(0.12, s.drawn < 0 ? 0.03 : now - s.drawn); s.carving.draw(s.clock); s.tex.needsUpdate = true; s.drawn = now; } if (on > 0) { const n = Math.atan2(pathX(s.camU) - s.x, s.u - s.camU); U.uFox.value.set(s.x + sin(n) * 1.3, s.y + 1.5, -s.u + cos(n) * 1.3, s.wake * lerp(0.55, 1.05, U.uNight.value)); } });
    gate.visible = u < GATE_U + 12; if (gate.visible) { gateWake.value += ((p < 0.5 ? 1 : 0.35) - gateWake.value) * (1 - exp(-dt * 0.7)); if (still) gateWake.value = 1; if (now - (gate.at ?? -9) > (small ? 0.12 : 0.07) && !(still && gate.at)) { gate.at = now; for (const g of gateArt) { g.c.draw(now); g.t.needsUpdate = true; } } }
    petals.visible = p < 4.4; petals.material.uniforms.uShow.value = 1 - smooth(3.6, 4.4, p);
    spirits.forEach((s, k) => { s.t += dt; const hop = s.found ? abs(sin(min(s.t, 2.4) * 3.9)) * max(0, 1 - s.t / 2.4) * 0.55 : 0, peek = s.found ? 0.05 : sin(now * 0.5 + k * 2) * 0.05; s.lit += ((s.found ? 1 : 0) - s.lit) * (1 - exp(-dt * 3)); s.m.uniforms.uLit.value = s.lit; s.o.visible = abs(p - s.station) < 1.2; s.o.position.set(s.x, s.y + peek + hop, s.z); s.o.rotation.y = s.found ? sin(min(s.t, 2.4) * 2.6) * 0.8 * max(0, 1 - s.t / 2.4) : sin(now * 0.37 + k) * 0.25; const blink = (now * 0.9 + k * 1.7) % 4 < 0.14 ? 0.12 : 1; s.eyes.forEach((e) => (e.scale.y = blink)); });
    motes.material.uniforms.uFest.value += ((spirits.every((s) => s.found) ? 1 : 0) - motes.material.uniforms.uFest.value) * (1 - exp(-dt * 0.8));

    // the great tree
    const td = abs(p - (stations.length - 2)), showTree = u > TREE_U - (small ? 40 : 60); great.mw.visible = great.ml.visible = great.strings.visible = lamp.visible = showTree; if (showTree) { const L = lamp.geometry.attributes, g = L.aW; for (let k = 0; k < LIGHTS; k++) { const h = lampHome[k]; L.position.setXYZ(k, h[0] + sin(now * 0.8 + k) * 0.06, h[1], h[2]); const want = group < 0 ? 0.75 : g.getW(k) === group ? 1.7 : 0.13; g.setZ(k, g.getZ(k) + (want - g.getZ(k)) * (1 - exp(-dt * 5))); } L.position.needsUpdate = g.needsUpdate = true; if (td < 0.8) U.uFox.value.set(TREE_X - 1, heightAt(TREE_X, TREE_U) + 3.4, -TREE_U + 4.6, 3.2 * (1 - td)); }

    // lights that lead on
    { const L = wisps.geometry.attributes.position, st = Math.round(p), s = stones[st - 1], stay = 1 - smooth(0.12, 0.4, abs(p - st)); for (let k = 0; k < WISPS; k++) { const q = u + 5.5 + k * 1.15, t = now * 0.6 + k * 1.7; a.set(pathX(q) + sin(t) * 0.7, pathY(q) + 1.25 + sin(t * 1.3 + k) * 0.35, -q); if (s) { const w = now * 0.45 + (k / WISPS) * PI * 2; b.set(s.x + cos(w) * 1.9, s.y + 2.1 + sin(w * 2 + k) * 1.1, -s.u + sin(w) * 0.9); a.lerp(b, stay); } else if (st === stations.length - 1) { const w = now * 0.14 + k; b.set(POND_X + cos(w) * (3 + k * 0.7), WATER + 0.7 + sin(t) * 0.25, -POND_U + sin(w) * (2.5 + k * 0.5)); a.lerp(b, stay); } wp[k].lerp(a, still || wp[k].distanceTo(a) > 25 ? 1 : 1 - exp(-dt * 2.1)); L.setXYZ(k, wp[k].x, wp[k].y, wp[k].z); } L.needsUpdate = true; wisps.material.uniforms.uShow.value = lerp(0.55, 1, U.uNight.value); }

    // pond
    const wet = u > POND_U - (small ? 45 : 60); water.visible = wet; for (const o of flora) o.visible = wet; koi.forEach((k) => (k.m.visible = k.sh.visible = wet));
    let hit = null; if (mouseOn > 0.01) { ray.setFromCamera(mouse, camera); const o = ray.ray.origin, d = ray.ray.direction; if (d.y < -0.02) { const t = (o.y - (wet && p > stations.length - 1.5 ? WATER : heightAt(o.x, u) + 0.2)) / -d.y; if (t < 26) hit = a.copy(o).addScaledVector(d, t); } }
    U.uPointer.value.w += ((hit && !wet ? 1 : 0) - U.uPointer.value.w) * (1 - exp(-dt * 6)); if (hit) U.uPointer.value.set(hit.x, hit.y, hit.z, U.uPointer.value.w);
    if (wet) { rings.forEach((q) => (q.z += dt)); koi.forEach((k, n) => swim(k, n, dt, hit)); rain(dt); if (hit && centre(hit.x, hit.z) < POND_R - 0.6 && hypot(hit.x - trail.x, hit.z - trail.z) > 0.8) { if (trail.y > 0) { splash(hit.x, hit.z, 0.28); say('trail', 0.7, hit.x, hit.z); } trail.set(hit.x, 1, hit.z); } else if (!hit) trail.y = 0; } else drops.visible = false;
  }
  const sp = new THREE.Vector3();
  // Looking up from under the water: the same view, turned over at the water's level and drawn left to right reversed.
  const under = new THREE.Camera(), flip = new THREE.Matrix4(), bank = material(glsl.floorV, glsl.floorF, {}, { defines: { MIRROR: 1 } }), floors = scene.children.filter((o) => o.material === floorM); let odd = 0; under.matrixAutoUpdate = under.matrixWorldAutoUpdate = false;
  function drawMirror() {
    const hide = [water, grassMesh, shafts, petals, great.mw, great.ml, great.strings, lamp, gate, ...koi.flatMap((k) => [k.m, k.sh]), water.vapour, ...fields.slice(2).flatMap((f) => (f.items === rocks ? [] : f.ms))], was = hide.map((o) => o.visible);
    hide.forEach((o) => (o.visible = false)); floors.forEach((o) => (o.material = bank));
    flip.set(1, 0, 0, 0, 0, -1, 0, 2 * WATER, 0, 0, 1, 0, 0, 0, 0, 1); under.matrixWorldInverse.multiplyMatrices(camera.matrixWorldInverse, flip); under.matrixWorld.copy(under.matrixWorldInverse).invert();
    under.projectionMatrix.copy(camera.projectionMatrix); const e = under.projectionMatrix.elements; e[0] *= -1; e[4] *= -1; e[8] *= -1; e[12] *= -1; under.projectionMatrixInverse.copy(under.projectionMatrix).invert();
    gl.setRenderTarget(mirror); gl.clear(); gl.render(scene, under); hide.forEach((o, i) => (o.visible = was[i])); floors.forEach((o) => (o.material = floorM));
  }
  function render(veil = 0) {
    gl.info.reset(); if (mirror && pos > 5.1 && (quality === 'high' || odd++ % 2 === 0)) drawMirror(); gl.setRenderTarget(full); gl.clear(); gl.render(scene, camera);
    bright.uniforms.t.value = full.texture; draw(bright, qa);
    if (Q.rays) { sp.copy(camera.position).addScaledVector(U.uSunDir.value, 100).project(camera); const k = max(0, 1 - max(0, max(abs(sp.x), abs(sp.y)) - 0.8) * 1.2) * (sp.z < 1 ? 1 : 0); rays.uniforms.t.value = qa.texture; rays.uniforms.sun.value.set(sp.x * 0.5 + 0.5, sp.y * 0.5 + 0.5, k * (1 - 0.4 * U.uNight.value)); draw(rays, qc); }
    blur.uniforms.t.value = qa.texture; blur.uniforms.d.value.set(1 / qa.width, 0); draw(blur, qb); blur.uniforms.t.value = qb.texture; blur.uniforms.d.value.set(0, 1 / qa.height); draw(blur, qa);
    final.uniforms.t.value = full.texture; final.uniforms.b.value = qa.texture; final.uniforms.y.value = Q.rays ? qc.texture : qb.texture; final.uniforms.time.value = still ? 0 : now % 7; final.uniforms.veil.value = veil; draw(final, null);
  }
  await root(); for (const q of stones) { q.carving.draw(0); q.tex.needsUpdate = true; await breathe(); }
  resize(canvas.clientWidth || 640, canvas.clientHeight || 360); update(0, 0.016); await breathe();
  { // Show everything once, very small, so that shaders, shapes and textures are all on the card before the walk begins.
    const was = []; scene.traverse((o) => { was.push([o, o.visible, o.frustumCulled]); o.visible = true; o.frustumCulled = false; }); gl.compile(scene, camera); await breathe(); gl.setRenderTarget(full); gl.setScissorTest(true); gl.setScissor(0, 0, 2, 2); gl.render(scene, camera); gl.setScissorTest(false); gl.setRenderTarget(null); was.forEach(([o, v, c]) => { o.visible = v; o.frustumCulled = c; }); update(0, 0.016); await breathe();
  }
  return {
    camera, scene, U, stations, stones, resize, update, render, info: gl.info,
    pointer(x, y, on) { mouse.set(x, y); mouseOn = on ? 1 : 0; },
    touch(x, y) { // a finger on the water: a splash, flying drops, and three koi who have opinions about it
      if (pos < stations.length - 1.4) return false; ray.setFromCamera(new THREE.Vector2(x, y), camera); const o = ray.ray.origin, d = ray.ray.direction; if (d.y > -0.02) return false; a.copy(o).addScaledVector(d, (o.y - WATER) / -d.y); if (centre(a.x, a.z) > POND_R - 0.2) return false;
      const px = a.x, pz = a.z; splash(px, pz, 1.7); burst(px, pz, 1); frighten(px, pz); say('splash', 1, px, pz); return true; },
    set onwater(f) { heard = f; }, get koi() { return koi; },
    light(g) { group = g; }, clear(on) { bare = on; }, // clear: no words on screen, so the landmark may take the middle
    // where a spirit is on screen, so that the page can put a real button there
    spirit(i) { const s = spirits[i]; if (abs(pos - s.station) > 0.2) return null; s.o.getWorldPosition(a).project(camera); return { x: (a.x * 0.5 + 0.5) * W, y: (0.5 - a.y * 0.5) * H, station: s.station }; },
    greet(i, quiet) { spirits[i].found = 1; spirits[i].t = quiet ? 9 : 0; },
    hits(id, x, y) { const s = stones.find((q) => q.id === id); if (!s?.group.visible) return false; ray.setFromCamera(new THREE.Vector2(x, y), camera); return ray.intersectObject(s.group, true).length > 0; },
    thin(k) { grass.instanceCount = floor(Q.grass * k); },
    get dpr() { return dpr; },
  };
}
