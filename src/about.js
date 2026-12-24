// Why it exists: a cross beside a wheel you can turn, five old steps, and what it cannot do.
import { el, set, clamp, r1, C } from './draw.js';
import { cord, DEFS } from './wheel.js';
import { Idea } from './idea.js';
import { live, turnable, spring } from './hand.js';
import { calm } from './wall.js';
import { PAGES } from './page-words.js';
import { words } from './site.js';

const $ = (s) => document.querySelector(s); document.querySelector('#defs').innerHTML = DEFS; let W;

// ---------- the same wrong idea, crossed out and switched on ----------
const idea = new Idea($('#idea'), { hint: true }); let to = 0.2, idle = 0;
const hand = turnable(idea.damp.g, { turn: (d) => { idea.found(); to = clamp(to + d); idle = 6; hand.say(to); rest(); } });
const rest = live($('#take'), (dt, t) => { if (idle > 0) { if (!hand.held) idle -= dt; } else to = calm ? 0.9 : 0.15 + 0.8 * Math.sin(t * 0.95); idea.tick(dt, t, to, idle > 0); }, { settle: 90 });
const cross = $('.paper'); cross.addEventListener('click', () => { cross.classList.remove('again'); void cross.offsetWidth; cross.classList.add('again'); });

// ---------- fire on the hill, in five steps ----------
const s = $('#hill'), ink = { stroke: C.ink, 'stroke-width': 4, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' };
el('clipPath', { id: 'pane' }, s).append(el('rect', { x: 6, y: 6, width: 888, height: 458, rx: 34 })); const g = el('g', { 'clip-path': 'url(#pane)' }, s);
el('rect', { width: 900, height: 470, fill: '#f0a24a' }, g); el('rect', { width: 900, height: 200, fill: '#e58a5d' }, g); el('circle', { cx: 470, cy: 236, r: 58, fill: '#fbe3a0' }, g); el('path', { d: 'M0 330q120-70 260-34t250-26 390 20v190H0z', fill: '#b0563f' }, g);
const hillSmoke = el('g', {}, g), hill = el('g', {}, g); el('path', { d: 'M470 470C560 400 604 196 700 178c86 8 120 190 220 250v60z', fill: '#4a6b46', ...ink }, hill); el('path', { d: 'M640 262q22 26 60 12t60 24M600 340q50 24 100 6t120 26', fill: 'none', stroke: '#38543a', 'stroke-width': 7, 'stroke-linecap': 'round' }, hill);
for (const [x, y] of [[610, 380], [664, 330], [782, 356], [842, 404], [724, 402]]) { el('path', { d: `M${x} ${y}v26`, stroke: C.woodDark, 'stroke-width': 7 }, hill); el('circle', { cx: x, cy: y - 8, r: 19, fill: '#2f7a4b', ...ink, 'stroke-width': 3 }, hill); }
const flame = (parent, x, y, k) => { const f = el('g', { transform: `translate(${x} ${y}) scale(${k})` }, parent), a = el('path', { d: 'M0 0C-34-8-34-44-14-62-14-44-4-42 0-52 6-72 0-84-4-94 26-82 40-44 28-18 22-4 12 0 0 0z', fill: C.lac, ...ink }, f), b = el('path', { d: 'M0-4C-16-8-14-28-2-40 0-28 14-26 12-12 10-5 6-4 0-4z', fill: C.turmeric }, f); return { f, a, b }; };
const guess = el('path', { d: 'M700 180c-41-10-41-53-17-74 0 21 12 24 17 12 7-24 0-38-5-50 31 14 48 60 34 91-7 17-19 21-29 21z', fill: 'rgba(255,244,214,.25)', stroke: C.ivory, 'stroke-width': 6, 'stroke-dasharray': '12 11', 'stroke-linecap': 'round' }, g), real = flame(g, 702, 184, 1.25);
// a kitchen everyone knows
const kitchen = el('g', {}, g); el('path', { d: 'M42 470V236h300v234z', fill: '#e8c98f', ...ink }, kitchen); el('path', { d: 'M14 244L192 118l178 126z', fill: '#a14a2c', ...ink }, kitchen); el('path', { d: 'M58 230h268M96 202h192M136 174h112', stroke: '#7d341d', 'stroke-width': 5, 'stroke-linecap': 'round' }, kitchen); el('path', { d: 'M78 470V274h228v196z', fill: '#5a2b35', ...ink }, kitchen);
const homeFire = flame(kitchen, 192, 432, 0.62), pot = el('g', {}, kitchen); el('path', { d: 'M126 442q0-30 26-30h12v30zM258 442q0-30-26-30h-12v30z', fill: '#a8644a', ...ink }, kitchen); el('path', { d: 'M132 372q-4 46 60 46t60-46z', fill: C.turmeric, ...ink }, pot); el('path', { d: 'M124 370h136', ...ink, 'stroke-width': 9 }, pot); el('path', { d: 'M78 444h228v26H78z', fill: '#7b4a24', ...ink }, kitchen);
const homeSmoke = el('g', {}, g), rope = el('g', {}, g), twist = cord(rope, { x: 236, y: 96, R: 15 }, { x: 640, y: 82, R: 15 }, 1);
const puffs = (parent, x, y, n, h) => Array.from({ length: n }, (_, i) => ({ e: el('circle', { fill: '#efe6dc', stroke: 'rgba(24,32,90,.45)', 'stroke-width': 3 }, parent), x, y, h, q: i / n }));
const A = puffs(hillSmoke, 704, 186, 7, 190), B = puffs(homeSmoke, 236, 178, 5, 150);
const drift = (ps, dt, on) => ps.forEach((p) => { p.q = (p.q + dt * 0.17) % 1; const q = p.q; set(p.e, { cx: r1(p.x + Math.sin(q * 7) * 13 + q * 24), cy: r1(p.y - q * p.h), r: r1((10 + q * 26) * on), opacity: r1(clamp((1 - q) * 2.4, 0, 1) * 10) / 10 }); });
// what each step lights up: the guess, hill smoke, kitchen, the cord between them, the real fire
const STEPS = [[1, 0, 0, 0, 0], [1, 1, 0, 0, 0], [0, 0, 1, 0, 0], [0, 1, 1, 1, 0], [0, 1, 0, 0, 1]], now = STEPS[0].map((x) => ({ x, v: 0 }));
let step = 0, since = 0, touched = false; const five = $('#five');
for (let i = 0; i < 5; i++) { const b = document.createElement('button'); b.type = 'button'; b.dataset.touch = ''; b.textContent = i + 1; b.onclick = () => { touched = true; go(i); }; five.append(b); }
five.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; e.preventDefault(); touched = true; go((step + d + 5) % 5); five.children[step].focus(); });
s.addEventListener('click', () => { touched = true; go((step + 1) % 5); });
function go(i) { step = i; since = 0; [...five.children].forEach((b, k) => b.setAttribute('aria-pressed', k === i)); $('#line').textContent = W(`a.n${i + 1}`); settle(); }
const settle = live(s, (dt, t) => {
  since += dt; if (!touched && !calm && since > 4.2) go((step + 1) % 5);
  const [a, b, c, d, e] = now.map((o, i) => clamp(spring(o, STEPS[step][i], dt, 70, 12), 0, 1.15)), op = (x) => r1(clamp(x, 0, 1) * 10) / 10;
  set(guess, { opacity: op(a) }); drift(A, dt, b); drift(B, dt, c); set(kitchen, { opacity: r1((0.42 + 0.58 * clamp(c, 0, 1)) * 100) / 100 }); set(rope, { opacity: op(d) }); twist.forEach((x) => set(x, { 'stroke-dashoffset': r1(-t * 30) }));
  set(real.f, { transform: `translate(702 184) scale(${r1(1.25 * Math.max(0.001, e) * 100) / 100} ${r1(1.25 * Math.max(0.001, e) * (1 + Math.sin(t * 9) * 0.05) * 100) / 100})`, opacity: op(e * 3) }); set(homeFire.f, { transform: `translate(192 432) scale(.62 ${r1((0.62 + Math.sin(t * 10) * 0.05) * 100) / 100})`, opacity: op(c) });
  set(hill, { opacity: r1((step === 2 ? Math.max(0.55, 1 - c * 0.45) : 1) * 100) / 100 });
}, { settle: 60 });

words({ more: PAGES, said: (l, w) => { W = w; go(step); idea.damp.g.setAttribute('aria-label', W('a.idea')); } });
