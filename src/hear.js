// Turns a spoken or typed answer into what it claims, with no language model.
// It knows, for each language, how to say more, less, faster, slower, same, not, because
// and if, plus the words for each wheel. It cuts away the part that only repeats the
// question, finds the direction in what is left, and says when it is not sure.
import { matches, clean, isIndic, sound, stemDistance } from './phon.js';

const words = (s) => clean(s).replace(/[।॥|,.;:!?"“”()\[\]…–—\-]+/g, ' ').split(/\s+/).filter(Boolean);

export class Ear {
  /** english: the English word lists, so that "current कम होगा" is understood too. */
  constructor(pack, machineId, machine, english = null) {
    this.native = pack.lang !== 'en';
    this.g = pack.common;
    this.t = pack.machines[machineId];
    this.m = machine;
    const also = (part, k) => (english && english.lang !== pack.lang ? (part(english)[k] ?? []) : []);
    this.lists = Object.fromEntries(['MORE', 'LESS', 'FAST', 'SLOW', 'SAME', 'NEG', 'YES', 'NO', 'DK', 'BECAUSE', 'SO', 'IF', 'THEN', 'TIME', 'REPEAT', 'DIFF'].map((k) => [k, [...(this.g[k] ?? []), ...also((p) => p.common, k)].map(words)]));
    this.w = Object.fromEntries(machine.wheels.map((w) => [w, ['w', 'hi', 'lo'].map((x) => [...(this.t[`${w}.${x}`] ?? []), ...also((p) => p.machines[machineId], `${w}.${x}`)].map(words))]));
    this.reasons = this.#indexReasons();
  }

  /** Every place a phrase from the list occurs: {i, n, p}. */
  #find(list, ws, floor = 0.7, whole = false) {
    const hits = [];
    // English lists only speak to English words, whatever the words sound like
    const alike = (a, b) => (this.native && !isIndic(a) && isIndic(b) ? 0 : whole && clean(a).length <= 3 ? (clean(a) === clean(b) ? 1 : 0) : matches(a, b));
    for (const phrase of list) {
      if (!phrase.length) continue;
      for (let i = 0; i + phrase.length <= ws.length; i++) {
        let p = 1, j = i;
        for (const w of phrase) {
          let q = alike(w, ws[j]);
          if (q < floor && j > i && j + 1 < ws.length) q = alike(w, ws[++j]) * 0.95; // one stray word is fine
          p = Math.min(p, q); j++;
          if (p < floor || j > ws.length) break;
        }
        if (p >= floor) hits.push({ i, n: j - i, p, len: phrase.join('').length });
      }
    }
    return hits;
  }

  #ifEnd(ws) {
    // where the "if ..." part stops, or 0
    const then = this.#find(this.lists.THEN, ws, 0.9);
    const has = this.#find(this.lists.IF, ws, 0.9);
    if (then.length && then[0].i > 0) return Math.min(...then.map((h) => h.i)) + 1;
    const fused = (this.g.IFX ?? []).map(clean);
    let end = 0;
    ws.forEach((w, i) => { if (i < ws.length - 1 && w.length > 2 && fused.some((f) => w.endsWith(f))) end = i + 1; });
    if (end) return end;
    return has.length ? -1 : 0;
  }

  /** Answer part and reason part of a sentence. */
  #halves(ws) {
    const b = this.#find(this.lists.BECAUSE, ws, 0.88).sort((x, y) => x.i - y.i)[0];
    if (b) return b.i === 0 ? { say: [], why: ws.slice(b.n) } : { say: ws.slice(0, b.i), why: ws.slice(b.i + b.n) };
    const s = this.#find(this.lists.SO, ws, 0.88).sort((x, y) => x.i - y.i)[0];
    if (s && s.i > 0 && s.i + s.n < ws.length) return { say: ws.slice(s.i + s.n), why: ws.slice(0, s.i) };
    return { say: ws, why: [] };
  }

  /**
   * Which way does this wheel go in these words?
   * Returns { sign: 1 | -1 | 0, trust } or null.
   */
  direction(ws, wheel, cause) {
    if (!ws.length) return null;
    const L = this.lists;
    const neg = this.#find(L.NEG, ws, 0.88, true), last = clean(ws.at(-1));
    const fused = (this.g.NEGX ?? []).some((x) => last.length > x.length && last.endsWith(clean(x)));
    const no = neg.length > 0 || fused;
    const same = this.#find(L.SAME, ws, 0.86);
    // "there will be no difference"
    if (no) same.push(...this.#find(L.DIFF, ws, 0.88).filter((h) => fused || neg.some((x) => Math.abs(x.i - h.i) <= 3)).map((h) => ({ ...h, n: ws.length - h.i })));

    const [, hi, lo] = this.w[wheel];
    const inv = this.m.inverted?.includes(wheel) ? -1 : 1;
    const strong = [
      ...this.#find(hi, ws).map((h) => ({ ...h, s: 1 })), ...this.#find(lo, ws).map((h) => ({ ...h, s: -1 })),
      ...this.#find(L.FAST, ws).map((h) => ({ ...h, s: inv })), ...this.#find(L.SLOW, ws).map((h) => ({ ...h, s: -inv })),
    ];
    let weak = [...this.#find(L.MORE, ws).map((h) => ({ ...h, s: 1 })), ...this.#find(L.LESS, ws).map((h) => ({ ...h, s: -1 }))];
    // a word that is better explained as the wheel itself says nothing about direction
    const self = this.#find(this.w[wheel][0], ws, 0.9);
    weak = weak.filter((h) => !self.some((o) => h.i === o.i && h.n === 1 && h.p <= o.p && ws[h.i].length > 3 && (h.len ?? 0) < (o.len ?? 0)));
    // the best reading of each word wins
    const best = (list) => list.filter((h) => !list.some((o) => o !== h && Math.abs(o.i - h.i) < Math.max(o.n, h.n) && o.i <= h.i + h.n - 1 && h.i <= o.i + o.n - 1 && (o.n > h.n || (o.n === h.n && o.p > h.p))));
    let S = best(strong.filter((h) => !self.some((o) => o.i === h.i && o.n === h.n && o.p > h.p)));
    weak = best(weak).filter((h) => !S.some((o) => h.i >= o.i && h.i < o.i + o.n && o.p >= h.p));
    S = S.filter((h) => !weak.some((o) => h.i >= o.i && h.i < o.i + o.n && o.p > h.p));
    // "strong wind": a direction word that sits on the cause belongs to the question, not to the answer
    if (cause) {
      const c = this.#find(this.w[cause][0], ws, 0.8);
      const onCause = (h) => c.some((x) => h.i + h.n === x.i || (h.i === x.i + x.n && h.i < ws.length - 1));
      if (S.length + weak.length > 1) {
        const s2 = S.filter((h) => !onCause(h)), w2 = weak.filter((h) => !onCause(h));
        if (s2.length + w2.length) { S = s2; weak = w2; }
      }
    }
    // whichever comes last is the verdict: "the weight stays the same, it floats higher"
    const end = (list) => Math.max(-1, ...list.map((h) => h.i + h.n - 1));
    if (same.length && end(same) >= Math.max(end(S), end(weak))) return { sign: 0, trust: 0.95 };
    if (S.length) {
      const top = S.reduce((a, b) => (b.i >= a.i ? b : a));
      let sign = top.s;
      const near = weak.filter((h) => h.i + h.n === top.i);
      if (near.some((h) => h.s < 0)) sign = -sign;       // "less fast"
      if (no) sign = -sign;                              // "will not dry quickly"
      const clash = S.some((h) => h.s !== top.s && Math.abs(h.i - top.i) > 1);
      return { sign, trust: (clash ? 0.6 : 0.95) * top.p };
    }
    if (weak.length) {
      const top = weak.reduce((a, b) => (b.i >= a.i ? b : a));
      let sign = top.s;
      if (this.m.rate?.includes(wheel) && this.#find(L.TIME, ws, 0.85).some((h) => Math.abs(h.i - top.i) <= 2)) sign = -sign; // "takes more time" is slower
      if (no) return { sign: 0, trust: 0.6 };            // "will not increase"
      const clash = weak.some((h) => h.s !== top.s);
      return { sign, trust: (clash ? 0.55 : 0.93) * top.p };
    }
    const own = this.#find(this.w[wheel][0], ws, 0.8);
    if (own.length) {
      // only the thing itself was caught. A strange word beside it may be a "less" that was misheard, so ask again
      const known = ['q', '+', '-'].flatMap((x) => words(this.t[`${wheel}.${x}`]));
      if (ws.some((w) => w.length > 1 && !known.some((o) => matches(o, w) > 0.75))) return null;
      return { sign: no ? -1 : 1, trust: 0.6 };
    }
    return null;
  }

  /** Words were lost, so hold the whole sound against the three answers on the wall. Only a clear winner counts. */
  nearest(ws, wheel) {
    const heard = sound(ws.join(''));
    if (heard.length < 5) return null;
    const row = [[1, this.t[`${wheel}.+`]], [-1, this.t[`${wheel}.-`]], [0, this.g.same]]
      .map(([v, t]) => { const s = sound(words(t).join('')); return [v, Math.max(stemDistance(s, heard), stemDistance(heard, s)) / s.length]; }).sort((a, b) => a[1] - b[1]);
    return row[0][1] < 0.34 && row[1][1] - row[0][1] > 0.06 ? row[0][0] : null;
  }

  yesno(ws) {
    if (!ws.length) return null;
    const y = this.#find(this.lists.YES, ws, 0.88, true), n = [...this.#find(this.lists.NO, ws, 0.88, true), ...this.#find(this.lists.NEG, ws, 0.88, true)];
    if (n.length) return false;
    return y.length ? true : null;
  }

  #indexReasons() {
    const stop = new Set(['NEG', 'IF', 'THEN', 'SO', 'BECAUSE'].flatMap((k) => this.lists[k].flat()).concat(words('is the a an it its to of and in has with for on at you your than be are')));
    const docs = [];
    for (const id of [...this.m.links.map((l) => `${l.from}>${l.to}`), 'x1']) {
      for (const key of [id, `${id}.seen`]) if (this.t[key]) docs.push({ id, words: [...new Set(words(this.t[key]))].filter((w) => w.length > 1 && !stop.has(w)) });
    }
    const alike = (a, b) => Math.max(matches(a, b), matches(b, a));
    for (const d of docs) d.words = d.words.map((w) => ({ w, idf: Math.log((docs.length + 1) / docs.filter((o) => o.words.some((x) => alike(w, x.w ?? x) > 0.8)).length) }));
    for (const d of docs) d.sum = d.words.reduce((s, x) => s + x.idf, 0);
    return docs;
  }

  /** The reason this sounds most like: { id, trust } or null. */
  reason(ws, choices) {
    const best = new Map();
    const heard = ws.map(() => 0);
    const rows = this.reasons.map((d) => {
      let hit = 0;
      for (const { w, idf } of d.words) {
        let p = 0, at = -1;
        ws.forEach((x, i) => { const q = Math.max(matches(w, x), matches(x, w)); if (q > p) { p = q; at = i; } });
        if (p > 0.72) { hit += idf * p; heard[at] = Math.max(heard[at], idf); }
      }
      return { id: d.id, hit, sum: d.sum };
    });
    const said = heard.reduce((a, b) => a + b, 0);
    for (const r of rows) {
      const s = (r.hit / (0.35 * r.sum + 0.65 * said + 0.01)) * (choices && !choices.includes(r.id) ? 0.8 : 1);
      if (r.hit > 1 && s > (best.get(r.id) ?? 0)) best.set(r.id, s);
    }
    const [a, b] = [...best].sort((x, y) => y[1] - x[1]);
    if (!a || a[1] < 0.3) return null;
    return { id: a[0], trust: Math.min(0.95, 0.5 + a[1] - (b?.[1] ?? 0)) };
  }

  /** Read an answer to the examiner's current move. */
  hear(text, act) {
    const ws = words(text);
    if (!ws.length) return { kind: 'silence' };
    if (this.#find(this.lists.DK, ws, 0.86).length) return { kind: 'answer', value: null, trust: 0.95 };
    if (this.#find(this.lists.REPEAT, ws, 0.86).some((h) => h.n > 1 || ws.length < 3)) return { kind: 'repeat' };
    if (act.type === 'tarka' || act.type === 'counter') {
      const v = this.yesno(ws);
      return v === null ? { kind: 'unclear' } : { kind: 'answer', value: v, trust: 0.95 };
    }
    const { say, why } = this.#halves(ws);
    if (act.type === 'why') {
      // saying the answer again is not a reason
      const l = this.m.links[act.link], stale = l ? [`${l.to}.q`, `${l.to}.+`, `${l.to}.-`, `${l.from}.+`, `${l.from}.-`].flatMap((k) => words(this.t[k] ?? '')) : [];
      const fresh = (why.length ? why : ws).filter((w) => !stale.some((o) => matches(o, w) > 0.9));
      const r = this.reason(fresh, act.choices);
      return r ? { kind: 'answer', value: r.id, trust: r.trust } : { kind: 'unclear' };
    }
    const cause = act.path[0], effect = act.path.at(-1);
    let part = say.length ? say : ws;
    // typed "If the wind blows harder, it ..." : the comma ends the if
    const typed = text.split(/[,،]/).map(words).filter((c) => c.length);
    if (typed.length > 1 && !why.length && this.#find(this.lists.IF, typed[0], 0.9).some((h) => h.i === 0)) part = typed.slice(1).flat();
    const cut = this.#ifEnd(part);
    if (cut > 0 && cut < part.length) part = part.slice(cut);
    else if (cut === -1) {
      // "it dries faster if the wind is strong": keep what comes before the if
      const i = this.#find(this.lists.IF, part, 0.9)[0].i;
      if (i > 0) part = part.slice(0, i);
    }
    const d = this.direction(part, effect, cause);
    if (!d || d.trust < 0.56) { const v = this.nearest(part, effect); return v === null ? { kind: 'unclear' } : { kind: 'answer', value: v, trust: 0.7, reason: null }; }
    const r = why.length ? this.reason(why) : null;
    return { kind: 'answer', value: d.sign, trust: d.trust, reason: r?.id ?? null };
  }
}
