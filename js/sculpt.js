// A small sculptor. Shapes are described as distances, melted together, and turned into a mesh. No model files.
import * as THREE from 'three';
const { sqrt, max, min, abs, hypot } = Math;

const melt = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * 0.25; };
// a rod that is thicker at one end; flat squeezes it along x
const rod = (ax, ay, az, bx, by, bz, ra, rb, sx = 1) => { const X = bx - ax, Y = by - ay, Z = bz - az, L = X * X + Y * Y + Z * Z || 1e-6; return (x, y, z) => { const px = (x - ax) / sx, py = y - ay, pz = z - az, h = max(0, min(1, (px * X + py * Y + pz * Z) / L)); return (hypot(px - X * h, py - Y * h, pz - Z * h) - (ra + (rb - ra) * h)) * min(sx, 1); }; };
const egg = (cx, cy, cz, rx, ry, rz) => { const m = min(rx, ry, rz); return (x, y, z) => { const a = (x - cx) / rx, b = (y - cy) / ry, c = (z - cz) / rz; return (sqrt(a * a + b * b + c * c) - 1) * m; }; };

// Naive surface nets: one vertex per cell that the surface crosses.
export function sculpt(f, lo, hi, n) {
  const size = hi.map((h, i) => h - lo[i]), step = max(...size) / n, N = size.map((s) => Math.ceil(s / step) + 2), [A, B, C] = N, at = (i, j, k) => i + A * (j + B * k), v = new Float32Array(A * B * C);
  for (let k = 0; k < C; k++) for (let j = 0; j < B; j++) for (let i = 0; i < A; i++) v[at(i, j, k)] = f(lo[0] + (i - 0.5) * step, lo[1] + (j - 0.5) * step, lo[2] + (k - 0.5) * step);
  const id = new Int32Array(A * B * C).fill(-1), P = [], M = [], I = [];
  for (let k = 0; k < C - 1; k++) for (let j = 0; j < B - 1; j++) for (let i = 0; i < A - 1; i++) {
    let sx = 0, sy = 0, sz = 0, c = 0; const cube = [v[at(i, j, k)], v[at(i + 1, j, k)], v[at(i, j + 1, k)], v[at(i + 1, j + 1, k)], v[at(i, j, k + 1)], v[at(i + 1, j, k + 1)], v[at(i, j + 1, k + 1)], v[at(i + 1, j + 1, k + 1)]];
    for (let a = 0; a < 8; a++) for (const d of [1, 2, 4]) { if (a & d) continue; const p = cube[a], q = cube[a | d]; if (p < 0 === q < 0) continue; const t = p / (p - q); sx += (a & 1) + (d === 1 ? t : 0); sy += ((a >> 1) & 1) + (d === 2 ? t : 0); sz += ((a >> 2) & 1) + (d === 4 ? t : 0); c++; }
    if (!c) continue; id[at(i, j, k)] = P.length / 3; const x = lo[0] + (i - 0.5 + sx / c) * step, y = lo[1] + (j - 0.5 + sy / c) * step, z = lo[2] + (k - 0.5 + sz / c) * step, e = step * 0.45; P.push(x, y, z);
    const gx = f(x + e, y, z) - f(x - e, y, z), gy = f(x, y + e, z) - f(x, y - e, z), gz = f(x, y, z + e) - f(x, y, z - e), l = hypot(gx, gy, gz) || 1; M.push(gx / l, gy / l, gz / l);
  }
  const quad = (a, b, c, d, flip) => { if (min(a, b, c, d) < 0) return; flip ? I.push(a, c, b, b, c, d) : I.push(a, b, c, b, d, c); };
  for (let k = 1; k < C - 1; k++) for (let j = 1; j < B - 1; j++) for (let i = 1; i < A - 1; i++) {
    const s = v[at(i, j, k)] < 0;
    if (s !== v[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j - 1, k)], id[at(i, j, k)], !s);
    if (s !== v[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], s);
    if (s !== v[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i - 1, j, k)], id[at(i, j, k)], !s);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(M, 3)); g.setIndex(I); return g;
}

// The guardian of the gate: a fox, sitting, with its tail around its feet.
export function foxStatue(n = 58) {
  const parts = [
    [egg(0, 0.46, -0.26, 0.37, 0.42, 0.42), 0.1], [rod(0, 0.52, -0.14, 0, 0.94, 0.1, 0.33, 0.25), 0.14], [rod(0, 0.94, 0.1, 0, 1.22, 0.18, 0.26, 0.2), 0.12], [egg(0, 0.98, 0.24, 0.24, 0.3, 0.16), 0.1],
    [egg(0, 1.42, 0.2, 0.3, 0.225, 0.25), 0.08], [rod(0, 1.36, 0.34, 0, 1.27, 0.72, 0.15, 0.04), 0.1], [egg(0, 1.285, 0.75, 0.05, 0.04, 0.04), 0.03],
  ];
  for (const s of [-1, 1]) parts.push(
    [rod(s * 0.175, 1.56, 0.14, s * 0.29, 2.02, 0.06, 0.155, 0.012), 0.06], [rod(s * 0.2, 1.36, 0.2, s * 0.4, 1.24, 0.1, 0.13, 0.015), 0.08],
    [rod(s * 0.14, 0.9, 0.2, s * 0.145, 0.1, 0.34, 0.115, 0.072), 0.08], [egg(s * 0.145, 0.055, 0.41, 0.085, 0.065, 0.125), 0.05],
    [egg(s * 0.27, 0.34, -0.12, 0.17, 0.32, 0.33), 0.08], [egg(s * 0.32, 0.06, 0.16, 0.095, 0.07, 0.2), 0.06]);
  [[-0.05, 0.22, -0.62, 0.15], [0.34, 0.24, -0.66, 0.22], [0.66, 0.27, -0.36, 0.26], [0.76, 0.27, 0.04, 0.25], [0.66, 0.22, 0.38, 0.18], [0.42, 0.14, 0.62, 0.03]].reduce((a, b) => { parts.push([rod(a[0], a[1], a[2], b[0], b[1], b[2], a[3], b[3]), 0.07]); return b; });
  const inner = [-1, 1].map((s) => rod(s * 0.205, 1.62, 0.27, s * 0.285, 1.92, 0.15, 0.075, 0.01)), eyes = [-1, 1].map((s) => rod(s * 0.1, 1.44, 0.47, s * 0.215, 1.5, 0.385, 0.02, 0.014));
  const f = (x, y, z) => { let d = 9; for (const [p, k] of parts) d = melt(d, p(x, y, z), k); for (const e of inner) d = max(d, -e(x, y, z)); for (const e of eyes) d = max(d, -e(x, y, z)); return max(d + 0.006 * Math.sin(x * 21) * Math.sin(y * 17 + z * 9), -y); };
  return sculpt(f, [-0.6, 0, -0.94], [1.06, 2.1, 0.86], n);
}

// A water lily: rings of pointed, cupped petals around a small golden heart.
export function lotus() {
  const P = [], N = [], T = [], I = [];
  for (const [count, len, wide, open, turn] of [[9, 0.5, 0.17, 0.42, 0], [8, 0.44, 0.15, 0.85, 0.35], [6, 0.34, 0.12, 1.2, 0.1]]) for (let k = 0; k < count; k++) {
    const a = (k / count) * Math.PI * 2 + turn, o = P.length / 3, ca = Math.cos(a), sa = Math.sin(a);
    for (let i = 0; i <= 6; i++) for (let j = -2; j <= 2; j++) { const t = i / 6, w = Math.sin(Math.PI * (0.1 + 0.9 * t) ** 0.8) * wide * (1 - t * 0.15), q = j / 2, lift = open * (1 + t * 0.45), r = 0.04 + Math.cos(lift * 0.75) * len * t, y = 0.03 + Math.sin(lift * 0.85) * len * t + q * q * w * 0.55, s = q * w; P.push(ca * r - sa * s, y, sa * r + ca * s); const ny = Math.cos(lift), nr = -Math.sin(lift); N.push(ca * nr + sa * q * 0.5, ny, sa * nr - ca * q * 0.5); T.push(t, q); }
    for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { const b = o + i * 5 + j; I.push(b, b + 5, b + 1, b + 1, b + 5, b + 6); }
  }
  const o = P.length / 3; for (let k = 0; k <= 10; k++) for (let i = 0; i < 2; i++) { const a = (k / 10) * Math.PI * 2; P.push(Math.cos(a) * 0.07 * (1 - i), 0.05 + i * 0.09, Math.sin(a) * 0.07 * (1 - i)); N.push(Math.cos(a) * 0.5, 0.8, Math.sin(a) * 0.5); T.push(-1, 0); }
  for (let k = 0; k < 10; k++) I.push(o + k * 2, o + k * 2 + 1, o + k * 2 + 2);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setIndex(I); return g;
}
