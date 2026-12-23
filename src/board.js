// The machine on the wall: lacquered wheels joined by cotton cords.
// An open cord turns two wheels together. A crossed cord turns them against each other.
// That is all the logic there is, and it is enough to run anybody's idea of how a thing works.
import { el, set, clamp, lerp, r1, C } from './draw.js';
import { ICONS } from './icons.js';
import { SCENES } from './scenes.js';
import { MACHINES } from './machines.js';

const MAX = 130;                                     // degrees each way
const PAINT = [[C.lac, C.turmeric], [C.green, C.lime], [C.turmeric, C.lac], [C.indigo, C.turmeric], ['#6d1f5e', C.turmeric], [C.lac, C.lime], [C.green, C.turmeric]];

// where things hang: wide board 1280 x 600, tall board 600 x 800
const WIDE = {
  size: [1280, 610], window: [446, 6, 316, 322], door: [1034, 44, 226, 526], doll: [1092, 598, 0.96], pupil: [932, 604, 0.5],
  drying: { sun: [226, 78, 64], wind: [84, 180, 64], damp: [84, 362, 64], spread: [222, 486, 64], dry: [544, 462, 86], cool: [790, 466, 74] },
  boat: { load: [104, 170, 68], hull: [104, 410, 68], dens: [330, 470, 74], sink: [600, 462, 86], salt: [886, 196, 62], deep: [838, 474, 62] },
  swing: { rope: [226, 78, 64], child: [84, 180, 64], push: [84, 362, 64], grav: [222, 486, 64], time: [544, 462, 86], count: [790, 466, 74] },
  sitar: { tight: [226, 78, 62], len: [82, 178, 62], thick: [82, 344, 62], pluck: [268, 502, 66], loud: [86, 524, 56], shake: [574, 462, 86], pitch: [816, 466, 74] },
  bulb: { wire: [100, 166, 66], fat: [100, 410, 66], res: [326, 440, 74], cells: [886, 196, 66], cur: [588, 462, 86], glow: [824, 466, 74] },
  cooker: { hill: [100, 166, 66], lid: [100, 410, 66], press: [326, 440, 74], flame: [886, 196, 66], boil: [588, 462, 86], time: [824, 466, 74] },
};
const TALL = {
  size: [600, 700], window: [44, 4, 316, 322, 0.8], door: [386, 46, 160, 218], doll: [438, 288, 0.5], pupil: [530, 868, 0.4],
  drying: { sun: [70, 356, 55], wind: [214, 356, 55], damp: [370, 376, 55], spread: [528, 364, 55], dry: [212, 562, 82], cool: [470, 578, 68] },
  boat: { load: [72, 356, 57], hull: [228, 356, 57], dens: [112, 566, 67], sink: [338, 572, 80], salt: [392, 368, 55], deep: [530, 466, 57] },
  swing: { rope: [70, 356, 55], child: [214, 356, 55], push: [370, 376, 55], grav: [528, 364, 55], time: [212, 562, 82], count: [470, 578, 68] },
  sitar: { tight: [68, 356, 54], len: [208, 356, 54], thick: [350, 376, 53], pluck: [510, 366, 58], loud: [536, 558, 51], shake: [186, 562, 80], pitch: [380, 594, 60] },
  bulb: { wire: [72, 356, 57], fat: [228, 356, 57], res: [108, 562, 66], cells: [424, 372, 59], cur: [308, 576, 78], glow: [508, 580, 64] },
  cooker: { hill: [72, 356, 57], lid: [228, 356, 57], press: [108, 562, 66], flame: [424, 372, 59], boil: [308, 576, 78], time: [508, 580, 64] },
};

const WINDOW = 'M0 322V128C0 74 44 66 84 44 118 26 140 18 158 0 176 18 198 26 232 44 272 66 316 74 316 128V322Z';

export class Board {
  constructor(svg, { tall = false, onTurn = () => {}, onLetGo = () => {}, sound = {} } = {}) {
    this.svg = svg; this.onTurn = onTurn; this.onLetGo = onLetGo; this.sound = sound; this.tall = tall; this.pulse = {};
    svg.innerHTML = `<defs>
      <radialGradient id="gloss" cx=".34" cy=".26" r=".9"><stop offset="0" stop-color="#fff" stop-opacity=".62"/><stop offset=".22" stop-color="#fff" stop-opacity=".13"/><stop offset=".62" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#0a0e3a" stop-opacity=".42"/></radialGradient>
      <radialGradient id="cast"><stop offset=".72" stop-color="#0a0f3c" stop-opacity=".5"/><stop offset="1" stop-color="#0a0f3c" stop-opacity="0"/></radialGradient>
      <clipPath id="arch"><path d="${WINDOW}"/></clipPath></defs>`;
    this.back = el('g', {}, svg); this.cordsG = el('g', {}, svg); this.wheelsG = el('g', {}, svg); this.front = el('g', {}, svg);
    this.#drag();
  }

  get plan() { return this.tall ? TALL : WIDE; }

  load(id, labels) {
    this.id = id; this.m = MACHINES[id]; this.labels = labels;
    const P = this.plan, [w, h] = P.size;
    set(this.svg, { viewBox: `0 0 ${w} ${h}` });
    this.back.innerHTML = this.cordsG.innerHTML = this.wheelsG.innerHTML = '';
    this.#window(P.window); this.#doorway(P.door);
    this.wheels = {};
    this.m.wheels.forEach((k, i) => { this.wheels[k] = this.#wheel(k, P[id][k], PAINT[i % PAINT.length]); });
    this.cords = this.m.links.map((l, k) => ({ k, l, sign: null, look: 'held', p: 0, twang: 0, vt: 0, g: el('g', {}, this.cordsG), state: 'none' }));
    this.effects = new Set(this.m.links.map((l) => l.to));
    this.focus = null; this.ghost = null;
  }

  #window([x, y, , , k = 1]) {
    const g = el('g', { transform: `translate(${x} ${y}) scale(${k})` }, this.back);
    el('path', { d: WINDOW, fill: 'none', stroke: 'rgba(10,15,60,.4)', 'stroke-width': 34, transform: 'translate(5 9)' }, g);
    el('path', { d: WINDOW, fill: C.lime, stroke: C.lime, 'stroke-width': 30, 'stroke-linejoin': 'round' }, g);
    el('path', { d: WINDOW, fill: 'none', stroke: C.lac, 'stroke-width': 17, 'stroke-dasharray': '0.1 21', 'stroke-linecap': 'round', opacity: 0.9 }, g);
    el('path', { d: WINDOW, fill: 'none', stroke: C.turmeric, 'stroke-width': 7, 'stroke-dasharray': '0.1 21', 'stroke-linecap': 'round' }, g);
    const s = el('g', { 'clip-path': 'url(#arch)' }, g), inner = el('g', { transform: 'translate(-2 2)' }, s);
    this.scene = SCENES[this.id](inner);
    el('path', { d: WINDOW, fill: 'none', stroke: C.ink, 'stroke-width': 5 }, g);
    el('path', { d: 'M-24 322h364v20q-182 10-364 0z', fill: C.lime, stroke: 'rgba(24,32,90,.35)', 'stroke-width': 2 }, g);
    this.winC = [x + 158 * k, y + 170 * k];
  }

  #doorway([x, y, w, h]) {
    const g = el('g', {}, this.back), arch = `M${x} ${y + h}V${y + w * 0.42}C${x} ${y + w * 0.12} ${x + w * 0.3} ${y + w * 0.12} ${x + w / 2} ${y - 6} ${x + w * 0.7} ${y + w * 0.12} ${x + w} ${y + w * 0.12} ${x + w} ${y + w * 0.42}V${y + h}`;
    el('path', { d: arch, fill: 'none', stroke: C.lime, 'stroke-width': 30, 'stroke-linejoin': 'round' }, g);
    el('path', { d: arch, fill: 'none', stroke: C.green, 'stroke-width': 13, 'stroke-dasharray': '0.1 20', 'stroke-linecap': 'round' }, g);
    el('path', { d: arch, fill: 'none', stroke: C.ink, 'stroke-width': 4 }, g);
    this.doorBox = [x, y - 8, w, h + 8];
  }

  #wheel(id, [x, y, R], [c1, c2]) {
    const g = el('g', { transform: `translate(${x} ${y})`, class: 'wheel', tabindex: 0, role: 'slider', 'aria-valuemin': -100, 'aria-valuemax': 100, 'aria-valuenow': 0, 'aria-label': this.labels[id] ?? id }, this.wheelsG);
    g.dataset.w = id;
    // a painted crescent on the wall: thin is less, thick is more
    const arc = []; for (let i = 0; i <= 40; i++) { const q = (-MAX + (i / 40) * 2 * MAX - 90) / 57.3, d = R + 11 + (i / 40) * 11; arc.push([Math.cos(q) * d, Math.sin(q) * d]); }
    const inn = arc.map((_, i) => { const q = (-MAX + (i / 40) * 2 * MAX - 90) / 57.3; return [Math.cos(q) * (R + 9), Math.sin(q) * (R + 9)]; }).reverse();
    el('path', { d: 'M' + [...arc, ...inn].map((p) => `${r1(p[0])} ${r1(p[1])}`).join('L') + 'Z', fill: C.lime, opacity: 0.42 }, g);
    const halo = el('circle', { r: R + 17, fill: 'none', stroke: C.turmeric, 'stroke-width': 6, 'stroke-dasharray': '2 15', 'stroke-linecap': 'round', opacity: 0 }, g);
    el('circle', { r: R + 13, cx: 6, cy: 10, fill: 'url(#cast)' }, g);
    const spin = el('g', {}, g);
    el('circle', { r: R, fill: c1, stroke: C.ink, 'stroke-width': 3.5 }, spin);
    el('circle', { r: R * 0.9, fill: 'none', stroke: c2, 'stroke-width': 3 }, spin);
    const n = 12; for (let i = 0; i < n; i++) el('path', { d: `M0 ${r1(-R * 0.85)}q${r1(R * 0.11)} ${r1(R * 0.1)} 0 ${r1(R * 0.21)}q${r1(-R * 0.11)} ${r1(-R * 0.11)} 0 ${r1(-R * 0.21)}z`, fill: c2, transform: `rotate(${(i + 0.5) * (360 / n)})` }, spin);
    el('circle', { cy: -R * 0.99, r: R * 0.15, fill: C.lime, stroke: C.ink, 'stroke-width': 3 }, spin); el('circle', { cy: -R * 0.99 - 2, cx: -2, r: R * 0.05, fill: '#fff' }, spin);
    el('circle', { r: R * 0.6, fill: C.ivory, stroke: C.ink, 'stroke-width': 3 }, g);
    const ic = el('g', { transform: `scale(${r1(R * 0.92) / 48}) translate(-24 -24)` }, g, ICONS[id]);
    el('circle', { r: R, fill: 'url(#gloss)', 'pointer-events': 'none' }, g);
    const name = el('text', { y: R + (this.tall ? 34 : 29), class: 'name', 'text-anchor': 'middle' }, g); this.#label(name, this.labels[id] ?? '', x);
    return { id, x, y, R, g, spin, halo, ic, name, a: 0, v: 0, to: 0, held: false, glow: 0, last: 0, seen: 0 };
  }

  /** Write a wheel's name: on two lines if it is long, and never past the edge of the board. */
  #label(e, text, x) {
    const room = this.tall ? 146 : 178, lead = this.tall ? 25 : 22, wide = () => e.getComputedTextLength?.() ?? 0;
    e.style.fontSize = ''; e.textContent = text; set(e, { x: 0 });
    let lines = [text];
    if (wide() > room && text.includes(' ')) { const w = text.split(' '); let best = 1, d = 1e9; for (let i = 1; i < w.length; i++) { const q = Math.abs(w.slice(0, i).join(' ').length - w.slice(i).join(' ').length); if (q < d) { d = q; best = i; } } lines = [w.slice(0, best).join(' '), w.slice(best).join(' ')]; }
    let most = 0; for (const l of lines) { e.textContent = l; most = Math.max(most, wide()); }
    const k = Math.min(1, room / (most || 1)); if (k < 1) e.style.fontSize = `${r1((this.tall ? 25 : 21) * Math.max(0.72, k))}px`;
    const w = most * Math.max(k, 0.72), W = this.plan.size[0], shift = -Math.max(0, x + w / 2 - (W - 4)) + Math.max(0, w / 2 + 4 - x);
    e.textContent = ''; lines.forEach((l, i) => { el('tspan', { x: r1(shift), dy: i ? lead * Math.max(0.8, k) : 0 }, e).textContent = l; });
  }

  relabel(labels) { this.labels = labels; for (const k in this.wheels) { this.#label(this.wheels[k].name, labels[k], this.wheels[k].x); set(this.wheels[k].g, { 'aria-label': labels[k] }); } }

  /** Tie cord k. sign 1 open, -1 crossed, 0 cut. look: doubt | held | fixed | helped. */
  tie(k, sign, look = 'held') {
    const c = this.cords[k], fresh = c.state !== 'on' || c.sign !== sign;
    c.sign = sign; c.look = look;
    if (fresh) { c.state = 'on'; c.p = 0; c.twang = 30; c.vt = 0; this.sound.cord?.(); }
    this.#skin(c);
  }

  /** Let cord k drop off the wall. */
  drop(k) { const c = this.cords[k]; if (c.state !== 'on') return; c.state = 'falling'; c.fall = 0; this.sound.snap?.(); }
  clear() { this.cords.forEach((c) => { c.state = 'none'; c.g.innerHTML = ''; }); }

  #skin(c) {
    c.g.innerHTML = '';
    const tint = { held: C.ivory, doubt: '#e9e3d0', fixed: C.turmeric, helped: '#ff8f9c' }[c.look];
    c.lines = [0, 1].map(() => ({ shade: el('path', { fill: 'none', stroke: 'rgba(8,12,52,.42)', 'stroke-width': 10, 'stroke-linecap': 'round' }, c.g), base: el('path', { fill: 'none', stroke: tint, 'stroke-width': 8.5, 'stroke-linecap': 'round' }, c.g), twist: el('path', { fill: 'none', stroke: c.look === 'doubt' ? '#8f8a9c' : '#a8782f', 'stroke-width': 8.5, 'stroke-dasharray': '2.2 7' }, c.g) }));
    set(c.g, { opacity: c.look === 'doubt' ? 0.92 : 1 });
  }

  #cordPath(c, dt) {
    const a = this.wheels[c.l.from], b = this.wheels[c.l.to];
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), th = Math.atan2(dy, dx), ra = a.R * 0.93, rb = b.R * 0.93;
    c.p = Math.min(1, c.p + dt * 2.4); c.vt += (-c.twang * 260 - c.vt * 7) * dt; if (c.p >= 1) c.twang += c.vt * dt;
    const e = 1 - (1 - c.p) ** 3;
    if (c.sign === 0) {                                // two loose ends
      const sw = Math.sin(this.t * 1.8 + c.k) * 5 + (a.v + b.v) * 0.03;
      const end = (w, q, L, s) => { const x = w.x + Math.cos(q) * w.R * 0.95, y = w.y + Math.sin(q) * w.R * 0.95; return `M${r1(x)} ${r1(y)}q${r1(Math.cos(q) * L * 0.55)} ${r1(Math.sin(q) * L * 0.4)} ${r1(Math.cos(q) * L * 0.5 + s)} ${r1(L * e)}`; };
      return [end(a, th, 92, sw), end(b, th + Math.PI, 74, -sw)];
    }
    const cross = c.sign < 0, q = Math.acos(clamp((cross ? ra + rb : ra - rb) / d));
    return [1, -1].map((s) => {
      const p = [a.x + Math.cos(th + s * q) * ra, a.y + Math.sin(th + s * q) * ra], z = th + (cross ? s * q + Math.PI : s * q), f = [b.x + Math.cos(z) * rb, b.y + Math.sin(z) * rb];
      const t = [lerp(p[0], f[0], e), lerp(p[1], f[1], e)], n = [-(f[1] - p[1]) / d, (f[0] - p[0]) / d], g = c.twang * s * (1 - 0.4 * (1 - e));
      return `M${r1(p[0])} ${r1(p[1])}Q${r1((p[0] + t[0]) / 2 + n[0] * g)} ${r1((p[1] + t[1]) / 2 + n[1] * g)} ${r1(t[0])} ${r1(t[1])}`;
    });
  }

  turn(id, to) { this.wheels[id].to = clamp(to) * MAX; }
  /** Hold an effect wheel at a value against its cords (to show an answer), or let it go with null. */
  pin(id, to) { this.wheels[id].pin = to === null ? undefined : clamp(to) * MAX; }
  rest() { for (const k in this.wheels) { this.wheels[k].to = 0; this.wheels[k].pin = undefined; } }
  glow(ids) { for (const k in this.wheels) this.wheels[k].glow = ids.includes(k) ? 1 : 0; }
  value(id) { return this.wheels[id].a / MAX; }
  at(id) { const w = this.wheels[id]; return [w.x, w.y]; }

  tick(dt, t) {
    this.t = t; dt = Math.min(dt, 0.033);
    const v = {};
    for (const id of this.m.wheels) {
      const w = this.wheels[id];
      let to = w.to, stiff = 62, damp = 6.4;
      if (this.effects.has(id) && !w.held) {
        if (w.pin !== undefined) to = w.pin;
        else { to = w.to; for (const c of this.cords) if (c.l.to === id && c.state === 'on' && c.p >= 1 && c.sign) to += c.sign * this.wheels[c.l.from].a; }
      }
      to = clamp(to, -MAX, MAX);
      if (w.held) { stiff = 210; damp = 19; }
      const inertia = w.R / 60;
      w.v += ((to - w.a) * stiff - w.v * damp) / inertia * dt; w.a += w.v * dt;
      if (Math.abs(w.a) > MAX + 14) { w.a = Math.sign(w.a) * (MAX + 14); w.v *= -0.3; }
      set(w.spin, { transform: `rotate(${r1(w.a)})` });
      const notch = Math.round(w.a / 13); if (notch !== w.last) { w.last = notch; this.sound.click?.(w.R, Math.abs(w.v)); }
      w.seen = lerp(w.seen, w.glow, 1 - Math.exp(-dt * 9)); set(w.halo, { opacity: r1(w.seen * 10) / 10, transform: `rotate(${r1(t * 26)})` });
      const s = 1 + w.seen * 0.05 * (1 + Math.sin(t * 5)) * 0.5; if (w.seen > 0.02 || w.was) { set(w.g, { transform: `translate(${w.x} ${w.y}) scale(${Math.round(s * 1000) / 1000})` }); w.was = w.seen > 0.02; }
      v[id] = clamp(w.a / MAX);
    }
    for (const c of this.cords) {
      if (c.state === 'none') continue;
      const ds = this.#cordPath(c, dt), roll = this.wheels[c.l.from].a / 57.3 * this.wheels[c.l.from].R;
      c.lines.forEach((L, i) => { L.shade.setAttribute('d', ds[i]); L.base.setAttribute('d', ds[i]); L.twist.setAttribute('d', ds[i]); set(L.twist, { 'stroke-dashoffset': r1(c.sign ? (i ? roll : -roll) : 0) }); set(L.shade, { transform: 'translate(4 7)' }); });
      if (c.state === 'falling') { c.fall += dt; set(c.g, { transform: `translate(${r1(c.fall * 30)} ${r1(c.fall * c.fall * 900)}) rotate(${r1(c.fall * 9)} ${this.wheels[c.l.from].x} ${this.wheels[c.l.from].y})`, opacity: r1(clamp(1.3 - c.fall * 1.5, 0, 1) * 10) / 10 }); if (c.fall > 0.9) { c.state = 'none'; c.g.innerHTML = ''; c.g.removeAttribute('transform'); } }
      else c.g.removeAttribute('transform');
    }
    this.scene(v, t, dt, this.pulse); this.pulse = {};
    this.v = v;
  }

  toBoard(e) { const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(this.svg.getScreenCTM().inverse()); return [p.x, p.y]; }

  #drag() {
    let w = null, last = 0, start = 0;
    const angle = (e) => { const [x, y] = this.toBoard(e); return Math.atan2(y - w.y, x - w.x) * 57.3; };
    this.svg.addEventListener('pointerdown', (e) => {
      const g = e.target.closest?.('.wheel'); if (!g || this.locked?.(g.dataset.w)) return;
      w = this.wheels[g.dataset.w]; w.held = true; w.pin = undefined; last = angle(e); start = w.a; w.to = w.a; this.svg.setPointerCapture(e.pointerId); e.preventDefault();
      this.onTurn(w.id, w.to / MAX, true);
    });
    this.svg.addEventListener('pointermove', (e) => {
      if (!w) return; let d = angle(e) - last; last += d; if (d > 180) d -= 360; if (d < -180) d += 360;
      w.to = clamp(w.to + d, -MAX, MAX); this.onTurn(w.id, w.to / MAX, false);
    });
    const end = () => { if (!w) return; const x = w; w = null; x.held = false; if (this.effects.has(x.id)) { x.pin = x.to; x.to = 0; } this.onLetGo(x.id, (x.pin ?? x.to) / MAX, Math.abs((x.pin ?? x.to) - start)); };
    this.svg.addEventListener('pointerup', end); this.svg.addEventListener('pointercancel', end);
    this.svg.addEventListener('keydown', (e) => {
      const g = e.target.closest?.('.wheel'), d = { ArrowRight: 0.2, ArrowUp: 0.2, ArrowLeft: -0.2, ArrowDown: -0.2 }[e.key]; if (!g || !d || this.locked?.(g.dataset.w)) return;
      const x = this.wheels[g.dataset.w], now = clamp((x.pin ?? x.to) / MAX + d); e.preventDefault();
      if (this.effects.has(x.id)) x.pin = now * MAX; else x.to = now * MAX;
      set(g, { 'aria-valuenow': Math.round(now * 100) }); this.onTurn(x.id, now, true); this.onLetGo(x.id, now, 99);
    });
  }
}
