// Puts the wall, the doll, the examiner and the voice together.
import { MACHINES, ORDER, lid, truth, pathLinks } from './machines.js';
import { Exam, Student } from './exam.js';
import { Board } from './board.js';
import { Doll } from './doll.js';
import { Curtain } from './curtain.js';
import { Voice } from './voice.js';
import { Ear } from './hear.js';
import { Mic } from './ear.js';
import { SCENES } from './scenes.js';
import { arch, cord, wheel } from './wheel.js';
import { el, set, C } from './draw.js';
import { WORDS } from './words.js';
import { beads, firstLang, recall, remember, calm, mouse } from './wall.js';

const $ = (s) => document.querySelector(s);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const query = new URLSearchParams(location.search);

const packs = {};
const voice = new Voice();
const mic = new Mic();
let lang = firstLang();
let machine = MACHINES[query.get('m')] ? query.get('m') : 'drying';
let bub = null, last = null;                              // the student's speech bubble, and what she said last
let run = 0;                                            // goes up whenever what is happening is thrown away
let mode = 'free', touched = false, asked = false, listening = false;
let answer = null, act = null, exam = null, mate = null;

async function pack(l) { if (packs[l]) return packs[l]; const r = await fetch(`data/${l}.json`); if (!r.ok) throw new Error(`data ${r.status}`); return (packs[l] = await r.json()); }

const board = new Board($('#board'), { tall: isTall(), onTurn: turned, onLetGo: letGo, sound: { click: (R, v) => { if (v > 40) voice.click(R, v); }, cord: () => voice.cord(), snap: () => voice.snap() } });
const curtain = new Curtain($('#door'));
let doll, pupil;
const T = (k) => packs[lang].machines[machine][k] ?? '';
const G = (k) => packs[lang].common[k] ?? '';
const W = (k) => WORDS[lang][k] ?? '';
const names = () => Object.fromEntries(MACHINES[machine].wheels.map((w) => [w, T(`${w}.n`)]));
function isTall() { const r = innerWidth / innerHeight; return r < 0.95 || (innerWidth < 760 && r < 1.3); }

// ---------- words on the wall ----------
function say(text, { big = false, small = '' } = {}) {
  const h = $('#say'); h.className = ''; void h.offsetWidth; h.textContent = text; if (small) { const s = document.createElement('small'); s.textContent = small; h.append(s); }
  h.className = `${big ? 'big ' : ''}${text.length > 62 ? 'long ' : ''}in`; fit(h);
}
/** Shrink the words until they fit the wall. */
function fit(h) {
  h.style.fontSize = ''; const box = h.parentElement, W = box.clientWidth - 24, H = box.clientHeight - 6; let px = parseFloat(getComputedStyle(h).fontSize);
  for (let i = 0; i < 14 && (h.scrollWidth > W + 1 || h.offsetWidth > W + 1 || h.offsetHeight > H); i++) h.style.fontSize = `${(px *= 0.93)}px`;
}
const low = (s) => (lang === 'en' ? s[0].toLowerCase() + s.slice(1) : s);
const question = (p) => `${T(`${p[0]}.up`)} ${T(`${p.at(-1)}.q`)}`;
const outcome = (w, s) => (s === 0 ? G('same') : T(`${w}.${s > 0 ? '+' : '-'}`));
const outcomeClip = (w, s) => (s === 0 ? 'common:same' : `${w}.${s > 0 ? '+' : '-'}`);

/** Speak the clips; if there is no sound, leave the words up long enough to read. */
async function speak(clips, text, who = 'doll') {
  const mine = run; if (who === 'doll') last = clips; const ok = await voice.speak(lang, machine, clips, { who }); if (mine !== run) return;
  if (!ok && !answer?.done) await wait(Math.min(5200, 700 + text.length * 42));
}

// ---------- the answer row ----------
const arrow = (s) => `<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="17" fill="#c5162e" stroke="#18205a" stroke-width="2.500"/><circle cx="20" cy="20" r="9" fill="#fff4d6"/><g transform="rotate(${s * 65} 20 20)"><circle cx="20" cy="5" r="4.600" fill="#f6bd12" stroke="#18205a" stroke-width="2"/></g></svg>`;
function chips(list, kind = '') {
  const box = $('#chips'); box.innerHTML = ''; box.className = kind; if (kind === 'four' && Math.max(...list.flatMap((c) => c.text.split(' ').map((w) => w.length))) > 10) box.classList.add('wordy');
  list.forEach((c, i) => { const b = document.createElement('button'); b.className = `chip ${c.look ?? ''}`; b.type = 'button'; b.dataset.touch = ''; b.innerHTML = c.icon ?? ''; b.append(document.createTextNode(c.text)); if (c.label) { b.title = c.label; b.setAttribute('aria-label', c.label); } const k = document.createElement('kbd'); k.textContent = c.look === 'main' ? '↵' : i + 1; k.setAttribute('aria-hidden', 'true'); b.append(k);
    b.onclick = () => { voice.wake(); c.go(b); }; b.dataset.v = String(c.value); box.append(b); });
}
const buzz = () => { if (!mouse) navigator.vibrate?.(9); };
const press = (value) => { const b = [...document.querySelectorAll('#chips .chip')].find((x) => x.dataset.v === String(value)); b?.classList.add('picked'); };
const choice = (value, text, icon, label) => ({ value, text, icon, label, go: () => give(value) });

/** Wait for an answer from fingers, a wheel, the keyboard or the voice. */
function ask(a) {
  act = a; answer = {}; const p = new Promise((ok) => { answer.ok = ok; }); answer.p = p;
  if (a.type === 'predict') chips([choice(-1, T(`${a.path.at(-1)}.-`), arrow(-1)), choice(0, G('same'), arrow(0)), choice(1, T(`${a.path.at(-1)}.+`), arrow(1)), choice(null, '?', '', G('dk'))], 'four');
  if (a.type === 'why') chips(a.choices.map((id) => choice(id, T(id))), 'list');
  if (a.type === 'tarka' || a.type === 'counter') chips([choice(true, G('yes')), choice(false, G('no'))]);
  return p;
}
function give(value, trust = 1, heard = '') {
  if (!answer || answer.done || mode !== 'exam') return;
  answer.done = true; press(value); buzz(); voice.stop(); mic.cancel?.(); answer.ok({ value, trust, heard });
}

// ---------- wheels in the student's hands ----------
function turned(id, v, begin) {
  if (begin) { voice.wake(); sounds(); touched = true; doll.push((Math.random() - 0.5) * 60); }
  doll.lookAt(board.at(id));
  if (machine === 'sitar') hum(id);
}
let lastPluck = 0;
function hum(id) { const now = performance.now(); if (now - lastPluck < (id === 'pluck' ? 260 : 420)) return; lastPluck = now; strum(); }
function strum() { board.pulse.pluck = true; const p = board.v?.pitch ?? 0, l = board.v?.loud ?? 0; voice.pluck(185 * 2 ** (p * 0.9), 0.55 + l * 0.42); }

function letGo(id, v, moved) {
  if (mode === 'exam' && act?.type === 'predict' && !answer?.done) {
    if (id === act.path.at(-1)) { if (Math.abs(v) > 0.28) give(Math.sign(v)); else board.pin(id, 0); } else board.turn(id, id === act.path[0] ? 0.75 : 0);
    return;
  }
  if (machine === 'sitar') strum();
  if (mode === 'free' && !asked && moved > 28) { asked = true; const mine = run; setTimeout(() => { if (mine === run && mode === 'free') why(); }, 1500); }
}
board.locked = (id) => mode === 'demo' || (mode === 'exam' && !(act?.type === 'predict' && !answer?.done && id === act.path.at(-1)));

// ---------- before the exam: a working machine, and one question ----------
function setup(id, { keep = false } = {}) {
  run++; voice.stop(); mic.cancel?.(); machine = id; mode = document.body.dataset.mode = 'free'; asked = false; act = exam = null; answer = null; mate = null; mic.close(); listening = false; micLook();
  board.tall = isTall(); document.body.classList.toggle('tall', board.tall); board.load(id, names());
  pupil = null; people();
  MACHINES[id].links.forEach((l, k) => board.tie(k, l.sign));
  curtain.reset(4 ** MACHINES[id].links.length); left(null);
  chips([]); $('#speak').hidden = true; say(T('say'), { big: true }); window.Amogh?.tuck?.(false); place();
  board.glow([MACHINES[id].hero]); if (!keep) doll.jump();
  sounds(); note('');
  const mine = run; setTimeout(() => { if (mine === run && mode === 'free' && !asked) offer(); }, 8000);   // nobody is left staring at a wheel
}
function sounds() { if (!voice.muted) voice.ready(lang, machine); }

/** The examiner, and the student if one is standing there. */
function people() {
  const D = board.plan.doll, P = board.plan.pupil; board.front.innerHTML = ''; bub = null; doll = new Doll(board.front, { x: D[0], y: D[1], scale: D[2] });
  if (pupil) pupil = new Doll(board.front, { x: P[0], y: P[1], scale: P[2], student: true });
}
/** The phone was turned: hang everything again in the other layout, exactly as it was. */
function reshape() {
  const { cords, wheels } = board; board.tall = isTall(); document.body.classList.toggle('tall', board.tall); board.load(machine, names());
  for (const id in wheels) { const { a, to, pin, glow } = wheels[id]; Object.assign(board.wheels[id], { a, to, pin, glow }); }
  cords.forEach((c, k) => { if (c.state === 'on') { board.tie(k, c.sign, c.look); board.cords[k].p = 1; } }); people(); place(); fit($('#say'));
}

async function why() {
  const mine = run; doll.jump(); doll.brow = 1; doll.yes(); board.glow([]); say(G('why'), { big: true });
  await speak(['common:why'], '...'); if (mine !== run) return;
  await wait(350); if (mine !== run) return;
  say(T('ask')); offer(); speak(['ask'], T('ask')); doll.brow = 0;
}
function offer() {
  chips([{ text: G('u.explain'), look: 'main', go: () => start('exam') }, { text: G('u.watch'), go: () => start('demo') }]);
}

function left(n) {
  const p = $('#left'); p.classList.toggle('on', n !== null); if (n === null) return;
  p.querySelector('b').textContent = n.toLocaleString('en-IN'); p.querySelector('span').textContent = n > 1 ? G('u.left') : '';
}
function thin() { const s = exam.mind.suspects(0.75), fell = curtain.keep(s); left(s.length); if (fell > 0) voice.beads(fell); }

// ---------- the exam ----------
/** Something is missing: say so, and offer the one thing that helps. */
function trouble(again) { document.body.classList.remove('loading'); say(W('err')); chips([{ text: W('retry'), look: 'main', go: again }]); }

async function start(kind) {
  const mine = ++run, m = MACHINES[machine]; voice.stop(); mode = kind; document.body.dataset.mode = kind; window.Amogh?.tuck?.(true);
  board.rest(); board.glow([]); chips([]); say(T('ask'));
  exam = new Exam(m); left(4 ** m.links.length);
  if (kind === 'demo') {
    const heads = Student.right(m); for (const [id, s] of Object.entries(m.demo)) heads[m.links.findIndex((l) => lid(l) === id)] = s;
    mate = new Student(m, heads, { reasons: 1 }); pupil = true; people(); pupil.jump();
    chips([{ text: G('u.me'), look: 'main', go: () => start('exam') }]);
  } else { if (pupil) { bubble(''); pupil.g.remove(); pupil = null; } $('#speak').hidden = false; if (voice.muted && !recall('bell')) $('#bell').classList.add('ring'); }
  for (let k = m.links.length - 1; k >= 0; k--) { board.drop(k); await wait(130); if (mine !== run) return; }
  await wait(500); if (mine !== run) return;
  try {
    for (;;) { const a = exam.next(); await play(a, mine); if (mine !== run || a.type === 'done') return; }
  } catch (e) { console.warn(e); if (mine === run) trouble(() => setup(machine)); }
}

/** Get the reply to a move, from the person or from the made-up student. */
async function reply(a, clips, text) {
  const mine = run;
  if (mode === 'demo') {
    act = a; await speak(clips, text); if (mine !== run) return null;
    const value = mate.reply(a); mate.watch(a);
    const said = a.type === 'predict' ? [value === null ? 's:dk' : value === 0 ? 's:same' : `s:${outcomeClip(a.path.at(-1), value)}`] : a.type === 'why' ? [`s:${value}`] : [value ? 's:yes' : 's:no'];
    const words = a.type === 'predict' ? (value === null ? G('dk') : outcome(a.path.at(-1), value)) : a.type === 'why' ? T(value) : value ? G('yes') : G('no');
    await wait(260); if (mine !== run) return null;
    pupil.jump(); doll.lookAt([pupil.x, pupil.y - 120]); bubble(words); if (a.type === 'predict') board.pin(a.path.at(-1), value * 0.75);
    await speak(said.map((s) => (/^s:(yes|no|dk|same)$/.test(s) ? `common:${s}` : s)), words, 'pupil'); if (mine !== run) return null;
    await wait(300); bubble(''); return { value, trust: 1 };
  }
  const p = ask(a); const spoken = speak(clips, text);
  if (listening) spoken.then(() => { if (mine === run && !answer.done) hearLoop(answer); });
  return p;
}

function bubble(text) {
  bub?.remove(); bub = null; if (!text || !pupil) return;
  const w = board.tall ? 330 : 290, lines = wrap(text, board.tall ? 25 : 23), h = 28 + lines.length * 29, X = pupil.x, Y = pupil.y - 400 * pupil.s;
  const x = board.tall ? X - w - 62 : X - w + 74, y = board.tall ? Y + 8 : Y - h - 22, tail = board.tall ? `M${x + w - 8} ${y + 22}l34 14-34 12z` : `M${X - 14} ${y + h - 5}l10 26 16-26z`;
  bub = el('g', { class: 'bubble' }, board.front); el('path', { d: tail, fill: C.ivory, stroke: C.ink, 'stroke-width': 4, 'stroke-linejoin': 'round' }, bub);
  el('rect', { x, y, width: w, height: h, rx: 20, fill: C.ivory, stroke: C.ink, 'stroke-width': 4 }, bub); el('path', { d: tail, fill: C.ivory, transform: board.tall ? 'translate(-4 0)' : 'translate(0 -4)' }, bub);
  lines.forEach((l, i) => { const t = el('text', { x: x + w / 2, y: y + 37 + i * 29, 'text-anchor': 'middle', fill: C.ink }, bub); t.textContent = l; });
}
function wrap(s, n) { const out = ['']; for (const w of s.split(' ')) { if ((out.at(-1) + w).length > n && out.at(-1)) out.push(''); out[out.length - 1] += (out.at(-1) ? ' ' : '') + w; } return out; }

async function play(a, mine) {
  const m = MACHINES[machine], over = () => mine !== run;
  if (a.type === 'predict') {
    const [from, to] = [a.path[0], a.path.at(-1)], text = question(a.path), again = a.again ? G('again') : '';
    board.rest(); board.glow([to]); board.pin(to, 0); board.turn(from, 0.75); doll.point(board.at(from)); doll.lookAt(board.at(from)); doll.brow = 0.4;
    say(text, { small: board.tall && exam.turns === 1 ? `${(4 ** m.links.length).toLocaleString('en-IN')} ${G('u.left')}` : '' }); setTimeout(() => { if (!over() && act === a) { doll.point(board.at(to)); doll.lookAt(board.at(to)); } }, 1500);
    const r = await reply(a, [...(again ? ['common:again'] : []), `${from}.up`, `${to}.q`], text); if (over()) return;
    doll.point(null); board.glow([]); board.pin(to, (r.value ?? 0) * 0.75);
    const ks = pathLinks(m, a.path); if (ks.length === 1 && r.value !== null) board.tie(ks[0], r.value, 'doubt');
    if (r.heard) say(r.heard);
    const up = exam.answer(r.value, r.trust); await settle(up, mine); if (over()) return;
    const right = r.value === truth(m, a.path);
    if (right) { doll.yes(); if (ks.length === 1) board.pin(to, null); } else { doll.brow = 1; doll.push(120); }
    thin(); await wait(right ? 850 : 650);
  } else if (a.type === 'why') {
    const l = m.links[a.link]; doll.lookAt([doll.x - 300, doll.y]); doll.brow = 1; doll.push(-90); say(G('why'), { big: true });
    const r = await reply(a, ['common:why'], G('why')); if (over()) return;
    doll.brow = 0; if (r.heard) say(r.heard); const up = exam.answer(r.value, r.trust); await settle(up, mine); if (over()) return;
    if (r.value === lid(l)) doll.yes(); else doll.no(); thin(); await wait(700);
  } else if (a.type === 'tarka') {
    const l = m.links[a.link], text = `${T(`${l.from}.up`)} ${low(outcome(l.to, a.sign))}`;
    board.pin(l.to, null); board.tie(a.link, a.sign, 'doubt'); board.turn(l.from, -0.5); say(G('run')); doll.lookAt(board.winC); doll.point(null);
    await speak(['common:run'], G('run')); if (over()) return;
    board.turn(l.from, 1); if (machine === 'sitar') { strum(); setTimeout(strum, 900); } say(text, { small: G('seen') }); doll.brow = 1;
    const r = await reply(a, [`${l.from}.up`, outcomeClip(l.to, a.sign), 'common:seen'], text + G('seen')).finally(() => { doll.brow = 0; }); if (over()) return;
    exam.answer(r.value); if (r.value === false) { doll.yes(); board.drop(a.link); board.rest(); await wait(700); } else { doll.no(); await wait(300); }
  } else if (a.type === 'fact') {
    const l = m.links[a.link]; mate?.watch(a); board.drop(a.link); board.rest(); say(T(`${lid(l)}.seen`)); doll.lookAt(board.winC); chipsOff();
    board.turn(l.from, 0.9); board.pin(l.to, l.sign * 0.9);
    await speak([`${lid(l)}.seen`], T(`${lid(l)}.seen`)); if (over()) return; await wait(500);
  } else if (a.type === 'help') {
    const l = m.links[a.link]; mate?.watch(a); chipsOff(); board.rest(); board.turn(l.from, 0.9); doll.point(board.at(l.to)); doll.lookAt(board.at(l.to));
    const up = exam.helped(a.link); await settle(up, mine); if (over()) return;
    const text = `${T(`${l.from}.up`)} ${low(outcome(l.to, l.sign))}`; say(text, { small: T(lid(l)) });
    await speak([`${l.from}.up`, outcomeClip(l.to, l.sign), lid(l)], text + T(lid(l))); if (over()) return; doll.point(null); thin(); await wait(500);
  } else if (a.type === 'counter') {
    doll.brow = 1; doll.push(70); say(G('other'));
    const r = await reply(a, ['common:other'], G('other')); if (over()) return;
    doll.brow = 0; const up = exam.answer(r.value, r.trust); await settle(up, mine); if (over()) return;
    if (r.value === false) doll.yes(); else doll.no(); thin(); await wait(700);
  } else if (a.type === 'jam') {
    chipsOff(); const [from, to] = [a.path[0], a.path.at(-1)], s = truth(m, a.path); say(G('jam')); doll.lookAt(board.at(to)); board.turn(from, 0.9); voice.thud();
    for (let i = 0; i < 4; i++) { board.pin(to, (a.said ?? 0) * 0.7 - s * 0.16 * (i % 2)); await wait(110); }
    await speak(['common:jam'], G('jam')); if (over()) return;
    board.pin(to, null); const text = `${T(`${from}.up`)} ${low(outcome(to, s))}`; say(text); await speak([`${from}.up`, outcomeClip(to, s)], text); if (over()) return; await wait(500);
  } else if (a.type === 'done') await finish(a.report, mine);
}
function chipsOff() { if (mode === 'exam') chips([]); }

/** Cords that have just been earned go up for good. */
async function settle(up, mine) {
  for (const k of up) { board.pin(MACHINES[machine].links[k].to, null); board.tie(k, MACHINES[machine].links[k].sign, exam.cords[k]); doll.lookAt(board.at(MACHINES[machine].links[k].to)); await wait(420); if (mine !== run) return; }
}

async function finish(report, mine) {
  const m = MACHINES[machine]; mic.cancel?.(); act = null; $('#speak').hidden = true; board.rest(); board.glow([]);
  m.links.forEach((l, k) => board.tie(k, l.sign, report.cords[k])); voice.glad(); doll.jump(); doll.mood = 1; doll.yes(); pupil?.jump();
  const s = exam.mind.suspects(0.5); curtain.keep(s.slice(0, 1)); left(null); window.Amogh?.tuck?.(false); say(G('done')); mode = 'free'; asked = true;
  const next = ORDER[(ORDER.indexOf(machine) + 1) % ORDER.length], own = !pupil;
  if (own) { const d = recall('done', {}); d[machine] = report.cords; remember('done', d); garlands(); if (ORDER.every((x) => d[x])) say(W('all'), { small: G('done') }); }
  chips(pupil ? [{ text: G('u.me'), look: 'main', go: () => start('exam') }] : [{ text: G('u.next'), look: 'main', go: () => setup(next) }, { text: W('keep'), icon: FRAME, go: (b) => keep(b, report.cords) }]);
  const show = (async () => { for (const w of m.wheels.filter((x) => m.links.some((l) => l.from === x) && !m.links.some((l) => l.to === x))) { board.turn(w, 0.9); await wait(900); if (mine !== run || touched === 'now') return; board.turn(w, 0); await wait(350); if (mine !== run) return; } })();
  await speak(['common:done'], G('done')); await show; doll.mood = 0.4;
}

// ---------- a picture to keep ----------
const FRAME = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M5 6h30v28H5z" fill="#fff4d6" stroke="#18205a" stroke-width="3" stroke-linejoin="round"/><circle cx="14" cy="22" r="5.500" fill="#c5162e"/><circle cx="26" cy="22" r="5.500" fill="#1b8a59"/><path d="M14 16.500h12M14 27.500h12" stroke="#18205a" stroke-width="2"/></svg>';
async function keep(b, cords) {
  if (b.classList.contains('busy')) return; b.classList.add('busy');
  try {
    const { keepsake } = await import('./keepsake.js'), pic = await keepsake({ machine, cords, lang, names: names(), title: T('ask'), words: WORDS[lang] });
    const file = new File([pic], `viva-machine-${machine}.png`, { type: 'image/png' });
    if (!mouse && navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file] }).catch((e) => { if (e.name !== 'AbortError') throw e; });
    else { const a = document.createElement('a'); a.href = URL.createObjectURL(pic); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 20000); }
    b.classList.add('picked'); setTimeout(() => b.classList.remove('picked'), 1200); doll.yes();
  } catch (e) { console.warn(e); note(W('err')); }
  b.classList.remove('busy');
}

// ---------- a note on the wall, and the brass bell that turns her voice on ----------
let noteTimer = 0;
function note(text, acts = []) {
  const n = $('#note'); clearTimeout(noteTimer); n.hidden = !text; if (!text) return; n.querySelector('p').textContent = text; const box = n.querySelector('div'); box.innerHTML = '';
  for (const [t, go, look] of acts) { const b = document.createElement('button'); b.type = 'button'; b.className = `chip ${look ?? ''}`; b.textContent = t; b.dataset.touch = ''; b.onclick = () => { note(''); go(); }; box.append(b); }
  if (acts.length) box.firstChild.focus({ preventScroll: true }); else noteTimer = setTimeout(() => note(""), 9000);
}
$('#note').onclick = (e) => { if (!e.target.closest('button') && !$('#note div').children.length) note(''); };
function bellLook() { const b = $('#bell'), on = !voice.muted; b.setAttribute('aria-pressed', on); b.querySelector('span').textContent = W(on ? 'hush' : 'hear'); b.setAttribute('aria-label', W(on ? 'hush' : 'hear')); b.title = W(on ? 'hush' : 'hear'); $('#top').style.setProperty('--bell', `${b.offsetWidth}px`); }
$('#bell').onclick = () => {
  voice.muted = !voice.muted; remember('sound', !voice.muted); remember('bell', true); $('#bell').classList.remove('ring'); bellLook(); buzz();
  if (voice.muted) { voice.stop(); return; }
  voice.wake(); voice.bell(); sounds(); if (mode === 'exam' && answer && !answer.done && last && !listening) { const mine = run, a = answer; setTimeout(() => { if (mine === run && a === answer && !a.done) voice.speak(lang, machine, last); }, 500); }
};

// ---------- the voice and the keyboard ----------
let fetching = false;
const canHear = !!(navigator.mediaDevices?.getUserMedia && window.AudioWorkletNode && window.WebAssembly);
$('#mic').hidden = !canHear;
function micLook(text) { const b = $('#mic'); b.classList.toggle('on', listening); b.setAttribute('aria-pressed', listening); b.querySelector('span').textContent = text ?? (listening ? G('u.listen') : packs[lang] ? G('u.speak') : ''); $('#words').placeholder = packs[lang] ? G('u.type') : ''; }
$('#mic').onclick = () => {
  if (fetching) { fetching = false; mic.abort(); mic.close(); $('#mic').style.setProperty('--p', 0); micLook(); return; }      // pressing it again calls it off
  if (listening) { if (mic.finish && mic.onChunk) { mic.finish(); return; } listening = false; mic.close(); micLook(); return; }
  if (recall('ears', []).includes(lang)) listen(); else note(W('ears.ask'), [[W('ears.get'), listen, 'main'], [W('ears.no'), () => $('#mic').focus()]]);
};
async function listen() {
  const b = $('#mic'), l = lang; let step = 'mic'; voice.wake(true); fetching = true; micLook('…');
  try {
    await mic.open(voice.ctx); step = 'ears'; if (!fetching) { mic.close(); return; }
    await mic.load(l, (p) => { b.style.setProperty('--p', p); if (fetching) micLook(`${Math.round(p * 100)}%`); }); if (!fetching) return;
    fetching = false; b.style.setProperty('--p', 0); remember('ears', [...new Set([...recall('ears', []), l])]);
    if (mode !== 'exam' || l !== lang) { mic.close(); micLook(); return; }
    await mic.open(voice.ctx); listening = true; micLook();
    if (answer && !answer.done) { voice.stop(); hearLoop(answer); }
  } catch (e) {
    if (!fetching) return; console.warn(e); fetching = listening = false; b.style.setProperty('--p', 0); mic.close(); micLook(); note(W(step === 'mic' ? 'mic.no' : 'ears.fail')); if (mouse) $('#words').focus();
  }
}
async function hearLoop(ans) {
  const mine = run;
  for (let i = 0; i < 4 && listening && mine === run && ans === answer && !ans.done; i++) {
    micLook(); const x = await mic.record({ onLevel: (v) => $('#mic').style.setProperty('--v', v) });
    if (!x || mine !== run || ans !== answer || ans.done) return; micLook('…'); doll.push(40);
    const { text } = await mic.read(x); if (mine !== run || ans !== answer || ans.done) return; micLook();
    if (await understand(text)) return;
  }
}
/** Read words into an answer. True when it was understood. */
async function understand(text) {
  if (!text.trim() || !act || answer?.done) return false;
  const h = new Ear(packs[lang], machine, MACHINES[machine], packs.en).hear(text, act), mine = run, a = act;
  if (h.kind === 'answer') { give(h.value, h.trust, `“${text}”`); return true; }
  say(`“${text}”`); await wait(900); if (mine !== run || a !== act || answer.done) return false;
  const again = h.kind === 'repeat' || a.type !== 'predict'; doll.push(90); say(a.type === 'predict' && !again ? G('which') : a.type === 'why' ? G('why') : a.type === 'predict' ? question(a.path) : G(a.type === 'counter' ? 'other' : 'seen'));
  await speak(a.type === 'predict' ? (again ? [`${a.path[0]}.up`, `${a.path.at(-1)}.q`] : ['common:which']) : [`common:${a.type === 'why' ? 'why' : a.type === 'counter' ? 'other' : 'seen'}`], '....'); return false;
}
$('#type').onsubmit = (e) => {
  e.preventDefault(); voice.wake(); const i = $('#words'), t = i.value.trim();
  if (!t || !act || answer?.done) { i.classList.remove('no'); void i.offsetWidth; i.classList.add('no'); i.focus(); return; }   // nothing to send, or nobody asking yet
  i.value = ''; understand(t);
};
addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return; const at = e.target, typing = at.matches?.('input');
  if (e.key === 'Escape') { if (!$('#note').hidden) { note(''); return; } if (typing) { at.blur(); return; } if (mode !== 'free') setup(machine, { keep: true }); return; }
  if (typing || scrollY > innerHeight * 0.6) return;
  const row = [...document.querySelectorAll('#chips .chip')], hit = (b) => { if (!b || b.hidden) return; e.preventDefault(); b.click(); };
  if (/^[1-9]$/.test(e.key)) hit(row[e.key - 1]);
  else if (e.key === 'Enter' && !at.closest?.('button,a')) { if (row.length) hit(row.find((b) => b.classList.contains('main'))); else if (mode === 'free' && !asked) { asked = true; why(); } }
  else if (e.code === 'KeyM') hit($('#bell'));
  else if (e.code === 'KeyS' && !$('#speak').hidden) hit($('#mic'));
  else if ((e.key === '/' || e.code === 'KeyT') && !$('#speak').hidden) { e.preventDefault(); $('#words').focus(); }
});

// ---------- languages ----------
async function speakIn(l) {
  await Promise.all([pack(l), pack('en')]); lang = l; try { localStorage.setItem('viva-lang', l); } catch { /* private window */ }
  string(l); shelfWords(); micLook(); bellLook(); $('#how').textContent = W('how');
}
const string = beads($('#langs'), async (l) => {
  voice.wake(); if (l === lang) return; if (fetching) $('#mic').onclick();
  try { await speakIn(l); } catch (e) { console.warn(e); string(lang); note(W('err')); return; }
  setup(machine, { keep: true }); doll.yes(); asked = false;
});

// ---------- the rest of the wall ----------
const minis = [];
function shelf() {
  const trim = { drying: C.lac, boat: C.green, swing: '#7a2468', sitar: C.turmeric, bulb: C.indigo, cooker: C.lac };
  for (const id of ORDER) {
    const b = document.createElement('button'); b.type = 'button'; b.dataset.m = id; b.dataset.touch = ''; const s = el('svg', { viewBox: '-24 -18 364 366', 'aria-hidden': 'true' });
    const scene = SCENES[id](arch(s, trim[id])), flowers = el('g', { class: 'garland' }, s);
    for (const [x0, x1, y0, sag] of [[-8, 158, 112, 46], [158, 324, 112, 46]]) for (let i = 0; i <= 11; i++) { const q = i / 11, y = y0 + Math.sin(q * Math.PI) * sag ; el('circle', { cx: x0 + (x1 - x0) * q, cy: y, r: 11, fill: i % 3 ? C.turmeric : C.lac, stroke: C.ink, 'stroke-width': 2.5 }, flowers); }
    b.append(s);
b.append(s);
    const t = document.createElement('span'); b.append(t); b.onclick = () => { voice.wake(); setup(id); $('#play').scrollIntoView({ behavior: calm ? 'auto' : 'smooth' }); }; $('#shelf').append(b);
    const mini = { b, t, id, scene, on: false, v: Object.fromEntries(MACHINES[id].wheels.map((w) => [w, 0])), hot: 0, go: 0 }; b.onpointerenter = () => { mini.go = 1; }; b.onpointerleave = () => { mini.go = 0; }; b.onfocus = b.onpointerenter; b.onblur = b.onpointerleave; minis.push(mini);
  }
  const seen = new IntersectionObserver((es) => es.forEach((e) => { minis.find((m) => m.b === e.target).on = e.isIntersecting; })); minis.forEach((m) => seen.observe(m.b));
}
function garlands() { const d = recall('done', {}); minis.forEach((m) => m.b.classList.toggle('done', !!d[m.id])); const all = ORDER.every((x) => d[x]); $('#all').hidden = !all; $('#all').textContent = all ? W('all') : ''; }
function shelfWords() { garlands(); const p = packs[lang]; minis.forEach((m) => { m.t.textContent = p.machines[m.id].say; }); document.querySelectorAll('#cords span').forEach((s) => { s.textContent = p.common[s.dataset.k]; }); }
const legend = [];
function legends() {
  for (const [k, sign] of [['u.together', 1], ['u.against', -1], ['u.cut', 0]]) {
    const d = document.createElement('div'), s = el('svg', { viewBox: '0 0 300 130' }), A = { x: 58, y: 65, R: 42 }, B = { x: 242, y: 65, R: 42 }, ropes = el('g', {}, s);
    if (sign) cord(ropes, A, B, sign); else for (const e of ['M98 65q22 6 20 34', 'M202 65q-18 4-15 26']) for (const [c, dash] of [[C.ivory, ''], ['#a8782f', '2.2 7']]) el('path', { d: e, fill: 'none', stroke: c, 'stroke-width': 8, 'stroke-dasharray': dash, 'stroke-linecap': dash ? 'butt' : 'round' }, ropes);
    const a = [[A, [C.lac, C.turmeric]], [B, [C.green, C.turmeric]]].map(([o, p]) => wheel(el('g', { transform: `translate(${o.x} ${o.y})` }, s), o.R, p).spin);
    const t = document.createElement('span'); t.dataset.k = k; d.append(s, t); $('#cords').append(d); legend.push({ a, sign });
  }
}

// ---------- layout and the clock ----------
function place() {
  const b = $('#board').getBoundingClientRect(), s = $('#stage').getBoundingClientRect(), [W, H] = board.plan.size, k = Math.min(b.width / W, b.height / H), ox = b.left - s.left + (b.width - W * k) / 2, oy = b.top - s.top + (b.height - H * k) / 2;
  const [x, y, w, h] = board.doorBox, c = $('#door'); Object.assign(c.style, { left: `${ox + x * k}px`, top: `${oy + y * k}px`, width: `${w * k}px`, height: `${h * k}px` }); curtain.resize(w * k, h * k, Math.min(2, devicePixelRatio || 1));
  const p = $('#left'); p.style.fontSize = `${Math.max(10, 16 * k)}px`; if (board.tall) Object.assign(p.style, { left: `${ox + 366 * k}px`, width: `${200 * k}px`, top: `${oy - 4 * k}px` }); else Object.assign(p.style, { left: `${ox + 806 * k}px`, width: `${190 * k}px`, top: `${oy + 6 * k}px` });
}
addEventListener('resize', () => { if (!board.wheels) return; if (isTall() !== board.tall) reshape(); fit($('#say')); });
new ResizeObserver(() => board.doorBox && place()).observe($('#stage'));
document.fonts?.addEventListener?.('loadingdone', () => { if (board.wheels) { board.relabel(names()); fit($('#say')); } });

let then = performance.now(), T0 = 0;
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(0.05, (now - then) / 1000); then = now; T0 += calm ? dt * 0.5 : dt;
  voice.tick();
  if (scrollY < innerHeight) {
    if (mode === 'free' && !touched && !calm) { const w = board.wheels[MACHINES[machine].hero]; if (!w.held) w.to = Math.sin(T0 * 1.5) * 24; }
    board.tick(dt, T0); doll.level = voice.who === 'doll' ? voice.level : 0; doll.tick(dt, T0); if (pupil) { pupil.level = voice.who === 'pupil' ? voice.level : 0; pupil.lookAt([doll.x, doll.y - 250]); pupil.tick(dt, T0); }
    curtain.tick(dt, T0, calm);
  }
  for (const m of minis) if (m.on) { m.hot += ((m.go ? 1 : 0) - m.hot) * Math.min(1, dt * 4); const M = MACHINES[m.id]; for (const w of M.wheels) if (!M.links.some((l) => l.to === w)) m.v[w] = m.hot * 0.9 * Math.sin(T0 * 1.4 + (w === M.hero ? 0 : 9)) * (w === M.hero ? 1 : 0); for (const w of M.wheels) { const L = M.links.filter((l) => l.to === w); if (L.length) m.v[w] = Math.max(-1, Math.min(1, L.reduce((s, l) => s + l.sign * m.v[l.from], 0))); } m.scene(m.v, T0, dt, {}); }
  legend.forEach(({ a, sign }) => { const q = Math.sin(T0 * 1.1) * 80; a[0].setAttribute('transform', `rotate(${q})`); a[1].setAttribute('transform', `rotate(${q * sign})`); });
}

// flick her head
$('#board').addEventListener('pointerdown', (e) => { if (e.target.closest?.('.head')) { voice.wake(); const p = board.toBoard(e); doll.push((p[0] < doll.x ? 1 : -1) * 420); voice.thud(); } });
$('#board').addEventListener('pointermove', (e) => { const p = board.toBoard(e); if (mode === 'free') doll.lookAt(p); const [x, , w] = board.doorBox; if (p[0] > x && p[0] < x + w) curtain.brush(((p[0] - x) / w) * curtain.w, e.movementX * 3); });
document.addEventListener('keydown', () => voice.wake(), { once: true });

voice.muted = !recall('sound', false);
legends(); shelf();
async function boot() {
  document.body.classList.add('loading'); string(lang); bellLook();
  try { await speakIn(lang); } catch (e) { console.warn(e); string(lang); trouble(boot); return; }
  document.body.classList.remove('loading'); setup(machine, { keep: true }); touched = false; then = performance.now(); if (!boot.on) { boot.on = true; requestAnimationFrame(frame); }
  const go = query.get('go'); if (go === 'exam' || go === 'demo') start(go);
}
boot();
window.viva = { board, voice, mic, get exam() { return exam; }, get doll() { return doll; }, start, setup, give, understand, get act() { return act; }, get mode() { return mode; } };
