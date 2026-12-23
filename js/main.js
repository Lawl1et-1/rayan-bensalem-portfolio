import { projects, groves, skillGroups, training, featured, filters, articles } from './projects.js';
import { createAudio } from './audio.js';
import { glyph } from './carvings.js';
import { quarry } from './stone.js';

const $ = (q, el = document) => el.querySelector(q), $$ = (q, el = document) => [...el.querySelectorAll(q)];
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
// Some devices ask for less motion (on Windows: animation effects off). Then places fade in and out, unless the visitor turns the walk on here.
const asked = matchMedia('(prefers-reduced-motion: reduce)').matches, moves = (() => { try { return localStorage.getItem('motion') === 'on'; } catch { return false; } })(), calm = asked && !moves, audio = createAudio();
document.documentElement.classList.toggle('asked', asked); document.documentElement.classList.toggle('moves', moves);
const handheld = matchMedia('(max-width: 760px), (max-height: 500px)'); // same rule as the stylesheet
const byId = Object.fromEntries(projects.map((p, i) => [p.id, { ...p, i }]));

// The age in About counts itself: one more every 31 December at midnight in Algiers (UTC+1 all year).
const age = () => { const t = new Date(Date.now() + 3600e3); $('#age').textContent = t.getUTCFullYear() - 2007 + (t.getUTCMonth() === 11 && t.getUTCDate() === 31 ? 1 : 0); };
age(); setInterval(age, 30000);

// ---------- words on the path ----------
const big = (p) => `<p class="find${p.big.length > 6 ? ' long' : ''}"><b>${p.big}</b><span>${p.bigText}</span></p>`;
const link = ([label, url], quiet) => `<a class="btn${quiet ? ' quiet' : ''}" href="${url}">${label}</a>`;
const actions = (links) => { const doi = links.find((l) => l[0] === 'DOI'); return `<p class="acts">${links.filter((l) => l !== doi).map((l, k) => link(l, k > 0)).join('')}</p>${doi ? `<p class="doi">DOI <a href="${doi[1]}">${doi[1].replace('https://doi.org/', '')}</a></p>` : ''}`; };
const tile = (p) => `<a class="tile" href="#projects/${p.id}"><i data-glyph="${p.id}"></i><b>${p.name}</b></a>`;
$('#picks').innerHTML = featured.map((id) => tile(byId[id])).join('');
$('#others').innerHTML = projects.filter((p) => !featured.includes(p.id)).map((p) => `<a href="#projects/${p.id}" aria-label="${p.name}" title="${p.name}"><i data-glyph="${p.id}"></i></a>`).join('');
$('#articleList').innerHTML = articles.map((a) => `<article><h3>${a.name}</h3><p class="what">${a.what}</p>${big(a)}<p>${a.text}</p>${actions(a.links)}</article>`).join('');
$('#issuers').innerHTML = training.map(([who, what]) => `<div><dt>${who}</dt><dd>${what.length}</dd></div>`).join('');
$('#trainingList').innerHTML = training.map(([who, what]) => `<div><h3>${who}</h3><ul>${what.map((w) => (Array.isArray(w) ? `<li><a href="${w[1]}">${w[0]}</a> <span>2026</span></li>` : `<li>${w} <span>2026</span></li>`)).join('')}</ul></div>`).join('');
const usedIn = (s) => projects.filter((p) => p.skills.includes(s));
$('#skillList').innerHTML = skillGroups.map((g, k) => `<div class="group" data-group="${k}"><h3>${g.name}</h3><ul>${g.items.map((s) => `<li>${usedIn(s).length ? `<button class="skill" aria-pressed="false">${s}</button>` : `<span class="skill">${s}</span>`}</li>`).join('')}</ul></div>`).join('');

// Each picture is the project's own carving, drawn once when it is first needed.
const drawn = {}; const picture = (id) => { drawn[id] ??= glyph(id, 156, id === 'neurotrace' ? 6.6 : 5.2).toDataURL('image/png'); return drawn[id]; };
const paintGlyphs = async (root) => { for (const i of $$('i[data-glyph]:not([style])', root)) { i.style.backgroundImage = `url(${picture(i.dataset.glyph)})`; await new Promise((r) => setTimeout(r)); } };

// ---------- the project chooser ----------
let chosen = 'all', order = projects;
$('#filters').innerHTML = filters.map(([id, name]) => `<button class="btn small quiet" data-filter="${id}" aria-pressed="${id === 'all'}">${name}</button>`).join('');
function fillGrid() {
  order = projects.filter((p) => chosen === 'all' || p.tags.includes(chosen));
  $('#grid').innerHTML = Object.entries(groves).map(([g, name]) => { const list = order.filter((p) => p.grove === g); return list.length ? `<section><h3>${name}</h3><div class="tiles">${list.map((p) => tile(p).replace('class="tile"', `class="tile${featured.includes(p.id) ? ' star' : ''}"`)).join('')}</div></section>` : ''; }).join('');
  $$('[data-filter]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.filter === chosen)); paintGlyphs($('#grid'));
}
$('#filters').addEventListener('click', (e) => { const b = e.target.closest('[data-filter]'); if (!b) return; chosen = b.dataset.filter; fillGrid(); $('#grid').scrollTop = 0; b.scrollIntoView({ inline: 'center', block: 'nearest', behavior: calm ? 'auto' : 'smooth' }); });

let current = null;
function showProject(id, from = 0) {
  const p = byId[id]; current = id; if (!order.some((q) => q.id === id)) { chosen = 'all'; fillGrid(); }
  $('#page').innerHTML = `<div class="read"><div class="words">
      <p class="kind">${p.kind}</p><h2>${p.name}</h2><p class="ask">${p.ask}</p>${big(p)}<p>${p.text}</p>
      ${p.with?.length ? `<p>With ${p.with.join(', ')}.</p>` : ''}
      ${p.links.length ? actions(p.links) : ''}</div>
      ${p.links.length ? `<img class="shot" src="img/${p.id}.jpg" width="960" height="600" loading="lazy" alt="${p.id === 'her2' ? 'Chart: brown stain signal rises with the HER2 label' : `Screenshot of ${p.name}`}">` : '<canvas class="shot" id="live" width="640" height="400" role="img" aria-label="A slow smeared sensor response above, the sharp events recovered from it below"></canvas>'}</div>
    <div class="verdict"><h3>Highlights</h3><ul>${p.held.map((x) => `<li>${x}</li>`).join('')}</ul></div>
    <p class="tools">Made with ${p.tools.join(', ')}.</p>`;
  const live = $('#live'); if (live) sensorPlot(live);
  $('#page').scrollTop = 0; if (from && !calm) $('#page').animate([{ transform: `translateX(${from * 46}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 230, easing: 'cubic-bezier(.2,.9,.3,1)' });
}
const turn = (step) => { const k = order.findIndex((q) => q.id === current), n = order[(k + step + order.length) % order.length]; go({ sheet: 'projects', id: n.id }, true, step); audio.knock(); };
$('#prev').onclick = () => turn(-1); $('#next').onclick = () => turn(1); $('#all').onclick = () => (history.state?.from === 'grid' ? history.back() : go({ sheet: 'projects' }, true));
{ // swipe sideways to turn to the next project
  const el = $('#page'); let x0 = 0, y0 = 0, dx = 0, way = 0; const end = () => { if (way === 1) { el.style.transform = ''; if (Math.abs(dx) > 64) turn(dx < 0 ? 1 : -1); } way = 0; dx = 0; };
  el.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; way = e.touches.length > 1 ? 2 : 0; }, { passive: true });
  el.addEventListener('touchmove', (e) => { dx = e.touches[0].clientX - x0; const dy = e.touches[0].clientY - y0; if (!way && Math.hypot(dx, dy) > 10) way = Math.abs(dx) > Math.abs(dy) * 1.4 ? 1 : 2; if (way === 1 && !calm) el.style.transform = `translateX(${dx * 0.5}px)`; }, { passive: true });
  el.addEventListener('touchend', end); el.addEventListener('touchcancel', end);
}
// Teaching AI to Smell has no public page yet, so its figure is drawn here as an illustration of the idea.
function sensorPlot(cv) {
  const c = cv.getContext('2d'), ev = [0.1, 0.32, 0.41, 0.74], plot = (fn, y, h, col, w) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); for (let i = 0; i <= 560; i++) { const f = i / 560; c.lineTo(40 + i, y - fn(f) * h); } c.stroke(); };
  c.fillStyle = '#0c1812'; c.fillRect(0, 0, 640, 400); c.lineJoin = 'round'; c.fillStyle = '#c9d6ae'; c.font = '22px "Alegreya Sans", sans-serif';
  c.fillText('What the sensor says', 40, 40); c.fillText('What happened (illustration, not measured data)', 40, 226);
  plot((f) => ev.reduce((s, e) => s + (f > e ? Math.exp(-(f - e) * 6) * (1 - Math.exp(-(f - e) * 30)) : 0), 0), 176, 104, '#e9a86b', 4);
  plot((f) => ev.reduce((s, e) => s + Math.exp(-((f - e) ** 2) / 0.00012), 0), 366, 112, '#b9f5cf', 4);
}

// ---------- the map: a painted sheet (img/map-*.webp) with the six places on top ----------
const PLACES = [['about', 'About', 'Who walks here'], ['projects', 'Projects', 'The Project Stone'], ['articles', 'Articles', 'The Written Stone'], ['certifications', 'Certifications', 'The Proven Stone'], ['skills', 'Skills', 'The Living Tree'], ['contact', 'Contact', 'The Water']];
const INK = ['#4f6d14', '#0f5b45', '#76600a', '#a0410f', '#2d4f74', '#0b5a72'], RAY = ['#ffe27a', '#8dffc6', '#ffe98a', '#ffb27a', '#b9dcff', '#8ff3ff'];
const SPOT = { wide: [[15.5, 68], [30, 42], [45.5, 69], [59.5, 37], [72.5, 64], [84.5, 29]], tall: [[31, 77], [69, 65], [31, 53], [69, 41], [31, 29.5], [67, 18.5]] };
const tall = matchMedia('(max-width: 760px) and (min-height: 501px)'), sheets = {};
const sheetOf = () => { const k = tall.matches ? 'tall' : 'wide'; if (!sheets[k]) { const i = new Image(); i.fetchPriority = 'low'; i.src = `img/map-${k}.webp`; sheets[k] = { i, ok: i.decode().catch(() => {}).then(() => (sheets[k].done = true)) }; } return sheets[k]; }; // fetched in the background, so the map is there before it is opened
function drawMap() {
  const paper = sheetOf(); $('#chart').classList.toggle('coming', !paper.done); if (!paper.done) paper.ok.then(() => $('#chart').classList.remove('coming'));
  $('#seen').textContent = met.size === 3 ? 'All three forest spirits found' : `Forest spirits found: ${met.size} of 3`;
  const el = $('#chart'), here = Math.round(p), at = SPOT[tall.matches ? 'tall' : 'wide'];
  el.innerHTML = PLACES.map(([id, plain, poem], i) => `<a class="pin${i + 1 === here ? ' here' : ''}" href="#${id}"${i + 1 === here ? ' aria-current="location"' : ''} style="left:${at[i][0]}%;top:${at[i][1]}%;--ink:${INK[i]};--ray:${RAY[i]}"><b>${plain}</b><span>${i + 1 === here ? 'You are here' : poem}</span></a>`).join('');
}

// ---------- sheets, addresses, and the phone's back button ----------
const stops = $$('.stop'), LAST = stops.length - 1, met = new Set();
const OLD = Object.fromEntries(projects.map((p) => [p.id, `projects/${p.id}`]));
const parse = (hash) => { const [place, sub] = (OLD[hash.slice(1)] || hash.slice(1)).split('/'), i = stops.findIndex((s) => s.id === place); if (i < 0) return { i: 0, view: place === 'map' || place === 'menu' ? { sheet: place } : null }; const view = place === 'projects' && sub ? { sheet: 'projects', id: byId[sub] ? sub : undefined } : place === 'certifications' && sub ? { sheet: 'courses' } : place === 'contact' && sub ? { sheet: 'write' } : null; return { i, view }; };
const address = (v) => (!v ? (at > 0 ? `#${stops[at].id}` : location.pathname + location.search) : v.sheet === 'projects' ? `#projects/${v.id || 'all'}` : v.sheet === 'courses' ? '#certifications/all' : v.sheet === 'write' ? '#contact/write' : `#${v.sheet}`);
const record = (how, state, url) => { try { history[how](state, '', url); } catch { /* sandboxed */ } };
let openNow = null, opener = null, after = null, bare = false;
const rest_ = (on) => $$('main, header, .dock, #spirits').forEach((e) => (e.inert = on));
// The small eye: hides every word and button, so only the forest is left.
function look(on) { bare = on; document.body.classList.toggle('bare', on); world?.clear(on); rest_(on || !!openNow); const b = $('#look'); b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', on ? 'Show the text' : 'Hide the text and enjoy the view'); b.title = on ? 'Show the text' : 'Hide the text'; }
$('#look').onclick = () => { look(!bare); audio.knock(); };
function render(view, step = 0) { // makes the page match one state of the history
  const name = view?.sheet || null;
  if (name !== openNow) {
    $$('.sheet').forEach((s) => (s.hidden = s.id !== `sheet-${name}`)); document.documentElement.classList.toggle('held', !!name); if (name && bare) look(false); rest_(!!name || bare); $('#look').inert = !!name;
    if (name && !openNow) opener = document.activeElement; openNow = name;
    if (name === 'map') drawMap(); if (name === 'projects' && !$('#grid').children.length) fillGrid();
    if (name) $(`#sheet-${name} .close`).focus({ preventScroll: true }); else { opener?.focus?.({ preventScroll: true }); opener = null; }
  }
  if (name === 'projects') { $('#chooser').hidden = !!view.id; $('#detail').hidden = !view.id; $('#t-projects').textContent = view.id ? 'The Project Stone' : 'Projects'; if (view.id) showProject(view.id, step); else { const back = current && $(`#grid [href="#projects/${current}"]`); current = null; back?.focus({ preventScroll: true }); } }
}
function go(view, replace = false, step = 0) { // opens a sheet, or moves inside one
  const s = history.state || {}, depth = s.depth || 0, was = s.view;
  if (replace) record('replaceState', { ...s, depth, view }, address(view)); else record('pushState', { depth: depth + 1, view, from: was?.sheet === 'projects' && !was.id ? 'grid' : '' }, address(view));
  render(view, step); if (!replace) audio.knock();
}
function leave(then) { // closes everything and gives the visitor their place back
  const depth = history.state?.depth || 0; audio.knock();
  if (depth) { after = then; history.go(-depth); } else { record('replaceState', { depth: 0 }, address(null)); render(null); then?.(); }
}
addEventListener('popstate', (e) => { const v = e.state ? e.state.view : undefined; if (v === undefined && !e.state) { const q = parse(location.hash); render(q.view); if (!q.view) travel(q.i, true); return; } render(v || null); const f = after; after = null; f?.(); });

// ---------- walking ----------
let S = [], Z = [], vh = 1, pT = 0, p = 0, at = -1, world = null, busy = false, pace = 0;
function measure() { vh = innerHeight; const box = stops.map((s) => [s.offsetTop, s.offsetHeight]); S = box.map((b) => b[0]); Z = box.map((b) => b[0] + Math.max(0, Math.min(b[1] - vh, handheld.matches ? 1e9 : vh * 0.4))); } // S to Z: standing still. Z to the next S: the walk
function fromScroll() { const y = scrollY + 1; for (let i = LAST; i >= 0; i--) { if (y >= S[i]) { if (y <= Z[i] + 2 || i === LAST) return i; return i + clamp((y - Z[i]) / (S[i + 1] - Z[i])); } } return 0; }
const rest = (i) => (handheld.matches ? S[i] : S[i] + (Z[i] - S[i]) / 2);
const jump = (i) => { scrollTo({ top: rest(i), behavior: 'instant' }); p = pT = fromScroll(); pace = 0; flight = null; };
const forest = $('#forest');
// Scrolling only says where to go. The visitor gets there on foot: WALK is the pace, in landmarks per second.
const WALK = 0.34;
let quiet = 0, lastT = 0, flight = null;
function walk(dt) {
  quiet = Math.abs(pT - lastT) < 0.002 ? quiet + dt : 0; lastT = pT;
  if (flight) {
    const f = flight; if (Math.abs(pT - f.to) > 0.2) { flight = null; pace = 0; } // the visitor scrolled: they decide
    else { f.t = Math.min(1, f.t + dt / f.time); const t = f.t, k = t * t * t * (t * (t * 6 - 15) + 10); p = f.from + (f.to - f.from) * (k * 0.55 + t * t * (3 - 2 * t) * 0.45); f.lift = f.far ? smooth(0, 0.22, t) * smooth(1, 0.72, t) : 0; if (t === 1) { p = f.to; flight = null; pace = 0; } return; }
  }
  const gap = pT - p, far = Math.abs(gap); if (far > 2.2 && quiet > 0.25) return fly(pT);
  const top = WALK * clamp(far * 1.2, 1, 2.6); pace += (clamp(gap * 1.7, -top, top) - pace) * (1 - Math.exp(-dt * 6.5)); p = clamp(p + pace * dt, 0, LAST); if (Math.abs(pT - p) < 0.0006 && Math.abs(pace) < 0.003) { p = pT; pace = 0; }
}
// The menu, the map and the links fly there: about a second and a half to a neighbour, never more than three.
function fly(to) { const d = Math.abs(to - p); if (d < 0.02) return; flight = { from: p, to, t: 0, time: Math.min(3.4, 1.45 + 0.4 * d), far: d > 1.3, lift: 0 }; }
function mist(then) { busy = true; forest.classList.add('mist'); setTimeout(() => { then(); forest.classList.remove('mist'); busy = false; }, 420); } // for visitors who asked for less motion
function travel(i, quick) {
  i = clamp(i, 0, LAST); if (busy) return; if (!world) return jump(i); if (calm) return scrollTo({ top: rest(i), behavior: 'instant' });
  if (!quick) return scrollTo({ top: rest(i), behavior: 'smooth' });
  scrollTo({ top: rest(i), behavior: 'instant' }); pT = lastT = fromScroll(); fly(pT);
}
function arrive(i) { if (i === at) return; at = i; document.body.classList.toggle('walking', i > 0); $$('.links a').forEach((a) => a.toggleAttribute('aria-current', a.hash === `#${stops[i].id}`)); if (i) audio.chime(i * 2); if (!openNow && !after) record('replaceState', { depth: history.state?.depth || 0 }, address(null)); }
const shown = stops.map(() => -1);
const lifted = []; // words close to the visitor get their own layer, so fading them does not mean redrawing them
function words() { stops.forEach((s, i) => { const near = Math.abs(p - i) < 0.95; if (lifted[i] !== near) { lifted[i] = near; s.firstElementChild.style.willChange = near ? 'opacity' : ''; s.firstElementChild.lastElementChild.style.willChange = near && !handheld.matches ? 'transform' : ''; } const d = p - i, passing = flight && Math.abs(i - flight.from) > 0.4 && Math.abs(i - flight.to) > 0.4, a = passing ? 0 : Math.round((1 - smooth(0.24, 0.6, Math.abs(d))) * 100) / 100, key = a && a + d; if (shown[i] === key) return; shown[i] = key; const el = s.firstElementChild; el.style.opacity = a; el.style.visibility = a < 0.02 ? 'hidden' : 'visible'; if (!handheld.matches) el.lastElementChild.style.transform = calm ? '' : `translateY(${(-d * 46).toFixed(1)}px)`; }); }

// Links to other sites open in a new tab, so the walk stays open behind them.
document.addEventListener('click', (e) => { const a = e.target.closest?.('a[href^="http"]'); if (a && a.origin !== location.origin) { a.target = '_blank'; a.rel = 'noopener'; } }, true);
document.addEventListener('click', (e) => {
  if (e.target.closest('[data-close]')) return leave();
  const b = e.target.closest('[data-open]'); if (b) return go({ sheet: b.dataset.open });
  const g = e.target.closest('[data-go]'); if (g) return travel(+g.dataset.go);
  const a = e.target.closest('a[href^="#"]'); if (a) { e.preventDefault(); const q = parse(a.hash); if (q.view) go(q.view); else if (openNow) leave(() => travel(q.i, true)); else travel(q.i, true); return; }
  if (e.target.classList.contains('sheet')) return leave();
  if (at === 2 && world && !openNow && !flight && !bare && !e.target.closest('.say, .sheet, .strip') && world.hits('projects', (e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2)) go({ sheet: 'projects' });
});
// Arrows, WASD and ZQSD all walk, on any keyboard layout. The position of the key counts too, for Arabic and other scripts.
const KEYS = { arrowup: 1, arrowright: 1, w: 1, z: 1, d: 1, arrowdown: -1, arrowleft: -1, s: -1, a: -1, q: -1 }, SIDE = { arrowright: 1, d: 1, arrowleft: -1, a: -1, q: -1 };
const way_ = (e, map) => (e.metaKey || e.ctrlKey || e.altKey ? 0 : map[e.key.toLowerCase()] || (/^[a-z]$/i.test(e.key) ? 0 : map[e.code.replace('Key', '').toLowerCase()]) || 0);
addEventListener('keydown', (e) => {
  if (openNow) { if (e.key === 'Escape') { e.preventDefault(); leave(); } if (openNow === 'projects' && current) { const side = way_(e, SIDE); if (side) turn(side); }
    if (e.key === 'Tab') { const f = $$('a[href],button,input:not([type=hidden]):not([tabindex="-1"]),select,textarea', $(`#sheet-${openNow}`)).filter((x) => x.offsetParent), i = f.indexOf(document.activeElement); if (e.shiftKey ? i <= 0 : i === f.length - 1) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); } } return; }
  if (e.metaKey || e.ctrlKey || e.altKey) return; const i = Math.round(pT); if (bare && e.key === 'Escape') return look(false); const key = e.key.toLowerCase(), step = way_(e, KEYS); if (key === 'h') return look(!bare);
  // As in any world you walk through: up is forward, down is back. Holding or repeating a key never runs ahead of the walk.
  if (step > 0) { e.preventDefault(); travel(Math.min(i + 1, Math.floor(p + 0.55) + 1)); } if (step < 0) { e.preventDefault(); travel(Math.max(i - 1, Math.ceil(p - 0.55) - 1)); } if (key === 'm') go({ sheet: 'map' });
});
// Tabbing to a link in another part of the path walks there.
$('main').addEventListener('focusin', (e) => { const i = stops.indexOf(e.target.closest('.stop')); if (i >= 0 && Math.abs(i - pT) > 0.5 && e.target.matches(':focus-visible')) jump(i); });

$$('.sound').forEach((b) => (b.onclick = () => { const on = audio.toggle(); $$('.sound').forEach((x) => x.setAttribute('aria-pressed', on)); }));
$$('.motion').forEach((b) => { b.setAttribute('aria-pressed', !calm); b.onclick = () => { try { localStorage.setItem('motion', calm ? 'on' : 'off'); } catch { /* private mode */ } location.reload(); }; });
$('#copy').onclick = async (e) => { const b = e.currentTarget; try { await navigator.clipboard.writeText('bensalemrayanx@gmail.com'); b.textContent = 'Copied'; } catch { b.textContent = 'Hold it to copy'; } setTimeout(() => (b.textContent = 'Copy email'), 2200); };
$('#skillList').addEventListener('click', (e) => { const b = e.target.closest('button.skill'); if (!b) return; $$('.skill[aria-pressed="true"]').forEach((x) => x.setAttribute('aria-pressed', 'false')); b.setAttribute('aria-pressed', 'true'); world?.light(+b.closest('.group').dataset.group); $('#skillNote').innerHTML = `<b>${b.textContent}</b> is in ${usedIn(b.textContent).map((q) => `<a href="#projects/${q.id}">${q.name}</a>`).join(', ')}.`; audio.knock(); if (handheld.matches) $('#skillNote').scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' }); measure(); });
$$('.group').forEach((g) => { g.onpointerenter = (e) => e.pointerType === 'mouse' && world?.light(+g.dataset.group); g.onpointerleave = (e) => { if (e.pointerType !== 'mouse') return; const on = $('.skill[aria-pressed="true"]'); world?.light(on ? +on.closest('.group').dataset.group : -1); }; });
$('#form').addEventListener('submit', async (e) => {
  e.preventDefault(); const f = e.currentTarget, out = $('#sent'), b = $('button[type=submit]', f); b.disabled = true; out.textContent = 'Sending';
  try { const d = Object.fromEntries(new FormData(f)); let answer = '';
    // Two copies: Netlify keeps one, Web3Forms emails the other to Rayan (its key is made to be public). One arriving is enough.
    const keep = fetch('/', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(d) }).then((r) => { if (!r.ok) throw 0; });
    const mail = d.company ? keep : fetch('https://api.web3forms.com/submit', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ access_key: 'e3760de7-4187-405a-bc5b-5922c357a7f5', subject: `Portfolio: ${d.topic}, from ${d.name}`, from_name: 'Portfolio', replyto: d.email, name: d.name, email: d.email, topic: d.topic, message: d.message }) }).then((r) => r.json()).then((r) => { answer = `${r.success}: ${r.message}`; if (String(r.success) !== 'true') throw 0; });
    await Promise.any([keep, mail]); if (location.search === '?check') { const why = await mail.then(() => '', (x) => `${x}`); out.textContent = `Email service says: ${answer || why}`; b.disabled = false; return; } // open the site with ?check to see what the email service answers
    f.reset(); out.textContent = 'Sent. Thank you, I will get back to you by email.'; }
  catch { out.innerHTML = 'It could not be sent. Your text is still here: please write to <a href="mailto:bensalemrayanx@gmail.com">bensalemrayanx@gmail.com</a>.'; }
  b.disabled = false;
});

// ---------- three forest spirits ----------
const nest = $('#spirits'); nest.innerHTML = [0, 1, 2].map((i) => `<button data-spirit="${i}" aria-label="Something small is hiding here" hidden></button>`).join('');
const say = (t) => { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(say.t); say.t = setTimeout(() => el.classList.remove('on'), 4600); };
const keep = { get() { try { return JSON.parse(localStorage.getItem('spirits')) || []; } catch { return []; } }, set() { try { localStorage.setItem('spirits', JSON.stringify([...met])); } catch { /* private mode */ } } };
nest.addEventListener('click', (e) => { const i = +e.target.dataset.spirit; if (met.has(i)) return; met.add(i); keep.set(); world.greet(i); audio.chime(i + 3); say(['', 'You found a forest spirit. Two more are hiding.', 'A second spirit. One is still hiding.', 'All three. From now on the forest is full of their fireflies.'][met.size]); });
function placeSpirits() { [...nest.children].forEach((b, i) => { const q = met.has(i) || openNow ? null : world.spirit(i); b.hidden = !q; if (q) b.style.transform = `translate(${q.x - 28}px, ${q.y - 30}px)`; }); }

// Netlify adds a badge in the bottom right corner on free plans. Measure it, and leave it its own corner.
function badge() { const f = document.getElementById('nl-badge-frame'), r = f?.getBoundingClientRect(), on = r && r.width > 20 && r.height > 10; document.documentElement.style.setProperty('--badge', on ? `${Math.ceil(innerHeight - r.top + 6)}px` : '0px'); }
[600, 1500, 3000, 6000].forEach((t) => setTimeout(badge, t));

// ---------- start: words and a picture first, the living forest when it is ready ----------
const first = parse(location.hash);
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
measure(); if (first.i) jump(first.i); words(); arrive(Math.round(pT)); if (first.view) go(first.view, true);
document.fonts?.ready.then(() => { const i = Math.round(pT); measure(); if (i) jump(i); });
quarry();
(window.requestIdleCallback || ((f) => setTimeout(f, 300)))(() => paintGlyphs($('main')), { timeout: 1200 });
(async () => {
  await new Promise((r) => (document.readyState === 'complete' ? r() : addEventListener('load', r, { once: true })));
  const flat = () => { world = null; document.body.classList.add('flat'); measure(); stops.forEach((s) => { s.firstElementChild.style.cssText = ''; s.firstElementChild.lastElementChild.style.transform = ''; }); };
  setTimeout(sheetOf, 300);
  try {
    const card = (() => { const g = document.createElement('canvas').getContext('webgl2'); if (!g) throw new Error('no WebGL 2'); const e = g.getExtension('WEBGL_debug_renderer_info'), name = `${g.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : g.RENDERER)}`; g.getExtension('WEBGL_lose_context')?.loseContext(); return name; })();
    const { createWorld } = await import('./world.js'), touch = matchMedia('(pointer: coarse)').matches || handheld.matches, cores = navigator.hardwareConcurrency || 4, weak = (navigator.deviceMemory || 8) <= 3 || cores < 6 || navigator.connection?.saveData;
    world = await createWorld(forest, projects, { quality: touch ? (weak ? 'low' : 'phone') : /NVIDIA|GeForce|RTX|GTX|Radeon RX|Arc\(TM\) A|Apple M\d+ (Pro|Max|Ultra)/i.test(card) ? 'high' : 'mid', still: calm });
    keep.get().forEach((i) => { if (i < 3) { met.add(i); world.greet(i, true); } });
    const size = () => { const i = Math.round(pT); measure(); world?.resize(forest.clientWidth, forest.clientHeight, ratio); if (Math.abs(fromScroll() - i) > 0.4) jump(i); if (openNow === 'map') drawMap(); badge(); };
    let ratio, lastW = innerWidth, lastH = innerHeight; size(); ratio = world.dpr;
    addEventListener('resize', () => { if (innerWidth === lastW && touch && Math.abs(innerHeight - lastH) < 130) { measure(); return; } lastW = innerWidth; lastH = innerHeight; size(); });
    addEventListener('pointermove', (e) => e.pointerType === 'mouse' && world?.pointer((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2, true), { passive: true });
    const dip = (e) => { if (world && !openNow && e.button === 0 && !e.target.closest('a, button, input, .sheet')) world.touch((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2); };
    addEventListener('click', (e) => { if (e.pointerType !== 'mouse') dip(e); }); // on a phone only a tap touches the water, never a scroll
    world.onwater = (kind, k, pan) => audio.water(kind, k, pan);
    addEventListener('pointerdown', (e) => { if (!world || openNow) return; world.pointer((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2, true); if (e.pointerType === 'mouse') dip(e); if (e.pointerType !== 'mouse') setTimeout(() => world?.pointer(0, 0, false), 1600); }, { passive: true });
    document.documentElement.addEventListener('pointerleave', () => world?.pointer(0, 0, false));
    forest.addEventListener('webglcontextlost', flat);
    const times = []; let last = performance.now(), count = -45, grass = 1, seen = 0;
    const frame = (now) => {
      if (!world) return; requestAnimationFrame(frame); const dt = clamp((now - last) / 1000, 0, 0.05), raw = now - last; last = now; if (document.hidden || openNow) return;
      pT = fromScroll(); if (calm) { if (!busy && Math.round(pT) !== p) mist(() => { p = Math.round(fromScroll()); }); } else walk(dt);
      words(); if (!flight && Math.abs(p - Math.round(p)) < 0.3) arrive(Math.round(p)); else if (flight && flight.t > 0.7) arrive(Math.round(flight.to));
      world.update(p, dt, flight ? flight.lift : 0); audio.night = clamp((p - 3.6) / 1.4); audio.place = p; world.render(0); placeSpirits(); if (++seen === 2) document.body.classList.add('alive');
      if (raw < 200 && ++count > 0) { // the middle frame of 60 decides, so one hiccup never costs sharpness
        times[count - 1] = raw; if (count === 60) { count = 0; const ms = times.slice().sort((a, b) => a - b)[46]; if (ms > (touch ? 22 : 18.6) && ratio > 0.62) { ratio = Math.max(0.62, ratio * (ms > 38 ? 0.7 : 0.87)); if (grass > 0.4) world.thin((grass *= 0.78)); world.resize(forest.clientWidth, forest.clientHeight, ratio); } }
      }
    };
    requestAnimationFrame(frame); window.__walk = { travel, jump, go, leave, world, shot(x, t) { p = pT = x; for (let i = 0; i < (t || 30); i++) world.update(x, 0.05); world.render(0); }, get p() { return p; }, get pT() { return pT; } };
  } catch (err) { console.warn('3D forest unavailable:', err); flat(); }
})();
