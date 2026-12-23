// The method page: the same engine as the exam, taken apart so you can poke it.
import { el, set, clamp, r1, C } from './draw.js';
import { wheel, arch, cord, DEFS } from './wheel.js';
import { SCENES } from './scenes.js';
import { ICONS } from './icons.js';
import { MACHINES } from './machines.js';
import { Exam, Student } from './exam.js';
import { Curtain } from './curtain.js';
import { Doll } from './doll.js';
import { calm } from './wall.js';

const $ = (s) => document.querySelector(s), wait = (ms) => new Promise((r) => setTimeout(r, calm ? 0 : ms)); $('#defs').innerHTML = DEFS;
const M = MACHINES.drying, packs = {}; const pack = async (l) => { if (packs[l]) return packs[l]; const r = await fetch(`data/${l}.json`); if (!r.ok) throw new Error(`data ${r.status}`); return (packs[l] = await r.json()); };
const spring = (o, to, dt, k = 46, d = 6.5) => { o.v += ((to - o.x) * k - o.v * d) * dt; return (o.x += o.v * dt); };

// ---------- beads: a made-up student sits the real exam ----------
const D = [140, 44, 226, 552], doorSvg = $('#doll'), curtain = new Curtain($('#curtain'));
{
  const [x, y, w, h] = D, d = `M${x} ${y + h}V${y + w * 0.42}C${x} ${y + w * 0.12} ${x + w * 0.3} ${y + w * 0.12} ${x + w / 2} ${y - 6} ${x + w * 0.7} ${y + w * 0.12} ${x + w} ${y + w * 0.12} ${x + w} ${y + w * 0.42}V${y + h}`;
  el('path', { d, fill: 'none', stroke: C.lime, 'stroke-width': 30, 'stroke-linejoin': 'round' }, doorSvg); el('path', { d, fill: 'none', stroke: C.green, 'stroke-width': 13, 'stroke-dasharray': '0.1 20', 'stroke-linecap': 'round' }, doorSvg); el('path', { d, fill: 'none', stroke: C.ink, 'stroke-width': 4 }, doorSvg);
}
const doll = new Doll(doorSvg, { x: 200, y: 592, scale: 0.86 });
new ResizeObserver(() => {
  const r = doorSvg.getBoundingClientRect(), k = Math.min(r.width / 420, r.height / 600), ox = (r.width - 420 * k) / 2, oy = (r.height - 600 * k) / 2; if (!r.width) return;
  Object.assign($('#curtain').style, { left: `${ox + D[0] * k}px`, top: `${oy + (D[1] - 8) * k}px`, width: `${D[2] * k}px`, height: `${(D[3] + 8) * k}px` }); curtain.resize(D[2] * k, (D[3] + 8) * k, Math.min(2, devicePixelRatio || 1)); curtain.tick(0.016, 0, true);
}).observe($('.door'));

let exam, mate, busy = false, over = true;
function fresh() {
  exam = new Exam(M); const heads = Student.right(M), k = Math.floor(Math.random() * M.links.length); heads[k] = [1, -1, 0].filter((s) => s !== M.links[k].sign)[Math.floor(Math.random() * 2)]; mate = new Student(M, heads, { reasons: 1 });
  curtain.reset(1024); $('#count').textContent = '1,024'; $('#q').textContent = $('#a').textContent = ''; $('#ask').textContent = 'Ask a made-up student'; over = false; bars();
}
/** Play on until the next question about cause and effect has been answered. */
async function ask() {
  if (busy) return; if (over) { fresh(); return; } busy = true; const t = packs.en.machines.drying, g = packs.en.common;
  for (let a = exam.next(); ; a = exam.next()) {
    if (a.type === 'done') { over = true; $('#q').textContent = 'She knows. Every cord is up.'; $('#a').textContent = ''; $('#ask').textContent = 'Another student'; doll.yes(); doll.jump(); $('#bars').innerHTML = ''; break; }
    if (a.type === 'help') { mate.watch(a); exam.helped(a.link); continue; } if (a.type === 'fact' || a.type === 'jam') { mate.watch(a); continue; }
    const said = mate.reply(a); mate.watch(a);
    if (a.type !== 'predict') { exam.answer(said); continue; }
    const to = a.path.at(-1); $('#q').textContent = `${t[`${a.path[0]}.up`]} ${t[`${to}.q`]}`; $('#a').textContent = ''; $('#ask').textContent = 'Ask again'; doll.brow = 0.5; await wait(700);
    $('#a').textContent = said === null ? g.dk : said === 0 ? g.same : t[`${to}.${said > 0 ? '+' : '-'}`]; exam.answer(said); doll.brow = 0; doll.push(80); await wait(250); break;
  }
  const s = exam.mind.suspects(0.75); curtain.keep(over ? s.slice(0, 1) : s); $('#count').textContent = (over ? 1 : s.length).toLocaleString('en-IN'); if (!over) bars(); if (calm) for (let i = 0; i < 90; i++) curtain.tick(0.03, 0, true); busy = false;
}
$('#ask').onclick = ask;

// ---------- bars: what each question is worth right now ----------
function bars() {
  const box = $('#bars'), rows = M.links.map((l, k) => ({ l, k, v: exam.cords[k] ? 0 : exam.mind.worth([l.from, l.to]) })), most = Math.max(...rows.map((r) => r.v), 0.01), first = !box.children.length;
  rows.forEach(({ l, v }, i) => {
    let li = box.children[i]; if (first) { li = document.createElement('li'); const n = packs.en.machines.drying; li.innerHTML = `<span class="two"><i><svg viewBox="0 0 48 48">${ICONS[l.from]}</svg></i><i><svg viewBox="0 0 48 48">${ICONS[l.to]}</svg></i></span><u></u>`; li.setAttribute('aria-label', `${n[`${l.from}.n`]}, ${n[`${l.to}.n`]}`); box.append(li); }
    li.querySelector('u').style.setProperty('--w', r1((v / most) * 100) / 100); li.classList.toggle('best', v === most);
  });
}

// ---------- the wrong idea, running ----------
const idea = $('#idea'), run = SCENES.drying(arch(idea, C.turmeric, true)), A = { x: 76, y: 346, R: 48 }, B = { x: 240, y: 346, R: 48 }, rope = el('g', {}, idea);
const spins = [[A, 'damp', [C.turmeric, C.lac]], [B, 'dry', ['#6d1f5e', C.turmeric]]].map(([o, i, p]) => { const w = el('g', { transform: `translate(${o.x} ${o.y})` }, idea); el('circle', { r: 57, cx: 4, cy: 7, fill: 'url(#cast)' }, w); return wheel(w, o.R, p, i).spin; });
let sign = 1, twist = cord(rope, A, B, 1), since = 0; const damp = { x: 0, v: 0 }, dry = { x: 0, v: 0 };
document.querySelectorAll('#run button').forEach((b) => { b.onclick = () => { sign = +b.dataset.v; rope.innerHTML = ''; twist = cord(rope, A, B, sign); since = 0; document.querySelectorAll('#run button').forEach((x) => x.setAttribute('aria-pressed', x === b)); if (calm) still(); }; });
function idler(dt, T) {
  since += dt; const v = clamp(spring(damp, since % 6 < 0.8 ? -0.2 : 0.9, dt, 30, 7.5)), w = clamp(spring(dry, sign * damp.x, dt, 90, 13));
  set(spins[0], { transform: `rotate(${r1(v * 120)})` }); set(spins[1], { transform: `rotate(${r1(w * 120)})` }); twist.forEach((e, i) => set(e, { 'stroke-dashoffset': r1((i ? 1 : -1) * v * 90) })); run({ sun: -0.2, wind: 0, damp: v, spread: 0, dry: w, cool: 0 }, T, dt);
}

// ---------- reading an answer ----------
const EG = [['hi', 'जल्दी सूखेंगे'], ['ta', 'மெதுவாக காயும்'], ['bn', 'একই থাকবে'], ['hi', 'jaldi sukhenge'], ['en', 'not as fast']];
const BLOCK = [[0x900, 'hi'], [0x980, 'bn'], [0xa00, 'pa'], [0xa80, 'gu'], [0xb00, 'or'], [0xb80, 'ta'], [0xc00, 'te'], [0xc80, 'kn'], [0xd00, 'ml']];
const way = $('#way'), arrow = wheel(way, 78, [C.lac, C.turmeric], 'dry'), turn = { x: 0, v: 0 }; let to = 0;
async function read(text, langs) {
  const said = $('#said'); if (!text.trim()) { said.classList.remove('no'); void said.offsetWidth; said.classList.add('no'); said.focus(); return; }
  const c = [...text].map((x) => x.codePointAt(0)).find((x) => x >= 0x900 && x < 0xd80); langs ??= c ? [BLOCK.findLast(([a]) => c >= a)[1]].flatMap((l) => (l === 'hi' ? ['hi', 'mr'] : [l])) : ['en', 'hi', 'ta', 'te', 'bn', 'mr', 'gu', 'kn', 'ml', 'pa', 'or'];
  try {
    const { Ear } = await import('./hear.js'), en = await pack('en'), act = { type: 'predict', path: ['sun', 'dry'] }; let h = null;
    for (const l of langs) { const x = new Ear(await pack(l), 'drying', M, en).hear(text, act); if (x.kind === 'answer') { h = x; break; } }
    const v = h?.value; to = v ?? 0; $('#got').textContent = !h ? 'She would ask you again.' : v === null ? 'You are not sure.' : v > 0 ? 'Faster' : v < 0 ? 'Slower' : 'No change'; if (calm) still();
  } catch (e) { console.warn(e); $('#got').textContent = 'This did not load. Try again.'; }
}
$('#try').onsubmit = (e) => { e.preventDefault(); read($('#said').value); };
for (const [l, text] of EG) { const b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.lang = l; b.textContent = text; b.dataset.touch = ''; b.onclick = () => { $('#said').value = text; read(text, [l]); }; $('#eg').append(b); }

// ---------- the clock ----------
const seen = new Map(), eye = new IntersectionObserver((es) => es.forEach((e) => seen.set(e.target, e.isIntersecting))); [doorSvg, idea, way].forEach((e) => eye.observe(e));
let then = performance.now(), T = 0;
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(0.033, (now - then) / 1000); then = now; T += dt;
  if (seen.get(doorSvg)) { doll.tick(dt, T); curtain.tick(dt, T, false); } if (seen.get(idea)) idler(dt, T);
  if (seen.get(way)) { spring(turn, to, dt); set(arrow.spin, { transform: `rotate(${r1(turn.x * 110)})` }); }
}
function still() { since = 1; for (let i = 0; i < 150; i++) { since = 1; idler(0.03, 3); spring(turn, to, 0.03); } set(arrow.spin, { transform: `rotate(${r1(turn.x * 110)})` }); }
if (calm) { still(); doll.tick(0.016, 0); curtain.tick(0.016, 0, true); } else requestAnimationFrame(frame);
async function boot() { try { await pack('en'); fresh(); $('#ask').disabled = false; $('#ask').onclick = ask; } catch (e) { console.warn(e); $('#q').textContent = 'This did not load.'; const b = $('#ask'); b.disabled = false; b.textContent = 'Try again'; b.onclick = boot; } }
boot();
