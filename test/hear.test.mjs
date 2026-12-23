import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Ear } from '../src/hear.js';
import { matches } from '../src/phon.js';
import { MACHINES, LANGS } from '../src/machines.js';

const packs = Object.fromEntries(LANGS.map((l) => [l, JSON.parse(readFileSync(new URL(`../data/${l}.json`, import.meta.url)))]));
const read = (lang, id, act, text) => new Ear(packs[lang], id, MACHINES[id], packs.en).hear(text, act);

for (const lang of LANGS) test(`${lang}: every standard answer is read as what it says`, () => {
  const c = packs[lang].common;
  for (const [id, m] of Object.entries(MACHINES)) {
    const ear = new Ear(packs[lang], id, m, packs.en), t = packs[lang].machines[id];
    const is = (text, act, want) => { const r = ear.hear(text, act); assert.ok(r.kind === 'answer' && r.value === want, `${id} ${JSON.stringify(act)} "${text}" gave ${JSON.stringify(r)}, wanted ${want}`); };
    for (const l of m.links) {
      const act = { type: 'predict', path: [l.from, l.to] }, k = `${l.from}>${l.to}`, up = t[`${l.from}.up`], why = { type: 'why', link: m.links.indexOf(l), choices: [k, 'x1'] };
      for (const [s, x] of [[1, '+'], [-1, '-']]) { is(t[`${l.to}.${x}`], act, s); is(`${up} ${t[`${l.to}.${x}`]}`, act, s); }
      is(c.same, act, 0); is(`${up} ${c.same}`, act, 0); is(c.dk, act, null);
      is(t[k], why, k); is(t[`${k}.seen`], why, k); is(t.x1, why, 'x1');
    }
    is(c.yes, { type: 'tarka' }, true); is(c.no, { type: 'counter' }, false);
  }
});

export const everyday = readFileSync(new URL('./answers.txt', import.meta.url), 'utf8').trim().split('\n').map((line) => {
  const [lang, id, act, want, text] = line.split(' | ');
  return { lang, id, text, act: act.startsWith('why') ? { type: 'why' } : { type: 'predict', path: act.split('>') }, want: { '+': 1, '-': -1, 0: 0, null: null }[want] ?? (want === 'null' ? null : want) };
});

test('everyday answers: short forms, negatives, mixed English, repeated questions, Roman letters', () => {
  const bad = everyday.filter((e) => { const r = read(e.lang, e.id, e.act, e.text); return !(r.kind === 'answer' && r.value === e.want); });
  assert.deepEqual(bad.map((e) => `${e.lang} ${e.text} -> ${JSON.stringify(read(e.lang, e.id, e.act, e.text))} wanted ${e.want}`), []);
});

test('saying the answer again does not count as a reason', () => {
  assert.equal(read('hi', 'drying', { type: 'why', link: 0, choices: ['sun>dry', 'wind>dry', 'x1'] }, 'कपड़े जल्दी सूखेंगे').kind, 'unclear');
});

test('nonsense is not turned into an answer', () => {
  for (const [lang, text] of [['en', 'my uncle has a red bicycle'], ['hi', 'मेरे चाचा के पास साइकिल है'], ['ta', 'என் மாமாவிடம் சைக்கிள் உள்ளது'], ['kn', 'ನನ್ನ ಮಾವನ ಬಳಿ ಸೈಕಲ್ ಇದೆ'], ['bn', 'আমার মামার একটা সাইকেল আছে']]) {
    assert.equal(read(lang, 'boat', { type: 'predict', path: ['salt', 'sink'] }, text).kind, 'unclear', text);
  }
});

test('Punjabi: a low tone on the first letter is still the same word', () => {
  assert.ok(matches('ਘੱਟ', 'ਕੱਟ') > 0.8);
  assert.ok(matches('ਘਟੇਗਾ', 'ਕਟੇਗਾ') > 0.8);
});

test('saying the cause again is not a reason', () => {
  assert.equal(read('hi', 'drying', { type: 'why', link: 4, path: ['dry', 'cool'] }, 'कपड़े जल्दी सूखेंगे').kind, 'unclear');
});
