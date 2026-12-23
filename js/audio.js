// The forest's sound, composed in the browser while you walk: slow chords that melt into each other, a few notes with
// long rests, wind that never loops audibly, far birds by day, crickets and an owl by night, water at the end.
// Everything stays in one scale (D major), so whatever overlaps still fits. No recordings.
const hz = (m) => 440 * 2 ** ((m - 69) / 12), rnd = (a, b) => a + Math.random() * (b - a), pick = (l) => l[(Math.random() * l.length) | 0];
const CHORDS = { // notes, and where each chord may lead
  D: [[50, 57, 64, 66], ['G', 'Bm', 'Em', 'A']], G: [[43, 55, 59, 66], ['D', 'Em', 'A', 'Bm']], Bm: [[47, 54, 61, 62], ['G', 'Em', 'D6']],
  Em: [[52, 59, 62, 66], ['A', 'G', 'Bm']], A: [[45, 57, 59, 64], ['D', 'Bm', 'G', 'D6']], D6: [[54, 57, 62, 64], ['G', 'Em', 'A']],
};
const SCALE = [62, 64, 66, 69, 71, 74, 76, 78, 81, 83];

export function compose(ctx, dest) { // builds the instruments; tick() writes the music a few seconds ahead
  const gain = (v, to) => { const g = ctx.createGain(); g.gain.value = v; g.connect(to); return g; };
  const filter = (type, f, q, to) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; };
  const limit = ctx.createDynamicsCompressor(); limit.threshold.value = -14; limit.ratio.value = 4; limit.attack.value = 0.02; limit.release.value = 0.6; limit.connect(dest);
  // a wide, soft hall between the trees
  const hall = ctx.createConvolver(), len = (ctx.sampleRate * 4.2) | 0, ir = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let s = 0; for (let i = 0; i < len; i++) { const k = i / len; s += (Math.random() * 2 - 1 - s) * (0.55 - 0.45 * k); d[i] = s * (1 - k) ** 2.6 * Math.min(1, i / 900); } }
  hall.buffer = ir; hall.connect(gain(0.9, limit));
  const dry = gain(1, limit), pads = gain(1, dry), padsWet = gain(0.55, hall); pads.connect(padsWet); const far = gain(1, hall), near = gain(0.35, limit);

  // Noise that can loop for ever: the end is folded over the beginning, and the loops have lengths that never line up.
  const noise = (sec, soft, shape) => { const r = 24000, n = (sec * r) | 0, o = r * 2, raw = new Float32Array(n + o); let b = 0; for (let i = 0; i < n + o; i++) { b += (Math.random() * 2 - 1 - b) * soft; raw[i] = b * (shape ? shape(i / r) : 1); } const buf = ctx.createBuffer(1, n, r), d = buf.getChannelData(0); for (let i = 0; i < n; i++) { const k = i < o ? i / o : 1; d[i] = raw[i] * Math.sqrt(k) + (i < o ? raw[n + i] * Math.sqrt(1 - k) : 0); } return buf; };
  const loop = (buf, pan, to) => { const s = ctx.createBufferSource(), p = ctx.createStereoPanner(); s.buffer = buf; s.loop = true; p.pan.value = pan; s.connect(p).connect(to); s.start(0, Math.random() * buf.duration); };
  const sway = (param, sec, depth) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = 1 / sec; g.gain.value = depth; o.connect(g).connect(param); o.start(); };
  const wind = gain(0.36, limit); { const a = noise(13.7, 0.06), b = noise(19.3, 0.06); [[a, -0.6, 380, 17, 29], [b, 0.6, 560, 23, 41]].forEach(([buf, pan, f, s1, s2]) => { const lp = filter('bandpass', f, 0.4, gain(0.62, wind)), v = gain(0.75, lp); sway(v.gain, s1, 0.28); sway(v.gain, s2, 0.2); sway(lp.frequency, s2 * 0.8, f * 0.3); loop(buf, pan, v); }); }
  const water = gain(0, limit); { const v = gain(0.8, filter('bandpass', 900, 0.5, water)); sway(v.gain, 19, 0.12); sway(v.gain, 31, 0.12); loop(noise(11.3, 0.35), 0.15, v); }
  const chirps = gain(0, limit); { const mk = (rate, off) => (t) => { const s = (t + off) % 1.9; return s < 1.25 ? Math.max(0, Math.sin(t * rate)) ** 2 * Math.sin((s / 1.25) * Math.PI) : 0; }; [[8.9, 78, 0, -0.7, 4100, 31], [12.1, 66, 0.8, 0.7, 4700, 43]].forEach(([sec, rate, off, pan, f, s]) => { const v = gain(0.55, chirps); sway(v.gain, s, 0.4); const b = filter('bandpass', f, 26, v); loop(noise(sec, 1, mk(rate, off)), pan, b); }); }

  function pad(name, t, hold, dark) { // each voice drifts in on its own and leaves slowly, under the next chord
    const low = CHORDS[name][0]; [...low, low[2] + 12, low[3] + 12].forEach((m, k) => { const top = [0.034, 0.04, 0.05, 0.05, 0.026, 0.02][k]; const a = t + rnd(0, 2.6), end = t + hold + rnd(0, 2), out = 6.5, v = ctx.createGain(), p = ctx.createStereoPanner(), f = ctx.createBiquadFilter(); p.pan.value = rnd(-0.6, 0.6); f.type = 'lowpass'; f.Q.value = 0.3; f.frequency.setValueAtTime(420, a); f.frequency.linearRampToValueAtTime((dark ? 950 : 1500) * rnd(0.8, 1.15), a + hold * 0.55); f.frequency.linearRampToValueAtTime(380, end + out);
      v.gain.setValueAtTime(0, a); v.gain.linearRampToValueAtTime(top, a + rnd(4, 5.5)); v.gain.setValueAtTime(top, Math.max(a + 5.6, end)); v.gain.linearRampToValueAtTime(0, Math.max(a + 5.6, end) + out);
      for (const [cents, part] of [[-2, 1], [5, 0.3]]) { const o = ctx.createOscillator(), mix = ctx.createGain(); mix.gain.value = part; o.type = 'triangle'; o.frequency.value = hz(m); o.detune.setValueAtTime(cents, a); o.detune.linearRampToValueAtTime(cents + rnd(-2, 2), end + out); o.connect(mix).connect(f); o.start(a); o.stop(Math.max(a + 5.6, end) + out + 0.1); } f.connect(v).connect(p).connect(pads); });
  }
  function harp(m, t, vol, long = 3.4) { const p = ctx.createStereoPanner(); p.pan.value = rnd(-0.4, 0.4); p.connect(far); p.connect(near); [[1, 1, long], [2, 0.22, long * 0.5], [3, 0.07, long * 0.25]].forEach(([x, a, l]) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = hz(m) * x; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * a, t + 0.025); g.gain.exponentialRampToValueAtTime(0.0001, t + l); o.connect(g).connect(p); o.start(t); o.stop(t + l + 0.05); }); }
  function flute(m, t, vol, l) { const o = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain(), g2 = ctx.createGain(), vib = ctx.createOscillator(), vg = ctx.createGain(); o.frequency.value = hz(m); o2.frequency.value = hz(m) * 2; g2.gain.value = 0.12; vib.frequency.value = rnd(4.2, 5); vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(7, t + l * 0.7); vib.connect(vg); vg.connect(o.detune); vg.connect(o2.detune); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + l * 0.35); g.gain.linearRampToValueAtTime(vol * 0.7, t + l * 0.7); g.gain.linearRampToValueAtTime(0, t + l); o.connect(g); o2.connect(g2).connect(g); g.connect(far); g.connect(near); for (const x of [o, o2, vib]) { x.start(t); x.stop(t + l + 0.05); } }
  function bird(t) { // four kinds, always far away
    const base = rnd(2000, 3300), pan = ctx.createStereoPanner(), lp = filter('lowpass', 3600, 0.3, pan); pan.pan.value = rnd(-0.9, 0.9); pan.connect(gain(0.8, far)); pan.connect(gain(0.12, near));
    const note = (at, l, f0, f1, v) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(f0, at); o.frequency.exponentialRampToValueAtTime(f1, at + l); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(v, at + l * 0.3); g.gain.linearRampToValueAtTime(0, at + l); o.connect(g).connect(lp); o.start(at); o.stop(at + l + 0.02); };
    const kind = (Math.random() * 4) | 0, v = rnd(0.035, 0.065);
    if (kind === 0) { let s = t; for (let i = 0, n = 2 + ((Math.random() * 3) | 0); i < n; i++) { const l = rnd(0.12, 0.3); note(s, l, base * rnd(0.85, 1.15), base * rnd(0.8, 1.2), v); s += l + rnd(0.06, 0.25); } }
    if (kind === 1) { note(t, 0.42, base * 0.9, base * 0.88, v); note(t + 0.55, 0.6, base * 0.74, base * 0.72, v * 0.9); }
    if (kind === 2) for (let i = 0; i < 9; i++) note(t + i * 0.085, 0.07, base * (1.1 - i * 0.02), base * (1.02 - i * 0.02), v * Math.sin(((i + 1) / 10) * Math.PI));
    if (kind === 3) { note(t, 0.5, base * 0.7, base * 1.05, v); note(t + rnd(0.7, 1), 0.35, base * 1.05, base * 0.8, v * 0.7); }
  }
  const owl = (t) => { const v = rnd(0.05, 0.08); [[0, 0.35], [0.62, 0.16], [0.86, 0.75]].forEach(([d, l]) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(370, t + d); o.frequency.linearRampToValueAtTime(345, t + d + l); g.gain.setValueAtTime(0, t + d); g.gain.linearRampToValueAtTime(v, t + d + l * 0.3); g.gain.linearRampToValueAtTime(0, t + d + l); o.connect(g).connect(far); o.start(t + d); o.stop(t + d + l + 0.02); }); };

  // --- water: every sound is made of small bubbles that ring and rise, the way real ones do, and a little spray ---
  const spray = noise(2.3, 1);
  const bubble = (t, f, vol, dec, rise, to) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * (1 + rise), t + dec * 1.6); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.003); g.gain.exponentialRampToValueAtTime(vol * 0.002, t + dec * 3); o.connect(g).connect(to); o.start(t); o.stop(t + dec * 3 + 0.02); };
  const hiss = (t, len, f, q, vol, to, rise = 0.004) => { const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = spray; b.type = 'bandpass'; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(f * 0.6, t + len); b.Q.value = q; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + rise); g.gain.exponentialRampToValueAtTime(vol * 0.002, t + len); s.connect(b).connect(g).connect(to); s.start(t, Math.random() * 1.2, len + 0.05); };
  function splashSound(kind, k, pan, t = ctx.currentTime) {
    const p = ctx.createStereoPanner(), v = ctx.createGain(); v.gain.value = k * (kind === 'lap' ? 1 : kind === 'bite' ? 1.4 : 1.7); p.pan.value = pan; v.connect(p); p.connect(limit); p.connect(gain(0.3, hall));
    if (kind === 'splash') { // the slap, the hollow gulp as the water closes, fizz, and the drops falling back
      hiss(t, 0.06, 3400, 0.6, 0.3, v, 0.002); hiss(t + 0.012, 0.42, 1500, 0.45, 0.17, v, 0.02); bubble(t + 0.045, rnd(250, 340), 0.26, 0.085, 0.5, v); bubble(t + 0.1, rnd(420, 560), 0.12, 0.05, 0.4, v);
      for (let i = 0; i < 13; i++) { const d = Math.random() ** 1.6; bubble(t + 0.06 + d * 0.5, rnd(650, 2300), 0.055 * (1 - d * 0.7), rnd(0.012, 0.04), rnd(0.1, 0.4), v); }
      for (let i = 0; i < 8; i++) { const at = t + rnd(0.28, 0.68); bubble(at, rnd(1300, 3400), rnd(0.02, 0.06), rnd(0.01, 0.028), rnd(0.05, 0.3), v); hiss(at, 0.02, 4200, 0.8, 0.03, v, 0.001); } }
    if (kind === 'flick') { hiss(t, 0.26, 620, 0.5, 0.2, v, 0.03); hiss(t + 0.03, 0.12, 2100, 0.6, 0.06, v, 0.01); for (let i = 0; i < 5; i++) bubble(t + rnd(0.03, 0.24), rnd(300, 820), rnd(0.03, 0.07), rnd(0.02, 0.05), rnd(0.2, 0.5), v); }
    if (kind === 'bite') { const f = rnd(470, 720); hiss(t, 0.018, 2400, 0.8, 0.05, v, 0.001); bubble(t + 0.008, f, 0.13, 0.045, 0.55, v); if (Math.random() < 0.6) bubble(t + rnd(0.07, 0.13), f * rnd(1.15, 1.5), 0.06, 0.03, 0.45, v); }
    if (kind === 'trail') { hiss(t, 0.3, 950, 0.5, 0.035, v, 0.06); bubble(t + rnd(0.02, 0.12), rnd(700, 1500), 0.022, 0.025, 0.25, v); }
    if (kind === 'lap') { hiss(t, rnd(0.7, 1.3), rnd(450, 800), 0.5, 0.055, v, 0.3); for (let i = 0, n = 1 + ((Math.random() * 4) | 0); i < n; i++) bubble(t + rnd(0.15, 0.8), rnd(480, 1350), rnd(0.01, 0.032), rnd(0.02, 0.05), rnd(0.15, 0.5), v); }
  }

  let nextLap = 0, chord = 'D', nextPad = 0, nextPhrase = 0, nextBird = 0, nextOwl = 0, step = 4, place = 0, night = 0; const been = new Set();
  function tick(now, until) {
    if (!nextPad) { nextPad = now + 0.05; nextPhrase = now + rnd(7, 10); nextBird = now + rnd(2, 5); nextOwl = now + rnd(8, 20); }
    const slow = (g, v) => g.gain.setTargetAtTime(v, now, 2.8); slow(wind, 0.36 - 0.12 * night); slow(chirps, 0.5 * night); slow(water, 0.15 * Math.max(0, Math.min(1, (place - 4.6) / 1.2)));
    while (nextPad < until) { const hold = rnd(10, 15); pad(chord, nextPad, hold, night > 0.5); chord = pick(CHORDS[chord][1]); nextPad += hold - rnd(0, 1.5); }
    while (nextPhrase < until) { // two to five notes, then a long breath
      const wind_ = Math.random() < 0.35, n = wind_ ? 2 + ((Math.random() * 2) | 0) : 2 + ((Math.random() * 4) | 0); let t = nextPhrase; step = Math.max(1, Math.min(7, step + (((Math.random() * 5) | 0) - 2)));
      for (let i = 0; i < n; i++) { const l = rnd(1.7, 2.8); if (wind_) { flute(SCALE[Math.min(6, step)], t, 0.06, l * 1.15); t += l; } else { harp(SCALE[step], t, rnd(0.1, 0.15)); if (Math.random() < 0.25) harp(SCALE[Math.max(0, step - 2)] - 12, t + 0.05, 0.08); t += pick([0.55, 0.8, 1.1, 1.6]) * rnd(0.94, 1.08); } step = Math.max(0, Math.min(9, step + pick([-2, -1, -1, 1, 1, 2]))); }
      nextPhrase = t + rnd(8, 19); }
    while (nextBird < until) { if (Math.random() > night) bird(nextBird); nextBird += rnd(5, 15); }
    if (nextLap < now) nextLap = now; while (nextLap < until) { const near_ = Math.max(0, Math.min(1, (place - 4.9) / 0.9)); if (near_ > 0.05) splashSound('lap', near_ * rnd(0.5, 1), rnd(-0.8, 0.8), nextLap); nextLap += rnd(0.7, 2.4); }
    while (nextOwl < until) { if (Math.random() < night - 0.2) owl(nextOwl); nextOwl += rnd(26, 60); }
  }
  return { tick, water: splashSound, set place(v) { place = v; }, set night(v) { night = v; },
    chime(i) { const t = ctx.currentTime, k = i % 5; if (been.has(i)) return harp(SCALE[k + 1], t, 0.08); been.add(i); [0, 2, 4].forEach((d, j) => harp(SCALE[Math.min(9, k + d)], t + j * 0.24, 0.11 - j * 0.015, 4)); }, // a place greets you fully once, then only with one note
    knock() { const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain(), f = rnd(150, 185); o.type = 'sine'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 0.55, t + 0.1); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.09, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.13); o.connect(g).connect(dry); g.connect(far); o.start(t); o.stop(t + 0.15); } };
}

export function createAudio() {
  let ctx, out, song, on = false, timer, rest, place = 0, night = 0;
  const live = () => { song.place = place; song.night = night; song.tick(ctx.currentTime, ctx.currentTime + 3.5); timer = setTimeout(live, 1000); };
  const fade = (up, sec) => { // in slowly, out gently, and then truly silent
    const t = ctx.currentTime; clearTimeout(timer); clearTimeout(rest); out.gain.cancelScheduledValues(t); out.gain.setTargetAtTime(up ? 1 : 0, t, sec / 3);
    if (up) { ctx.resume(); live(); } else rest = setTimeout(() => ctx.suspend(), sec * 1400); };
  // The sound waits when you look at another tab, such as a project that opened there.
  document.addEventListener('visibilitychange', () => { if (on) fade(!document.hidden, document.hidden ? 0.8 : 2.5); });
  return {
    toggle() { if (!ctx) { ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'playback' }); out = ctx.createGain(); out.gain.value = 0; out.connect(ctx.destination); song = compose(ctx, out); } on = !on; fade(on, on ? 3.5 : 1.4); return on; },
    set night(v) { night = v; }, set place(v) { place = v; },
    water(kind, k, pan) { if (on) song.water(kind, k, pan); },
    chime(i) { if (on) song.chime(i); }, knock() { if (on) song.knock(); },
  };
}
