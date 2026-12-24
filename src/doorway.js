// The arched doorway: the examiner behind a curtain of beads, one bead for each student you could be.
import { el, C } from './draw.js';
import { Doll } from './doll.js';
import { Curtain } from './curtain.js';
import { calm } from './wall.js';

const D = [140, 44, 226, 552];

export class Doorway {
  /** box holds a canvas and an svg. small() is true when only her head should show. */
  constructor(box, { scale = 1, small = () => false } = {}) {
    this.box = box; this.svg = box.querySelector('svg'); this.canvas = box.querySelector('canvas'); this.small = small;
    const [x, y, w, h] = D, d = `M${x} ${y + h}V${y + w * 0.42}C${x} ${y + w * 0.12} ${x + w * 0.3} ${y + w * 0.12} ${x + w / 2} ${y - 6} ${x + w * 0.7} ${y + w * 0.12} ${x + w} ${y + w * 0.12} ${x + w} ${y + w * 0.42}V${y + h}`;
    this.frame = el('g', {}, this.svg); el('path', { d, fill: 'none', stroke: C.lime, 'stroke-width': 30, 'stroke-linejoin': 'round' }, this.frame); el('path', { d, fill: 'none', stroke: C.green, 'stroke-width': 13, 'stroke-dasharray': '0.1 20', 'stroke-linecap': 'round' }, this.frame); el('path', { d, fill: 'none', stroke: C.ink, 'stroke-width': 4 }, this.frame);
    this.doll = new Doll(this.svg, { x: 200, y: 592, scale }); this.curtain = new Curtain(this.canvas); this.curtain.reset(1024); new ResizeObserver(() => this.place()).observe(box);
  }

  place() {
    const s = this.small(), r = this.svg.getBoundingClientRect(); this.frame.style.display = s ? 'none' : ''; this.svg.setAttribute('viewBox', s ? '60 170 280 440' : '0 0 420 600'); if (s || !r.width) return;
    const k = Math.min(r.width / 420, r.height / 600), w = D[2] * k, h = (D[3] + 8) * k;
    Object.assign(this.canvas.style, { left: `${(r.width - 420 * k) / 2 + D[0] * k}px`, top: `${(r.height - 600 * k) / 2 + (D[1] - 8) * k}px`, width: `${w}px`, height: `${h}px` }); this.curtain.resize(w, h, Math.min(2, devicePixelRatio || 1)); this.curtain.tick(0.016, 0, true);
  }

  tick(dt, t) { this.doll.tick(dt, t); if (!this.small()) this.curtain.tick(dt, t, calm); }
}
