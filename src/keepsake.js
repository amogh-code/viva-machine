// The picture you take home: your own machine, hung on the wall, with the cords you mended in red.
import { Board } from './board.js';
import { Doll } from './doll.js';
import { MACHINES } from './machines.js';
import { el, set, C } from './draw.js';

const W = 1080, H = 1440;
const load = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('picture')); i.src = src; });

function wrap(g, text, room) { const out = ['']; for (const w of text.split(' ')) { const t = out.at(-1) ? `${out.at(-1)} ${w}` : w; if (g.measureText(t).width > room && out.at(-1)) out.push(w); else out[out.length - 1] = t; } return out; }

/** Returns a PNG blob. cords: 'held', 'fixed' or 'helped' for each link. */
export async function keepsake({ machine, cords, names, title, words }) {
  const box = document.createElement('div'); box.style.cssText = 'position:fixed;left:-3000px;top:0;width:600px;height:700px'; box.setAttribute('aria-hidden', 'true'); const svg = el('svg', {}, box); document.body.append(box);
  let art; const labels = [], m = MACHINES[machine], back = cords.includes('fixed');
  try {
    const b = new Board(svg, { tall: true }); b.load(machine, names); set(svg, { viewBox: '-20 -20 640 760', width: 640, height: 760 }); const [x, y, w, h] = b.doorBox, a = w * 0.42 + 8;
    el('path', { d: `M${x} ${y + h}V${y + a}C${x} ${y + 30} ${x + w * 0.3} ${y + 30} ${x + w / 2} ${y + 4} ${x + w * 0.7} ${y + 30} ${x + w} ${y + 30} ${x + w} ${y + a}V${y + h}`, fill: '#3b2450' }, b.back); b.back.lastChild.parentNode.insertBefore(b.back.lastChild, b.back.children[1]);
    const doll = new Doll(b.front, { x: b.plan.doll[0], y: b.plan.doll[1], scale: b.plan.doll[2] }); doll.mood = 1;
    m.links.forEach((l, k) => b.tie(k, l.sign, cords[k] === 'fixed' ? 'helped' : 'held')); b.cords.forEach((c) => { c.p = 1; c.twang = 0; });
    m.wheels.filter((id) => !m.links.some((l) => l.to === id)).slice(0, 1).forEach((id) => b.turn(id, 0.8));
    for (let i = 0; i < 160; i++) b.tick(0.03, i * 0.03); for (let i = 0; i < 30; i++) doll.tick(0.03, i * 0.03);
    for (const id in b.wheels) { const q = b.wheels[id]; labels.push({ size: parseFloat(q.name.style.fontSize) || 25, lines: [...q.name.children].map((t) => ({ t: t.textContent, x: q.x + +t.getAttribute('x') })), y: q.y + q.R + 34 }); q.name.remove(); }
    svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); art = await load(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(svg))}`);
  } finally { box.remove(); }

  await Promise.all([800, 700, 600].map((n) => document.fonts.load(`${n} 40px Toy`, title + words.mine + words.mended + Object.values(names).join('') + 'abc')));
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.fillStyle = C.wall; g.fillRect(0, 0, W, H);
  try { const wall = await load(new URL('../img/wall.webp', import.meta.url).href); g.fillStyle = g.createPattern(wall, 'repeat'); g.fillRect(0, 0, W, H); } catch { /* plain blue will do */ }
  g.textAlign = 'center'; g.lineJoin = 'round';
  const write = (text, x, y, px, weight, fill, room = W - 130) => { g.font = `${weight} ${px}px Toy, sans-serif`; let lines = wrap(g, text, room); while (lines.length > 2 && px > 30) { px -= 3; g.font = `${weight} ${px}px Toy, sans-serif`; lines = wrap(g, text, room); } const lead = px * 1.18; lines.forEach((l, i) => { g.fillStyle = 'rgba(13,20,80,.55)'; g.fillText(l, x, y + i * lead + px * 0.06); g.fillStyle = fill; g.fillText(l, x, y + i * lead); }); return y + (lines.length - 1) * lead; };
  const top = write(title, W / 2, 128, 68, 800, C.ivory), k = 1.44, ox = (W - 600 * k) / 2, oy = Math.max(top + 46, 205);
  g.drawImage(art, ox - 20 * k, oy - 20 * k, 640 * k, 760 * k);
  g.lineWidth = 8; g.strokeStyle = 'rgba(20,34,110,.75)'; g.fillStyle = C.ivory;
  for (const { size, lines, y } of labels) { g.font = `700 ${size * k}px Toy, sans-serif`; lines.forEach((l, i) => { const at = [l.t, ox + l.x * k, oy + (y + i * 25) * k]; g.strokeText(...at); g.fillText(...at); }); }
  const foot = back ? 1318 : 1345; write(words.mine, W / 2, foot, 42, 700, C.turmeric);
  if (back) { g.font = '600 34px Toy, sans-serif'; const w = g.measureText(words.mended).width, x = W / 2 - w / 2 - 34; g.lineCap = 'round'; g.lineWidth = 15; g.strokeStyle = C.ink; g.beginPath(); g.moveTo(x - 34, foot + 43); g.lineTo(x + 22, foot + 43); g.stroke(); g.lineWidth = 10; g.strokeStyle = '#ff8f9c'; g.stroke(); g.textAlign = 'left'; g.fillStyle = C.ivory; g.fillText(words.mended, x + 48, foot + 55); g.textAlign = 'center'; }
  g.font = '600 26px Toy, sans-serif'; g.fillStyle = 'rgba(255,244,214,.8)'; g.fillText('amogh-code.github.io/viva-machine', W / 2, H - 26);
  return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('picture'))), 'image/png'));
}
