// content/*.txt (one row per phrase, one column per language) -> data/<lang>.json
// Stops with an error if any phrase is missing in any language.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { MACHINES, LANGS, lid } from '../src/machines.js';

const root = new URL('..', import.meta.url);
const problems = [];

function table(name) {
  const rows = {};
  readFileSync(new URL(`content/${name}.txt`, root), 'utf8').split('\n').forEach((line, i) => {
    if (!line.trim()) return;
    const c = line.split(' | ').map((s) => s.trim());
    if (c.length !== LANGS.length + 1) problems.push(`${name}:${i + 1} has ${c.length} columns`);
    if (rows[c[0]]) problems.push(`${name}: ${c[0]} appears twice`);
    rows[c[0]] = c.slice(1).map((s) => (s === '-' ? '' : s));
  });
  return rows;
}

function needed(m) {
  const need = ['say', 'ask', 'x1'];
  const causes = new Set(m.links.map((l) => l.from));
  const effects = new Set(m.links.map((l) => l.to));
  for (const w of m.wheels) {
    need.push(`${w}.n`, `${w}.w`);
    if (causes.has(w)) need.push(`${w}.up`);
    if (effects.has(w)) need.push(`${w}.q`, `${w}.+`, `${w}.-`);
  }
  for (const l of m.links) need.push(lid(l), `${lid(l)}.seen`);
  return need;
}

const isList = (k) => /\.(w|hi|lo)$/.test(k) || /^[A-Z]+$/.test(k);
const split = (s) => s.split(',').map((x) => x.trim()).filter(Boolean);
const common = table('common');
const start = table('start'), pages = table('pages');
for (const [n, t] of [['start', start], ['pages', pages]]) for (const [k, v] of Object.entries(t)) v.forEach((s, i) => { if (!s) problems.push(`${n}: ${k} is empty in ${LANGS[i]}`); });
const tables = Object.fromEntries(Object.keys(MACHINES).map((m) => [m, table(m)]));
for (const [id, m] of Object.entries(MACHINES)) {
  for (const k of needed(m)) {
    if (!tables[id][k]) problems.push(`${id}: ${k} is missing`);
    else tables[id][k].forEach((v, i) => { if (!v && !isList(k)) problems.push(`${id}: ${k} is empty in ${LANGS[i]}`); });
  }
}
if (problems.length) { console.error(problems.join('\n')); process.exit(1); }

mkdirSync(new URL('data/', root), { recursive: true });
LANGS.forEach((lang, i) => {
  const pick = (t) => Object.fromEntries(Object.entries(t).map(([k, v]) => [k, isList(k) ? split(v[i]) : v[i]]));
  const out = { lang, common: pick(common), machines: Object.fromEntries(Object.keys(tables).map((m) => [m, pick(tables[m])])) };
  writeFileSync(new URL(`data/${lang}.json`, root), JSON.stringify(out));
});
// the pages need their words at once, so they travel as modules
const col = (t, i) => Object.fromEntries(Object.entries(t).map(([k, v]) => [k, v[i]]));
const quick = Object.fromEntries(LANGS.map((l, i) => [l, { ...col(start, i), why: common.why[i] }]));
const more = Object.fromEntries(LANGS.map((l, i) => [l, { ...col(pages, i), ...Object.fromEntries(Object.keys(tables).map((m) => [`ask.${m}`, tables[m].ask[i]])) }]));
writeFileSync(new URL('src/words.js', root), `// Made by tools/build-content.mjs from content/start.txt.\nexport const WORDS = ${JSON.stringify(quick)};\n`);
writeFileSync(new URL('src/page-words.js', root), `// Made by tools/build-content.mjs from content/pages.txt.\nexport const PAGES = ${JSON.stringify(more)};\n`);
console.log(`${LANGS.length} languages, ${Object.values(tables).reduce((n, t) => n + Object.keys(t).length, Object.keys(common).length)} phrases each`);
