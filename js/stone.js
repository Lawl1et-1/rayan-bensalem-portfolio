// Buttons cut from the forest's own rock. The blank stones are pictures (img/stones, drawn by tools/stones.py);
// this file gives each button the stone closest to its size, so it hardly ever has to stretch.
const LIGHT = [74, 88, 104, 123, 146, 173, 205, 242], DARK = [...LIGHT, 287, 340, 402, 476, 564, 668], H = 48, PAD = 11, pool = new Map();
const picture = (name) => { if (!pool.has(name)) { const i = new Image(); i.decoding = 'sync'; i.src = `img/stones/${name}.webp`; pool.set(name, i.decode().then(() => i, () => null)); } return pool.get(name); };

function lay(el) {
  const w = el.offsetWidth, h = el.offsetHeight; if (!w || !h || el.laid === `${w}x${h}`) return; el.laid = `${w}x${h}`;
  const want = (w * H) / h, dark = el.matches('.quiet, .strip'), list = dark ? DARK : LIGHT, best = list.reduce((a, b) => (Math.abs(Math.log(b / want)) < Math.abs(Math.log(a / want)) ? b : a)), name = `${dark ? 'dark' : 'light'}-${best}`;
  let img = el.querySelector(':scope > .rock'); if (!img) { img = new Image(); img.className = 'rock'; img.alt = ''; img.decoding = 'sync'; img.draggable = false; el.append(img); }
  const y = (PAD * h) / H, x = (PAD * w) / best; img.style.cssText = `left:${-x}px;top:${-y}px;width:${w + x * 2}px;height:${h + y * 2}px`;
  if (el.rock === name) return; el.rock = name; picture(name).then((p) => { if (!p || el.rock !== name) return; img.src = p.src; el.classList.add('stone'); });
}

export function quarry() {
  const all = () => document.querySelectorAll('.btn, .strip').forEach(lay);
  all(); document.fonts?.ready.then(all); document.fonts?.addEventListener?.('loadingdone', all); addEventListener('resize', all);
  new MutationObserver((L) => { if (L.some((m) => m.type !== 'childList' || [...m.addedNodes].some((n) => n.className !== 'rock'))) all(); }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });
  // The rest wait in the background, so a project or the menu opens with its stones already there.
  const rest = () => { if (navigator.connection?.saveData) return; for (const w of LIGHT) picture(`light-${w}`); for (const w of DARK) if (w < 300) picture(`dark-${w}`); };
  document.readyState === 'complete' ? rest() : addEventListener('load', rest, { once: true });
}
