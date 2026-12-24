// Things you can take hold of, and one clock for everything that moves on a page.
import { set, clamp } from './draw.js';
import { calm } from './wall.js';

/** A weight on a spring. o is { x, v }. */
export const spring = (o, to, dt, k = 60, d = 7) => { o.v += ((to - o.x) * k - o.v * d) * dt; o.x += o.v * dt; return o.x; };

/**
 * Let a finger, a mouse or the arrow keys turn a wheel drawn around the origin of g.
 * turn(d) gets the change, where 1 is a full swing of the wheel to one side.
 */
export function turnable(g, { label = '', turn }) {
  let last = null; const angle = (e) => { const r = g.getBoundingClientRect(); return Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2) * 57.3; };
  set(g, { tabindex: 0, role: 'slider', 'aria-valuemin': -100, 'aria-valuemax': 100, 'aria-valuenow': 0, 'aria-label': label }); g.classList.add('hold');
  g.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
  g.addEventListener('pointerdown', (e) => { last = angle(e); g.setPointerCapture(e.pointerId); turn(0); e.preventDefault(); });
  g.addEventListener('pointermove', (e) => { if (last === null) return; let d = angle(e) - last; last += d; if (d > 180) d -= 360; if (d < -180) d += 360; turn(d / 130); });
  const end = () => { last = null; }; g.addEventListener('pointerup', end); g.addEventListener('pointercancel', end);
  g.addEventListener('keydown', (e) => { const d = { ArrowRight: 0.25, ArrowUp: 0.25, ArrowLeft: -0.25, ArrowDown: -0.25 }[e.key]; if (d) { e.preventDefault(); turn(d); } });
  return { get held() { return last !== null; }, say(v) { set(g, { 'aria-valuenow': Math.round(clamp(v) * 100) }); } };
}

const parts = []; let then = 0, T = 0, slow = 0, odd = false;
const eye = 'IntersectionObserver' in window ? new IntersectionObserver((es) => es.forEach((e) => { const p = parts.find((x) => x.at === e.target); if (p) p.on = e.isIntersecting; }), { rootMargin: '60px' }) : null;
function frame(now) {
  requestAnimationFrame(frame); const gap = (now - then) / 1000, dt = Math.min(0.033, gap); then = now; T += dt;
  slow = slow * 0.95 + (gap < 0.2 ? gap : 0.016) * 0.05; odd = !odd;                    // a slow phone draws the quiet things every other frame
  for (const p of parts) if (p.on && !(p.quiet && slow > 0.021 && odd)) p.tick(p.quiet && slow > 0.021 ? dt * 2 : dt, T);
}
/** Run tick(dt, t) while `at` is on the screen. With reduced motion it is run to rest once, and again by calling the function this returns. */
export function live(at, tick, { quiet = false, settle = 150 } = {}) {
  const rest = () => { for (let i = 0; i < settle; i++) tick(0.033, 3); };
  if (calm) { rest(); return rest; }
  parts.push({ at, tick, on: !eye, quiet }); eye?.observe(at); if (parts.length === 1) { then = performance.now(); requestAnimationFrame(frame); }
  return () => {};
}
