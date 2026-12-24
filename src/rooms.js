// Three small pictures behind the arches: what you get, what we believe, how it is made.
import { el, set, clamp, r1, C } from './draw.js';
import { arch, cord, wheel } from './wheel.js';
import { spring } from './hand.js';

const ink = { stroke: C.ink, 'stroke-width': 5, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' };

/** A right answer on a peg. Look closer and its tick falls off. */
function sheet(g) {
  el('rect', { width: 330, height: 330, fill: '#1b6b7a' }, g); el('path', { d: 'M-10 96q170 26 340 0', fill: 'none', stroke: C.lime, 'stroke-width': 5 }, g);
  const p = el('g', {}, g); el('path', { d: 'M-72 0H72V176H-72z', fill: C.ivory, ...ink }, p); for (const y of [44, 72, 100, 128]) el('path', { d: `M-52 ${y}H${y === 128 ? 6 : 52}`, stroke: '#9fb0dd', 'stroke-width': 7, 'stroke-linecap': 'round' }, p);
  for (const x of [-46, 46]) el('path', { d: `M${x - 7} -20h14v34h-14z`, fill: C.turmeric, ...ink, 'stroke-width': 4 }, p);
  const tick = el('path', { d: 'M-34 4l24 28L38 -30', fill: 'none', stroke: C.green, 'stroke-width': 19, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g), a = { x: 0, v: 0 }; let fall = 0;
  return (t, dt, hot) => {
    fall = hot ? Math.min(1.5, fall + dt * 1.4) : Math.max(0, fall - dt * 5); const f = clamp(fall - 0.25, 0, 2); spring(a, hot && fall < 0.3 ? 9 : Math.sin(t * 1.3) * 2, dt, 40, 3);
    set(p, { transform: `translate(158 114) rotate(${r1(a.x)})` }); set(tick, { transform: `translate(${r1(176 + f * 40)} ${r1(212 + f * f * 210)}) rotate(${r1(f * 70)})` });
  };
}
/** Left, a cross. Right, the same idea as a wheel that turns. */
function take(g) {
  el('rect', { width: 160, height: 330, fill: C.ivory }, g); el('rect', { x: 160, width: 170, height: 330, fill: '#5a1f4c' }, g); el('path', { d: 'M160 0V330', stroke: C.ink, 'stroke-width': 5 }, g);
  const x = el('g', { stroke: C.lac, 'stroke-width': 22, 'stroke-linecap': 'round', fill: 'none' }, g); el('path', { d: 'M46 150L118 246' }, x); el('path', { d: 'M120 146L42 250' }, x);
  const A = { x: 238, y: 126, R: 44 }, B = { x: 238, y: 262, R: 44 }, twist = cord(el('g', {}, g), A, B, 1), w = [[A, 'damp', [C.turmeric, C.lac]], [B, 'dry', [C.green, C.turmeric]]].map(([o, i, p]) => wheel(el('g', { transform: `translate(${o.x} ${o.y})` }, g), o.R, p, i).spin), a = { x: 0, v: 0 };
  return (t, dt, hot) => { const v = spring(a, hot ? Math.sin(t * 2.4) * 110 : Math.sin(t * 0.9) * 26, dt, 50, 8); w.forEach((e) => set(e, { transform: `rotate(${r1(v)})` })); twist.forEach((e, i) => set(e, { 'stroke-dashoffset': r1((i ? 1 : -1) * v * 0.72) })); };
}
/** Strings of beads. Most of them fall. */
function beads(g) {
  el('rect', { width: 330, height: 330, fill: '#121a4d' }, g); const all = [], col = [C.lac, C.turmeric, C.green, C.ivory, '#7a2468'];
  for (let c = 0; c < 9; c++) { const s = el('g', {}, g), x = 24 + c * 33.5; el('path', { d: `M${x} 0V330`, stroke: C.lime, 'stroke-width': 2, opacity: 0.5 }, s); for (let r = 0; r < 9; r++) all.push({ x, y: 30 + r * 34, k: (c * 7 + r * 5) % 11 === 3, d: ((c * 13 + r * 29) % 17) / 40, e: el('circle', { r: 13, fill: col[(c * 3 + r * 2) % 5], stroke: C.ink, 'stroke-width': 3.5 }, g) }); }
  let f = 0;
  return (t, dt, hot) => { f = hot ? Math.min(2, f + dt * 1.5) : Math.max(0, f - dt * 4); for (const b of all) { const q = b.k ? 0 : Math.max(0, f - b.d); set(b.e, { cx: r1(b.x + (q ? 0 : Math.sin(t * 1.1 + b.x * 0.02 + b.y * 0.006) * b.y * 0.012)), cy: r1(b.y + q * q * 420) }); } };
}

export const ROOMS = [[sheet, C.turmeric], [take, C.lac], [beads, C.green]].map(([draw, trim]) => (svg) => draw(arch(svg, trim, true)));
