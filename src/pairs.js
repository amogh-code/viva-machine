// The three cords, each between two wheels. Turn the red one and see what the green one does.
import { el, set, clamp, r1, C } from './draw.js';
import { wheel, cord } from './wheel.js';
import { spring, turnable } from './hand.js';

export class Pairs {
  constructor(box) {
    this.all = [['u.together', 1], ['u.against', -1], ['u.cut', 0]].map(([k, sign]) => {
      const d = document.createElement('div'), s = el('svg', { viewBox: '0 0 300 130' }, d), A = { x: 58, y: 65, R: 42 }, B = { x: 242, y: 65, R: 42 }, ropes = el('g', {}, s); let twist = [];
      if (sign) twist = cord(ropes, A, B, sign); else for (const e of ['M98 65q22 6 20 34', 'M202 65q-18 4-15 26']) for (const [c, dash] of [[C.ivory, ''], ['#a8782f', '2.2 7']]) el('path', { d: e, fill: 'none', stroke: c, 'stroke-width': 8, 'stroke-dasharray': dash, 'stroke-linecap': dash ? 'butt' : 'round' }, ropes);
      const [g, h] = [A, B].map((o) => el('g', { transform: `translate(${o.x} ${o.y})` }, s)), one = wheel(g, 42, [C.lac, C.turmeric]).spin, two = wheel(h, 42, [C.green, C.turmeric]).spin;
      el('circle', { r: 70, fill: 'transparent' }, g);                                          // room for a finger
      const t = document.createElement('span'); d.append(t); box.append(d);
      const p = { d, g, t, k, sign, one, two, twist, a: { x: 0, v: 0 }, b: { x: 0, v: 0 }, to: 0, idle: 0 };
      p.hand = turnable(g, { turn: (q) => { p.to = clamp(p.to + q); p.idle = 4; p.hand.say(p.to); } }); return p;
    });
  }

  words(say) { this.all.forEach((p) => { p.t.textContent = say(p.k); set(p.g, { 'aria-label': say(p.k) }); }); }

  tick(dt, t) {
    for (const p of this.all) {
      if (p.idle > 0) { if (!p.hand.held) p.idle -= dt; } else p.to = Math.sin(t * 1.1) * 0.62;
      const a = spring(p.a, p.to, dt, 120, 14), b = spring(p.b, p.sign * p.a.x, dt, 150, 15);
      set(p.one, { transform: `rotate(${r1(a * 130)})` }); set(p.two, { transform: `rotate(${r1(b * 130)})` }); p.twist.forEach((e, i) => set(e, { 'stroke-dashoffset': r1((i ? 1 : -1) * a * 95) }));
    }
  }
}
