// What the examiner believes about you.
// Not a sample of students: every possible one. Each cord in a machine can sit in a
// head in four ways (together, against, no effect, no idea), so a five-cord machine
// has 4^5 = 1024 possible students, each at three levels of steadiness. Every answer
// reweighs all of them by Bayes' rule.
import { pathLinks } from './machines.js';

const STATES = [1, -1, 0, null];                 // null: has no idea
const STEADY = [{ p: 0.35, slip: 0.04 }, { p: 0.45, slip: 0.12 }, { p: 0.2, slip: 0.35 }];
const P_RIGHT = 0.42, P_BLANK = 0.26;            // before the first question
const GUESS = { '1': 0.27, '-1': 0.24, '0': 0.14, 'null': 0.35 };
export const ANSWERS = [1, -1, 0, null];

/** What a head full of these cords predicts at the end of a path. */
export function predict(states, links) {
  let s = 1, blank = false;
  for (const k of links) {
    if (states[k] === 0) return 0;
    if (states[k] === null) blank = true; else s *= states[k];
  }
  return blank ? null : s;
}

const pAnswer = (held, answer, slip) => {
  if (held === null) return GUESS[String(answer)];
  if (answer === held) return 1 - slip - 0.03;
  return answer === null ? 0.03 : slip / 2;
};

const plogp = (p) => (p > 0 ? -p * Math.log2(p) : 0);

export class Mind {
  constructor(machine) {
    this.m = machine;
    const L = machine.links.length;
    this.L = L;
    this.size = 4 ** L;
    this.w = STEADY.map((a) => new Float64Array(this.size).fill(a.p));
    const prior = machine.links.map((l) => {
      const sum = l.lure.reduce((a, b) => a + b, 0);
      return STATES.map((s, i) => (s === null ? P_BLANK : s === l.sign ? P_RIGHT : (1 - P_RIGHT - P_BLANK) * l.lure[i] / sum));
    });
    this.heads = Array.from({ length: this.size }, (_, c) => machine.links.map((_, k) => STATES[(c >> (2 * k)) & 3]));
    for (let c = 0; c < this.size; c++) {
      let p = 1;
      for (let k = 0; k < L; k++) p *= prior[k][(c >> (2 * k)) & 3];
      for (const w of this.w) w[c] *= p;
    }
    this.#normalise();
  }

  #normalise() {
    let t = 0;
    for (const w of this.w) for (let c = 0; c < this.size; c++) t += w[c];
    for (const w of this.w) for (let c = 0; c < this.size; c++) w[c] /= t;
  }

  #reweigh(likelihood) {
    this.w.forEach((w, a) => { for (let c = 0; c < this.size; c++) w[c] *= likelihood(this.heads[c], STEADY[a].slip); });
    this.#normalise();
  }

  /** An answer about a path. trust < 1 when it was hard to hear. */
  observe(path, answer, trust = 1) {
    const links = pathLinks(this.m, path);
    this.#reweigh((h, slip) => trust * pAnswer(predict(h, links), answer, slip) + (1 - trust) * 0.25);
  }

  /** The reason someone gave for a link: 'right', 'wrong' or 'blank'. */
  observeWhy(k, outcome) {
    const T = { right: [0.86, 0.32, 0.4], wrong: [0.1, 0.58, 0.35], blank: [0.04, 0.1, 0.25] }[outcome];
    const s = this.m.links[k].sign;
    this.#reweigh((h) => (h[k] === s ? T[0] : h[k] === null ? T[2] : T[1]));
  }

  /** Someone saw their own machine fail or was shown a fact: some of them change their mind. */
  teach(k, p) {
    const right = STATES.indexOf(this.m.links[k].sign);
    for (const w of this.w) {
      for (let c = 0; c < this.size; c++) {
        const s = (c >> (2 * k)) & 3;
        if (s === right) continue;
        const to = c + ((right - s) << (2 * k));
        w[to] += w[c] * p; w[c] *= 1 - p;
      }
    }
  }

  /** How likely it is that cord k is right in this head. */
  holds(k) {
    const s = this.m.links[k].sign;
    let p = 0;
    for (const w of this.w) for (let c = 0; c < this.size; c++) if (this.heads[c][k] === s) p += w[c];
    return p;
  }

  /** Belief over the four states of cord k. */
  belief(k) {
    const b = [0, 0, 0, 0];
    for (const w of this.w) for (let c = 0; c < this.size; c++) b[(c >> (2 * k)) & 3] += w[c];
    return b;
  }

  /** Bits a question about this path is expected to be worth. */
  worth(path) {
    const links = pathLinks(this.m, path);
    const mix = [0, 0, 0, 0];
    let within = 0;
    this.w.forEach((w, a) => {
      const rows = new Map(ANSWERS.map((h) => [h, ANSWERS.map((x) => pAnswer(h, x, STEADY[a].slip))]));
      const cost = new Map(ANSWERS.map((h) => [h, rows.get(h).reduce((s, p) => s + plogp(p), 0)]));
      for (let c = 0; c < this.size; c++) {
        if (w[c] < 1e-12) continue;
        const h = predict(this.heads[c], links), r = rows.get(h);
        for (let i = 0; i < 4; i++) mix[i] += w[c] * r[i];
        within += w[c] * cost.get(h);
      }
    });
    return mix.reduce((s, p) => s + plogp(p), 0) - within;
  }

  /** The fewest possible students who together hold 95% of the belief, likeliest first. */
  suspects(mass = 0.95) {
    const p = new Float64Array(this.size);
    for (const w of this.w) for (let c = 0; c < this.size; c++) p[c] += w[c];
    const order = Array.from(p.keys()).sort((a, b) => p[b] - p[a]);
    let t = 0, n = 0;
    while (n < order.length && t < mass) t += p[order[n++]];
    return order.slice(0, n);
  }
}
