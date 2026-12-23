// The bead curtain in the doorway: one bead for every student you could be.
// Each answer rules some of them out, and they drop off their strings.
const COLOURS = ['#f6bd12', '#c5162e', '#fff4d6', '#1b8a59', '#3e6be0'];

export class Curtain {
  constructor(canvas) { this.c = canvas; this.x = canvas.getContext('2d'); this.cols = 32; this.rows = 32; this.n = 1024; this.kick = 0; this.heads = 1024; this.reset(1024); }

  /** size: how many possible students there are; they are shared out over 1,024 beads. */
  reset(size) {
    this.heads = size; this.left = size; this.settle = 1;
    this.b = Array.from({ length: this.n }, (_, i) => ({ on: true, y: 0, vy: 0, x: 0, vx: 0, gone: false, back: 0 }));
    this.sway = new Float32Array(this.cols); this.vsway = new Float32Array(this.cols);
    this.dirty = true;
  }

  resize(w, h, dpr) { this.c.width = Math.max(1, Math.round(w * dpr)); this.c.height = Math.max(1, Math.round(h * dpr)); this.w = w; this.h = h; this.d = dpr; this.dirty = true; }

  /** Keep only these students. Returns how many beads just fell. */
  keep(list) {
    const on = new Set(list.map((c) => this.#place(c)));
    let fell = 0;
    this.b.forEach((b, i) => {
      if (b.on && !on.has(i)) { b.on = false; b.vy = -30 - Math.random() * 70; b.vx = (Math.random() - 0.5) * 50; b.wait = Math.random() * 0.55; fell++; }
      else if (!b.on && on.has(i)) { b.on = true; b.gone = false; b.back = 1; b.y = b.x = 0; }
    });
    this.left = list.length; this.kick = Math.min(1, fell / 200); this.dirty = true;
    return fell;
  }

  // spread neighbours in belief across the doorway, so every answer thins it everywhere
  #place(c) { const i = this.heads > this.n ? c % this.n : c; return (i * 419 + 77) % this.n; }

  brush(px, v) { for (let i = 0; i < this.cols; i++) { const x = (i + 0.5) / this.cols * this.w, d = Math.abs(x - px); if (d < 30) this.vsway[i] += v * (1 - d / 30) * 0.02; } this.dirty = true; }

  tick(dt, t, calm) {
    if (!this.w) return;
    const { x: g, cols, rows, w, h } = this;
    const sx = w / cols, sy = h / (rows + 0.6);
    let moving = false;
    for (let i = 0; i < cols; i++) {
      const wind = calm ? 0 : Math.sin(t * 0.8 + i * 0.35) * 0.018 + (this.kick ? (Math.random() - 0.5) * this.kick * 0.3 : 0);
      this.vsway[i] += (-(this.sway[i] - wind) * 14 - this.vsway[i] * 1.7) * dt; this.sway[i] += this.vsway[i] * dt;
      if (Math.abs(this.vsway[i]) > 0.002) moving = true;
    }
    this.kick *= Math.exp(-dt * 3); if (this.kick < 0.01) this.kick = 0;
    if (!moving && !this.dirty) return;
    this.dirty = false;
    g.setTransform(this.d, 0, 0, this.d, 0, 0); g.clearRect(0, 0, w, h);
    const q = w * 0.42 + 6, m = w * 0.12 + 8; g.save(); g.beginPath(); g.moveTo(0, h); g.lineTo(0, q); g.bezierCurveTo(0, m, w * 0.3, m, w / 2, 0); g.bezierCurveTo(w * 0.7, m, w, m, w, q); g.lineTo(w, h); g.clip();
    const glow = g.createRadialGradient(w / 2, h * 0.72, 10, w / 2, h * 0.72, h * 0.75); glow.addColorStop(0, '#7a4a3a'); glow.addColorStop(0.35, '#3b2450'); glow.addColorStop(1, '#0e1440');
    g.fillStyle = glow; g.fillRect(0, 0, w, h);
    g.lineWidth = 0.7; g.strokeStyle = 'rgba(255,244,214,.38)'; g.beginPath();
    for (let i = 0; i < cols; i++) { const x = (i + 0.5) * sx; g.moveTo(x, 0); g.quadraticCurveTo(x, h * 0.5, x + this.sway[i] * h * 0.5, h); } g.stroke();
    const big = this.left <= 12 ? 1.35 : 1;
    for (let i = 0; i < this.n; i++) {
      const b = this.b[i]; if (b.gone) continue;
      const col = i % cols, row = (i / cols) | 0, f = (row + 0.7) / rows;
      let x = (col + 0.5) * sx + this.sway[col] * h * 0.5 * f * f, y = (row + 0.7) * sy;
      if (!b.on) {
        if (b.wait > 0) b.wait -= dt; else { b.vy += 900 * dt; b.y += b.vy * dt; b.x += b.vx * dt; }
        x += b.x; y += b.y; this.dirty = true; if (y > h + 12) { b.gone = true; continue; }
      } else if (b.back > 0) { b.back = Math.max(0, b.back - dt * 2); y += b.back * b.back * 60; this.dirty = true; }
      const pat = Math.abs(((col + row) % 16) - 8) + Math.abs(((col - row + 64) % 16) - 8);
      const rx = sx * 0.4 * (b.on ? big : 1), ry = sy * 0.44 * (b.on ? big : 1);
      g.fillStyle = COLOURS[(pat >> 1) % 5]; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 6.283); g.fill();
      g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.ellipse(x - rx * 0.3, y - ry * 0.35, rx * 0.28, ry * 0.24, 0, 0, 6.283); g.fill();
    }
    g.restore();
  }
}
