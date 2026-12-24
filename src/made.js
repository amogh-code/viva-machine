// How it's made: the same engine as the exam, taken apart so you can poke it.
import { el, set, clamp, r1, C } from './draw.js';
import { wheel, cord, DEFS } from './wheel.js';
import { ICONS } from './icons.js';
import { MACHINES } from './machines.js';
import { Exam, Student } from './exam.js';
import { Doorway } from './doorway.js';
import { Idea } from './idea.js';
import { Pairs } from './pairs.js';
import { live, spring, turnable } from './hand.js';
import { sound, clean } from './phon.js';
import { calm } from './wall.js';
import './site.js';

const $ = (s) => document.querySelector(s), all = (s) => [...document.querySelectorAll(s)], wait = (ms) => new Promise((r) => setTimeout(r, calm ? 0 : ms)); $('#defs').innerHTML = DEFS;
const M = MACHINES.drying, packs = {}; const pack = async (l) => { if (packs[l]) return packs[l]; const r = await fetch(`data/${l}.json`); if (!r.ok) throw new Error(`data ${r.status}`); return (packs[l] = await r.json()); };

// ---------- beads: a made-up student sits the real exam ----------
const door = new Doorway($('.door'), { scale: 0.86 }), { doll, curtain } = door; const doorway = live($('.door'), (dt, t) => door.tick(dt, t)); $('.door').addEventListener('pointerdown', () => doll.push(420));

let exam, mate, busy = false, over = true;
function fresh() {
  exam = new Exam(M); const heads = Student.right(M), k = Math.floor(Math.random() * M.links.length); heads[k] = [1, -1, 0].filter((s) => s !== M.links[k].sign)[Math.floor(Math.random() * 2)]; mate = new Student(M, heads, { reasons: 1 });
  curtain.reset(1024); $('#count').textContent = '1,024'; $('#q').textContent = $('#a').textContent = ''; $('#ask').textContent = 'Ask a made-up student'; $('#again').textContent = 'Answer the longest'; $('#clock').textContent = ''; over = false; bars();
}
/** Play on until the next question about cause and effect has been answered. */
async function ask() {
  if (busy) return; if (over) { fresh(); return; } busy = true; const t = packs.en.machines.drying, g = packs.en.common;
  for (let a = exam.next(); ; a = exam.next()) {
    if (a.type === 'done') { over = true; $('#q').textContent = 'She knows. Every cord is up.'; $('#a').textContent = ''; $('#ask').textContent = $('#again').textContent = 'Another student'; doll.yes(); doll.jump(); $('#bars').innerHTML = ''; break; }
    if (a.type === 'help') { mate.watch(a); exam.helped(a.link); continue; } if (a.type === 'fact' || a.type === 'jam') { mate.watch(a); continue; }
    const said = mate.reply(a); mate.watch(a);
    if (a.type !== 'predict') { exam.answer(said); continue; }
    const to = a.path.at(-1); $('#q').textContent = `${t[`${a.path[0]}.up`]} ${t[`${to}.q`]}`; $('#a').textContent = ''; $('#ask').textContent = 'Ask again'; doll.brow = 0.5; await wait(700);
    $('#a').textContent = said === null ? g.dk : said === 0 ? g.same : t[`${to}.${said > 0 ? '+' : '-'}`]; const t0 = performance.now(); exam.answer(said); const s = exam.mind.suspects(0.75), ms = performance.now() - t0; $('#clock').textContent = `She weighed 1,024 students, three ways each, in ${ms < 1 ? 'under 1' : Math.round(ms)} ms on your device.`; doll.brow = 0; doll.push(80); await wait(250); break;
  }
  const s = exam.mind.suspects(0.75); curtain.keep(over ? s.slice(0, 1) : s); $('#count').textContent = (over ? 1 : s.length).toLocaleString('en-IN'); if (!over) bars(); doorway(); busy = false;
}
$('#ask').onclick = $('#again').onclick = ask;

// ---------- bars: what each question is worth right now ----------
function bars() {
  const box = $('#bars'), rows = M.links.map((l, k) => ({ l, k, v: exam.cords[k] ? 0 : exam.mind.worth([l.from, l.to]) })), most = Math.max(...rows.map((r) => r.v), 0.01), first = !box.children.length;
  rows.forEach(({ l, v }, i) => {
    let li = box.children[i]; if (first) { li = document.createElement('li'); const n = packs.en.machines.drying; li.innerHTML = `<span class="two"><i><svg viewBox="0 0 48 48">${ICONS[l.from]}</svg></i><i><svg viewBox="0 0 48 48">${ICONS[l.to]}</svg></i></span><u></u>`; li.setAttribute('aria-label', `${n[`${l.from}.n`]}, ${n[`${l.to}.n`]}`); box.append(li); }
    li.querySelector('u').style.setProperty('--w', r1((v / most) * 100) / 100); li.classList.toggle('best', v === most);
  });
}

// ---------- the wrong idea, running ----------
const idea = new Idea($('#idea'), { hint: true }); let to = 0.2, idle = 0;
const hand = turnable(idea.damp.g, { label: 'Damp air', turn: (d) => { idea.found(); to = clamp(to + d); idle = 6; hand.say(to); ran(); } });
const ran = live($('#run'), (dt, t) => { if (idle > 0) { if (!hand.held) idle -= dt; } else to = calm ? 0.9 : 0.15 + 0.8 * Math.sin(t * 0.95); idea.tick(dt, t, to, idle > 0); }, { settle: 90 });
all('#run button').forEach((b) => { b.onclick = () => { idea.string(+b.dataset.v); all('#run button').forEach((x) => x.setAttribute('aria-pressed', x === b)); ran(); $('#idea').scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' }); }; });

// ---------- three cords ----------
const pairs = new Pairs($('#cords')); live($('#cords'), (dt, t) => pairs.tick(dt, t));

// ---------- five wheels ----------
{
  const spins = all('#chain svg').map((s, i) => wheel(s, 48, [[C.lac, C.turmeric], [C.green, C.turmeric], [C.turmeric, C.lac], ['#7a2468', C.turmeric], [C.lac, C.turmeric]][i], s.dataset.i).spin);
  live($('#chain'), (dt, t) => spins.forEach((e) => set(e, { transform: `rotate(${r1(calm ? 0 : t * 24)})` })), { quiet: true });
}

// ---------- where your voice goes ----------
{
  const s = $('#path'), ink = { stroke: C.ink, 'stroke-width': 4, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, say = (x, y, t, size = 21, fill = C.ivory) => { el('text', { x, y, 'text-anchor': 'middle', style: `font:700 ${size}px Toy,sans-serif`, fill }, s).textContent = t; };
  el('rect', { x: 14, y: 40, width: 440, height: 290, rx: 30, fill: C.ink, stroke: C.lime, 'stroke-width': 10 }, s); el('path', { d: 'M174 330h120l16 46H158z', fill: C.lime, ...ink }, s); say(234, 26, 'Your device', 24, C.turmeric);
  const waves = [0, 1, 2].map((i) => el('path', { d: `M${70 + i * 17} ${150 - i * 13}q${13 + i * 5} ${30 + i * 13} 0 ${60 + i * 26}`, fill: 'none', stroke: C.turmeric, 'stroke-width': 7, 'stroke-linecap': 'round' }, s)); el('circle', { cx: 46, cy: 180, r: 12, fill: C.turmeric }, s); say(80, 268, 'your voice');
  const w = wheel(el('g', { transform: 'translate(222 180)' }, s), 56, [C.green, C.turmeric], ''); el('path', { d: 'M213 158c17-11 37 3 31 23-3 10-13 13-14 24-1 9-15 11-18 1M216 176c5-9 17-6 16 4', fill: 'none', stroke: C.ink, 'stroke-width': 5, 'stroke-linecap': 'round' }, s); say(222, 268, 'the listener'); say(222, 293, '70 MB', 18, C.turmeric);
  el('path', { d: 'M291 180h28m-10-9 10 9-10 9', fill: 'none', stroke: C.lime, 'stroke-width': 5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, s);
  const letters = ['अ', 'அ', 'A'].map((t, i) => { const g = el('g', {}, s); el('circle', { cx: 346 + i * 35, cy: 180, r: 19, fill: [C.lac, C.green, C.turmeric][i], ...ink, 'stroke-width': 3 }, g); el('text', { x: 346 + i * 35, y: 188, 'text-anchor': 'middle', style: 'font:700 22px Toy,sans-serif', fill: i === 2 ? C.ink : C.ivory }, g).textContent = t; return g; }); say(381, 268, 'words');
  for (const [d, dash] of [['M459 180q30 4 34 40', 0], ['M560 180q-26-6-30 34', 0]]) for (const [c, k] of [[C.ivory, ''], ['#a8782f', '2.2 7']]) el('path', { d, fill: 'none', stroke: c, 'stroke-width': 9, 'stroke-dasharray': k }, s);
  el('path', { d: 'M560 128h66v104h-66z', fill: '#26408f', ...ink }, s); for (const y of [146, 180, 214]) el('path', { d: `M572 ${y}h28`, stroke: '#4a72d8', 'stroke-width': 7, 'stroke-linecap': 'round' }, s); say(590, 268, 'no server');
  live(s, (dt, t) => { waves.forEach((e, i) => set(e, { opacity: r1(calm ? 1 : 0.35 + 0.65 * Math.max(0, Math.sin(t * 5 - i * 1.1))) })); set(w.spin, { transform: `rotate(${r1(calm ? 0 : t * 50)})` }); letters.forEach((e, i) => set(e, { transform: `translate(0 ${r1(calm ? 0 : -7 * Math.max(0, Math.sin(t * 5 - 3.4 - i * 0.8)))})` })); }, { quiet: true });
}

// ---------- reading an answer ----------
const EG = [['hi', 'जल्दी सूखेंगे'], ['ta', 'மெதுவாக காயும்'], ['bn', 'একই থাকবে'], ['hi', 'jaldi sukhenge'], ['en', 'not as fast']];
const BLOCK = [[0x900, 'hi'], [0x980, 'bn'], [0xa00, 'pa'], [0xa80, 'gu'], [0xb00, 'or'], [0xb80, 'ta'], [0xc00, 'te'], [0xc80, 'kn'], [0xd00, 'ml']];
const way = $('#way'), arrow = wheel(way, 78, [C.lac, C.turmeric], 'dry'), turn = { x: 0, v: 0 }; let which = 0; const told = live(way, (dt) => { spring(turn, which, dt, 46, 6.5); set(arrow.spin, { transform: `rotate(${r1(turn.x * 110)})` }); });
/** Each word, and the sounds it becomes. */
function heard(text) { $('#said-as').innerHTML = ''; clean(text).split(' ').filter(Boolean).slice(0, 5).forEach((w, i) => { const d = document.createElement('div'), b = document.createElement('b'), n = document.createElement('i'); b.textContent = w; n.textContent = sound(w); d.style.animationDelay = `${i * 0.09}s`; d.append(b, n); $('#said-as').append(d); }); }
async function read(text, langs) {
  const said = $('#said'); if (!text.trim()) { said.classList.remove('no'); void said.offsetWidth; said.classList.add('no'); said.focus(); return; }
  const c = [...text].map((x) => x.codePointAt(0)).find((x) => x >= 0x900 && x < 0xd80); langs ??= c ? [BLOCK.findLast(([a]) => c >= a)[1]].flatMap((l) => (l === 'hi' ? ['hi', 'mr'] : [l])) : ['en', 'hi', 'ta', 'te', 'bn', 'mr', 'gu', 'kn', 'ml', 'pa', 'or'];
  try {
    const { Ear } = await import('./hear.js'), en = await pack('en'), act = { type: 'predict', path: ['sun', 'dry'] }; let h = null;
    for (const l of langs) { const x = new Ear(await pack(l), 'drying', M, en).hear(text, act); if (x.kind === 'answer') { h = x; break; } }
    const v = h?.value; which = v ?? 0; heard(text); $('#got').textContent = !h ? 'She would ask you again.' : v === null ? 'You are not sure.' : v > 0 ? 'Faster' : v < 0 ? 'Slower' : 'No change'; told();
  } catch (e) { console.warn(e); $('#got').textContent = 'This did not load. Try again.'; }
}
$('#try').onsubmit = (e) => { e.preventDefault(); read($('#said').value); };
for (const [l, text] of EG) { const b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.lang = l; b.textContent = text; b.dataset.touch = ''; b.onclick = () => { $('#said').value = text; read(text, [l]); }; $('#eg').append(b); }

// ---------- begin ----------
async function boot() { const b = $('#ask'); try { const en = await pack('en'); pairs.words((k) => en.common[k]); fresh(); b.disabled = $('#again').disabled = false; b.onclick = ask; read(EG[0][1], [EG[0][0]]); } catch (e) { console.warn(e); $('#q').textContent = 'This did not load.'; b.disabled = false; b.textContent = 'Try again'; b.onclick = boot; } }
boot();
