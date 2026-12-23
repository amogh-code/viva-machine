// The six machines. A wheel is a quantity, a cord is a cause.
// sign: +1 the two turn together, -1 they turn against each other, 0 no cord at all.
// lure: what people who get this link wrong usually believe, as weights for [+, -, 0].
export const MACHINES = {
  drying: {
    wheels: ['sun', 'wind', 'damp', 'spread', 'dry', 'cool'],
    links: [
      { from: 'sun', to: 'dry', sign: 1, lure: [0, 1, 1] },
      { from: 'wind', to: 'dry', sign: 1, lure: [0, 1, 3] },
      { from: 'damp', to: 'dry', sign: -1, lure: [3, 0, 2] },
      { from: 'spread', to: 'dry', sign: 1, lure: [0, 1, 3] },
      { from: 'dry', to: 'cool', sign: 1, lure: [0, 3, 2] },
    ],
    chains: [['wind', 'dry', 'cool'], ['damp', 'dry', 'cool']],
    hero: 'sun', demo: { 'damp>dry': 1 }, rate: ['dry'],
  },
  boat: {
    wheels: ['load', 'hull', 'salt', 'deep', 'dens', 'sink'],
    links: [
      { from: 'load', to: 'dens', sign: 1, lure: [0, 1, 3] },
      { from: 'hull', to: 'dens', sign: -1, lure: [3, 0, 2] },
      { from: 'dens', to: 'sink', sign: 1, lure: [0, 2, 2] },
      { from: 'salt', to: 'sink', sign: -1, lure: [2, 0, 3] },
      { from: 'deep', to: 'sink', sign: 0, lure: [2, 3, 0] },
    ],
    chains: [['load', 'dens', 'sink'], ['hull', 'dens', 'sink']],
    hero: 'load', demo: { 'deep>sink': -1 },
  },
  swing: {
    wheels: ['rope', 'child', 'push', 'grav', 'time', 'count'],
    links: [
      { from: 'rope', to: 'time', sign: 1, lure: [0, 2, 2] },
      { from: 'child', to: 'time', sign: 0, lure: [2, 3, 0] },
      { from: 'push', to: 'time', sign: 0, lure: [3, 2, 0] },
      { from: 'grav', to: 'time', sign: -1, lure: [2, 0, 2] },
      { from: 'time', to: 'count', sign: -1, lure: [2, 0, 1] },
    ],
    chains: [['rope', 'time', 'count'], ['grav', 'time', 'count']],
    hero: 'push', demo: { 'child>time': -1 }, inverted: ['time'],
  },
  sitar: {
    wheels: ['tight', 'len', 'thick', 'pluck', 'shake', 'pitch', 'loud'],
    links: [
      { from: 'tight', to: 'shake', sign: 1, lure: [0, 2, 2] },
      { from: 'len', to: 'shake', sign: -1, lure: [2, 0, 2] },
      { from: 'thick', to: 'shake', sign: -1, lure: [2, 0, 2] },
      { from: 'pluck', to: 'shake', sign: 0, lure: [4, 1, 0] },
      { from: 'shake', to: 'pitch', sign: 1, lure: [0, 2, 2] },
      { from: 'pluck', to: 'loud', sign: 1, lure: [0, 1, 2] },
    ],
    chains: [['tight', 'shake', 'pitch'], ['len', 'shake', 'pitch'], ['thick', 'shake', 'pitch']],
    hero: 'pluck', demo: { 'pluck>shake': 1 }, rate: ['shake'],
  },
  bulb: {
    wheels: ['wire', 'fat', 'cells', 'res', 'cur', 'glow'],
    links: [
      { from: 'wire', to: 'res', sign: 1, lure: [0, 1, 3] },
      { from: 'fat', to: 'res', sign: -1, lure: [3, 0, 2] },
      { from: 'res', to: 'cur', sign: -1, lure: [2, 0, 2] },
      { from: 'cells', to: 'cur', sign: 1, lure: [0, 1, 2] },
      { from: 'cur', to: 'glow', sign: 1, lure: [0, 1, 1] },
    ],
    chains: [['cells', 'cur', 'glow'], ['res', 'cur', 'glow'], ['wire', 'res', 'cur', 'glow'], ['fat', 'res', 'cur', 'glow']],
    hero: 'cells', demo: { 'fat>res': 1 },
  },
  cooker: {
    wheels: ['hill', 'lid', 'flame', 'press', 'boil', 'time'],
    links: [
      { from: 'hill', to: 'press', sign: -1, lure: [2, 0, 2] },
      { from: 'lid', to: 'press', sign: 1, lure: [0, 1, 2] },
      { from: 'press', to: 'boil', sign: 1, lure: [0, 2, 2] },
      { from: 'flame', to: 'boil', sign: 0, lure: [5, 0, 0] },
      { from: 'boil', to: 'time', sign: -1, lure: [2, 0, 1] },
    ],
    chains: [['hill', 'press', 'boil'], ['lid', 'press', 'boil'], ['press', 'boil', 'time'], ['hill', 'press', 'boil', 'time']],
    hero: 'lid', demo: { 'flame>boil': 1 }, inverted: ['time'],
  },
};

export const ORDER = ['drying', 'boat', 'swing', 'sitar', 'bulb', 'cooker'];
export const LANGS = ['en', 'hi', 'bn', 'mr', 'gu', 'pa', 'or', 'ta', 'te', 'kn', 'ml'];
export const lid = (l) => `${l.from}>${l.to}`;
export const linkOf = (m, id) => m.links.find((l) => lid(l) === id);

/** The links a path runs over, in order. */
export function pathLinks(m, path) {
  const out = [];
  for (let i = 1; i < path.length; i++) {
    const k = m.links.findIndex((l) => l.from === path[i - 1] && l.to === path[i]);
    if (k < 0) throw new Error(`no link ${path[i - 1]}>${path[i]}`);
    out.push(k);
  }
  return out;
}

/** What really happens at the end of a path when its start goes up. */
export const truth = (m, path) => pathLinks(m, path).reduce((s, k) => s * m.links[k].sign, 1) || 0;
