// The page before the machine: three little windows that really run, and one guess.
import { el, set, clamp, lerp, r1, C } from './draw.js';
import { wheel, arch, cord, DEFS } from './wheel.js';
import { SCENES } from './scenes.js';
import { ICONS } from './icons.js';
import { Doll } from './doll.js';
import { Curtain } from './curtain.js';
import { WORDS } from './words.js';
import { beads, firstLang, remember, recall, calm } from './wall.js';

const $ = (s) => document.querySelector(s), all = (s) => [...document.querySelectorAll(s)];
$('#defs').innerHTML = DEFS;

// ---------- words ----------
let lang = firstLang(), picked = null;
const back = recall('seen', false); let near = false, shown = 'en';
const W = (k) => WORDS[lang][k];
function speakIn(l) {
  lang = l; string(l); all('[data-k]').forEach((e) => { e.textContent = W(e.dataset.k); });
  if (back) $('#skip').textContent = W('back');
  try { localStorage.setItem('viva-lang', l); } catch { /* private window */ }
  if (picked) tell(); why?.(W('why')); kept();
}
const string = beads($('#langs'), (l) => { if (l === lang) return; speakIn(l); her.yes(); her.push(60); });

// ---------- the three windows ----------
const svgs = all('#wins svg'), buttons = all('#wins button');
const spring = (o, to, dt, k = 60, d = 7) => { o.v += ((to - o.x) * k - o.v * d) * dt; o.x += o.v * dt; return o.x; };
const worlds = [];
let why = null;

/** 1. A wheel you can turn: the sun, and what it does. */
{
  const s = svgs[0], run = SCENES.drying(arch(s, C.lac, true)), g = el('g', { class: 'wheel', transform: 'translate(158 344)' }, s); el('circle', { r: 66, cx: 5, cy: 8, fill: 'url(#cast)' }, g);
  const { spin } = wheel(g, 56, [C.lac, C.turmeric], 'sun'), a = { x: 0.5, v: 0 }; let hand = null, to = 0.5, kept = 0;
  const angle = (e) => { const r = g.getBoundingClientRect(); return Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2) * 57.3; };
  g.addEventListener('pointerdown', (e) => { hand = angle(e); g.setPointerCapture(e.pointerId); show(0, true); e.preventDefault(); });
  g.addEventListener('pointermove', (e) => { if (hand === null) return; let d = angle(e) - hand; hand += d; if (d > 180) d -= 360; if (d < -180) d += 360; to = clamp(to + d / 130); kept = 5; });
  const drop = () => { hand = null; }; g.addEventListener('pointerup', drop); g.addEventListener('pointercancel', drop);
  worlds.push((t, dt, hot, T) => {
    if (kept > 0) { if (hand === null) kept -= dt; } else to = hot ? -0.55 + 1.5 * clamp(Math.sin(t * 1.75 - 0.9) * 0.5 + 0.5, 0, 1) : 0.5;
    const v = spring(a, to, dt, hand !== null ? 190 : 46, hand !== null ? 19 : 6); set(spin, { transform: `rotate(${r1(v * 130)})` });
    run({ sun: clamp(v), wind: 0, damp: 0, spread: 0, dry: clamp(v), cool: clamp(v) * 0.6 }, T, dt); return hot || kept > 0 || Math.abs(a.v) > 0.02;
  });
}

/** 2. She asks. He answers in pictures: the sun is why the shirt dries. */
{
  const s = svgs[1], g = arch(s, C.green, true); el('rect', { width: 330, height: 330, fill: '#3b2450' }, g); el('circle', { cx: 160, cy: 330, r: 190, fill: '#7a4a3a', opacity: 0.45 }, g);
  const she = new Doll(g, { x: 232, y: 338, scale: 0.6 }), he = new Doll(g, { x: 70, y: 340, scale: 0.42, student: true });
  const q = el('g', {}, s), qb = el('rect', { y: 12, height: 58, rx: 22, fill: C.ivory, stroke: C.ink, 'stroke-width': 4 }, q); el('path', { d: 'M220 64l10 32 20-32z', fill: C.ivory, stroke: C.ink, 'stroke-width': 4 }, q); el('path', { d: 'M217 58h36v9h-36z', fill: C.ivory }, q);
  const qt = el('text', { x: 196, y: 52, 'text-anchor': 'middle', style: 'font:800 32px Toy,sans-serif', fill: C.ink }, q);
  why = (text) => { qt.textContent = text; const w = Math.max(96, (qt.getComputedTextLength?.() || text.length * 17) + 40), x = clamp(226 - w / 2, 6, 322 - w); set(qb, { x: r1(x), width: r1(w) }); set(qt, { x: r1(x + w / 2) }); };
  const a = el('g', {}, s); el('path', { d: 'M52 158l14 26 18-26z', fill: C.ivory, stroke: C.ink, 'stroke-width': 4 }, a); el('rect', { x: -20, y: 86, width: 176, height: 76, rx: 26, fill: C.ivory, stroke: C.ink, 'stroke-width': 4 }, a); el('path', { d: 'M52 153h34v7h-34z', fill: C.ivory }, a);
  const l = { x: 18, y: 124, R: 22 }, r = { x: 118, y: 124, R: 22 }, line = cord(el('g', {}, a), l, r, 1); [[l, 'sun'], [r, 'dry']].forEach(([o, i]) => { el('circle', { cx: o.x, cy: o.y, r: 24, fill: '#fff', stroke: C.ink, 'stroke-width': 3 }, a); el('g', { transform: `translate(${o.x - 19} ${o.y - 19}) scale(.79)` }, a, ICONS[i]); });
  const pop = (e, p, x, y) => set(e, { transform: `translate(${x} ${y}) scale(${Math.max(0.001, r1(p * 100) / 100)}) translate(${-x} ${-y})`, opacity: p < 0.05 ? 0 : 1 });
  const p1 = { x: 1, v: 0 }, p2 = { x: 1, v: 0 }; let asked = false, told = false;
  worlds.push((t, dt, hot, T) => {
    const on1 = !hot || t > 0.25, on2 = !hot || t > 1.5; pop(q, spring(p1, on1 ? 1 : 0, dt, 170, 15), 232, 96); pop(a, spring(p2, on2 ? 1 : 0, dt, 170, 15), 68, 184);
    if (hot && t < 0.2) asked = told = false; if (hot && on1 && !asked) { asked = true; she.push(110); she.brow = 1; } if (hot && on2 && !told) { told = true; he.jump(); she.brow = 0; she.yes(); }
    she.level = hot && t > 0.25 && t < 0.9 ? 0.5 + 0.5 * Math.sin(t * 24) : 0; he.level = hot && t > 1.5 && t < 2.6 ? 0.5 + 0.5 * Math.sin(t * 21) : 0;
    she.lookAt([76, 170]); he.lookAt([232, 150]); she.tick(dt, T); he.tick(dt, T); line.forEach((e) => set(e, { 'stroke-dashoffset': r1(hot ? -T * 26 : 0) }));
    return hot || Math.abs(p1.v) + Math.abs(p2.v) > 0.02;
  });
}

/** 3. A wrong idea, running: more rain, drier shirt. */
{
  const s = svgs[2], run = SCENES.drying(arch(s, C.turmeric, true)), g = el('g', {}, s), A = { x: 76, y: 346, R: 48 }, B = { x: 240, y: 346, R: 48 }; const c = el('g', {}, g), twist = cord(c, A, B, 1);
  const spins = [[A, 'damp', [C.turmeric, C.lac]], [B, 'dry', ['#6d1f5e', C.turmeric]]].map(([o, i, p]) => { const w = el('g', { transform: `translate(${o.x} ${o.y})` }, g); el('circle', { r: 57, cx: 4, cy: 7, fill: 'url(#cast)' }, w); return wheel(w, o.R, p, i).spin; }), a = { x: 0.9, v: 0 };
  worlds.push((t, dt, hot, T) => {
    const v = clamp(spring(a, hot && t < 0.7 ? -0.25 : 0.92, dt, 30, 7.5), -1, 1); spins.forEach((e) => set(e, { transform: `rotate(${r1(v * 120)})` })); twist.forEach((e, i) => set(e, { 'stroke-dashoffset': r1((i ? 1 : -1) * v * 90) }));
    run({ sun: -0.2, wind: 0, damp: v, spread: 0, dry: v, cool: 0 }, T, dt); return hot || Math.abs(a.v) > 0.02;
  });
}

// ---------- her, at the door ----------
const doorSvg = $('#doll'), D = [140, 44, 226, 552];
{
  const [x, y, w, h] = D, d = `M${x} ${y + h}V${y + w * 0.42}C${x} ${y + w * 0.12} ${x + w * 0.3} ${y + w * 0.12} ${x + w / 2} ${y - 6} ${x + w * 0.7} ${y + w * 0.12} ${x + w} ${y + w * 0.12} ${x + w} ${y + w * 0.42}V${y + h}`, g = el('g', { class: 'frame' }, doorSvg);
  el('path', { d, fill: 'none', stroke: C.lime, 'stroke-width': 30, 'stroke-linejoin': 'round' }, g); el('path', { d, fill: 'none', stroke: C.green, 'stroke-width': 13, 'stroke-dasharray': '0.1 20', 'stroke-linecap': 'round' }, g); el('path', { d, fill: 'none', stroke: C.ink, 'stroke-width': 4 }, g);
}
const her = new Doll(doorSvg, { x: 200, y: 592, scale: 1.02 }), curtain = new Curtain($('#curtain'));
curtain.reset(1024);
const keepers = (n) => Array.from({ length: n }, (_, i) => i * 7);
$('.door').addEventListener('pointerdown', (e) => { if (e.target.closest('.head')) her.push(e.clientX < innerWidth * 0.8 ? 420 : -420); });
const small = matchMedia('(max-width:899px) and (orientation:portrait)');
let box = 0;
function place() {
  const r = doorSvg.getBoundingClientRect(), phone = small.matches; doorSvg.querySelector('.frame').style.display = phone ? 'none' : ''; set(doorSvg, { viewBox: phone ? '60 170 280 440' : '0 0 420 600' }); box = r.width; if (phone || !r.width) return;
  const k = Math.min(r.width / 420, r.height / 600), ox = (r.width - 420 * k) / 2, oy = (r.height - 600 * k) / 2; Object.assign($('#curtain').style, { left: `${ox + D[0] * k}px`, top: `${oy + (D[1] - 8) * k}px`, width: `${D[2] * k}px`, height: `${(D[3] + 8) * k}px` }); curtain.resize(D[2] * k, (D[3] + 8) * k, Math.min(2, devicePixelRatio || 1));
}
new ResizeObserver(place).observe($('.door')); small.addEventListener('change', place);

// ---------- which window is running ----------
let on = 0, since = 0, held = 0;
const PAUSE = [4.2, 4, 4.4], beadsLeft = [1024, 220, 12];
function show(i, byHand = false) {
  if (byHand) held = 6; if (i === on && !byHand) return; on = i; since = 0;
  buttons.forEach((b, k) => b.classList.toggle('on', k === i)); curtain.keep(keepers(beadsLeft[i])); point();
}
function point() {
  if (small.matches) return; const w = svgs[on].getBoundingClientRect(), m = doorSvg.getScreenCTM(); if (!m) return;
  const p = new DOMPoint(w.left + w.width / 2, w.top + w.height * 0.5).matrixTransform(m.inverse()); her.lookAt([p.x, p.y]); her.point([p.x, p.y]);
}
buttons.forEach((b, i) => { b.addEventListener('click', () => { show(i, true); since = 0; slide(i); }); b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') show(i, true); }); b.addEventListener('focus', () => { if (b.matches(':focus-visible')) show(i, true); }); });
const rail = $('#wins'); let mine = 0;
function slide(i) { if (!small.matches) return; mine = performance.now(); const li = rail.children[i]; rail.scrollTo({ left: li.offsetLeft - (rail.clientWidth - li.offsetWidth) / 2, behavior: calm ? 'auto' : 'smooth' }); }
rail.addEventListener('scroll', () => { if (!small.matches || performance.now() - mine < 700) return; const c = rail.scrollLeft + rail.clientWidth / 2, i = [...rail.children].reduce((b, li, k) => (Math.abs(li.offsetLeft + li.offsetWidth / 2 - c) < b[1] ? [k, Math.abs(li.offsetLeft + li.offsetWidth / 2 - c)] : b), [0, 1e9])[0]; if (i !== on) show(i, true); else held = 6; }, { passive: true });

// ---------- one guess ----------
let go = null; const swings = $('#swings'), riders = [];
{
  el('path', { d: 'M20 70q150-34 300-14t300-12', fill: 'none', stroke: C.woodDark, 'stroke-width': 26, 'stroke-linecap': 'round' }, swings); el('path', { d: 'M20 64q150-34 300-14t300-12', fill: 'none', stroke: C.wood, 'stroke-width': 7, 'stroke-linecap': 'round' }, swings);
  for (const [x, k, shirt] of [[178, 1.3, C.green], [462, 0.78, C.turmeric]]) {
    el('ellipse', { cx: x, cy: 446, rx: 80 * k, ry: 11, fill: 'rgba(10,14,50,.34)' }, swings); const g = el('g', {}, swings), L = 300;
    for (const d of [-34, 34]) el('path', { d: `M${d} 0V${L}`, stroke: C.lime, 'stroke-width': 5 }, g);
    const p = el('g', { transform: `translate(0 ${L}) scale(${k})` }, g), ink = { stroke: C.ink, 'stroke-width': 3.5, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' };
    el('path', { d: 'M-17 -6v40M15 -6v40', stroke: C.ink, 'stroke-width': 17, 'stroke-linecap': 'round', fill: 'none' }, p); el('path', { d: 'M-17 -6v40M15 -6v40', stroke: C.indigo, 'stroke-width': 11, 'stroke-linecap': 'round', fill: 'none' }, p);
    el('path', { d: 'M-27 -2q-3-44 7-58h38q10 14 7 58z', fill: shirt, ...ink }, p); el('path', { d: `M-22 -50L${-34 / k} -66M20 -50L${34 / k} -66`, stroke: C.skin, 'stroke-width': 9, 'stroke-linecap': 'round' }, p);
    el('circle', { cx: 0, cy: -88, r: 26, fill: C.skin, ...ink }, p); el('path', { d: 'M-27 -90a27 27 0 0 1 54 0q-10-12-18-13-10 7-20 4-9 1-16 9z', fill: C.ink }, p); el('circle', { cx: -9, cy: -85, r: 3, fill: C.ink }, p); el('circle', { cx: 9, cy: -85, r: 3, fill: C.ink }, p);
    if (k > 1) el('path', { d: 'M-12 -74q6-7 12-2 6-5 12 2-6 5-12 1-6 4-12-1z', fill: C.ink }, p); else el('path', { d: 'M-7 -74q7 6 14 0', fill: 'none', ...ink }, p);
    el('rect', { x: -46 / k, y: -4, width: 92 / k, height: 12, rx: 5, fill: C.lac, ...ink }, p);
    riders.push({ g, x, tally: el('g', { transform: `translate(${x - 58} 474)` }, swings), n: 0 });
  }
}
function tell() { $('#told').textContent = W(picked === 'c' ? 'g.yes' : 'g.no'); }
all('#picks button').forEach((b) => { b.onclick = () => { if (picked) return; picked = b.dataset.v; b.setAttribute('aria-pressed', true); $('#picks').classList.add('done'); all('#picks button').forEach((x) => { if (x !== b) x.disabled = true; }); go = 0; tell(); $('#tell').hidden = false; }; });
function swing(dt) {
  if (go === null) { riders.forEach((r) => set(r.g, { transform: `translate(${r.x} 64)` })); return; }
  go += dt; const w = 6.283 / 2.1, a = 19 * Math.cos(w * go) * Math.min(1, go * 6), n = Math.min(10, Math.floor(go / 2.1));
  riders.forEach((r) => { set(r.g, { transform: `translate(${r.x} 64) rotate(${r1(calm ? 0 : a)})` }); while (r.n < n) { const i = r.n % 5, x = Math.floor(r.n / 5) * 62; el('path', { d: i < 4 ? `M${x + i * 11} 0v32` : `M${x - 7} 26L${x + 40} 6`, stroke: C.turmeric, 'stroke-width': 6, 'stroke-linecap': 'round' }, r.tally); r.n++; } });
}

// ---------- the picture you leave with, in your own language ----------
async function kept() {
  if (!near || shown === lang) return; const l = shown = lang, img = $('#kept');
  try {
    if (l === 'en') { img.src = 'start/keepsake.webp'; return; }
    const [{ keepsake }, { MACHINES }, r] = await Promise.all([import('./keepsake.js'), import('./machines.js'), fetch(`data/${l}.json`)]), t = (await r.json()).machines.drying, m = MACHINES.drying;
    const pic = await keepsake({ machine: 'drying', cords: m.links.map((k) => (k.from === 'damp' ? 'fixed' : 'held')), names: Object.fromEntries(m.wheels.map((w) => [w, t[`${w}.n`]])), title: t.ask, words: WORDS[l] }); if (l === lang) img.src = URL.createObjectURL(pic);
  } catch (e) { console.warn(e); }                     // the English picture stays
}
new IntersectionObserver((es, o) => { if (es[0].isIntersecting) { near = true; o.disconnect(); kept(); } }, { rootMargin: '500px' }).observe($('#leave'));

// ---------- the clock ----------
const seen = new Map(); const eye = new IntersectionObserver((es) => es.forEach((e) => { seen.set(e.target, e.isIntersecting); }));
[$('#wins'), $('.her'), swings].forEach((e) => eye.observe(e));
let then = performance.now(), T = 0; const still = [false, false, false];
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(0.033, (now - then) / 1000); then = now; T += dt;
  if (seen.get($('#wins')) !== false) {
    since += dt; if (held > 0) held -= dt; else if (since > PAUSE[on]) { const n = (on + 1) % 3; if (!small.matches || scrollY < 200) { show(n); slide(n); } else since = 0; }
    worlds.forEach((f, i) => { const hot = i === on; if (hot || !still[i]) still[i] = !f(since, dt, hot, T); });
  }
  if (seen.get($('.her')) !== false) { her.tick(dt, T); if (!small.matches) curtain.tick(dt, T, calm); }
  if (seen.get(swings)) swing(dt);
}
speakIn(lang); place(); buttons[0].classList.add('on');
if (calm) { worlds.forEach((f) => { for (let i = 0; i < 90; i++) f(9, 0.033, false, 3); }); her.tick(0.016, 0); curtain.tick(0.016, 0, true); swing(0); buttons.forEach((b) => b.classList.add('on')); all('#picks button').forEach((b) => b.addEventListener('click', () => { for (let i = 0; i < 500; i++) swing(0.033); })); }
else { requestAnimationFrame(frame); setTimeout(point, 300); }
document.fonts?.ready.then(() => why(W('why')));

// ---------- in ----------
const enter = () => { remember('seen', true); };
all('a[href^="play"]').forEach((a) => a.addEventListener('click', enter));
addEventListener('keydown', (e) => { if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return; if (e.key === 'Escape' || (e.key === 'Enter' && !e.target.closest?.('a,button,input'))) { e.preventDefault(); $('#go').click(); } });
new IntersectionObserver((es) => $('.thumb').classList.toggle('away', es[0].isIntersecting)).observe($('#last .go'));
addEventListener('pageshow', (e) => { if (e.persisted) { then = performance.now(); } });
requestIdleCallback?.(() => { for (const h of ['play.html', `data/${lang}.json`, 'src/app.js']) { const k = document.createElement('link'); k.rel = 'prefetch'; k.href = h; document.head.append(k); } });
