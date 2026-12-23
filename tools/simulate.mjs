// Does choosing the next question well actually help? Made-up students with fixed beliefs and
// honest slips are questioned three ways: the examiner's way (most informative first), at random,
// and straight down the list. Prints how many cords the examiner has right after each question.
import { writeFileSync } from 'node:fs';
import { MACHINES } from '../src/machines.js';
import { Mind } from '../src/mind.js';
import { Exam, Student } from '../src/exam.js';

const rng = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const N = +(process.argv[2] ?? 60), Q = 10, S = [1, -1, 0, null];
const out = {};
for (const policy of ['best', 'random', 'order']) {
  const right = Array(Q + 1).fill(0); let cords = 0;
  for (const [id, m] of Object.entries(MACHINES)) {
    if (m.links.length > 5) continue;
    const r = rng(id.length * 1000 + 5), paths = [...m.links.map((l) => [l.from, l.to]), ...m.chains];
    for (let n = 0; n < N; n++) {
      const s = Student.sample(m, r, { slip: 0.1 }), mind = new Mind(m); cords += m.links.length;
      for (let q = 0; q <= Q; q++) {
        right[q] += s.heads.filter((h, k) => { const b = mind.belief(k); return S[b.indexOf(Math.max(...b))] === h; }).length;
        const p = policy === 'best' ? paths.map((x) => [mind.worth(x), x]).sort((a, b) => b[0] - a[0])[0][1] : policy === 'random' ? paths[Math.floor(r() * paths.length)] : paths[q % m.links.length];
        mind.observe(p, s.reply({ type: 'predict', path: p }));
      }
    }
  }
  out[policy] = right.map((x) => Math.round((x / cords) * 1000) / 10);
}
console.log('cords known after 0..10 questions, %'); console.table(out);

// whole exams: are wrong ideas found, and how long does it take?
let held = 0, found = 0, wrong = 0, turns = 0, exams = 0, falseAlarm = 0, sound = 0; const r = rng(99);
for (const m of Object.values(MACHINES)) for (let n = 0; n < N; n++) {
  const s = Student.sample(m, r, { slip: 0.05, learns: 0.7, recalls: 0.85 }), before = s.heads.slice(), e = new Exam(m, { random: r });
  for (let i = 0; i < 200; i++) { const a = e.next(); if (a.type === 'done') break; s.watch(a); if (a.type === 'help') e.helped(a.link); else if (!a.auto) e.answer(s.reply(a)); }
  exams++; turns += e.log.filter((a) => !a.auto && a.type !== 'done').length;
  before.forEach((h, k) => { const flagged = e.cords[k] !== 'held'; if (h !== null && h !== m.links[k].sign) { wrong++; found += flagged; } else if (h !== null) { sound++; falseAlarm += flagged; } });
  held += s.heads.filter((h, k) => h === m.links[k].sign).length / m.links.length;
}
const whole = { exams, questions: +(turns / exams).toFixed(1), wrongIdeasFound: +(100 * found / wrong).toFixed(1), soundIdeasQuestioned: +(100 * falseAlarm / sound).toFixed(1), rightAtTheEnd: +(100 * held / exams).toFixed(1) };
console.log(whole);
writeFileSync(new URL('../test/simulation.json', import.meta.url), JSON.stringify({ perMachine: N, known: out, whole }, null, 1));
