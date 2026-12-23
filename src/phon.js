// One sound alphabet for every script.
// The nine Indian blocks in Unicode are laid out in parallel (ka is always 0x15 from the
// start of its block), so one table turns Devanagari, Bengali, Gurmukhi, Gujarati, Odia,
// Tamil, Telugu, Kannada and Malayalam into the same coarse sounds. Roman typing
// ("jaldi sukhega") goes to the same place, so it can be compared with the native word.
const BLOCKS = [0x900, 0x980, 0xa00, 0xa80, 0xb00, 0xb80, 0xc00, 0xc80, 0xd00];
const T = {
  0x01: 'n', 0x02: 'n',
  0x05: '', 0x06: 'a', 0x07: 'i', 0x08: 'i', 0x09: 'u', 0x0a: 'u', 0x0b: 'ri', 0x0d: 'e', 0x0e: 'e', 0x0f: 'e', 0x10: 'e', 0x11: 'o', 0x12: 'o', 0x13: 'o', 0x14: 'o',
  0x15: 'k', 0x16: 'k', 0x17: 'g', 0x18: 'g', 0x19: 'n', 0x1a: 'c', 0x1b: 'c', 0x1c: 'j', 0x1d: 'j', 0x1e: 'n',
  0x1f: 't', 0x20: 't', 0x21: 'd', 0x22: 'd', 0x23: 'n', 0x24: 't', 0x25: 't', 0x26: 'd', 0x27: 'd', 0x28: 'n', 0x29: 'n',
  0x2a: 'p', 0x2b: 'p', 0x2c: 'b', 0x2d: 'b', 0x2e: 'm', 0x2f: 'y', 0x30: 'r', 0x31: 'r', 0x32: 'l', 0x33: 'l', 0x34: 'l', 0x35: 'v',
  0x36: 's', 0x37: 's', 0x38: 's', 0x39: 'h',
  0x3e: 'a', 0x3f: 'i', 0x40: 'i', 0x41: 'u', 0x42: 'u', 0x43: 'ri', 0x45: 'e', 0x46: 'e', 0x47: 'e', 0x48: 'e', 0x49: 'o', 0x4a: 'o', 0x4b: 'o', 0x4c: 'o',
  0x58: 'k', 0x59: 'k', 0x5a: 'g', 0x5b: 'j', 0x5c: 'd', 0x5d: 'd', 0x5e: 'p', 0x5f: 'y',
};
const ROMAN = [[/sh|ss/g, 's'], [/chh?/g, 'c'], [/th/g, 't'], [/dh/g, 'd'], [/kh|ck|q/g, 'k'], [/gh/g, 'g'], [/ph|f/g, 'p'], [/bh/g, 'b'], [/jh|z(?!h)/g, 'j'], [/zh/g, 'l'], [/x/g, 'ks'], [/w/g, 'v'], [/aa+/g, 'a'], [/ee+/g, 'i'], [/oo+/g, 'u'], [/ai|ay/g, 'e'], [/au|ow|ou/g, 'o'], [/c(?![aeiou]|$)/g, 'c']];

export const isIndic = (s) => /[\u0900-\u0d7f]/.test(s);

/** Letters only, one spelling per letter. */
export function clean(s) {
  return s.normalize('NFC').toLowerCase().replace(/[\u200b-\u200d\ufeff]/g, '').replace(/[’‘`]/g, "'").replace(/\u093c|\u09bc|\u0a3c|\u0abc|\u0b3c/g, '')
    .replace(/[\u0958-\u095f]/g, (c) => 'कखगजडढफय'['\u0958\u0959\u095a\u095b\u095c\u095d\u095e\u095f'.indexOf(c)])
    .replace(/\u09dc/g, 'ড').replace(/\u09dd/g, 'ঢ').replace(/\u09df/g, 'য')
    .replace(/\u0901/g, '\u0902').replace(/\u0a71/g, '').replace(/\u0a70/g, '\u0a02');
}

/** The coarse sound of a word. */
export function sound(word) {
  let out = '';
  const w = clean(word);
  if (isIndic(w)) {
    for (const ch of w) {
      const cp = ch.codePointAt(0);
      const b = BLOCKS.find((x) => cp >= x && cp < x + 0x80);
      if (b !== undefined) out += T[cp - b] ?? '';
      else if (/[a-z]/.test(ch)) out += ch;
    }
  } else {
    out = w.replace(/[^a-z]/g, '');
    for (const [a, b] of ROMAN) out = out.replace(a, b);
  }
  return out.replace(/(.)\1+/g, '$1');
}

const VOWEL = new Set('aiueo');
const NEAR = new Set(['kg', 'gk', 'td', 'dt', 'pb', 'bp', 'cj', 'jc', 'sc', 'cs', 'vb', 'bv', 'nm', 'mn', 'rd', 'dr', 'rl', 'lr', 'ie', 'ei', 'uo', 'ou', 'ae', 'ea', 'ao', 'oa', 'sj', 'js', 'yi', 'iy', 'vu', 'uv']);
const sub = (a, b) => (a === b ? 0 : NEAR.has(a + b) ? 0.4 : VOWEL.has(a) && VOWEL.has(b) ? 0.6 : 1);
const gap = (c) => (VOWEL.has(c) ? 0.35 : c === 'h' || c === 'n' ? 0.6 : 1);

/** Cheapest way to turn stem into the start of word. Indian words grow at the end, so what is left over is nearly free. */
export function stemDistance(stem, word) {
  let row = [0];
  for (let j = 1; j <= word.length; j++) row[j] = row[j - 1] + gap(word[j - 1]);
  for (let i = 1; i <= stem.length; i++) {
    const next = [row[0] + gap(stem[i - 1])];
    for (let j = 1; j <= word.length; j++) {
      next[j] = Math.min(row[j - 1] + sub(stem[i - 1], word[j - 1]), row[j] + gap(stem[i - 1]), next[j - 1] + gap(word[j - 1]));
    }
    row = next;
  }
  let best = Infinity;
  for (let j = 0; j <= word.length; j++) best = Math.min(best, row[j] + 0.03 * (word.length - j));
  return best;
}

// Punjabi says a word-initial gh, jh, dh, bh as k, c, t, p with a low tone, so ਘੱਟ (less) is heard as ਕੱਟ.
const LOW_TONE = { 'ਘ': 'ਕ', 'ਝ': 'ਚ', 'ਢ': 'ਟ', 'ਧ': 'ਤ', 'ਭ': 'ਪ' };
const toned = (w) => (LOW_TONE[w[0]] ?? w[0]) + w.slice(1);

/** 0 to 1: does this word start with this stem, allowing for spelling and mishearing? */
export function matches(stem, word) {
  const a = clean(stem), b = clean(word);
  if (a === b) return 1;
  const same = isIndic(a) === isIndic(b);
  if (LOW_TONE[a[0]] && toned(a) === toned(b)) return 0.9;
  if (same) {
    if (a.length > 3 && a.endsWith('\u0d02') && b.startsWith(a.slice(0, -1))) return 0.95;                                  // Malayalam -am turns into -am-
    if (b.startsWith(a) && (a.length >= 3 || b.length - a.length <= 3)) {
      if (!isIndic(a)) return a.length >= 3 && (b.length - a.length <= 3 || a.length > 4) ? 0.95 : 0;   // English does not grow much
      return 0.97;
    }
    if (!isIndic(a)) return a.length >= 5 && stemDistance(sound(a), sound(b)) <= 0.4 && Math.abs(a.length - b.length) <= 2 ? 0.8 : 0;
  }
  const x = sound(a), y = sound(b);
  const solid = [...x].filter((c) => !VOWEL.has(c)).length;
  if (x.length < 2 || solid < 1) return x === y && x ? 0.9 : 0;
  if (x === y) return 0.93;
  if (same && x.length <= 3) return 0;
  if (solid < 2 || x.length < 3) return !same && y.startsWith(x) && y.length - x.length <= 2 ? 0.75 : 0;
  const d = stemDistance(x, y) / x.length;
  const limit = same ? 0.16 : 0.24;
  return d <= limit ? 0.9 - d : 0;
}
