// What the start page and the machine share: the string of language beads and what this browser remembers.
import { LANGS } from './machines.js';

export const LETTER = { en: 'A', hi: 'अ', bn: 'অ', mr: 'म', gu: 'અ', pa: 'ਅ', or: 'ଅ', ta: 'அ', te: 'అ', kn: 'ಅ', ml: 'അ' };
export const NAME = { en: 'English', hi: 'हिन्दी', bn: 'বাংলা', mr: 'मराठी', gu: 'ગુજરાતી', pa: 'ਪੰਜਾਬੀ', or: 'ଓଡ଼ିଆ', ta: 'தமிழ்', te: 'తెలుగు', kn: 'ಕನ್ನಡ', ml: 'മലയാളം' };
export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const mouse = matchMedia('(hover: hover) and (pointer: fine)').matches;

// ---------- memory: only in this browser, and only if it lets us ----------
export function recall(key, otherwise = null) { try { const v = localStorage.getItem(`viva-${key}`); return v === null ? otherwise : JSON.parse(v); } catch { return otherwise; } }
export function remember(key, value) { try { localStorage.setItem(`viva-${key}`, JSON.stringify(value)); } catch { /* private window */ } }

export function firstLang() {
  const q = new URLSearchParams(location.search).get('l'); if (LANGS.includes(q)) return q;
  let was = null; try { was = localStorage.getItem('viva-lang')?.replace(/"/g, ''); } catch { /* private window */ } if (LANGS.includes(was)) return was;
  return (navigator.languages ?? [navigator.language]).map((x) => x.slice(0, 2)).find((x) => x !== 'en' && LANGS.includes(x)) ?? 'en';
}

export function keepLang(l) { try { localStorage.setItem('viva-lang', l); } catch { /* private window */ } }

/** The string of beads at the top. On a phone it slides under the thumb. */
export function beads(box, pick) {
  for (const l of LANGS) {
    const b = document.createElement('button'); b.type = 'button'; b.dataset.l = l; b.dataset.touch = ''; b.textContent = LETTER[l]; b.title = NAME[l]; b.lang = l;
    b.setAttribute('role', 'radio'); b.setAttribute('aria-label', NAME[l]); b.onclick = () => pick(l); box.append(b);
  }
  box.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; e.preventDefault(); const all = [...box.children], i = (all.indexOf(document.activeElement) + d + all.length) % all.length; all[i].focus(); all[i].click(); });
  return (l) => {
    document.documentElement.lang = l;
    for (const b of box.children) { const on = b.dataset.l === l; b.setAttribute('aria-checked', on); b.tabIndex = on ? 0 : -1; if (on) box.scrollTo?.({ left: b.offsetLeft - (box.clientWidth - b.offsetWidth) / 2, behavior: calm ? 'auto' : 'smooth' }); }
  };
}
