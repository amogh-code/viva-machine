// Damp air and drying, joined by one cord. Strung open, it is a common wrong idea: more rain, drier shirt.
import { el, set, clamp, r1, C } from './draw.js';
import { arch, cord, wheel } from './wheel.js';
import { SCENES } from './scenes.js';
import { spring } from './hand.js';

export class Idea {
  constructor(svg, { trim = C.turmeric, sign = 1, hint = false } = {}) {
    this.run = SCENES.drying(arch(svg, trim, true)); this.A = { x: 76, y: 346, R: 48 }; this.B = { x: 240, y: 346, R: 48 }; this.rope = el('g', {}, svg);
    [this.damp, this.dry] = [[this.A, 'damp', [C.turmeric, C.lac]], [this.B, 'dry', ['#6d1f5e', C.turmeric]]].map(([o, i, p]) => {
      const g = el('g', { transform: `translate(${o.x} ${o.y})` }, svg); el('circle', { r: 57, cx: 4, cy: 7, fill: 'url(#cast)' }, g); return { g, spin: wheel(g, o.R, p, i).spin, x: 0, v: 0 };
    });
    if (hint) this.ring = el('circle', { r: 60, fill: 'none', stroke: C.turmeric, 'stroke-width': 4, 'stroke-dasharray': '1 9', 'stroke-linecap': 'round', 'pointer-events': 'none' }, this.damp.g);
    this.string(sign);
  }
  /** Someone has found out that the wheel turns. */
  found() { this.ring?.remove(); this.ring = null; }

  /** 1: both together, as in the wrong idea. -1: opposite, as in the world. */
  string(sign) { this.sign = sign; this.rope.innerHTML = ''; this.twist = cord(this.rope, this.A, this.B, sign); }

  tick(dt, t, to, stiff = false) {
    const v = clamp(spring(this.damp, to, dt, stiff ? 160 : 30, stiff ? 17 : 7.5)), w = clamp(spring(this.dry, this.sign * this.damp.x, dt, 90, 13));
    set(this.damp.spin, { transform: `rotate(${r1(v * 120)})` }); set(this.dry.spin, { transform: `rotate(${r1(w * 120)})` }); this.twist.forEach((e, i) => set(e, { 'stroke-dashoffset': r1((i ? 1 : -1) * v * 90) }));
    if (this.ring) set(this.ring, { transform: `rotate(${r1(t * 14)})` });
    this.run({ sun: -0.2, wind: 0, damp: v, spread: 0, dry: w, cool: 0 }, t, dt); return Math.abs(this.damp.v) + Math.abs(this.dry.v) > 0.02;
  }
}
