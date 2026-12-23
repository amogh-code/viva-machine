// The little worlds seen through the window. Each is driven by the wheels alone:
// v.sun, v.wind ... run from -1 (much less) through 0 (as usual) to 1 (much more).
// If a student strings a wrong cord, their wrong world plays here.
import { el, set, clamp, lerp, mix, r1, scatter, poly, C } from './draw.js';

const up = (x) => (x + 1) / 2;                          // -1..1 -> 0..1
const W = 320, H = 320;

function drying(g) {
  const sky = el('rect', { width: W, height: H }, g);
  const rays = el('g', {}, g);
  for (let i = 0; i < 12; i++) el('path', { d: 'M0 -34L5 -58L-5 -58Z', fill: C.turmeric, transform: `rotate(${i * 30})` }, rays);
  const sun = el('circle', { r: 26, fill: C.turmeric, stroke: C.lac, 'stroke-width': 4 }, g);
  el('path', { d: 'M0 250q80-26 160-10t160-4v84H0z', fill: '#c99a55' }, g);
  el('path', { d: 'M0 262q80-20 160-6t160-2v66H0z', fill: '#b48042' }, g);
  const mist = el('g', { opacity: 0 }, g);
  const pts = scatter(46, 11);
  const rain = pts.map(() => el('path', { stroke: '#bcd2ff', 'stroke-width': 3, 'stroke-linecap': 'round' }, mist));
  for (const x of [22, 298]) { el('rect', { x: x - 5, y: 92, width: 10, height: 176, rx: 4, fill: C.woodDark }, g); el('circle', { cx: x, cy: 90, r: 8, fill: C.lac }, g); }
  const rope = el('path', { fill: 'none', stroke: C.lime, 'stroke-width': 3 }, g);
  const cloth = el('path', { 'stroke-linejoin': 'round', stroke: C.ink, 'stroke-width': 3 }, g);
  const band = el('path', { fill: 'none', stroke: C.turmeric, 'stroke-width': 7 }, g);
  const fold = el('path', { fill: 'none', stroke: 'rgba(24,32,90,.35)', 'stroke-width': 3 }, g);
  const pegs = [0, 1].map(() => el('rect', { width: 7, height: 17, rx: 2, fill: C.turmeric, stroke: C.ink, 'stroke-width': 1.5 }, g));
  const drips = Array.from({ length: 7 }, () => el('path', { d: 'M0 -7c3 5 5 7 5 10a5 5 0 0 1-10 0c0-3 2-5 5-10z', fill: '#8fc3ff' }, g));
  const steam = Array.from({ length: 9 }, () => el('path', { d: 'M0 0q7-7 0-14t0-14', fill: 'none', stroke: '#fff', 'stroke-width': 4, 'stroke-linecap': 'round' }, g));
  // a child just out of a bath
  const kid = el('g', {}, g);
  const face = el('circle', { cx: 0, cy: 0, r: 27, stroke: C.ink, 'stroke-width': 2.5 }, kid);
  el('path', { d: 'M-28 -3a28 28 0 0 1 56 0q-10-9-15-17-5 9-14 6-9 5-13 0-5 7-14 11z', fill: C.ink }, kid);
  el('path', { d: 'M-34 52q4-26 34-26t34 26z', fill: C.lime, stroke: C.ink, 'stroke-width': 2.5 }, kid);
  el('path', { d: 'M-20 40q20 9 40 0', fill: 'none', stroke: C.lac, 'stroke-width': 4 }, kid);
  el('circle', { cx: -10, cy: 2, r: 3, fill: C.ink }, kid); el('circle', { cx: 10, cy: 2, r: 3, fill: C.ink }, kid);
  const mouth = el('path', { fill: 'none', stroke: C.ink, 'stroke-width': 3, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, kid);
  const sweat = [[-24, -12], [22, -16], [26, 4]].map(([x, y]) => el('path', { d: `M${x} ${y}c3 5 5 6 5 9a5 5 0 0 1-10 0c0-3 2-4 5-9z`, fill: '#8fc3ff' }, kid));
  const shivers = el('path', { d: 'M-40 -14l-6 6 6 6-6 6M40 -14l6 6-6 6 6 6', fill: 'none', stroke: '#fff', 'stroke-width': 3.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, kid);
  let wet = 1, sway = 0;
  return (v, t, dt) => {
    set(sky, { fill: mix(v.sun < 0 ? mix('#86b9f3', '#a9b3c4', -v.sun) : mix('#86b9f3', '#54a4f7', v.sun), '#6f82a6', Math.max(0, v.damp) * 0.9) });
    const R = 1 + v.sun * 0.35;
    set(sun, { cx: 246, cy: 58, r: r1(26 * R) }); set(rays, { transform: `translate(246 58) rotate(${r1(t * 14)}) scale(${r1(R * 10) / 10 + v.sun * 0.12})`, opacity: r1(clamp(0.25 + up(v.sun), 0, 1)) });
    set(mist, { opacity: clamp(v.damp * 1.4, 0, 1) });
    if (v.damp > 0) pts.forEach(([a, b, c], i) => { const y = ((b * 260 + t * (190 + c * 90)) % 270) - 10, x = (a * 340 + y * 0.25 * v.wind + 320) % 340 - 10; rain[i].setAttribute('d', `M${r1(x)} ${r1(y)}l${r1(-2 + 5 * v.wind)} 13`); });
    // the shirt: wind lifts it, spreading opens it, drying lightens it
    const blow = up(v.wind); sway += dt * (1.2 + blow * 8);
    const w = 62 + 34 * v.spread, h = 104, amp = 2 + blow * 17, lift = blow * blow * 46, cx = 142, top = 104;
    const edge = (x, y) => [cx + x * w + Math.sin(sway + y * 0.03 + x) * amp * (y / h) + lift * (y / h), top + y - lift * 0.55 * (y / h) ** 2 + Math.sin(sway * 1.3 + x * 3) * amp * 0.35 * (y / h)];
    const P = [[-0.45, 0], [-1.05, 18], [-0.88, 48], [-0.56, 40], [-0.54, h * 0.72], [-0.52, h], [-0.2, h + 2], [0.2, h], [0.52, h], [0.54, h * 0.72], [0.56, 40], [0.88, 48], [1.05, 18], [0.45, 0]].map((p) => edge(...p));
    const neck = edge(0, 15);
    wet = lerp(wet, clamp(0.5 - v.dry * 0.55, 0, 1), 1 - Math.exp(-dt * 1.6));
    set(cloth, { d: `${poly(P)}Q${r1(neck[0])} ${r1(neck[1] + 6)} ${r1(P[0][0])} ${r1(P[0][1])}Z`, fill: mix('#ff5f7a', '#8c1133', wet) });
    const a = edge(-0.53, h * 0.86), m = edge(0, h * 0.88), b = edge(0.53, h * 0.86);
    band.setAttribute('d', `M${r1(a[0])} ${r1(a[1])}Q${r1(m[0])} ${r1(m[1] + 3)} ${r1(b[0])} ${r1(b[1])}`);
    const f1 = edge(-0.16, 30), f2 = edge(-0.13, 84); fold.setAttribute('d', v.spread < 0 ? `M${r1(f1[0])} ${r1(f1[1])}L${r1(f2[0])} ${r1(f2[1])}M${r1(f1[0] + w * 0.32)} ${r1(f1[1])}L${r1(f2[0] + w * 0.3)} ${r1(f2[1])}` : '');
    set(rope, { d: `M22 96Q${r1(cx - w)} 106 ${r1(P[0][0])} ${top}L${r1(P[13][0])} ${top}Q${r1(cx + w)} 106 298 96` });
    set(pegs[0], { x: r1(P[0][0] - 1), y: top - 9 }); set(pegs[1], { x: r1(P[13][0] - 6), y: top - 9 });
    drips.forEach((d, i) => { const s = (t * 0.9 + i / 7) % 1, x = cx + (i / 6 - 0.5) * w * 0.95 + lift; set(d, { transform: `translate(${r1(x)} ${r1(212 + s * s * 58)})`, opacity: clamp(wet * 2.4 - i * 0.26, 0, 1) * (1 - s * 0.6) }); });
    steam.forEach((d, i) => { const s = (t * (0.35 + up(v.dry) * 0.6) + i / 9) % 1, x = cx + ((i * 5) % 9 / 8 - 0.5) * w * 1.1 + s * v.wind * 34; set(d, { transform: `translate(${r1(x + Math.sin(t * 3 + i) * 3)} ${r1(112 - s * 80)}) scale(${r1(0.7 + s * 0.5)})`, opacity: r1(clamp(up(v.dry) * 1.5 - 0.35, 0, 1) * Math.sin(s * Math.PI) * 10) / 10 }); });
    const cold = clamp(v.cool), sh = cold > 0.15 ? Math.sin(t * 60) * 2.4 * cold : 0;
    set(kid, { transform: `translate(${r1(262 + sh)} 246)` });
    set(face, { fill: cold > 0 ? mix(C.skin, '#5f7fc4', cold * 0.75) : mix(C.skin, '#d2452f', -cold * 0.8) });
    mouth.setAttribute('d', cold > 0.15 ? 'M-9 14l4-4 5 4 5-4 4 4' : cold < -0.15 ? 'M-7 15q7-6 14 0' : 'M-8 11q8 7 16 0');
    shivers.setAttribute('opacity', cold > 0.15 ? 1 : 0); sweat.forEach((s) => s.setAttribute('opacity', cold < -0.15 ? 1 : 0));
  };
}

function boat(g) {
  el('rect', { width: W, height: H, fill: '#f7d98f' }, g);
  el('circle', { cx: 70, cy: 74, r: 24, fill: C.lac }, g);
  el('path', { d: 'M0 150l50-26 44 20 60-34 58 34 40-16 68 24v40H0z', fill: '#7ea06a' }, g);
  const sea = el('path', { fill: '#1f6fb8' }, g), bed = el('path', { fill: '#c99a55' }, g), weed = el('g', {}, g);
  const bd = [];
  for (const [i, x] of [40, 92, 238, 290].entries()) bd.push(el('path', { fill: 'none', stroke: i % 2 ? C.green : '#5fae5a', 'stroke-width': 7, 'stroke-linecap': 'round' }, weed), x);
  const salt = scatter(44, 5).map(([a, b, c]) => { const s = 3 + c * 3; return [el('path', { d: `M0 ${-s}L${s} 0L0 ${s}L${-s} 0Z`, fill: '#fff' }, g), a, b, c]; });
  const fish = el('g', {}, g);
  el('path', { d: 'M-18 0q14-14 32 0l10-8v16l-10-8q-18 14-32 0z', fill: C.turmeric, stroke: C.ink, 'stroke-width': 2 }, fish); el('circle', { cx: -8, cy: -2, r: 2.2, fill: C.ink }, fish);
  const ship = el('g', {}, g);
  const mast = el('path', { d: 'M0 0V-78', stroke: C.woodDark, 'stroke-width': 6, 'stroke-linecap': 'round' }, ship);
  const flag = el('path', { fill: C.green }, ship);
  const bricks = Array.from({ length: 12 }, () => el('rect', { width: 25, height: 15, rx: 2.5, fill: C.turmeric, stroke: C.ink, 'stroke-width': 2 }, ship));
  const hull = el('path', { fill: C.lac, stroke: C.ink, 'stroke-width': 3.5, 'stroke-linejoin': 'round' }, ship);
  const hold = el('path', { fill: C.lime }, ship);
  const dots = Array.from({ length: 60 }, () => el('circle', { r: 3, fill: C.ink }, ship));
  const front = el('path', { fill: '#2f86d3', opacity: 0.62 }, g), foam = el('path', { fill: 'none', stroke: '#fff', 'stroke-width': 4, 'stroke-linecap': 'round' }, g);
  let y = 0, vy = 0;
  const wave = (t, k) => { let d = `M-10 ${r1(168 + Math.sin(t * 1.4 + k) * 3)}`; for (let x = 0; x <= 330; x += 22) d += `L${x} ${r1(168 + Math.sin(x * 0.045 + t * 1.8 + k) * 5)}`; return d; };
  return (v, t, dt) => {
    sea.setAttribute('d', wave(t, 1) + 'V330H-10Z');
    const by = 254 + v.deep * 44;
    bed.setAttribute('d', `M-10 ${r1(by + 8)}Q70 ${r1(by - 14)} 160 ${r1(by + 4)}T330 ${r1(by - 4)}V330H-10Z`);
    for (let i = 0; i < bd.length; i += 2) { const s = Math.sin(t * 1.5 + i) * 7; bd[i].setAttribute('d', `M${bd[i + 1]} ${r1(by + 6)}q${r1(s)} -16 0 -28t${r1(s)} -22`); }
    salt.forEach(([e, a, b, c], i) => { const on = clamp((up(v.salt) * 46 - i) / 3, 0, 1); set(e, { opacity: r1(on * 0.95), transform: `translate(${r1((a * 330 + t * 6 * (c - 0.5) + 330) % 330)} ${r1(190 + b * (by - 200) + Math.sin(t + i) * 3)})` }); });
    set(fish, { transform: `translate(${r1(330 - ((t * 26) % 400))} ${r1((by + 210) / 2 + Math.sin(t * 2) * 6)})` });
    const w = 74 + 30 * v.hull, h = 52 + 14 * v.hull;
    const target = 2 + 26 * v.sink + h * 0.5; vy += ((target - y) * 26 - vy * 5) * dt; y = clamp(y + vy * dt, -20, 90);
    set(ship, { transform: `translate(160 ${r1(168 - h + y + Math.sin(t * 1.7) * 2.5)}) rotate(${r1(Math.sin(t * 1.3) * 2.4)})` });
    hull.setAttribute('d', `M${r1(-w)} 0H${r1(w)}Q${r1(w * 0.8)} ${r1(h)} ${r1(w * 0.4)} ${r1(h)}H${r1(-w * 0.4)}Q${r1(-w * 0.8)} ${r1(h)} ${r1(-w)} 0Z`);
    hold.setAttribute('d', `M${r1(-w * 0.8)} 9H${r1(w * 0.8)}Q${r1(w * 0.66)} ${r1(h - 9)} ${r1(w * 0.36)} ${r1(h - 9)}H${r1(-w * 0.36)}Q${r1(-w * 0.66)} ${r1(h - 9)} ${r1(-w * 0.8)} 9Z`);
    const n = Math.round(6 + up(v.dens) * 46), cols = 12;
    dots.forEach((d, i) => { const row = Math.floor(i / cols), col = i % cols, k = (h - 24) / 4, on = (i * 37) % 60 < n; const yy = 15 + row * k, sp = 0.72 - (row / 5) * 0.34; set(d, { cx: r1((col / (cols - 1) - 0.5) * 2 * w * sp), cy: r1(yy), opacity: on ? 1 : 0 }); });
    const m = Math.round(1 + up(v.load) * 10);
    bricks.forEach((b, i) => { const row = i < 5 ? 0 : i < 9 ? 1 : 2, k = i < 5 ? i : i < 9 ? i - 5 : i - 9, per = 5 - row; set(b, { x: r1((k - (per - 1) / 2) * 27 - 12.5), y: -16 - row * 16, opacity: i < m ? 1 : 0 }); });
    flag.setAttribute('d', `M3 -78q18 ${r1(Math.sin(t * 5) * 5 - 2)} 36 ${r1(4 + Math.sin(t * 5 + 1) * 4)}l-8 10 8 10q-18 ${r1(Math.sin(t * 5) * 4)} -36 0z`); set(mast, { opacity: 1 });
    front.setAttribute('d', wave(t, 2.4) + 'V330H-10Z'); foam.setAttribute('d', wave(t, 2.4));
  };
}

function swing(g) {
  const sky = el('rect', { width: W, height: H }, g);
  const stars = scatter(30, 3).map(([a, b, c]) => el('circle', { cx: r1(a * W), cy: r1(b * 200), r: r1(1 + c * 1.8), fill: '#fff' }, g));
  const ground = el('circle', { cx: 160, stroke: C.ink, 'stroke-width': 3 }, g);
  const craters = [[-60, 14, 13], [10, 22, 18], [66, 12, 9]].map(([x, y, r]) => [el('ellipse', { rx: r, ry: r * 0.45, fill: 'rgba(24,32,90,.25)' }, g), x, y]);
  const tree = el('g', { transform: 'translate(0 42)' }, g);
  el('path', { d: 'M-10 34Q80 14 170 26T330 20V2Q200 -6 -10 4Z', fill: C.woodDark }, tree);
  el('path', { d: 'M-10 14q60-34 120-8t120-6 100 6V-70H-10z', fill: C.green }, tree);
  for (const [a, b] of scatter(16, 9)) el('path', { d: `M${r1(a * 320)} ${r1(b * 16)}q9 10 0 22-9-12 0-22`, fill: '#2ba76d' }, tree);
  const rig = el('g', {}, g);
  const ropes = el('path', { fill: 'none', stroke: C.lime, 'stroke-width': 4 }, rig);
  const rider = el('g', {}, rig);
  el('rect', { x: -34, y: -4, width: 68, height: 9, rx: 4, fill: C.lac, stroke: C.ink, 'stroke-width': 2 }, rider);
  const who = el('g', {}, rider);
  el('path', { d: 'M-15 -2q-3-30 15-32 18 2 15 32z', fill: C.turmeric, stroke: C.ink, 'stroke-width': 2 }, who);
  el('path', { d: 'M-10 -4l-3 22M10 -4l3 22', stroke: C.ink, 'stroke-width': 8, 'stroke-linecap': 'round' }, who);
  el('circle', { cx: 0, cy: -46, r: 14, fill: C.skin, stroke: C.ink, 'stroke-width': 2 }, who);
  el('path', { d: 'M-15 -47a15 15 0 0 1 30 0q-6-7-15-7-9 0-15 7z', fill: C.ink }, who);
  const tache = el('path', { d: 'M-8 -40q4-4 8 0 4-4 8 0', stroke: C.ink, 'stroke-width': 3, fill: 'none', 'stroke-linecap': 'round' }, who);
  el('path', { d: 'M-5 -47h.1M5 -47h.1', stroke: C.ink, 'stroke-width': 3.5, 'stroke-linecap': 'round' }, who);
  const tally = Array.from({ length: 10 }, (_, i) => el('path', { d: `M${26 + i * 13} 300v-20`, stroke: C.lime, 'stroke-width': 5, 'stroke-linecap': 'round' }, g));
  let ph = 0, amp = 0.4;
  return (v, t, dt) => {
    set(sky, { fill: v.grav < 0 ? mix('#86b4ee', '#0e1440', -v.grav) : mix('#86b4ee', '#f0a35e', v.grav) });
    stars.forEach((s) => s.setAttribute('opacity', clamp(-v.grav * 1.5, 0, 1)));
    const R = v.grav < 0 ? lerp(520, 210, -v.grav) : lerp(520, 1500, v.grav);
    set(ground, { cy: r1(276 + R), r: r1(R), fill: v.grav < 0 ? mix('#5da05b', '#b9bccb', -v.grav * 1.3) : mix('#5da05b', '#b5472d', v.grav * 1.3) });
    craters.forEach(([c, x, y]) => set(c, { cx: 160 + x, cy: 284 + y, opacity: clamp(-v.grav * 1.4, 0, 1) }));
    const L = 134 + v.rope * 50, T = 2.1 * (1 + 0.55 * v.time);
    ph += (dt / T) * Math.PI * 2; amp = lerp(amp, 0.36 + 0.24 * v.push, 1 - Math.exp(-dt * 2));
    const a = amp * Math.sin(ph) * 57.3;
    set(rig, { transform: `translate(160 62) rotate(${r1(a)})` });
    ropes.setAttribute('d', `M-28 0V${r1(L)}M28 0V${r1(L)}`); rider.setAttribute('transform', `translate(0 ${r1(L)})`);
    const s = 1 + v.child * 0.42; set(who, { transform: `scale(${r1(s * (v.child > 0 ? 1.12 : 1) * 100) / 100} ${r1(s * 100) / 100})` }); tache.setAttribute('opacity', v.child > 0.25 ? 1 : 0);
    const n = clamp(5 + v.count * 4.4, 1, 10); tally.forEach((l, i) => l.setAttribute('opacity', r1(clamp(n - i, 0.12, 1))));
  };
}

function sitar(g) {
  el('rect', { width: W, height: H, fill: '#7d1f3d' }, g);
  for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) el('path', { d: `M${i * 60 + (j % 2) * 30} ${j * 56 - 4}q10 12 0 24-10-12 0-24`, fill: '#93304d' }, g);
  const rings = [0, 1, 2, 3].map(() => el('circle', { fill: 'none', stroke: C.turmeric, 'stroke-width': 4 }, g));
  const body = el('g', {}, g);
  el('path', { d: 'M4 176h226v34H4z', fill: C.wood, stroke: C.ink, 'stroke-width': 3 }, body);
  el('path', { d: 'M210 193c0-52 30-72 62-72 40 0 62 34 62 72s-22 72-62 72c-32 0-62-20-62-72z', fill: C.wood, stroke: C.ink, 'stroke-width': 3.5 }, body);
  el('path', { d: 'M236 193c0-32 18-46 38-46 26 0 40 22 40 46s-14 46-40 46c-20 0-38-14-38-46z', fill: 'none', stroke: C.lime, 'stroke-width': 3, 'stroke-dasharray': '2 7', 'stroke-linecap': 'round' }, body);
  for (let i = 0; i < 8; i++) el('path', { d: `M${46 + i * 22} 172v42`, stroke: C.lime, 'stroke-width': 4, 'stroke-linecap': 'round' }, body);
  el('rect', { x: 268, y: 172, width: 9, height: 42, rx: 3, fill: C.lime, stroke: C.ink, 'stroke-width': 2 }, body);
  const peg = el('g', {}, g);
  el('path', { d: 'M-5 0h10v30h-10z', fill: C.woodDark }, peg); el('path', { d: 'M-14 -14q14-10 28 0 3 12-14 18-17-6-14-18z', fill: C.lac, stroke: C.ink, 'stroke-width': 2.5 }, peg);
  const ghost = el('path', { fill: 'rgba(255,244,214,.22)' }, g);
  const string = el('path', { fill: 'none', stroke: '#fff', 'stroke-linecap': 'round' }, g);
  const finger = el('path', { d: 'M-9 -46q0-10 9-10t9 10v38q0 9-9 9t-9-9z', fill: C.skin, stroke: C.ink, 'stroke-width': 2.5 }, g);
  const pick = el('path', { d: 'M0 0l-9-26q9-6 18 0z', fill: C.turmeric, stroke: C.ink, 'stroke-width': 2 }, g);
  const bird = el('g', {}, g);
  const wing = el('path', { fill: C.green, stroke: C.ink, 'stroke-width': 2 }, bird);
  el('path', { d: 'M-24 2q4-15 24-14l8-6q9-2 10 6l7 3-7 3q-3 17-20 17-14 0-22-9z', fill: '#37b277', stroke: C.ink, 'stroke-width': 2 }, bird);
  el('circle', { cx: 12, cy: -10, r: 2.4, fill: C.ink }, bird); const wing2 = el('path', { fill: C.green, stroke: C.ink, 'stroke-width': 2 }, bird);
  let ph = 0, a = 0, by = 90;
  return (v, t, dt, pulse) => {
    const x0 = 46 + (1 - up(v.len)) * 88, x1 = 272, y = 193;
    a = Math.max(a * Math.exp(-dt * 0.55), 0.5); if (pulse.pluck) { a = 1; }
    const amp = (9 + 15 * Math.max(up(v.pluck), up(v.loud) * 0.9)) * a, f = 2.6 * 2 ** (v.shake * 1.35); ph += dt * f * 6.283;
    const s = Math.sin(ph) * amp, mid = (x0 + x1) / 2, slack = clamp(-v.tight, 0, 1) * 7;
    string.setAttribute('d', `M4 ${y}H${r1(x0)}Q${r1(mid)} ${r1(y + s * 2 + slack)} ${x1} ${y}H316`); set(string, { 'stroke-width': r1(4 + v.thick * 2.6) });
    ghost.setAttribute('d', `M${r1(x0)} ${y}Q${r1(mid)} ${r1(y + amp * 2 + slack)} ${x1} ${y}Q${r1(mid)} ${r1(y - amp * 2 + slack)} ${r1(x0)} ${y}Z`);
    set(finger, { transform: `translate(${r1(x0)} ${y + 1})` }); set(peg, { transform: `translate(22 150) rotate(${r1(v.tight * 130)} 0 0)` });
    set(pick, { transform: `translate(${r1(236)} ${r1(188 - (pulse.pluck ? 0 : 8) - 3 * up(v.pluck))})` });
    by = lerp(by, 96 - v.pitch * 62, 1 - Math.exp(-dt * 4)); set(bird, { transform: `translate(${r1(150 + Math.sin(t * 0.9) * 26)} ${r1(by + Math.sin(t * 2.2) * 4)})` });
    const fl = Math.sin(t * (9 + 5 * v.pitch)) * 20; wing.setAttribute('d', `M-8 -4q-2 ${r1(-14 - fl)} -18 ${r1(-22 - fl)}q-2 14 6 26z`); wing2.setAttribute('d', `M2 -2q0 ${r1(-12 - fl)} -14 ${r1(-20 - fl)}q-4 14 2 24z`);
    rings.forEach((r, i) => { const q = (t * 0.8 + i / 4) % 1, on = clamp(up(v.loud) * 4.6 - i * 0.9, 0, 1); set(r, { cx: 272, cy: 193, r: r1(74 + q * 90 * (0.5 + up(v.loud))), opacity: r1(on * (1 - q) * 0.9 * 10) / 10 }); });
  };
}

function bulb(g) {
  const wall = el('rect', { width: W, height: H }, g);
  const halo = el('circle', { cx: 160, cy: 104, fill: '#ffe27a' }, g), halo2 = el('circle', { cx: 160, cy: 104, fill: '#fff3b8' }, g);
  // someone reading by it
  const girl = el('g', { transform: 'translate(262 232)' }, g);
  const skin = el('circle', { cx: 0, cy: -34, r: 20, stroke: C.ink, 'stroke-width': 2.5 }, girl);
  el('path', { d: 'M-21 -36a21 21 0 0 1 42 0q-6 0-10-8-14 8-32 8zM18 -30q12 14 4 34l-8-6q4-14 0-26z', fill: C.ink }, girl);
  const dress = el('path', { d: 'M-26 34q0-44 26-46 26 2 26 46z', stroke: C.ink, 'stroke-width': 2.5 }, girl);
  const book = el('path', { d: 'M-46 4l20-6 20 6v20l-20-6-20 6z', stroke: C.ink, 'stroke-width': 2.5, 'stroke-linejoin': 'round' }, girl);
  const wire = el('path', { fill: 'none', stroke: '#d9874a', 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, g);
  const ions = el('g', {}, g); const bumps = Array.from({ length: 26 }, () => el('circle', { r: 3.6, fill: C.lac, stroke: C.ink, 'stroke-width': 1.2 }, ions));
  const charges = Array.from({ length: 18 }, () => el('circle', { r: 5, fill: '#7fe0ff', stroke: C.ink, 'stroke-width': 1.6 }, g));
  const cells = [0, 1, 2].map(() => { const c = el('g', {}, g); el('rect', { x: -23, y: -15, width: 42, height: 30, rx: 5, fill: C.green, stroke: C.ink, 'stroke-width': 2.5 }, c); el('rect', { x: -23, y: -15, width: 13, height: 30, rx: 5, fill: C.ink }, c); el('rect', { x: 19, y: -7, width: 5, height: 14, fill: C.ink }, c); el('path', { d: 'M4 -6v12M-2 0h12', stroke: '#fff', 'stroke-width': 3 }, c); return c; });
  const glass = el('path', { d: 'M160 58a42 42 0 0 0-22 78v14h44v-14a42 42 0 0 0-22-78z', stroke: C.ink, 'stroke-width': 3 }, g);
  const fil = el('path', { d: 'M147 148v-32l7 9 6-9 6 9 7-9v32', fill: 'none', 'stroke-width': 4, 'stroke-linejoin': 'round' }, g);
  el('path', { d: 'M138 150h44v9h-44zM141 159h38v8h-38z', fill: '#9aa3c7', stroke: C.ink, 'stroke-width': 2 }, g);
  let ph = 0, key = '', len = 1;
  const probe = (p) => wire.getPointAtLength(((p % 1) + 1) % 1 * len);
  return (v, t, dt) => {
    const loops = Math.round(3 + up(v.wire) * 6), a = 8 + up(v.wire) * 20, k = `${loops},${Math.round(a)}`;
    if (k !== key) {
      key = k;
      const side = (x, dir) => { let d = ''; for (let i = 0; i < loops; i++) { const y0 = dir > 0 ? 170 + (i / loops) * 92 : 262 - (i / loops) * 92, y1 = y0 + (dir * 92) / loops; d += `C${r1(x - a * dir)} ${r1(y0)} ${r1(x - a * dir)} ${r1(y1)} ${x} ${r1((y0 + y1) / 2 + dir * 4)}S${r1(x + a * dir)} ${r1(y1)} ${x} ${r1(y1)}`; } return d; };
      wire.setAttribute('d', `M150 167H84Q60 167 60 170${side(60, 1)}V284H196V262${side(196, -1)}Q196 167 170 167`); len = wire.getTotalLength();
    }
    const fat = 9 + v.fat * 5; set(wire, { 'stroke-width': r1(fat) });
    const nb = Math.round(4 + up(v.res) * 22); bumps.forEach((b, i) => { const on = i < nb; if (on) { const p = probe((i + 0.5) / nb); set(b, { cx: r1(p.x + (i % 2 ? 2 : -2)), cy: r1(p.y) }); } b.setAttribute('opacity', on ? 1 : 0); });
    ph += dt * (0.028 + 0.1 * up(v.cur) ** 1.4); const nc = Math.round(7 + up(v.cur) * 11);
    charges.forEach((c, i) => { const on = i < nc; if (on) { const p = probe(ph + i / nc); set(c, { cx: r1(p.x), cy: r1(p.y) }); } c.setAttribute('opacity', on ? 1 : 0); });
    const n = 1 + up(v.cells) * 2; cells.forEach((c, i) => set(c, { transform: `translate(${128 + (i - (Math.round(n) - 1) / 2) * 48} 284)`, opacity: i < Math.round(n) ? 1 : 0 }));
    const L = clamp(up(v.glow) * 1.05, 0, 1) * (v.glow < -0.6 ? 0.85 + 0.15 * Math.sin(t * 23) : 1);
    set(wall, { fill: mix('#0d1238', '#5a4a72', L) }); set(halo, { r: r1(50 + L * 170), opacity: r1(L * 4.6) / 10 }); set(halo2, { r: r1(44 + L * 70), opacity: r1(L * 7) / 10 });
    set(glass, { fill: mix('#36406f', '#fff6c4', L) }); set(fil, { stroke: mix('#7b4a24', '#ff4a26', L * 1.6) });
    set(skin, { fill: mix('#38264d', C.skin, L * 1.5) }); set(dress, { fill: mix('#3c1240', C.lac, L * 1.5) }); set(book, { fill: mix('#45507e', '#fffbe9', L * 1.5) });
  };
}

function cooker(g) {
  const sky = el('rect', { width: W, height: H }, g);
  const far = el('path', { fill: '#3f59ad' }, g), snow = el('path', { fill: '#fff' }, g), near = el('path', { fill: '#5e8d63' }, g);
  const air = scatter(70, 21).map(([a, b, c]) => [el('circle', { r: r1(1.5 + c * 1.6), fill: '#fff' }, g), a, b, c]);
  el('rect', { x: 0, y: 284, width: W, height: 40, fill: C.woodDark }, g);
  const flames = Array.from({ length: 7 }, (_, i) => el('path', { fill: i % 2 ? C.turmeric : C.lac }, g));
  el('path', { d: 'M78 286h132M92 286l-8 14M196 286l8 14', stroke: C.ink, 'stroke-width': 7, 'stroke-linecap': 'round' }, g);
  const pot = el('g', {}, g);
  el('path', { d: 'M206 176h58q10 0 10 9t-10 9h-58z', fill: C.ink }, pot);
  el('path', { d: 'M76 156h136v80q0 24-24 24H100q-24 0-24-24z', fill: '#c4cbe0', stroke: C.ink, 'stroke-width': 3.5 }, pot);
  const inside = el('path', { d: 'M88 168h112v66q0 14-14 14h-84q-14 0-14-14z' }, pot);
  const water = el('path', { d: 'M88 198h112v36q0 14-14 14h-84q-14 0-14-14z' }, pot);
  const steam = scatter(40, 31).map(([a, b, c]) => [el('circle', { r: 3.4, fill: '#fff', stroke: '#8b95bd', 'stroke-width': 1 }, pot), a, b, c]);
  const bub = scatter(16, 41).map(([a, b, c]) => [el('circle', { fill: 'none', stroke: '#fff', 'stroke-width': 2.2 }, pot), a, b, c]);
  const dal = scatter(26, 51).map(([a, b]) => [el('ellipse', { fill: C.turmeric, stroke: '#b57a00', 'stroke-width': 1.2 }, pot), a, b]);
  el('path', { d: 'M70 156q6-26 74-26t74 26z', fill: '#dfe4f2', stroke: C.ink, 'stroke-width': 3.5 }, pot);
  el('rect', { x: 137, y: 116, width: 14, height: 18, fill: C.ink }, pot);
  const whistle = el('g', {}, g); const wt = el('path', { fill: C.lac, stroke: C.ink, 'stroke-width': 3, 'stroke-linejoin': 'round' }, whistle);
  const puffs = [0, 1, 2, 3, 4, 5].map(() => el('circle', { fill: '#fff' }, g));
  const th = el('g', { transform: 'translate(292 0)' }, g);
  el('path', { d: 'M-9 96a9 9 0 0 1 18 0v112a18 18 0 1 1-18 0z', fill: C.lime, stroke: C.ink, 'stroke-width': 3 }, th); el('circle', { cx: 0, cy: 222, r: 12, fill: C.lac }, th); const merc = el('rect', { x: -4.5, width: 9, fill: C.lac }, th);
  const clock = el('g', { transform: 'translate(44 118) scale(.86)' }, g); el('circle', { r: 33, fill: C.lime, stroke: C.ink, 'stroke-width': 4 }, clock); const pie = el('path', { fill: C.turmeric }, clock); const hand = el('path', { stroke: C.ink, 'stroke-width': 4, 'stroke-linecap': 'round' }, clock); el('circle', { r: 4, fill: C.ink }, clock);
  let soft = 0, bob = 0;
  return (v, t, dt) => {
    set(sky, { fill: v.hill < 0 ? mix('#9cc6f4', '#f5cf8f', -v.hill) : mix('#9cc6f4', '#4a7edb', v.hill) });
    const top = 150 - v.hill * 96; far.setAttribute('d', `M-10 300L60 ${r1(top + 60)}L110 ${r1(top + 24)}L170 ${r1(top)}L230 ${r1(top + 44)}L330 ${r1(top + 90)}V300Z`);
    snow.setAttribute('d', `M170 ${r1(top)}l-34 ${r1(14 + 10 * up(v.hill))} 16 2 10 12 14-12 14 14 10-14z`); snow.setAttribute('opacity', clamp(v.hill * 2 + 0.4, 0, 1));
    near.setAttribute('d', `M-10 300V${r1(226 - v.hill * 20)}Q80 ${r1(206 - v.hill * 34)} 160 ${r1(222 - v.hill * 14)}T330 ${r1(214 - v.hill * 24)}V300Z`);
    air.forEach(([e, a, b, c], i) => set(e, { cx: r1((a * 330 + t * 9 * (c - 0.3) + 330) % 330), cy: r1(b * 210), opacity: i < 36 - v.hill * 32 ? 0.75 : 0 }));
    const F = 0.45 + up(v.flame) * 0.95; flames.forEach((f, i) => { const x = 96 + i * 16, h = (15 + (i % 3) * 5) * F * (0.85 + 0.2 * Math.sin(t * 13 + i * 2)); f.setAttribute('d', `M${x - 9} 286q2 ${r1(-h * 0.7)} 9 ${r1(-h)}q8 ${r1(h * 0.4)} 9 ${r1(h)}z`); });
    set(inside, { fill: mix('#e6ecfb', '#f29a8a', up(v.press) * 0.9) }); set(water, { fill: mix('#8cc6f5', '#ef6b53', up(v.boil) * 0.9) });
    const ns = Math.round(5 + up(v.press) * 35), jig = 3 + up(v.press) * 6; steam.forEach(([e, a, b, c], i) => set(e, { cx: r1(94 + a * 100 + Math.sin(t * (6 + c * 5) + i) * jig * 0.5), cy: r1(173 + b * 20 + Math.cos(t * (7 + c * 4) + i) * 2), opacity: i < ns ? 1 : 0 }));
    bub.forEach(([e, a, b, c]) => { const s = (t * (0.7 + c * 0.6 + up(v.flame) * 0.8) + b) % 1; set(e, { cx: r1(98 + a * 92), cy: r1(244 - s * 42), r: r1(2 + s * 5), opacity: r1(Math.sin(s * 3.14) * 10) / 10 }); });
    soft = lerp(soft, clamp(0.5 - v.time * 0.6, 0, 1), 1 - Math.exp(-dt)); dal.forEach(([e, a, b], i) => set(e, { cx: r1(98 + a * 92 + Math.sin(t * 3 + i) * 3), cy: r1(226 + b * 16 + Math.cos(t * 4 + i) * 2), rx: r1(4 + soft * 6), ry: r1(3.4 + soft * 2.6), opacity: 1 }));
    const w = 15 + v.lid * 7, h = 25 + v.lid * 12, push = clamp(up(v.press) * 0.9 - 0.2, 0, 1); bob += dt * 22; const lift = Math.abs(Math.sin(bob)) * 7 * push;
    wt.setAttribute('d', `M${r1(-w)} 0L${r1(-w * 0.72)} ${r1(-h)}H${r1(w * 0.72)}L${r1(w)} 0Z`); set(whistle, { transform: `translate(144 ${r1(120 - lift)}) rotate(${r1(Math.sin(bob * 0.7) * 6 * push)})` });
    puffs.forEach((p, i) => { const s = (t * 1.1 + i / 6) % 1, d = i % 2 ? 1 : -1; set(p, { cx: r1(144 + d * (14 + s * 34)), cy: r1(116 - s * 44), r: r1(4 + s * 11), opacity: r1((1 - s) * push * 9) / 10 }); });
    const m = 108 + (1 - up(v.boil)) * 86; set(merc, { y: r1(m), height: r1(216 - m) });
    const q = clamp(0.5 + v.time * 0.42, 0.06, 0.94), A = q * 6.283, x = Math.sin(A) * 27, y = -Math.cos(A) * 27; pie.setAttribute('d', `M0 0V-27A27 27 0 ${q > 0.5 ? 1 : 0} 1 ${r1(x)} ${r1(y)}Z`); hand.setAttribute('d', `M0 0L${r1(x * 0.85)} ${r1(y * 0.85)}`);
  };
}

export const SCENES = { drying, boat, swing, sitar, bulb, cooker };
