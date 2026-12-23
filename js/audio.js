// The forest's sound, made in the browser: wind, birds by day, crickets by night, a chime when a stone wakes.
export function createAudio() {
  let ctx, out, wind, windF, on = false, night = 0, next = 0, timer;
  const tone = (f0, f1, at, len, vol, type = 'sine', pan = 0) => { const o = ctx.createOscillator(), g = ctx.createGain(), p = ctx.createStereoPanner(); o.type = type; o.frequency.setValueAtTime(f0, at); o.frequency.exponentialRampToValueAtTime(f1, at + len); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + len * 0.18); g.gain.exponentialRampToValueAtTime(0.0001, at + len); p.pan.value = pan; o.connect(g).connect(p).connect(out); o.start(at); o.stop(at + len + 0.05); };
  function start() {
    ctx = new (window.AudioContext || window.webkitAudioContext)(); out = ctx.createGain(); out.gain.value = 0; out.connect(ctx.destination);
    const n = ctx.sampleRate * 6, buf = ctx.createBuffer(2, n, ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); let b = 0; for (let i = 0; i < n; i++) { b = b * 0.985 + (Math.random() * 2 - 1) * 0.015; d[i] = b * 7 * Math.min(1, i / 9000, (n - i) / 9000); } }
    const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; windF = ctx.createBiquadFilter(); windF.type = 'bandpass'; windF.frequency.value = 420; windF.Q.value = 0.5; wind = ctx.createGain(); wind.gain.value = 0.2; s.connect(windF).connect(wind).connect(out); s.start();
  }
  function live() {
    if (!on) return; const t = ctx.currentTime, pan = Math.random() * 1.6 - 0.8;
    windF.frequency.linearRampToValueAtTime(300 + Math.random() * 380, t + 2.5); wind.gain.linearRampToValueAtTime(0.12 + Math.random() * 0.2, t + 2.5);
    if (t > next) { if (Math.random() > night) { const f = 2100 + Math.random() * 1700, k = 2 + (Math.random() * 4) | 0; for (let i = 0; i < k; i++) tone(f * (1 + Math.random() * 0.25), f * (0.8 + Math.random() * 0.6), t + i * 0.13, 0.09 + Math.random() * 0.07, 0.035, 'sine', pan); next = t + 1.2 + Math.random() * 3.5; } else { for (let i = 0; i < 7; i++) tone(4300, 4250, t + i * 0.055, 0.04, 0.012, 'triangle', pan); next = t + 0.6 + Math.random() * 0.9; } }
    timer = setTimeout(live, 700);
  }
  return {
    toggle() { if (!ctx) start(); on = !on; ctx.resume(); out.gain.cancelScheduledValues(ctx.currentTime); out.gain.linearRampToValueAtTime(on ? 0.9 : 0, ctx.currentTime + 0.8); clearTimeout(timer); if (on) live(); return on; },
    set night(v) { night = v; },
    chime(i) { if (!on) return; const scale = [0, 2, 4, 7, 9], f = (k) => 293.7 * 2 ** ((scale[k % 5] + 12 * Math.floor(k / 5)) / 12), t = ctx.currentTime; [0, 2, 4].forEach((d, k) => { tone(f((i % 5) + d), f((i % 5) + d) * 0.999, t + k * 0.16, 2.6, 0.07); tone(f((i % 5) + d) * 2.01, f((i % 5) + d) * 2, t + k * 0.16, 1.4, 0.022); }); },
    knock() { if (on) tone(190, 90, ctx.currentTime, 0.09, 0.16, 'triangle'); },
  };
}
