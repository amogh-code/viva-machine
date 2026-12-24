// A turned-wood bobble-head, the kind made in Channapatna and Thanjavur.
// Her head sits on a spring. She talks with her mouth, listens with her head and points with a stick.
import { el, set, clamp, lerp, r1, C } from './draw.js';
import { calm } from './wall.js';

export class Doll {
  constructor(parent, { x, y, scale = 1, student = false }) {
    this.x = x; this.y = y; this.s = scale; this.student = student;
    this.a = 0; this.va = 0; this.dx = 0; this.vx = 0; this.ear = 0; this.vear = 0;
    this.open = 0; this.level = 0; this.blink = 2; this.look = [0, 0]; this.gaze = [0, 0];
    this.nod = 0; this.shakeT = 0; this.stick = -150; this.stickTo = -150; this.vs = 0; this.hop = 0; this.vh = 0; this.mood = 0;
    const g = this.g = el('g', { class: 'doll' }, parent);
    el('ellipse', { cx: 6, cy: 3, rx: 104, ry: 13, fill: 'rgba(10,14,50,.38)' }, g);
    const body = this.body = el('g', {}, g);
    const [c1, c2, c3] = student ? [C.indigo, C.turmeric, C.lime] : [C.lac, C.turmeric, C.green];
    el('path', { d: 'M-94 0q-4-14 6-18Q-84 -110 -48 -178H48Q84 -110 88 -18q10 4 6 18z', fill: c1, stroke: C.ink, 'stroke-width': 4 }, body);
    el('path', { d: 'M-88 -18q88 20 176 0l-2-16q-86 20-172 0z', fill: c2 }, body);
    el('path', { d: 'M-79 -66q79 20 158 0l-4-12q-75 18-150 0z', fill: c2 }, body);
    for (let i = -4; i <= 4; i++) el('circle', { cx: i * 17, cy: r1(-46 - Math.abs(i) * 0.9 + 6), r: 5, fill: C.lime }, body);
    for (let i = -3; i <= 3; i++) el('path', { d: 'M0 -9q8 9 0 18q-8-9 0-18z', fill: C.lime, transform: `translate(${i * 19} ${r1(-100 - Math.abs(i) * 1.2 + 4)})` }, body);
    el('path', { d: 'M-48 -178Q-56 -226 -30 -246H30Q56 -226 48 -178Q0 -166 -48 -178z', fill: c3, stroke: C.ink, 'stroke-width': 4 }, body);
    if (!student) el('path', { d: 'M30 -246Q56 -226 48 -178L-40 -170Q-20 -216 6 -246z', fill: C.lac, stroke: C.ink, 'stroke-width': 3 }, body).insertAdjacentHTML('afterend', `<path d="M8 -245Q-18 -214 -38 -171" fill="none" stroke="${C.turmeric}" stroke-width="7"/>`);
    else el('path', { d: 'M0 -244v66', stroke: C.ink, 'stroke-width': 3, 'stroke-dasharray': '1 11', 'stroke-linecap': 'round' }, body);
    el('path', { d: 'M-62 -92Q-62 -140 -52 -160M62 -92Q62 -140 52 -160', stroke: 'rgba(255,255,255,.35)', 'stroke-width': 7, fill: 'none', 'stroke-linecap': 'round' }, body);
    if (!student) {
      this.arm = el('g', {}, body);
      this.rod = el('path', { stroke: C.wood, 'stroke-width': 7, 'stroke-linecap': 'round' }, this.arm); this.tip = el('circle', { r: 7, fill: C.lac, stroke: C.ink, 'stroke-width': 2.5 }, this.arm);
      this.limb = el('path', { fill: 'none', stroke: C.ink, 'stroke-width': 25, 'stroke-linecap': 'round' }, this.arm); this.limb2 = el('path', { fill: 'none', stroke: C.green, 'stroke-width': 18, 'stroke-linecap': 'round' }, this.arm);
      this.hand = el('circle', { r: 13, fill: C.skin, stroke: C.ink, 'stroke-width': 3 }, this.arm);
    }
    el('path', { d: 'M-15 -240h30v-26h-30z', fill: C.skin, stroke: C.ink, 'stroke-width': 3 }, body);
    el('path', { d: 'M-26 -244q26 16 52 0', fill: 'none', stroke: C.turmeric, 'stroke-width': 8, 'stroke-dasharray': '0.1 10', 'stroke-linecap': 'round' }, body);
    const h = this.head = el('g', { class: 'head', style: 'cursor:grab' }, g);
    if (!student) {
      el('circle', { cx: 0, cy: -402, r: 27, fill: C.ink }, h);
      for (let i = 0; i < 9; i++) { const q = Math.PI * (1.02 + i * 0.12); el('circle', { cx: r1(Math.cos(q) * 30), cy: r1(-396 + Math.sin(q) * 30), r: 7, fill: '#fff', stroke: '#cfd6ef', 'stroke-width': 1.5 }, h); }
    }
    el('circle', { cx: -64, cy: -318, r: 11, fill: C.skin, stroke: C.ink, 'stroke-width': 3 }, h); el('circle', { cx: 64, cy: -318, r: 11, fill: C.skin, stroke: C.ink, 'stroke-width': 3 }, h);
    if (!student) this.drops = [-66, 66].map((x) => { const e = el('g', {}, h); el('path', { d: 'M0 0v6M-9 17a9 9 0 0 1 18 0z', fill: C.turmeric, stroke: C.ink, 'stroke-width': 2 }, e); el('circle', { cy: 21, r: 3, fill: C.lac }, e); e.x0 = x; return e; });
    el('circle', { cx: 0, cy: -324, r: 65, fill: C.skin, stroke: C.ink, 'stroke-width': 4 }, h);
    el('ellipse', { cx: -34, cy: -296, rx: 13, ry: 9, fill: '#d2583f', opacity: 0.45 }, h); el('ellipse', { cx: 34, cy: -296, rx: 13, ry: 9, fill: '#d2583f', opacity: 0.45 }, h);
    if (student) el('path', { d: 'M-67 -326Q-70 -394 0 -396 70 -394 67 -326 58 -352 40 -362q-6 12-18 2-8 14-22 2-10 12-22 0-24 10-45 32z', fill: C.ink }, h);
    else el('path', { d: 'M-67 -322Q-70 -392 0 -393 70 -392 67 -322 60 -362 4 -378H-4Q-60 -362 -67 -322z', fill: C.ink }, h);
    el('path', { d: 'M-50 -352q12-22 34-28', stroke: 'rgba(255,255,255,.4)', 'stroke-width': 6, fill: 'none', 'stroke-linecap': 'round' }, h);
    this.brows = [-1, 1].map((d) => el('path', { fill: 'none', stroke: C.ink, 'stroke-width': 5, 'stroke-linecap': 'round' }, h));
    this.eyes = [-25, 25].map((x) => { const e = el('g', { transform: `translate(${x} -318)` }, h); el('ellipse', { rx: 14, ry: 11.5, fill: '#fff', stroke: C.ink, 'stroke-width': 2.5 }, e); const p = el('g', {}, e); el('circle', { r: 6.6, fill: C.ink }, p); el('circle', { cx: 2.2, cy: -2.4, r: 2, fill: '#fff' }, p); const lid = el('ellipse', { rx: 15, ry: 12.5, fill: C.skin, stroke: C.ink, 'stroke-width': 2.5, opacity: 0 }, e); return { p, lid }; });
    if (!student) { for (const x of [-25, 25]) el('circle', { cx: x, cy: -318, r: 21, fill: 'rgba(255,255,255,.1)', stroke: C.turmeric, 'stroke-width': 4.5 }, h); el('path', { d: 'M-4 -320q4-5 8 0M-46 -320l-17-3M46 -320l17-3', stroke: C.turmeric, 'stroke-width': 4.5, fill: 'none', 'stroke-linecap': 'round' }, h); el('circle', { cx: 0, cy: -352, r: 6.5, fill: C.lac }, h); }
    el('path', { d: 'M0 -312q-7 12-2 15h5', fill: 'none', stroke: C.ink, 'stroke-width': 3, 'stroke-linecap': 'round' }, h);
    this.lips = el('path', { fill: '#5a0f1c', stroke: C.lac, 'stroke-width': 4.5, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, h);
    this.tick(0.016, 0);
  }

  place(x, y, s) { this.x = x; this.y = y; this.s = s; }
  push(k) { this.va += k; }
  yes() { this.nod = 1.1; }
  no() { this.shakeT = 0.9; }
  jump() { this.vh = -260; }
  /** Point the stick at a spot on the board, or put it down. */
  point(p) { if (!p) { this.stickTo = -150; return; } const hx = this.x - 84 * this.s, hy = this.y - 176 * this.s; let q = Math.atan2(p[1] - hy, p[0] - hx) * 57.3; if (q > 0) q -= 360; this.stickTo = clamp(q, -215, -110); }

  tick(dt, t) {
    dt = Math.min(dt, 0.033);
    // head: a weight on a spring, set going by the voice, by a nod and by fingers
    const talk = this.level > 0.02 ? Math.sin(t * 9.5) * 26 * this.level : 0;
    const wob = this.shakeT > 0 ? Math.sin(this.shakeT * 21) * 340 * this.shakeT : 0;
    this.va += (-this.a * 74 - this.va * 2.9 + talk * 9 + wob * 3) * dt; this.a += this.va * dt;
    this.vx += (-this.dx * 90 - this.vx * 4 + (this.nod > 0 ? Math.sin(this.nod * 17) * 420 : 0)) * dt; this.dx += this.vx * dt;
    this.nod = Math.max(0, this.nod - dt); this.shakeT = Math.max(0, this.shakeT - dt);
    this.vear += (-this.ear * 60 - this.vear * 2 - this.va * 0.9) * dt; this.ear = clamp(this.ear + this.vear * dt, -40, 40);
    this.vh += 1500 * dt; this.hop += this.vh * dt; if (this.hop > 0) { this.hop = 0; this.vh = this.vh > 60 ? -this.vh * 0.32 : 0; }
    this.a = clamp(this.a, -26, 26);
    set(this.g, { transform: `translate(${r1(this.x)} ${r1(this.y + this.hop * this.s)}) scale(${this.s})` });
    set(this.head, { transform: `translate(0 ${r1(this.dx * 0.25)}) rotate(${r1(this.a)} 0 -258)` });
    this.drops?.forEach((e) => set(e, { transform: `translate(${e.x0} -307) rotate(${r1(this.ear)})` }));
    this.open = lerp(this.open, clamp(this.level * 1.5, 0, 1), 1 - Math.exp(-dt * 26));
    const o = this.open * 15, w = 15 - this.open * 3, m = this.mood * 6;
    set(this.lips, { d: `M${r1(-w)} ${r1(-280 - m)}Q0 ${r1(-283 - o * 0.35 + m * 0.6)} ${r1(w)} ${r1(-280 - m)}Q0 ${r1(-274 + o * 1.7 + m)} ${r1(-w)} ${r1(-280 - m)}Z` });
    this.blink -= dt; if (this.blink < 0) this.blink = 1.8 + Math.random() * 3.4;
    const shut = !calm && this.blink < 0.13 ? 1 : 0;
    this.gaze = [0, 1].map((i) => lerp(this.gaze[i], this.look[i], 1 - Math.exp(-dt * 12)));
    this.eyes.forEach((e) => { set(e.p, { transform: `translate(${r1(this.gaze[0] * 6.5)} ${r1(this.gaze[1] * 4.5)})` }); set(e.lid, { opacity: shut }); });
    const b = -346 - this.brow * 7; this.brows.forEach((e, i) => { const d = i ? 1 : -1; set(e, { d: `M${d * 12} ${r1(b + 2)}Q${d * 26} ${r1(b - 8)} ${d * 42} ${r1(b + 4)}` }); });
    if (this.arm) {
      this.vs += ((this.stickTo - this.stick) * 60 - this.vs * 9) * dt; this.stick += this.vs * dt;
      const q = this.stick / 57.3, hx = -84, hy = -176, ex = hx + Math.cos(q) * 112, ey = hy + Math.sin(q) * 112;
      set(this.rod, { d: `M${r1(hx - Math.cos(q) * 16)} ${r1(hy - Math.sin(q) * 16)}L${r1(ex)} ${r1(ey)}` }); set(this.tip, { cx: r1(ex), cy: r1(ey) });
      for (const l of [this.limb, this.limb2]) set(l, { d: `M-40 -226Q-66 -214 ${hx} ${hy}` }); set(this.hand, { cx: hx, cy: hy });
    }
  }

  brow = 0;
  /** Look towards a point on the board. */
  lookAt(p) { const dx = p[0] - this.x, dy = p[1] - (this.y - 318 * this.s), d = Math.hypot(dx, dy) || 1; this.look = [dx / Math.max(d, 90), dy / Math.max(d, 90)]; }
}
