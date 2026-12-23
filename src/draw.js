// Small helpers for drawing with SVG.
const NS = 'http://www.w3.org/2000/svg';

export function el(tag, attrs = {}, parent = null, html = '') {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (html) e.innerHTML = html;
  parent?.appendChild(e);
  return e;
}
/** Set attributes, but leave the page alone when nothing changed. */
export const set = (e, attrs) => { const was = e.was_ ??= {}; for (const k in attrs) if (was[k] !== attrs[k]) e.setAttribute(k, was[k] = attrs[k]); };
export const clamp = (x, a = -1, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const r1 = (x) => Math.round(x * 10) / 10;
export const mix = (a, b, t) => {
  const p = (h) => (h[0] === '#' ? [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) : h.match(/\d+/g).map(Number));
  const x = p(a), y = p(b);
  return `rgb(${x.map((v, i) => Math.round(lerp(v, y[i], clamp(t, 0, 1)))).join(',')})`;
};
/** Repeatable scatter of n points. */
export function scatter(n, seed = 7) {
  let a = seed;
  const r = () => { a = (a * 16807) % 2147483647; return a / 2147483647; };
  return Array.from({ length: n }, () => [r(), r(), r()]);
}
export const poly = (pts) => 'M' + pts.map((p) => `${r1(p[0])} ${r1(p[1])}`).join('L');

export const C = {
  wall: '#2f54bd', wallLight: '#4a72d8', wallDark: '#1d3691', lime: '#f4efdf', ivory: '#fff4d6', ink: '#18205a',
  turmeric: '#f6bd12', lac: '#c5162e', green: '#1b8a59', wood: '#c58a4d', woodDark: '#7b4a24', skin: '#a9683a', indigo: '#232c7c', night: '#121a4d',
};
