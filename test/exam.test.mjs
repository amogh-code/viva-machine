import test from 'node:test';
import assert from 'node:assert/strict';
import { MACHINES, truth, pathLinks } from '../src/machines.js';
import { Mind } from '../src/mind.js';
import { Exam, Student } from '../src/exam.js';

export function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

export function sit(m, student, opt) {
  const e = new Exam(m, opt);
  for (let i = 0; i < 200; i++) {
    const act = e.next();
    if (act.type === 'done') return e;
    student.watch(act);
    if (act.type === 'help') e.helped(act.link);
    else if (!act.auto) e.answer(student.reply(act));
  }
  throw new Error('the examiner never finished');
}

test('belief always adds up to one', () => {
  const mind = new Mind(MACHINES.boat);
  const sum = () => mind.belief(0).reduce((a, b) => a + b, 0);
  assert.ok(Math.abs(sum() - 1) < 1e-9);
  mind.observe(['load', 'dens', 'sink'], -1); mind.observeWhy(1, 'wrong'); mind.teach(0, 0.5);
  assert.ok(Math.abs(sum() - 1) < 1e-9);
});

test('a right answer raises belief in that cord, a wrong one lowers it', () => {
  for (const m of Object.values(MACHINES)) m.links.forEach((l, k) => {
    const a = new Mind(m), b = new Mind(m), p = a.holds(k);
    a.observe([l.from, l.to], l.sign); b.observe([l.from, l.to], l.sign === 1 ? -1 : 1);
    assert.ok(a.holds(k) > p && b.holds(k) < p);
  });
});

test('a known student is answered for by the product of their cords', () => {
  const m = MACHINES.bulb;
  assert.equal(truth(m, ['wire', 'res', 'cur', 'glow']), -1);
  assert.equal(truth(m, ['fat', 'res', 'cur', 'glow']), 1);
  assert.equal(truth(MACHINES.boat, ['deep', 'sink']), 0);
  assert.deepEqual(pathLinks(m, ['wire', 'res', 'cur']), [0, 2]);
});

test('a perfect student holds every cord and is never corrected', () => {
  for (const [id, m] of Object.entries(MACHINES)) {
    const e = sit(m, new Student(m, Student.right(m), { reasons: 1 }), { random: rng(3) });
    assert.ok(e.cords.every((c) => c === 'held'), id);
    assert.ok(!e.log.some((a) => ['tarka', 'help', 'jam', 'fact'].includes(a.type)), id);
  }
});

test('every single misconception, on every cord of every machine, is caught and mended', () => {
  for (const [id, m] of Object.entries(MACHINES)) m.links.forEach((l, k) => {
    for (const wrong of [1, -1, 0].filter((s) => s !== l.sign)) {
      const heads = Student.right(m); heads[k] = wrong;
      const e = sit(m, new Student(m, heads, { reasons: 1 }), { random: rng(k + 10) });
      assert.ok(e.log.some((a) => a.type === 'tarka' && a.link === k && a.sign === wrong), `${id} ${l.from}>${l.to} believed ${wrong}`);
      assert.equal(e.cords[k], 'fixed');
      assert.equal(e.cords.filter((c) => c === 'held').length, m.links.length - 1);
    }
  });
});

test('someone who answers "no idea" to everything still finishes, with every cord up', () => {
  for (const m of Object.values(MACHINES)) {
    const s = { reply: () => null, watch() {} };
    const e = sit(m, s, { random: rng(1) });
    assert.ok(e.cords.every((c) => c === 'helped'));
  }
});

test('any mixture of stubborn, careless students finishes', () => {
  const random = rng(77);
  for (let i = 0; i < 150; i++) {
    const m = Object.values(MACHINES)[i % 6];
    const e = sit(m, Student.sample(m, random, { slip: 0.3, learns: 0.3, recalls: 0.3, reasons: 0.5 }), { random });
    assert.ok(e.cords.every(Boolean) && e.turns < 40, `${e.turns} questions`);
  }
});
