// The six machines as small windows. Point at one and it starts to run.
import { el, C } from './draw.js';
import { arch } from './wheel.js';
import { SCENES } from './scenes.js';
import { MACHINES, ORDER } from './machines.js';
import { recall } from './wall.js';

const TRIM = { drying: C.lac, boat: C.green, swing: '#7a2468', sitar: C.turmeric, bulb: C.indigo, cooker: C.lac };

export class Shelf {
  /** Buttons when onPick is given, links when href is. */
  constructor(box, { onPick, href } = {}) {
    this.minis = ORDER.map((id) => {
      const b = document.createElement(href ? 'a' : 'button'); b.dataset.m = id; b.dataset.touch = ''; if (href) b.href = href(id); else { b.type = 'button'; b.onclick = () => onPick(id); }
      const s = el('svg', { viewBox: '-24 -18 364 366', 'aria-hidden': 'true' }), scene = SCENES[id](arch(s, TRIM[id])), flowers = el('g', { class: 'garland' }, s);
      for (const x0 of [-8, 158]) for (let i = 0; i <= 11; i++) el('circle', { cx: x0 + (166 * i) / 11, cy: 112 + Math.sin((i / 11) * Math.PI) * 46, r: 11, fill: i % 3 ? C.turmeric : C.lac, stroke: C.ink, 'stroke-width': 2.5 }, flowers);
      const t = document.createElement('span'); b.append(s, t); box.append(b);
      const m = { b, t, id, scene, on: false, v: Object.fromEntries(MACHINES[id].wheels.map((w) => [w, 0])), hot: 0, go: 0 };
      b.onpointerenter = b.onfocus = () => { m.go = 1; }; b.onpointerleave = b.onblur = () => { m.go = 0; }; return m;
    });
    const eye = new IntersectionObserver((es) => es.forEach((e) => { this.minis.find((m) => m.b === e.target).on = e.isIntersecting; })); this.minis.forEach((m) => eye.observe(m.b));
  }

  words(say) { this.minis.forEach((m) => { m.t.textContent = say(m.id); }); }
  /** Hang marigolds on the finished ones. True when all six are done. */
  garlands() { const d = recall('done', {}); this.minis.forEach((m) => m.b.classList.toggle('done', !!d[m.id])); return ORDER.every((x) => d[x]); }

  tick(dt, t) {
    this.turn = !this.turn; this.lag = (this.lag ?? 0.016) * 0.85 + dt * 0.15; if (this.lag > 0.024) this.tired = true;
    const seen = this.minis.filter((m) => m.on), lit = seen[Math.floor(t / 2.5) % (seen.length || 1)];
    for (const [i, m] of this.minis.entries()) {
      if (!m.on) continue; m.due = Math.min(0.1, (m.due ?? 0) + dt);
      if (m.drawn && !m.go && m.hot < 0.02 && (this.tired ? m !== lit : i % 2 === +this.turn)) continue;   // resting ones take turns, and on a slow phone only one moves
      const step = m.due, M = MACHINES[m.id]; m.hot += (m.go - m.hot) * Math.min(1, step * 4);
      for (const w of M.wheels) if (!M.links.some((l) => l.to === w)) m.v[w] = w === M.hero ? m.hot * 0.9 * Math.sin(t * 1.4) : 0;
      for (const w of M.wheels) { const L = M.links.filter((l) => l.to === w); if (L.length) m.v[w] = Math.max(-1, Math.min(1, L.reduce((s, l) => s + l.sign * m.v[l.from], 0))); }
      m.scene(m.v, t, step, {}); m.due = 0; m.drawn = true;
    }
  }
}
