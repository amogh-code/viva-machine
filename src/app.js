// Puts the wall, the doll, the examiner and the voice together.
import { MACHINES, ORDER, LANGS, lid, truth, pathLinks } from './machines.js';
import { Exam, Student } from './exam.js';
import { Board } from './board.js';
import { Doll } from './doll.js';
import { Curtain } from './curtain.js';
import { Voice } from './voice.js';
import { Ear } from './hear.js';
import { Mic } from './ear.js';
import { SCENES } from './scenes.js';
import { ICONS } from './icons.js';
import { el, set, C } from './draw.js';

const $ = (s) => document.querySelector(s);
const LETTER = { en: 'A', hi: 'अ', bn: 'অ', mr: 'म', gu: 'અ', pa: 'ਅ', or: 'ଅ', ta: 'அ', te: 'అ', kn: 'ಅ', ml: 'അ' };
const NAME = { en: 'English', hi: 'हिन्दी', bn: 'বাংলা', mr: 'मराठी', gu: 'ગુજરાતી', pa: 'ਪੰਜਾਬੀ', or: 'ଓଡ଼ିଆ', ta: 'தமிழ்', te: 'తెలుగు', kn: 'ಕನ್ನಡ', ml: 'മലയാളം' };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const query = new URLSearchParams(location.search);

const packs = {};
const voice = new Voice();
const mic = new Mic();
let lang = LANGS.includes(query.get('l')) ? query.get('l') : saved() ?? guess();
let machine = MACHINES[query.get('m')] ? query.get('m') : 'drying';
let run = 0;                                            // goes up whenever what is happening is thrown away
let mode = 'free', touched = false, asked = false, listening = false;
let answer = null, act = null, exam = null, mate = null;

function saved() { try { const l = localStorage.getItem('viva-lang'); return LANGS.includes(l) ? l : null; } catch { return null; } }
function guess() { const l = (navigator.languages ?? [navigator.language]).map((x) => x.slice(0, 2)); return l.find((x) => x !== 'en' && LANGS.includes(x)) ?? 'en'; }
async function pack(l) { return packs[l] ??= await fetch(`data/${l}.json`).then((r) => r.json()); }

const board = new Board($('#board'), { tall: isTall(), onTurn: turned, onLetGo: letGo, sound: { click: (R, v) => { if (v > 40) voice.click(R, v); }, cord: () => voice.cord(), snap: () => voice.snap() } });
const curtain = new Curtain($('#door'));
let doll, pupil;
const T = (k) => packs[lang].machines[machine][k] ?? '';
const G = (k) => packs[lang].common[k] ?? '';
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
  const mine = run, ok = await voice.speak(lang, machine, clips, { who }); if (mine !== run) return;
  if (!ok && !answer?.done) await wait(Math.min(5200, 700 + text.length * 42));
}

// ---------- the answer row ----------
const arrow = (s) => `<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="17" fill="#c5162e" stroke="#18205a" stroke-width="2.500"/><circle cx="20" cy="20" r="9" fill="#fff4d6"/><g transform="rotate(${s * 65} 20 20)"><circle cx="20" cy="5" r="4.600" fill="#f6bd12" stroke="#18205a" stroke-width="2"/></g></svg>`;
function chips(list, kind = '') {
  const box = $('#chips'); box.innerHTML = ''; box.className = kind; if (kind === 'four' && Math.max(...list.flatMap((c) => c.text.split(' ').map((w) => w.length))) > 10) box.classList.add('wordy');
  for (const c of list) { const b = document.createElement('button'); b.className = `chip ${c.look ?? ''}`; b.type = 'button'; b.dataset.touch = ''; b.innerHTML = c.icon ?? ''; b.append(document.createTextNode(c.text)); if (c.label) { b.title = c.label; b.setAttribute('aria-label', c.label); } b.onclick = () => { voice.wake(); c.go(b); }; b.dataset.v = String(c.value); box.append(b); }
}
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
  answer.done = true; press(value); voice.stop(); mic.cancel?.(); answer.ok({ value, trust, heard });
}

// ---------- wheels in the student's hands ----------
function turned(id, v, begin) {
  if (begin) { voice.wake(); voice.ready(lang, machine); touched = true; doll.push((Math.random() - 0.5) * 60); }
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
  const D = board.plan.doll; board.front.innerHTML = ''; doll = new Doll(board.front, { x: D[0], y: D[1], scale: D[2] }); pupil = null;
  MACHINES[id].links.forEach((l, k) => board.tie(k, l.sign));
  curtain.reset(4 ** MACHINES[id].links.length); left(null);
  chips([]); $('#speak').hidden = true; say(T('say'), { big: true }); window.Amogh?.tuck?.(false); place();
  board.glow([MACHINES[id].hero]); if (!keep) doll.jump();
  if (voice.ctx) voice.ready(lang, id);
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
async function start(kind) {
  const mine = ++run, m = MACHINES[machine]; voice.stop(); mode = kind; document.body.dataset.mode = kind; window.Amogh?.tuck?.(true);
  board.rest(); board.glow([]); chips([]); say(T('ask'));
  exam = new Exam(m); left(4 ** m.links.length);
  if (kind === 'demo') {
    const heads = Student.right(m); for (const [id, s] of Object.entries(m.demo)) heads[m.links.findIndex((l) => lid(l) === id)] = s;
    mate = new Student(m, heads, { reasons: 1 }); const P = board.plan.pupil; pupil = new Doll(board.front, { x: P[0], y: P[1], scale: P[2], student: true }); pupil.jump();
    chips([{ text: G('u.me'), look: 'main', go: () => start('exam') }]);
  } else { if (pupil) { pupil.g.remove(); pupil = null; } $('#speak').hidden = false; }
  for (let k = m.links.length - 1; k >= 0; k--) { board.drop(k); await wait(130); if (mine !== run) return; }
  await wait(500); if (mine !== run) return;
  for (;;) {
    const a = exam.next(); await play(a, mine); if (mine !== run) return;
    if (a.type === 'done') return;
  }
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

let bub;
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
  const s = exam.mind.suspects(0.5); curtain.keep(s.slice(0, 1)); left(1); say(G('done')); mode = 'free'; asked = true;
  const next = ORDER[(ORDER.indexOf(machine) + 1) % ORDER.length];
  chips([pupil ? { text: G('u.me'), look: 'main', go: () => start('exam') } : { text: G('u.next'), look: 'main', go: () => setup(next) }]);
  const show = (async () => { for (const w of m.wheels.filter((x) => m.links.some((l) => l.from === x) && !m.links.some((l) => l.to === x))) { board.turn(w, 0.9); await wait(900); if (mine !== run || touched === 'now') return; board.turn(w, 0); await wait(350); if (mine !== run) return; } })();
  await speak(['common:done'], G('done')); await show; doll.mood = 0.4;
}

// ---------- the voice and the keyboard ----------
function micLook(text) { const b = $('#mic'); b.classList.toggle('on', listening); b.querySelector('span').textContent = text ?? (listening ? G('u.listen') : packs[lang] ? G('u.speak') : ''); $('#words').placeholder = packs[lang] ? G('u.type') : ''; }
$('#mic').onclick = async () => {
  voice.wake();
  if (listening) { if (mic.finish && mic.onChunk) { mic.finish(); return; } listening = false; mic.close(); micLook(); return; }
  const b = $('#mic'); micLook(G('u.ears'));
  try {
    await mic.open(voice.ctx); await mic.load(lang, (p) => b.style.setProperty('--p', p)); listening = true; b.style.setProperty('--p', 0); micLook();
    if (answer && !answer.done) { voice.stop(); hearLoop(answer); }
  } catch (e) { console.warn(e); b.style.setProperty('--p', 0); listening = false; mic.close(); b.classList.add('sad'); micLook('✕'); setTimeout(() => micLook(), 1600); $('#words').focus(); }
};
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
$('#type').onsubmit = (e) => { e.preventDefault(); voice.wake(); const i = $('#words'), t = i.value; i.value = ''; understand(t); };

// ---------- languages ----------
async function speakIn(l) {
  lang = l; await Promise.all([pack(l), pack('en')]); try { localStorage.setItem('viva-lang', l); } catch { /* private window */ }
  document.documentElement.lang = l; document.querySelectorAll('#langs button').forEach((b) => b.setAttribute('aria-checked', b.dataset.l === l)); shelfWords(); micLook();
}
for (const l of LANGS) {
  const b = document.createElement('button'); b.type = 'button'; b.dataset.l = l; b.textContent = LETTER[l]; b.title = NAME[l]; b.lang = l; b.setAttribute('role', 'radio'); b.setAttribute('aria-label', NAME[l]); b.dataset.touch = '';
  b.onclick = async () => { voice.wake(); if (l === lang) return; await speakIn(l); setup(machine, { keep: true }); doll.yes(); asked = false; }; $('#langs').append(b);
}

// ---------- the rest of the wall ----------
function wallpaper() {
  const c = document.createElement('canvas'); c.width = c.height = 640; const g = c.getContext('2d'); g.fillStyle = C.wall; g.fillRect(0, 0, 640, 640); let s = 5; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 420; i++) { const x = r() * 640, y = r() * 640, w = 20 + r() * 130, h = 8 + r() * 46, q = r() * 0.8 - 0.4, l = r() < 0.52; g.fillStyle = l ? `rgba(120,158,240,${0.025 + r() * 0.05})` : `rgba(18,34,120,${0.02 + r() * 0.05})`; for (const dx of [-640, 0, 640]) for (const dy of [-640, 0, 640]) { g.beginPath(); g.ellipse(x + dx, y + dy, w, h, q, 0, 6.283); g.fill(); } }
  for (let i = 0; i < 70; i++) { g.strokeStyle = `rgba(210,225,255,${0.03 + r() * 0.05})`; g.lineWidth = 0.6 + r(); g.beginPath(); let x = r() * 640, y = r() * 640; g.moveTo(x, y); for (let k = 0; k < 4; k++) g.lineTo(x += r() * 22 - 11, y += r() * 22 - 6); g.stroke(); }
  document.body.style.backgroundImage = `url(${c.toDataURL('image/jpeg', 0.86)})`;
}
const minis = [];
function shelf() {
  const W = 'M0 322V128C0 74 44 66 84 44 118 26 140 18 158 0 176 18 198 26 232 44 272 66 316 74 316 128V322Z';
  for (const id of ORDER) {
    const b = document.createElement('button'); b.type = 'button'; b.dataset.m = id; b.dataset.touch = ''; const s = el('svg', { viewBox: '-24 -18 364 366', 'aria-hidden': 'true' });
    s.innerHTML = `<path d="${W}" fill="none" stroke="rgba(10,15,60,.4)" stroke-width="32" transform="translate(5 9)"/><path d="${W}" fill="#f4efdf" stroke="#f4efdf" stroke-width="28"/><path d="${W}" fill="none" stroke="${{ drying: '#c5162e', boat: '#1b8a59', swing: '#7a2468', sitar: '#f6bd12', bulb: '#232c7c', cooker: '#c5162e' }[id]}" stroke-width="13" stroke-dasharray=".1 21" stroke-linecap="round"/>`;
    const g = el('g', { 'clip-path': 'url(#arch)' }, s), scene = SCENES[id](el('g', { transform: 'translate(-2 2)' }, g)); el('path', { d: W, fill: 'none', stroke: C.ink, 'stroke-width': 5 }, s); b.append(s);
    const t = document.createElement('span'); b.append(t); b.onclick = () => { voice.wake(); setup(id); $('#play').scrollIntoView({ behavior: calm ? 'auto' : 'smooth' }); }; $('#shelf').append(b);
    const mini = { b, t, id, scene, on: false, v: Object.fromEntries(MACHINES[id].wheels.map((w) => [w, 0])), hot: 0, go: 0 }; b.onpointerenter = () => { mini.go = 1; }; b.onpointerleave = () => { mini.go = 0; }; b.onfocus = b.onpointerenter; b.onblur = b.onpointerleave; minis.push(mini);
  }
  new IntersectionObserver((es) => es.forEach((e) => { minis.find((m) => m.b === e.target).on = e.isIntersecting; })).observe(minis[0].b);
  const seen = new IntersectionObserver((es) => es.forEach((e) => { minis.find((m) => m.b === e.target).on = e.isIntersecting; })); minis.forEach((m) => seen.observe(m.b));
}
function shelfWords() { const p = packs[lang]; minis.forEach((m) => { m.t.textContent = p.machines[m.id].say; }); document.querySelectorAll('#cords span').forEach((s) => { s.textContent = p.common[s.dataset.k]; }); }
const legend = [];
function legends() {
  for (const [k, sign] of [['u.together', 1], ['u.against', -1], ['u.cut', 0]]) {
    const d = document.createElement('div'), s = el('svg', { viewBox: '0 0 300 130' }); const cord = el('g', {}, s), R = 42, a = [], xs = [58, 242];
    const line = (x1, y1, x2, y2) => { for (const [c, w, dash] of [[C.ivory, 8, ''], ['#a8782f', 8, '2.2 7']]) el('path', { d: `M${x1} ${y1}L${x2} ${y2}`, stroke: c, 'stroke-width': w, 'stroke-dasharray': dash }, cord); };
    if (sign > 0) { line(58, 27, 242, 27); line(58, 103, 242, 103); } else if (sign < 0) { line(74, 30, 226, 100); line(74, 100, 226, 30); } else for (const [d2, x] of [['M98 65q22 6 20 34', 0], ['M202 65q-18 4-15 26', 0]]) for (const [c, w, dash] of [[C.ivory, 8, ''], ['#a8782f', 8, '2.2 7']]) el('path', { d: d2, fill: 'none', stroke: c, 'stroke-width': w, 'stroke-dasharray': dash, 'stroke-linecap': dash ? 'butt' : 'round' }, cord);
    xs.forEach((x, i) => { const g = el('g', { transform: `translate(${x} 65)` }, s), r = el('g', {}, g); el('circle', { r: R, fill: i ? C.green : C.lac, stroke: C.ink, 'stroke-width': 3.5 }, r); for (let j = 0; j < 10; j++) el('path', { d: 'M0 -37q5 5 0 10q-5-5 0-10z', fill: C.turmeric, transform: `rotate(${j * 36 + 18})` }, r); el('circle', { cy: -R, r: 7, fill: C.ivory, stroke: C.ink, 'stroke-width': 3 }, r); el('circle', { r: 24, fill: C.ivory, stroke: C.ink, 'stroke-width': 3 }, g); el('circle', { r: R, fill: 'url(#gloss)' }, g); a.push(r); });
    const t = document.createElement('span'); t.dataset.k = k; d.append(s, t); $('#cords').append(d); legend.push({ a, sign });
  }
}

// ---------- layout and the clock ----------
function place() {
  const b = $('#board').getBoundingClientRect(), s = $('#stage').getBoundingClientRect(), [W, H] = board.plan.size, k = Math.min(b.width / W, b.height / H), ox = b.left - s.left + (b.width - W * k) / 2, oy = b.top - s.top + (b.height - H * k) / 2;
  const [x, y, w, h] = board.doorBox, c = $('#door'); Object.assign(c.style, { left: `${ox + x * k}px`, top: `${oy + y * k}px`, width: `${w * k}px`, height: `${h * k}px` }); curtain.resize(w * k, h * k, Math.min(2, devicePixelRatio || 1));
  const p = $('#left'); p.style.fontSize = `${Math.max(10, 16 * k)}px`; if (board.tall) Object.assign(p.style, { left: `${ox + 366 * k}px`, width: `${200 * k}px`, top: `${oy - 4 * k}px` }); else Object.assign(p.style, { left: `${ox + 806 * k}px`, width: `${190 * k}px`, top: `${oy + 6 * k}px` });
}
addEventListener('resize', () => { if (isTall() !== board.tall && mode === 'free') setup(machine, { keep: true }); fit($('#say')); });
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

wallpaper(); legends(); shelf(); await speakIn(lang); setup(machine, { keep: true }); touched = false; requestAnimationFrame(frame);
if (query.get('go')) start(query.get('go'));
window.viva = { board, voice, mic, get exam() { return exam; }, get doll() { return doll; }, start, setup, give, understand, get act() { return act; }, get mode() { return mode; } };
