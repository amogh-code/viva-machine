// One lacquered wooden wheel, used on the board and on the start page.
import { el, r1, C } from './draw.js';
import { ICONS } from './icons.js';

/** Draws into g. Returns the part that turns. */
export function wheel(g, R, [c1, c2], icon) {
  const spin = el('g', {}, g);
  el('circle', { r: R, fill: c1, stroke: C.ink, 'stroke-width': 3.5 }, spin);
  el('circle', { r: R * 0.9, fill: 'none', stroke: c2, 'stroke-width': 3 }, spin);
  const n = 12; for (let i = 0; i < n; i++) el('path', { d: `M0 ${r1(-R * 0.85)}q${r1(R * 0.11)} ${r1(R * 0.1)} 0 ${r1(R * 0.21)}q${r1(-R * 0.11)} ${r1(-R * 0.11)} 0 ${r1(-R * 0.21)}z`, fill: c2, transform: `rotate(${(i + 0.5) * (360 / n)})` }, spin);
  el('circle', { cy: -R * 0.99, r: R * 0.15, fill: C.lime, stroke: C.ink, 'stroke-width': 3 }, spin); el('circle', { cy: -R * 0.99 - 2, cx: -2, r: R * 0.05, fill: '#fff' }, spin);
  el('circle', { r: R * 0.6, fill: C.ivory, stroke: C.ink, 'stroke-width': 3 }, g);
  const ic = el('g', { transform: `scale(${r1(R * 0.92) / 48}) translate(-24 -24)` }, g, ICONS[icon] ?? '');
  el('circle', { r: R, fill: 'url(#gloss)', 'pointer-events': 'none' }, g);
  return { spin, ic };
}

export const WINDOW = 'M0 322V128C0 74 44 66 84 44 118 26 140 18 158 0 176 18 198 26 232 44 272 66 316 74 316 128V322Z';
export const DEFS = `<radialGradient id="gloss" cx=".34" cy=".26" r=".9"><stop offset="0" stop-color="#fff" stop-opacity=".62"/><stop offset=".22" stop-color="#fff" stop-opacity=".13"/><stop offset=".62" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#0a0e3a" stop-opacity=".42"/></radialGradient>
<radialGradient id="cast"><stop offset=".72" stop-color="#0a0f3c" stop-opacity=".5"/><stop offset="1" stop-color="#0a0f3c" stop-opacity="0"/></radialGradient><clipPath id="arch"><path d="${WINDOW}"/></clipPath>`;

/** The carved arch around a scene. Returns the group the scene is drawn in. */
export function arch(s, trim, sill = false) {
  el('path', { d: WINDOW, fill: 'none', stroke: 'rgba(10,15,60,.4)', 'stroke-width': 32, transform: 'translate(5 9)' }, s);
  el('path', { d: WINDOW, fill: C.lime, stroke: C.lime, 'stroke-width': 28, 'stroke-linejoin': 'round' }, s);
  el('path', { d: WINDOW, fill: 'none', stroke: trim, 'stroke-width': 13, 'stroke-dasharray': '.1 21', 'stroke-linecap': 'round' }, s);
  const inner = el('g', { transform: 'translate(-2 2)' }, el('g', { 'clip-path': 'url(#arch)' }, s));
  el('path', { d: WINDOW, fill: 'none', stroke: C.ink, 'stroke-width': 5 }, s);
  if (sill) el('path', { d: 'M-24 322h364v20q-182 10-364 0z', fill: C.lime, stroke: 'rgba(24,32,90,.35)', 'stroke-width': 2 }, s);
  return inner;
}

/** A cotton cord between two wheels, as two paths. open: both turn the same way. */
export function cord(g, a, b, sign) {
  const line = (x1, y1, x2, y2) => [[C.ivory, 8, ''], ['#a8782f', 8, '2.2 7']].map(([c, w, dash]) => el('path', { d: `M${r1(x1)} ${r1(y1)}L${r1(x2)} ${r1(y2)}`, stroke: c, 'stroke-width': w, 'stroke-dasharray': dash }, g))[1];
  const th = Math.atan2(b.y - a.y, b.x - a.x), n = [-Math.sin(th), Math.cos(th)], ra = a.R * 0.93, rb = b.R * 0.93, k = sign < 0 ? -1 : 1;
  return [1, -1].map((s) => line(a.x + n[0] * ra * s, a.y + n[1] * ra * s, b.x + n[0] * rb * s * k, b.y + n[1] * rb * s * k));
}
