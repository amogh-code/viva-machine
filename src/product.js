// What you get: a right answer that cannot stand up to "why", then the machine in real pictures.
import { el, set, clamp, C } from './draw.js';
import { wheel, DEFS } from './wheel.js';
import { Doll } from './doll.js';
import { Shelf } from './shelf.js';
import { spring, live } from './hand.js';
import { calm, NAME } from './wall.js';
import { LANGS } from './machines.js';
import { WORDS } from './words.js';
import { PAGES } from './page-words.js';
import { words } from './site.js';

const $ = (s) => document.querySelector(s), all = (s) => [...document.querySelectorAll(s)];
$('#defs').innerHTML = DEFS; let W, lang;

// ---------- the answer sheet: keep asking why ----------
const she = new Doll($('#she'), { x: 210, y: 592, scale: 1 }), page = $('#sheet'), tick = $('#tick'), sway = { x: calm ? 0 : 7, v: 0 }; let step = 0, gone = 0;
const LINES = ['p.2', 'p.3', null];
function lines() {
  $('#lines').innerHTML = ''; ['p.1', ...LINES.slice(0, step)].forEach((k, i) => {
    const li = document.createElement('li'); if (i) { const b = document.createElement('b'); b.textContent = W('why'); li.append(b); } li.append(k ? W(k) : '…'); if (i === step && i) li.className = 'new'; $('#lines').append(li);
  });
}
$('#whys').onclick = () => {
  if (step >= LINES.length) return; step++; lines(); sway.v += 60 * (step % 2 ? 1 : -1); she.push(140); she.brow = 1; tick.classList.toggle('loose', step === 2);
  if (step < LINES.length) return;
  gone = 0.001; tick.classList.remove('loose'); $('#whys').classList.add('spent'); $('#whys').disabled = true; setTimeout(() => { $('#end').hidden = false; she.yes(); she.brow = 0; }, calm ? 0 : 900); rest();
};
$('#she').addEventListener('pointerdown', () => she.push(420));
const rest = live($('#problem'), (dt, t) => {
  spring(sway, calm ? 0 : Math.sin(t * 0.9) * 0.9, dt, 26, 1.7); page.style.transform = `rotate(${sway.x.toFixed(2)}deg)`;
  if (gone) { gone += dt; const f = gone, y = 620 * f * f - 90 * f; tick.style.transform = `translate(${(f * 60).toFixed(1)}px,${y.toFixed(1)}px) rotate(${(f * 130).toFixed(1)}deg)`; tick.style.opacity = clamp(2.4 - f * 2, 0, 1); }
  she.level = 0; she.lookAt([innerWidth > 899 ? -300 : 60, 300]); she.tick(dt, t);
});

// ---------- three steps, three real pictures ----------
const steps = all('#steps li'), rail = $('#steps ol'), narrow = matchMedia('(max-width:899px) and (orientation:portrait)');
const spins = steps.map((li, i) => { const s = li.querySelector('svg'); return wheel(s, 26, [[C.lac, C.turmeric], [C.green, C.turmeric], [C.turmeric, C.lac]][i], ['sun', 'dry', 'damp'][i]).spin; });
const turn = { x: 0, v: 0 }; let on = 0, touched = false, since = 0;
function show(i) { on = i; since = 0; steps.forEach((li, k) => { li.classList.toggle('on', k === i); li.querySelector('button').setAttribute('aria-pressed', k === i); }); }
steps.forEach((li, i) => { const b = li.querySelector('button'); b.onclick = () => { touched = true; show(i); if (narrow.matches) rail.scrollTo({ left: li.offsetLeft - (rail.clientWidth - li.offsetWidth) / 2, behavior: calm ? 'auto' : 'smooth' }); }; b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { touched = true; show(i); } }); });
rail.addEventListener('keydown', (e) => { const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (!d) return; e.preventDefault(); touched = true; const i = (on + d + 3) % 3; show(i); steps[i].querySelector('button').focus({ preventScroll: !narrow.matches }); });
rail.addEventListener('scroll', () => { if (!narrow.matches) return; const c = rail.scrollLeft + rail.clientWidth / 2, i = steps.map((li) => Math.abs(li.offsetLeft + li.offsetWidth / 2 - c)).reduce((b, d, k, a) => (d < a[b] ? k : b), 0); if (i !== on) show(i); }, { passive: true });
live(rail, (dt) => { since += dt; if (!touched && !calm && !narrow.matches && since > 4) show((on + 1) % 3); spring(turn, on * 120, dt, 44, 7); spins.forEach((s) => set(s, { transform: `rotate(${turn.x.toFixed(1)})` })); });
function shots() { steps.forEach((li, i) => { const n = ['move', 'why', 'run'][i]; li.querySelector('source').srcset = `shots/${lang}/${n}-p.webp`; li.querySelector('img').src = `shots/${lang}/${n}.webp`; }); }
show(0);

// ---------- six machines, each a way in ----------
const shelf = new Shelf($('#shelf'), { href: (id) => `play.html?m=${id}` }); live($('#shelf'), (dt, t) => shelf.tick(dt, t));

// ---------- one word in eleven languages ----------
let voice = null, calling = null;
const says = LANGS.map((l, i) => {
  const b = document.createElement('button'); b.type = 'button'; b.dataset.touch = ''; b.lang = l; b.style.setProperty('--c', [C.lac, C.green, '#7a2468', C.turmeric][i % 4]); if (i % 4 === 3) b.classList.add('pale');
  const w = document.createElement('b'), n = document.createElement('small'); w.textContent = WORDS[l].why; n.textContent = NAME[l]; b.append(w, n); $('#says').append(b);
  b.onclick = async () => {
    says.forEach((x) => x.classList.remove('on', 'bad')); b.classList.add('on'); const me = calling = {};
    try { if (!voice) { const { Voice } = await import('./voice.js'); voice = new Voice(); } voice.muted = false; voice.wake(true); if (voice.ctx?.state === 'suspended') await voice.ctx.resume(); const ok = await voice.speak(l, 'drying', ['common:why']); if (calling === me) { b.classList.remove('on'); if (!ok) b.classList.add('bad'); } }
    catch (e) { console.warn(e); b.classList.remove('on'); b.classList.add('bad'); }
  }; return b;
});

// ---------- the picture you leave with ----------
let near = false, shown = 'en', url = null;
async function keepsake() { if (!near || shown === lang) return; const l = shown = lang; try { const { kept } = await import('./kept.js'), src = await kept(l, W); if (l !== lang) return; if (url) URL.revokeObjectURL(url); url = src.startsWith('blob') ? src : null; $('#kept').src = src; } catch (e) { console.warn(e); /* the English picture stays */ } }
new IntersectionObserver((es, o) => { if (es[0].isIntersecting) { near = true; o.disconnect(); keepsake(); } }, { rootMargin: '500px' }).observe($('#keep'));

words({ more: PAGES, said: (l, w) => { lang = l; W = w; lines(); shots(); shelf.words((id) => W(`ask.${id}`)); shelf.garlands(); keepsake(); } });
