// What the pages around the machine share: the string of beads and hanging tags, the words, and Start under the thumb.
import { WORDS } from './words.js';
import { beads, firstLang, keepLang, remember, calm, mouse } from './wall.js';

const $ = (s) => document.querySelector(s), all = (s) => [...document.querySelectorAll(s)];

/**
 * Put the page into the reader's language and keep it there.
 * more: extra words by language. said(lang): called after every change, and once at the start.
 */
export function words({ more = {}, said = () => {} } = {}) {
  let lang = firstLang(); const W = (k) => more[lang]?.[k] ?? WORDS[lang][k];
  const speakIn = (l) => { lang = l; mark(l); keepLang(l); all('[data-k]').forEach((e) => { e.textContent = W(e.dataset.k); }); said(l, W); };
  const mark = beads($('#langs'), (l) => { if (l !== lang) speakIn(l); }); speakIn(lang);
  return { W, get lang() { return lang; } };
}

// ---------- the tags swing like something hung on a thread ----------
if (mouse && !calm) {
  const tags = all('#tags a').map((e, i) => ({ e, a: 0, v: 26 + i * 9 })); let then = 0, awake = false;
  const wake = () => { if (!awake) { awake = true; then = performance.now(); requestAnimationFrame(swing); } };
  function swing(now) {
    const dt = Math.min(0.033, (now - then) / 1000); then = now; let busy = false;
    for (const t of tags) { t.v += (-t.a * 90 - t.v * 2.6) * dt; t.a += t.v * dt; if (Math.abs(t.a) + Math.abs(t.v) > 0.15) busy = true; else t.a = t.v = 0; t.e.style.setProperty('--a', `${t.a.toFixed(2)}deg`); }
    if (busy) requestAnimationFrame(swing); else awake = false;
  }
  for (const t of tags) t.e.addEventListener('pointermove', (e) => { t.v = Math.max(-90, Math.min(90, t.v - e.movementX * 5)); wake(); });
  setTimeout(wake, 200);
}

// ---------- on a phone the tags wait behind a wheel ----------
const menu = $('#menu');
if (menu) {
  const open = (on) => { document.documentElement.classList.toggle('open', on); menu.setAttribute('aria-expanded', on); };
  menu.onclick = () => { const on = menu.getAttribute('aria-expanded') !== 'true'; open(on); if (on) $('#tags a').focus({ preventScroll: true }); };
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') { e.stopImmediatePropagation(); open(false); menu.focus(); } }, true);
  document.addEventListener('pointerdown', (e) => { if (!e.target.closest('#tags,#menu')) open(false); });
  addEventListener('pageshow', () => open(false));
}

all('a[href^="play"]').forEach((a) => a.addEventListener('click', () => remember('seen', true)));
