// Each stone carries a small working model of its project.
// A drawing receives a context `c` and time `t` (seconds). Red = groove cut in the stone, green = living light.
// Stones are W x H pixels; keep drawings inside the frame drawn by `frame()`.

export const W = 320, H = 448;
const TAU = Math.PI * 2;

const rng = (s) => () => ((s = Math.imul(s ^ (s >>> 15), s | 1), s ^= s + Math.imul(s ^ (s >>> 7), s | 61), ((s ^ (s >>> 14)) >>> 0) / 4294967296));
const cut = (a = 1) => `rgba(255,0,0,${a})`;
const lit = (a = 1) => `rgba(0,255,0,${Math.max(0, Math.min(1, a))})`;
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const ease = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };

function line(c, pts, style, w) {
  c.strokeStyle = style; c.lineWidth = w; c.beginPath();
  pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])));
  c.stroke();
}
function dot(c, x, y, r, style) { c.fillStyle = style; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
function ring(c, x, y, r, style, w) { c.strokeStyle = style; c.lineWidth = w; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); }

// An invented alphabet: every letter becomes a few strokes on a small grid, always the same ones.
const NODES = [[0, 0], [1, 0], [0, 1], [1, 1], [0, 2], [1, 2]];
function rune(c, ch, x, y, s) {
  const r = rng(ch.charCodeAt(0) * 7919 + 13);
  for (let i = 0; i < 5; i++) r();
  c.beginPath();
  c.moveTo(x + s * 0.5, y); c.lineTo(x + s * 0.5, y + s * 2);
  for (let k = 0; k < 3; k++) {
    const a = NODES[(r() * 6) | 0], b = NODES[(r() * 6) | 0];
    c.moveTo(x + a[0] * s, y + a[1] * s); c.lineTo(x + b[0] * s, y + b[1] * s);
  }
  c.stroke();
}
function inscription(c, text, y, s) {
  const letters = text.toUpperCase().replace(/[^A-Z ]/g, '').slice(0, 15);
  const step = s * 1.85, x0 = W / 2 - (letters.length * step) / 2 + s * 0.4;
  [...letters].forEach((ch, i) => ch !== ' ' && rune(c, ch, x0 + i * step, y, s));
}
function frame(c, name) {
  c.lineJoin = c.lineCap = 'round';
  c.strokeStyle = cut(0.9); c.lineWidth = 3;
  inscription(c, name, 28, 8.5);
  line(c, [[34, 66], [W - 34, 66]], cut(0.8), 3);
  line(c, [[34, H - 34], [W - 34, H - 34]], cut(0.8), 3);
  c.strokeStyle = lit(0.45); c.lineWidth = 1.6;
  inscription(c, name, 28, 8.5);
}

const curve = (fn, n = 60) => Array.from({ length: n + 1 }, (_, i) => fn(i / n));
const along = (pts, f) => { const x = clamp01(f) * (pts.length - 1), i = Math.min(pts.length - 2, x | 0), k = x - i; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k]; };
function comet(c, pts, f, len, w) {
  for (let i = 0; i < 9; i++) {
    const a = f - (len * i) / 9, b = f - (len * (i + 1)) / 9;
    if (a > 0 && b < 1) line(c, [along(pts, a), along(pts, b)], lit(0.95 * (1 - i / 9)), w);
  }
}

const makers = {
  // Six wires, every pair crossing once: a primitive sorting network (odd-even transposition).
  onethird() {
    const n = 6, rows = 6, x0 = 60, dx = 40, y0 = 96, dy = 46;
    const at = [...Array(n).keys()], tracks = at.map((i) => [[x0 + i * dx, y0 - 14]]);
    for (let r = 0; r < rows; r++) {
      const start = r % 2;
      for (let i = start; i + 1 < n; i += 2) [at[i], at[i + 1]] = [at[i + 1], at[i]];
      at.forEach((w, pos) => {
        const last = tracks[w][tracks[w].length - 1], x = x0 + pos * dx, y = y0 + (r + 1) * dy;
        for (let k = 1; k <= 8; k++) tracks[w].push([last[0] + (x - last[0]) * ease(k / 8), last[1] + (y - last[1]) * (k / 8)]);
      });
    }
    return (c, t) => {
      tracks.forEach((p) => line(c, p, cut(0.9), 5));
      tracks.forEach((p, i) => { line(c, p, lit(0.22), 2); comet(c, p, ((t * 0.16 + i * 0.045) % 1.35), 0.3, 4.5); });
    };
  },
  // A slow smeared response on top, the sharp events recovered below.
  smell() {
    const ev = [0.12, 0.34, 0.47, 0.78];
    const L = 46, R = W - 46;
    return (c, t) => {
      const s = (t * 0.05) % 1, up = [], dn = [];
      for (let i = 0; i <= 120; i++) {
        const f = i / 120; let a = 0, b = 0;
        for (const e of ev) for (const o of [-1, 0, 1]) { const d = f + s - e + o + 0.0; if (d > 0) a += Math.exp(-d * 6) * (1 - Math.exp(-d * 30)); b += Math.exp(-(d * d) / 0.00016); }
        up.push([L + f * (R - L), 205 - a * 88]); dn.push([L + f * (R - L), 372 - b * 98]);
      }
      line(c, [[L, 212], [R, 212]], cut(0.7), 3); line(c, [[L, 379], [R, 379]], cut(0.7), 3);
      line(c, up, cut(0.9), 6); line(c, dn, cut(0.9), 6);
      line(c, up, lit(0.4), 4); line(c, dn, lit(1), 3);
      for (let k = 0; k < 5; k++) dot(c, W / 2 + (k - 2) * 20, 240 + Math.sin(t * 2 + k) * 4, 2.4, lit(0.6));
    };
  },
  // Electrodes on a head; one starts, the others answer.
  neurotrace() {
    const cx = W / 2, cy = 236, E = [];
    [[0, 0, 1], [0.38, 0, 4], [0.76, Math.PI / 10, 10]].forEach(([r, o, n]) => { for (let i = 0; i < n; i++) E.push([cx + Math.cos(o + (i / n) * TAU) * r * 118, cy + Math.sin(o + (i / n) * TAU) * r * 118]); });
    return (c, t) => {
      ring(c, cx, cy, 118, cut(0.9), 5); line(c, [[cx - 14, cy - 117], [cx, cy - 138], [cx + 14, cy - 117]], cut(0.9), 5);
      const round = Math.floor(t / 4), p = (t / 4) % 1, r = rng(round * 97 + 5); r(); r();
      const seed = (r() * E.length) | 0;
      E.forEach((e, i) => {
        if (i === seed || r() < 0.35) return;
        const s = E[seed], m = [(s[0] + e[0]) / 2 + (e[1] - s[1]) * 0.2, (s[1] + e[1]) / 2 - (e[0] - s[0]) * 0.2];
        const q = curve((f) => [(1 - f) ** 2 * s[0] + 2 * f * (1 - f) * m[0] + f * f * e[0], (1 - f) ** 2 * s[1] + 2 * f * (1 - f) * m[1] + f * f * e[1]], 18);
        const a = ease(p * 2.4 - r() * 0.7) * (1 - ease((p - 0.8) * 5));
        if (a > 0) line(c, q.slice(0, 2 + ((a * 17) | 0)), lit(a * 0.75), 2.4);
      });
      E.forEach((e, i) => { ring(c, e[0], e[1], 8, cut(0.95), 4); dot(c, e[0], e[1], i === seed ? 7 : 4, lit(i === seed ? 0.6 + 0.4 * Math.sin(t * 6) : 0.4)); });
    };
  },
  // A gene network with pulses.
  tbi() {
    const r = rng(41), N = [];
    while (N.length < 34) { const p = [48 + r() * (W - 96), 92 + r() * (H - 160)]; if (N.every((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) > 32)) N.push(p); if (r() < 0.0005) break; }
    const L = []; N.forEach((a, i) => N.forEach((b, j) => { if (j > i && Math.hypot(a[0] - b[0], a[1] - b[1]) < 62) L.push([i, j]); }));
    return (c, t) => {
      L.forEach(([i, j], k) => { line(c, [N[i], N[j]], cut(0.65), 3); comet(c, [N[i], N[j]], (t * 0.4 + k * 0.37) % 2.4, 0.6, 2.4); });
      N.forEach((p, i) => { ring(c, p[0], p[1], 6 + (i % 4) * 2, cut(0.95), 4); dot(c, p[0], p[1], 3 + (i % 4), lit(0.35 + 0.65 * Math.max(0, Math.sin(t * 1.3 + p[1] * 0.03)) ** 3)); });
    };
  },
  // A scan is "restored" line by line, and the small lesions disappear with the noise.
  trust() {
    const r = rng(9), cx = W / 2, cy = 236, les = [[-40, -52], [34, -30], [-22, 40], [46, 48], [6, -84], [-58, 10]], G = [];
    for (let i = 0; i < 260; i++) { const a = r() * TAU, d = Math.sqrt(r()); G.push([Math.cos(a) * d * 92, Math.sin(a) * d * 126, r()]); }
    const oval = (k) => curve((f) => [cx + Math.cos(f * TAU) * 98 * k, cy + Math.sin(f * TAU) * 134 * k]);
    return (c, t) => {
      line(c, oval(1), cut(0.95), 6); line(c, oval(0.88), cut(0.6), 3); line(c, oval(1), lit(0.4), 2);
      const p = (t * 0.13) % 1.3, y = cy - 134 + ease(p) * 268;
      G.forEach(([x, gy, s]) => cy + gy > y && dot(c, cx + x, cy + gy, 1.4 + s, lit(0.2 + 0.35 * s)));
      les.forEach(([x, ly], i) => { ring(c, cx + x, cy + ly, 8, cut(0.8), 3); const gone = cy + ly < y && i !== 3; dot(c, cx + x, cy + ly, gone ? 3 : 7, lit(gone ? 0.08 : 1)); });
      if (p < 1) line(c, [[cx - 118, y], [cx + 118, y]], lit(0.9), 2.5);
    };
  },
  // Retina: vessels grow from the disc while the iris of the camera shifts.
  oculoguard() {
    const cx = W / 2, cy = 236, V = [], r = rng(77);
    const grow = (x, y, a, len, w) => { const p = [[x, y]]; for (let i = 0; i < len; i++) { a += (r() - 0.5) * 0.32; x += Math.cos(a) * 6; y += Math.sin(a) * 6; if (Math.hypot(x - cx, y - cy) > 110) break; p.push([x, y]); if (w > 1.5 && r() < 0.13) grow(x, y, a + (r() < 0.5 ? 0.7 : -0.7), len * 0.55, w * 0.6); } if (p.length > 2) V.push([p, w]); };
    [-1.1, -0.55, 0.5, 1.05, 2.6, 3.6].forEach((a) => grow(cx - 44, cy, a, 30, 4.5));
    return (c, t) => {
      ring(c, cx, cy, 122, cut(0.95), 6); V.forEach(([p, w]) => line(c, p, cut(0.85), w + 2));
      const s = 0.5 + 0.5 * Math.sin(t * 0.5), R = 62 + s * 58, ox = cx + Math.cos(t * 0.35) * 26 * (1 - s), oy = cy + Math.sin(t * 0.5) * 26 * (1 - s);
      c.save(); c.beginPath(); c.arc(ox, oy, R, 0, TAU); c.clip();
      V.forEach(([p, w], i) => { line(c, p, lit(0.5), w * 0.7); comet(c, p, (t * 0.35 + i * 0.13) % 1.6, 0.4, w); });
      ring(c, cx - 44, cy, 15, lit(0.9), 4); c.restore();
      ring(c, ox, oy, R, lit(0.5), 2);
    };
  },
  // A query wanders; its nearest neighbours light up.
  simirad() {
    const r = rng(23), P = []; let guard = 0;
    while (P.length < 46 && guard++ < 4000) { const p = [46 + r() * (W - 92), 90 + r() * (H - 150)]; if (P.every((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) > 24)) P.push(p); }
    return (c, t) => {
      const q = [W / 2 + Math.sin(t * 0.33) * 84, 236 + Math.sin(t * 0.47 + 1) * 112];
      const near = P.map((p, i) => [Math.hypot(p[0] - q[0], p[1] - q[1]), i]).sort((a, b) => a[0] - b[0]).slice(0, 6);
      P.forEach((p) => ring(c, p[0], p[1], 6, cut(0.9), 3.5)); P.forEach((p) => dot(c, p[0], p[1], 2, lit(0.3)));
      near.forEach(([d, i], k) => { const a = clamp01(1.25 - d / 92); line(c, [q, P[i]], lit(a * 0.8), 2.2); dot(c, P[i][0], P[i][1], 6 - k * 0.4, lit(a)); });
      ring(c, q[0], q[1], 13 + Math.sin(t * 3), lit(1), 3); dot(c, q[0], q[1], 4, lit(1));
    };
  },
  // Cells: outline on one side of the sweep, stained membrane on the other.
  her2() {
    const r = rng(55), C = []; let guard = 0;
    while (C.length < 44 && guard++ < 5000) { const p = [44 + r() * (W - 88), 88 + r() * (H - 146), 15 + r() * 6, r()]; if (C.every((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) > 32)) C.push(p); }
    return (c, t) => {
      const x = W / 2 + Math.sin(t * 0.4) * 150;
      C.forEach(([px, py, R, s]) => {
        const b = curve((f) => { const a = f * TAU, k = R + Math.sin(a * 3 + s * 9) * 2; return [px + Math.cos(a) * k, py + Math.sin(a) * k]; }, 20);
        line(c, b, cut(0.85), 3.5); dot(c, px, py, 4, cut(0.8));
        const on = ease((x - px) / 50 + 0.5); line(c, b, lit(0.12 + on * (0.35 + s * 0.6)), 1.5 + on * 3 * s); dot(c, px, py, 2.5, lit(0.7 - on * 0.5));
      });
      line(c, [[x, 78], [x, H - 46]], lit(0.55), 2);
    };
  },
  // Two basins and a ridge. A few cells are pushed across.
  resist() {
    const A = [108, 322], B = [212, 154], F = [];
    for (let i = 0; i < 22; i++) { const s = i < 11 ? A : B, a = (i / 11) * TAU; F.push(curve((f) => { const k = (1 - f) * 60 + 9, w = a + (1 - f) * 1.3; return [s[0] + Math.cos(w) * k, s[1] + Math.sin(w) * k * 0.95]; }, 22)); }
    const cross = curve((f) => [A[0] + (B[0] - A[0]) * ease(f) + Math.sin(f * Math.PI) * 46, A[1] + (B[1] - A[1]) * f]);
    return (c, t) => {
      F.forEach((p) => line(c, p, cut(0.75), 3)); line(c, [[44, 158], [W - 44, 324]], cut(0.95), 6);
      F.forEach((p, i) => comet(c, p, (t * 0.35 + i * 0.21) % 1.5, 0.35, 2.4));
      comet(c, cross, (t * 0.22) % 1.4, 0.4, 6); dot(c, ...along(cross, (t * 0.22) % 1.4), 7, lit(1));
      ring(c, A[0], A[1], 10, lit(0.5), 3); ring(c, B[0], B[1], 10, lit(1), 3);
    };
  },
  // The real Gray-Scott reaction-diffusion equations, growing on the stone.
  morphogen() {
    const w = 88, h = 114; let u = new Float32Array(w * h).fill(1), v = new Float32Array(w * h), u2 = u.slice(), v2 = v.slice(); const r = rng(3);
    const seed = () => { u.fill(1); v.fill(0); for (let k = 0; k < 9; k++) { const x = 6 + r() * (w - 12) | 0, y = 6 + r() * (h - 12) | 0; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { v[(y + j) * w + x + i] = 0.5; u[(y + j) * w + x + i] = 0.4; } } };
    seed(); const step = () => {
      for (let y = 0; y < h; y++) { const n = ((y + h - 1) % h) * w, m = y * w, s = ((y + 1) % h) * w;
        for (let x = 0; x < w; x++) { const l = (x + w - 1) % w, q = (x + 1) % w, i = m + x, U = u[i], V = v[i];
          const lu = 0.2 * (u[n + x] + u[s + x] + u[m + l] + u[m + q]) + 0.05 * (u[n + l] + u[n + q] + u[s + l] + u[s + q]) - U;
          const lv = 0.2 * (v[n + x] + v[s + x] + v[m + l] + v[m + q]) + 0.05 * (v[n + l] + v[n + q] + v[s + l] + v[s + q]) - V, x2 = U * V * V;
          u2[i] = U + 0.5 * lu - x2 + 0.037 * (1 - U); v2[i] = V + 0.25 * lv + x2 - 0.0975 * V; } }
      [u, u2] = [u2, u]; [v, v2] = [v2, v]; };
    for (let i = 0; i < 900; i++) step();
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d'), im = g.createImageData(w, h); let n = 0;
    return (c) => {
      for (let i = 0; i < 7; i++) step();
      if (++n > 1500) { n = 0; seed(); }
      for (let i = 0; i < w * h; i++) { const k = clamp01((v[i] - 0.12) * 6); im.data[i * 4] = 255 * clamp01((v[i] - 0.06) * 6); im.data[i * 4 + 1] = 255 * k; im.data[i * 4 + 3] = 255; }
      g.putImageData(im, 0, 0); c.imageSmoothingEnabled = true; c.drawImage(cv, 38, 76, W - 76, H - 120);
    };
  },
  // A layered network loses links, then finds another way through.
  reroute() {
    const cols = [5, 7, 7, 4], P = cols.map((n, k) => Array.from({ length: n }, (_, i) => [66 + (i + 0.5) * ((W - 132) / n) + 0, 104 + k * 88]));
    return (c, t) => {
      const round = Math.floor(t / 6), p = (t / 6) % 1, r = rng(round * 31 + 7); r(); r();
      for (let k = 0; k < 3; k++) P[k].forEach((a) => P[k + 1].forEach((b) => { if (Math.abs(a[0] - b[0]) < 74) { const dead = r() < 0.32; line(c, [a, b], cut(dead && p > 0.25 ? 0.25 : 0.7), 2.6); if (!(dead && p > 0.25)) line(c, [a, b], lit(0.1), 1.4); else if (p < 0.4) line(c, [a, b], lit(0.9 * (1 - (p - 0.25) / 0.15)), 3); } }));
      let i = (r() * 5) | 0; const old = [P[0][i]], neu = [P[0][i]];
      for (let k = 1; k < 4; k++) { const j = Math.min(cols[k] - 1, Math.max(0, i + ((r() * 3) | 0) - 1)); old.push(P[k][j]); neu.push(k === 3 ? P[k][Math.min(3, j)] : P[k][Math.min(cols[k] - 1, j + (k === 1 ? 1 : 2))]); i = j; }
      if (p < 0.25) comet(c, old, p * 5, 0.5, 5); else if (p > 0.42) { line(c, neu, lit(ease((p - 0.42) * 6) * 0.45), 4); comet(c, neu, ((p - 0.42) * 5) % 1.4, 0.5, 5.5); }
      P.flat().forEach((q) => { ring(c, q[0], q[1], 7, cut(0.95), 4); dot(c, q[0], q[1], 3.5, lit(0.5)); });
    };
  },
  // A runner that has learned when to jump, with its ghosts that did not.
  neurodash() {
    const spikes = [0.18, 0.46, 0.52, 0.85], g = 300, L = 40, R = W - 40, SP = 300;
    const hop = (d) => (d > -46 && d < 46 ? 58 * (1 - (d / 46) ** 2) : 0);
    return (c, t) => {
      const off = (t * 92) % SP; line(c, [[L, g], [R, g]], cut(0.95), 6); line(c, [[L, g], [R, g]], lit(0.5), 2);
      c.save(); c.beginPath(); c.rect(L, 76, R - L, 300); c.clip(); let y = 0; const px = 112;
      for (let k = -1; k < 3; k++) spikes.forEach((s) => { const x = L + s * SP + k * SP - off; const tri = [[x - 13, g - 2], [x, g - 30], [x + 13, g - 2]]; line(c, tri, cut(0.9), 5); line(c, tri, lit(0.8), 2.5); y = Math.max(y, hop(x - px)); });
      for (let i = 6; i > 0; i--) { const tt = off - i * 9; let yy = 0; for (let k = -2; k < 3; k++) spikes.forEach((s) => { yy = Math.max(yy, hop(L + s * SP + k * SP - tt - px)); }); c.fillStyle = lit(0.32 - i * 0.045); c.fillRect(px - 12 - i * 9, g - 28 - yy, 24, 24); }
      c.translate(px, g - 16 - y); c.rotate(((y > 0 ? off * 0.034 : 0) % TAU)); c.fillStyle = lit(1); c.fillRect(-12, -12, 24, 24); c.restore();
      const gens = 24; for (let i = 0; i < gens; i++) { const hgt = 6 + 66 * ease(i / gens) * (0.8 + 0.2 * Math.sin(i * 2.1)); line(c, [[52 + i * 9.4, 166], [52 + i * 9.4, 166 - hgt]], cut(0.8), 4); line(c, [[52 + i * 9.4, 166], [52 + i * 9.4, 166 - hgt * clamp01(((t * 0.35) % 1.6) * gens - i)]], lit(0.75), 2.5); }
      line(c, [[L, 374], [R, 374]], cut(0.5), 3);
    };
  },
  // Breadth-first search flooding a grid, then the best path.
  crossy() {
    const n = 11, m = 15, s = 21, ox = W / 2 - (n * s) / 2, oy = 82;
    return (c, t) => {
      const round = Math.floor(t / 7), p = (t / 7) % 1, r = rng(round * 101 + 11); r(); r();
      const wall = Array.from({ length: n * m }, () => r() < 0.27), D = new Array(n * m).fill(-1), from = [], st = (m - 1) * n + (n >> 1); wall[st] = false; D[st] = 0; const q = [st]; let best = st;
      for (let k = 0; k < q.length; k++) { const i = q[k], x = i % n, y = (i / n) | 0; if (y < ((best / n) | 0)) best = i; for (const [a, b] of [[0, -1], [1, 0], [-1, 0], [0, 1]]) { const X = x + a, Y = y + b, j = Y * n + X; if (X >= 0 && Y >= 0 && X < n && Y < m && !wall[j] && D[j] < 0) { D[j] = D[i] + 1; from[j] = i; q.push(j); } } }
      const f = p * 46, C = (i) => [ox + ((i % n) + 0.5) * s, oy + (((i / n) | 0) + 0.5) * s];
      wall.forEach((w, i) => { const [x, y] = C(i); if (w) { c.fillStyle = cut(0.8); c.fillRect(x - 7, y - 7, 14, 14); } });
      q.forEach((i) => { if (D[i] <= f && from[i] !== undefined) line(c, [C(from[i]), C(i)], lit(0.22 + 0.6 * clamp01(1 - (f - D[i]) / 7)), 2.4); });
      if (f > 24) { const P = []; for (let i = best; i !== undefined; i = from[i]) P.unshift(C(i)); const k = Math.max(2, ease((f - 24) / 12) * P.length | 0); line(c, P.slice(0, k), lit(1), 5); }
      dot(c, ...C(st), 6, lit(1));
    };
  },
  // A cell with its nucleus and drifting organelles.
  cellula() {
    const r = rng(17), cx = W / 2, cy = 236, O = Array.from({ length: 17 }, () => [r() * TAU, 0.5 + r() * 0.36, r(), r() * TAU]);
    return (c, t) => {
      const mem = (k, a) => curve((f) => { const w = f * TAU, R = k * (1 + 0.035 * Math.sin(w * 3 + t * 0.7) + 0.025 * Math.sin(w * 5 - t * 0.9)); return [cx + Math.cos(w) * R * 108, cy + Math.sin(w) * R * 134]; }, 70);
      line(c, mem(1), cut(0.95), 7); line(c, mem(1), lit(0.75), 3); line(c, mem(0.93), lit(0.25), 1.6);
      ring(c, cx, cy, 40, cut(0.95), 6); ring(c, cx, cy, 40, lit(0.8), 2.5);
      const helix = (s) => curve((f) => [cx - 26 + f * 52, cy + Math.sin(f * 9 + t * 1.6 + s) * 11], 26); line(c, helix(0), lit(0.95), 2.6); line(c, helix(Math.PI), lit(0.5), 2.6);
      O.forEach(([a, d, s, b], i) => { const w = a + t * 0.05 * (i % 2 ? 1 : -1), x = cx + Math.cos(w) * d * 106, y = cy + Math.sin(w) * d * 130, q = b + t * 0.2;
        if (s < 0.55) { const e = curve((f) => { const z = f * TAU, X = Math.cos(z) * 13, Y = Math.sin(z) * 6; return [x + X * Math.cos(q) - Y * Math.sin(q), y + X * Math.sin(q) + Y * Math.cos(q)]; }, 18); line(c, e, cut(0.9), 4); line(c, e, lit(0.75), 2); } else { ring(c, x, y, 5, cut(0.9), 3); dot(c, x, y, 3, lit(0.8)); } });
    };
  },
  // One timeline, five events, and the branch that leaves it.
  chronos() {
    const x0 = W / 2 - 52, Y = (i) => 350 - i * 58, main = curve((f) => [x0, 382 - f * 300]);
    return (c, t) => {
      const k = Math.floor(t / 5) % 4, p = (t / 5) % 1, y = Y(k), br = curve((f) => [x0 + ease(f * 1.4) * 104, y - f * (y - 86)]), sy = y - (y - 86) * 0.55, sub = curve((f) => [x0 + ease(0.77) * 104 - ease(f * 1.3) * 44, sy - f * (sy - 86)]);
      line(c, main, cut(0.95), 7); for (let j = 0; j < 4; j++) { const q = curve((f) => [x0 + ease(f * 1.4) * 104, Y(j) - f * (Y(j) - 86)]); line(c, q, cut(0.45), 3); }
      line(c, main, lit(0.35), 2.5); comet(c, main, (t * 0.25) % 1.5, 0.4, 4);
      const n = (ease(p * 1.7) * 60) | 0; if (n > 1) line(c, br.slice(0, n), lit(0.95 * (1 - ease((p - 0.85) * 7))), 4.5);
      if (p > 0.4) line(c, sub.slice(0, Math.max(2, (ease((p - 0.4) * 2.6) * 60) | 0)), lit(0.6 * (1 - ease((p - 0.85) * 7))), 3);
      for (let j = 0; j < 5; j++) { ring(c, x0, Y(j), 11, cut(0.95), 5); dot(c, x0, Y(j), j === k ? 8 + Math.sin(t * 5) : 5, lit(j === k ? 1 : 0.5)); }
    };
  },
  // Nested layers that never line up the same way twice.
  robustify() {
    const cx = W / 2, cy = 236;
    return (c, t) => {
      const round = Math.floor(t / 3.2), p = ease(((t / 3.2) % 1) * 2.2);
      for (let i = 0; i < 5; i++) { const an = (n) => { const r = rng((n + 3) * 71 + i * 17); r(); r(); return r() * 1.57; }; const a = an(round - 1) + (an(round) - an(round - 1)) * p, R = 128 - i * 24;
        const sq = [0, 1, 2, 3, 4].map((k) => [cx + Math.cos(a + (k * Math.PI) / 2) * R, cy + Math.sin(a + (k * Math.PI) / 2) * R]); line(c, sq, cut(0.9), 5); line(c, sq, lit(i % 2 ? 0.4 : 0.85), 2.5); }
      c.save(); c.translate(cx, cy); c.rotate(Math.PI / 4); c.fillStyle = lit(0.7 + 0.3 * Math.sin(t * 3)); c.fillRect(-9, -9, 18, 18); c.restore();
    };
  },
};

export function makeCarving(id, name) {
  const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
  const c = canvas.getContext('2d', { willReadFrequently: true }); let model = null;
  return { canvas, draw(t) { model = model || makers[id](); c.globalCompositeOperation = 'source-over'; c.fillStyle = '#000'; c.fillRect(0, 0, W, H); c.globalCompositeOperation = 'lighter'; if (name) frame(c, name); model(c, t); } };
}

// ---------- the four large stones ----------
const textLine = (c, seed, x, y, n, s, on, col = lit) => { const r = rng(seed); for (let i = 0; i < n; i++) { const ch = String.fromCharCode(65 + ((r() * 26) | 0)); if (r() < 0.16) continue; c.strokeStyle = cut(0.9); c.lineWidth = s * 0.34; rune(c, ch, x + i * s * 1.8, y, s); const a = clamp01(on - i); if (a > 0) { c.strokeStyle = col(0.28 + a * 0.5 * Math.max(0.35, 1 - (on - i) / 26)); c.lineWidth = s * 0.2; rune(c, ch, x + i * s * 1.8, y, s); } } };
const FEATURED = ['oculoguard', 'neurotrace', 'trust', 'reroute'];
const landmarks = {
  // A walker crossing the hills, leaving steps behind.
  about: [512, 340, (c, t) => {
    for (let k = 0; k < 4; k++) { const p = curve((f) => [14 + f * 484, 286 - k * 52 - Math.sin(f * 3.1 + k * 0.22) * 34 + Math.sin(f * 9 + k * 0.7) * 5], 70); line(c, p, cut(0.85), 6); line(c, p, lit(0.2 + 0.07 * k), 2.2); }
    ring(c, 406, 62, 27, cut(0.95), 6); ring(c, 406, 62, 27, lit(0.95), 3.5); dot(c, 406, 62, 13, lit(0.8));
    const f0 = (t * 0.045) % 1.15, at = (f) => [14 + f * 484, 286 - Math.sin(f * 3.1) * 34 + Math.sin(f * 9) * 5];
    for (let i = 0; i < 16; i++) { const f = f0 - i * 0.032; if (f < 0.02 || f > 0.97) continue; const [x, y] = at(f); c.fillStyle = lit(1 - i / 17); c.beginPath(); c.ellipse(x, y + (i % 2 ? 11 : 1), 7.5, 4, -0.2, 0, TAU); c.fill(); }
    if (f0 < 0.97 && f0 > 0.01) { const [x, y] = at(f0); dot(c, x + 7, y - 46, 8, lit(1)); line(c, [[x + 7, y - 38], [x + 5, y - 14], [x + 12, y - 2]], lit(1), 6); line(c, [[x + 5, y - 14], [x - 2, y - 2]], lit(1), 6); line(c, [[x + 6, y - 30], [x + 19, y - 24], [x + 21, y - 2]], lit(0.9), 3.6); }
  }],
  // All sixteen projects, each still moving. One is redrawn at a time.
  projects: [512, 512, null],
  // Left page: lines being written. Right page: the crossing wires of the One-Third Theorem, and notes.
  written: [640, 448, (c, t) => {
    const on = (t * 9) % 150; for (let k = 0; k < 7; k++) textLine(c, 100 + k * 7, 34, 42 + k * 54, k === 0 ? 9 : k === 6 ? 8 : 14, 10.5, on - k * 14);
    c.save(); c.translate(334, 14); c.scale(0.9, 0.72); wires(c, t); c.restore(); for (let k = 0; k < 2; k++) textLine(c, 300 + k * 11, 358, 334 + k * 50, k ? 9 : 14, 10.5, on - 98 - k * 14);
  }],
  // Sixteen notches around a ring, one for each course.
  proven: [512, 512, (c, t) => {
    ring(c, 256, 256, 236, cut(0.9), 6); ring(c, 256, 256, 104, cut(0.9), 6); ring(c, 256, 256, 104, lit(0.6), 2.5);
    const go = (t * 1.8) % 23; for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU - Math.PI / 2, on = clamp01(go - i) * (go > 21.5 ? 1 - (go - 21.5) / 1.5 : 1), P = (r, d = 0) => [256 + Math.cos(a + d) * r, 256 + Math.sin(a + d) * r]; line(c, [P(212), P(136)], cut(0.95), 15); line(c, [P(210), P(138)], lit(0.16 + on * 0.84), 8.5); dot(c, ...P(174, Math.PI / 16), 6, cut(0.9)); dot(c, ...P(174, Math.PI / 16), 3.4, lit(0.25 + on * 0.5)); }
    const s = (t * 0.5) % TAU; c.strokeStyle = lit(0.8); c.lineWidth = 3.4; c.beginPath(); c.arc(256, 256, 236, s, s + 0.9); c.stroke(); ring(c, 256, 256, 236, lit(0.25), 2.4);
  }],
};
// The gate: a leaf crest for the keystone, and climbing vines for the pillars. Drawn for this forest.
const spiralLeaf = (c, x, y, s, flip, on) => { const p = curve((f) => { const a = f * 5.2, r = s * (1 - f * 0.86); return [x + flip * Math.sin(a) * r, y - Math.cos(a) * r + s]; }, 40); line(c, p, cut(0.9), s * 0.2); line(c, p, lit(on), s * 0.085); };
landmarks.crest = [256, 256, (c, t) => { // a seed between two unfurling ferns, under a small moon
  const on = 0.66 + 0.3 * Math.sin(t * 1.3), stroke = (p, w, a) => { line(c, p, cut(0.95), w * 2.1); line(c, p, lit(a), w); };
  ring(c, 128, 128, 116, cut(0.95), 9); ring(c, 128, 128, 116, lit(on * 0.8), 3.5); ring(c, 128, 128, 104, lit(on * 0.35), 1.8);
  for (const s of [-1, 1]) { stroke(curve((f) => { const a = -0.5 + f * 7.6, r = 40 * (1 - f * 0.9); return [128 + s * (50 + Math.cos(a) * r * 0.92), 116 + Math.sin(a) * r - 6]; }, 60), 5.5, on); stroke(curve((f) => [128 + s * (4 + 82 * Math.sin(f * 1.5)), 212 - 116 * f + 10 * Math.sin(f * 3.1)], 24), 6, on); stroke(curve((f) => [128 + s * (30 + 34 * f), 184 - 6 * Math.sin(f * 3.1) + f * 8], 12), 4, on * 0.8); }
  const seed = curve((f) => { const a = f * TAU; return [128 + Math.sin(a) * 19 * (1 - 0.25 * Math.cos(a)), 134 - Math.cos(a) * 36]; }, 40); c.fillStyle = lit(on * 0.35); c.beginPath(); seed.forEach((q, k) => c[k ? 'lineTo' : 'moveTo'](...q)); c.fill(); stroke(seed, 4.5, on); dot(c, 128, 142, 8, lit(1));
  stroke(curve((f) => { const a = Math.PI * (0.12 + 0.76 * f); return [128 + Math.cos(a) * 24, 40 + Math.sin(a) * 22]; }, 20), 5, on);
}];
landmarks.vine = [128, 512, (c, t) => { const w = (f) => [64 + Math.sin(f * 11) * 19, 500 - f * 488], p = curve(w, 90), run = (t * 0.16) % 1.4; line(c, p, cut(0.95), 14); line(c, p, lit(0.55), 6); for (let k = 0; k < 9; k++) { const f = 0.06 + k * 0.105, [x, y] = w(f), s = k % 2 ? 1 : -1; spiralLeaf(c, x + s * 14, y - 32, 19, s, 0.45 + 0.6 * Math.exp(-((f - run) ** 2) * 60)); } const q = w(Math.min(1, run)); if (run < 1) dot(c, q[0], q[1], 9, lit(1)); }];
const wires = (c, t) => { wires.model = wires.model || makers.onethird(); wires.model(c, t); };

export function makeLandmark(id, projects) {
  const [w, h, model] = landmarks[id], canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h; const c = canvas.getContext('2d', { willReadFrequently: true });
  if (model) return { canvas, draw(t) { c.globalCompositeOperation = 'source-over'; c.fillStyle = '#000'; c.fillRect(0, 0, w, h); c.globalCompositeOperation = 'lighter'; c.lineJoin = c.lineCap = 'round'; model(c, t); } };
  const cells = projects.map((p) => makeCarving(p.id)); let next = 0, first = true;
  const cell = (i, t) => { const S = 128, x = (i % 4) * S, y = ((i / 4) | 0) * S, star = FEATURED.includes(projects[i].id); cells[i].draw(t + i); c.globalCompositeOperation = 'source-over'; c.fillStyle = '#000'; c.fillRect(x, y, S, S); c.imageSmoothingQuality = 'high'; c.drawImage(cells[i].canvas, 0, 74, 320, 330, x + 13, y + 11, 102, 105); c.globalCompositeOperation = 'lighter'; c.lineJoin = 'round'; c.strokeStyle = cut(0.75); c.lineWidth = 2.6; c.strokeRect(x + 6, y + 6, S - 12, S - 12); if (star) { c.strokeStyle = lit(0.75); c.lineWidth = 2.4; c.strokeRect(x + 6, y + 6, S - 12, S - 12); } };
  return { canvas, draw(t) { if (first) { first = false; cells.forEach((_, i) => cell(i, t)); } cell(next, t); next = (next + 1) % cells.length; } };
}

// A small picture of one carving, for lists: dark stone, groove, glow.
export function glyph(id, px = 132, t = 5.2, glow = [185, 245, 207]) {
  const k = makeCarving(id); for (let i = 0; i < 3; i++) k.draw(t); const o = document.createElement('canvas'); o.width = o.height = px; const c = o.getContext('2d', { willReadFrequently: true }); c.fillStyle = '#000'; c.fillRect(0, 0, px, px); c.imageSmoothingQuality = 'high'; c.drawImage(k.canvas, 0, 74, 320, 330, px * 0.06, px * 0.05, px * 0.88, px * 0.9);
  const im = c.getImageData(0, 0, px, px), d = im.data; for (let i = 0; i < d.length; i += 4) { const r = d[i] / 255, g = Math.min(1, (d[i + 1] / 255) * 1.25); for (let j = 0; j < 3; j++) d[i + j] = Math.min(255, [40, 62, 48][j] * (1 - r * 0.25) + glow[j] * Math.max(g, r * 0.3)); } c.putImageData(im, 0, 0); return o;
}
