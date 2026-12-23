// The examiner. Decides the next move from what it believes about the student.
//
//   predict  "If the wind blows harder, how fast will the clothes dry?"
//   why      the reason behind a right answer
//   tarka    a wrong answer: build the student's own machine, run it, ask "is that what you have seen?"
//   fact     something they have surely seen, then the question again
//   counter  "Another student told me the opposite. Were they right?"
//   jam      two of their own answers cannot both be true: the machine they built disagrees
//   help     third miss: the examiner ties the cord and says why
//   done     every cord is up and the machine runs
import { Mind } from './mind.js';
import { lid, pathLinks, truth } from './machines.js';

const SURE = 0.9;

export class Exam {
  constructor(machine, { random = Math.random, policy = 'best' } = {}) {
    this.m = machine;
    this.mind = new Mind(machine);
    this.random = random;
    this.policy = policy;
    this.cords = machine.links.map(() => null);    // null | 'held' | 'fixed' | 'helped'
    this.misses = machine.links.map(() => 0);
    this.first = machine.links.map(() => undefined); // the first thing they said about each cord
    this.asked = new Set();
    this.queue = [];
    this.turns = 0;
    this.whys = 0;
    this.counter = false;
    this.checked = false;
    this.act = null;
    this.log = [];
  }

  get left() { return this.cords.filter((c) => !c).length; }

  /** What the machine as strung so far says about a path, or undefined while a cord is missing. */
  says(path) {
    const ks = pathLinks(this.m, path);
    return ks.every((k) => this.cords[k]) ? truth(this.m, path) : undefined;
  }

  next() {
    this.act = this.queue.shift() ?? this.#choose();
    if (this.act.type === 'predict') { this.asked.add(this.act.path.join('>')); this.turns++; }
    this.log.push(this.act);
    return this.act;
  }

  #choose() {
    const { m, mind } = this;
    if (!this.left) {
      if (!this.checked) {
        const c = this.#chainsLeft().sort((a, b) => mind.worth(b) - mind.worth(a))[0];
        if (c) return { type: 'predict', path: c, check: true };
      }
      return { type: 'done', report: this.report() };
    }
    const paths = m.links.filter((_, k) => !this.cords[k]).map((l) => [l.from, l.to]);
    for (const c of m.chains) {
      if (!this.asked.has(c.join('>')) && pathLinks(m, c).filter((k) => !this.cords[k]).length === 1) paths.push(c);
    }
    if (this.policy === 'order') return { type: 'predict', path: paths[0] };
    if (this.policy === 'random') return { type: 'predict', path: paths[Math.floor(this.random() * paths.length)] };
    const last = this.log.findLast?.((a) => a.path)?.path;
    const score = (p) => mind.worth(p) - 0.12 * (p.length - 2) + (last && last.at(-1) === p.at(-1) ? 0.04 : 0) + 0.03 * this.random();
    return { type: 'predict', path: paths.map((p) => [score(p), p]).sort((a, b) => b[0] - a[0])[0][1] };
  }

  #chainsLeft() { return this.m.chains.filter((c) => !this.asked.has(c.join('>'))); }

  #tie(k, how) {
    if (this.cords[k]) return;
    this.cords[k] = this.misses[k] && how === 'held' ? 'fixed' : how;
    this.tied.push(k);
  }

  /** Three reasons to pick from: the right one, another cord's, and the common wrong one. */
  #reasons(k) {
    const others = this.m.links.map((_, i) => i).filter((i) => i !== k && this.m.links[i].to !== this.m.links[k].to);
    const pool = others.length ? others : this.m.links.map((_, i) => i).filter((i) => i !== k);
    const list = [lid(this.m.links[k]), lid(this.m.links[pool[Math.floor(this.random() * pool.length)]]), 'x1'];
    for (let i = 2; i > 0; i--) { const j = Math.floor(this.random() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
    return list;
  }

  /** Extra things said along the way ("...and the wind helps too"). */
  overhear(claims) {
    for (const c of claims) {
      const k = this.m.links.findIndex((l) => l.from === c.from && l.to === c.to);
      if (k >= 0 && !this.cords[k]) this.mind.observe([c.from, c.to], c.sign, 0.6);
    }
  }

  /**
   * Take an answer to the current move. predict: 1 | -1 | 0 | null (no idea).
   * why: a reason id or null. tarka, counter: true | false | null.
   * Returns the cords that went up because of it.
   */
  answer(a, trust = 1) {
    const act = this.act;
    this.tied = [];
    act.said = a;
    if (act.type === 'predict') this.#predicted(act, a, trust);
    else if (act.type === 'why') this.#explained(act, a);
    else if (act.type === 'tarka') this.#faced(act, a);
    else if (act.type === 'counter') this.#pressed(act, a);
    return this.tied;
  }

  #predicted(act, a, trust) {
    const { mind } = this;
    const ks = pathLinks(this.m, act.path);
    const right = a === truth(this.m, act.path);
    const open = ks.filter((k) => !this.cords[k]);
    mind.observe(act.path, a, trust);
    if (ks.length === 1 && this.first[ks[0]] === undefined) this.first[ks[0]] = a;

    if (act.check) {
      this.checked = right || this.jams === 1 || !this.#chainsLeft().length;
      if (!right) { this.jams = (this.jams ?? 0) + 1; this.queue.push({ type: 'jam', path: act.path, said: a, auto: true }); }
      return;
    }
    if (right) {
      for (const k of open) if (mind.holds(k) > SURE) this.#tie(k, 'held');
      const k = open.find((i) => !this.cords[i]);
      if (k === undefined) return;
      if (ks.length > 1) return;                      // a chain told us something; ask about the cord itself next
      if (!this.counter && this.turns >= 3 && this.m.links[k].sign && !this.misses[k]) {
        this.counter = true;
        this.queue.push({ type: 'counter', link: k, path: act.path });
      } else {
        this.whys++;
        this.queue.push({ type: 'why', link: k, choices: this.#reasons(k) });
      }
      return;
    }
    if (ks.length > 1) {                              // wrong about a chain: go to the weakest cord in it
      const k = open.sort((x, y) => mind.holds(x) - mind.holds(y))[0];
      this.queue.push({ type: 'predict', path: [this.m.links[k].from, this.m.links[k].to] });
      return;
    }
    const k = ks[0];
    this.misses[k]++;
    if (this.misses[k] >= 3) this.#help(k);
    else if (a === null) this.#remind(k);
    else this.queue.push({ type: 'tarka', link: k, sign: a, path: act.path });
  }

  #help(k) { this.queue.push({ type: 'help', link: k, auto: true }); this.mind.teach(k, 0.9); }

  #remind(k) {
    this.queue.push({ type: 'fact', link: k, auto: true });
    this.mind.teach(k, 0.45);
    this.queue.push({ type: 'predict', path: [this.m.links[k].from, this.m.links[k].to], again: true });
  }

  #explained(act, a) {
    const k = act.link, right = a === lid(this.m.links[k]);
    this.mind.observeWhy(k, right ? 'right' : a === null ? 'blank' : 'wrong');
    if (right) this.#tie(k, 'held');
    else {                                            // right answer, wrong reason
      act.slipped = true;
      this.misses[k] = Math.max(1, this.misses[k]);
      this.queue.push({ type: 'help', link: k, auto: true, reason: true });
      this.mind.teach(k, 0.7);
    }
  }

  #faced(act, a) {
    const k = act.link;
    if (a === false) {
      this.mind.teach(k, 0.5);
      this.queue.push({ type: 'predict', path: act.path, again: true });
    } else this.#remind(k);
  }

  #pressed(act, a) {
    const k = act.link, s = this.m.links[k].sign;
    this.mind.observe(act.path, a === false ? s : a === true ? -s : null, a === null ? 0.5 : 0.8);
    if (a === false) this.#tie(k, 'held');
    else this.queue.push({ type: 'tarka', link: k, sign: -s, path: act.path, borrowed: true });
    if (a !== false) this.misses[k]++;
  }

  /** The examiner tied this one. Called when a help move has been played. */
  helped(k) { this.tied = []; this.#tie(k, this.act.reason ? 'fixed' : 'helped'); return this.tied; }

  report() {
    return { cords: this.cords.slice(), first: this.first.slice(), turns: this.turns, suspects: this.mind.suspects().length };
  }
}

/** A made-up student, for the demo and for testing the examiner. heads: one of 1, -1, 0, null per cord. */
export class Student {
  constructor(machine, heads, { slip = 0, learns = 1, recalls = 1, reasons = 0.9, random = Math.random } = {}) {
    Object.assign(this, { m: machine, heads: heads.slice(), slip, learns, recalls, reasons, random });
  }

  static right(m) { return m.links.map((l) => l.sign); }

  static sample(m, random = Math.random, { pRight = 0.5, pBlank = 0.2, ...rest } = {}) {
    const heads = m.links.map((l) => {
      const u = random();
      if (u < pRight) return l.sign;
      if (u < pRight + pBlank) return null;
      const t = l.lure.reduce((a, b) => a + b, 0);
      let v = random() * t;
      for (let i = 0; i < 3; i++) { v -= l.lure[i]; if (v < 0) return [1, -1, 0][i]; }
      return l.sign;
    });
    return new Student(m, heads, { random, ...rest });
  }

  reply(act) {
    const r = this.random;
    if (act.type === 'predict') {
      const ks = pathLinks(this.m, act.path);
      let s = 1;
      for (const k of ks) { if (this.heads[k] === 0) { s = 0; break; } s = s === null || this.heads[k] === null ? null : s * this.heads[k]; }
      if (s === null) { const u = r(); return u < 0.35 ? null : u < 0.62 ? 1 : u < 0.86 ? -1 : 0; }
      if (r() < this.slip) return [1, -1, 0].filter((x) => x !== s)[Math.floor(r() * 2)];
      return s || 0;
    }
    if (act.type === 'why') {
      const right = lid(this.m.links[act.link]);
      if (this.heads[act.link] === this.m.links[act.link].sign && r() < this.reasons) return right;
      return act.choices[Math.floor(r() * act.choices.length)];
    }
    if (act.type === 'tarka') { const yes = r() > this.recalls; if (!yes) this.learn(act.link); return yes; }
    if (act.type === 'counter') return this.heads[act.link] === this.m.links[act.link].sign ? r() < this.slip : r() < 0.5;
    return null;
  }

  learn(k) { if (this.random() < this.learns) this.heads[k] = this.m.links[k].sign; }

  /** Moves the examiner makes that need no reply can still teach. */
  watch(act) { if (act.type === 'fact') this.learn(act.link); if (act.type === 'help') this.heads[act.link] = this.m.links[act.link].sign; }
}
