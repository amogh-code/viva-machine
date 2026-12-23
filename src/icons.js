// The little painted sign on the face of each wheel, in a 48 by 48 box.
const k = '#18205a', r = '#c5162e', y = '#f6bd12', g = '#1b8a59', b = '#3e6be0', w = '#fff4d6', n = '#7b4a24';
const line = (d, c = k, s = 3.4) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${s}" stroke-linecap="round" stroke-linejoin="round"/>`;
const fill = (d, c = k) => `<path d="${d}" fill="${c}"/>`;
const dot = (x, y2, rad, c = k) => `<circle cx="${x}" cy="${y2}" r="${rad}" fill="${c}"/>`;
const drop = (x, y2, s, c = b) => `<path d="M${x} ${y2 - 9 * s}c${3 * s} ${5 * s} ${6 * s} ${7 * s} ${6 * s} ${11 * s}a${6 * s} ${6 * s} 0 0 1 ${-12 * s} 0c0 ${-4 * s} ${3 * s} ${-6 * s} ${6 * s} ${-11 * s}z" fill="${c}"/>`;
const shirt = (c) => `<path d="M16 12l-10 6 4 8 5-2v16h18V24l5 2 4-8-10-6c-2 4-14 4-16 0z" fill="${c}"/>`;
const boat = (y2) => `<path d="M8 ${y2}h32l-6 12H14z" fill="${r}"/>` + line(`M24 ${y2}V${y2 - 16}l9 8h-9`, k, 2.6);
const waves = (y2, c = b) => line(`M4 ${y2}q5-5 10 0t10 0 10 0 10 0`, c, 3);

export const ICONS = {
  sun: Array.from({ length: 8 }, (_, i) => `<path d="M24 3v8" stroke="${r}" stroke-width="4" stroke-linecap="round" transform="rotate(${i * 45} 24 24)"/>`).join('') + dot(24, 24, 10, y) + `<circle cx="24" cy="24" r="10" fill="none" stroke="${r}" stroke-width="2.4"/>`,
  wind: line('M5 18h22a5.500 5.500 0 1 0-5-8') + line('M5 26h32a5.500 5.500 0 1 1-5 8', b) + line('M5 34h16a4.500 4.500 0 1 1-4 7'),
  damp: drop(16, 19, 1.05) + drop(32, 15, 0.8) + drop(30, 34, 1.1),
  spread: shirt(g).replace('<path', '<path transform="translate(4.800 6) scale(.8)"') + line('M9 6L4 10l5 4M39 6l5 4-5 4M4 10h40', k, 2.8),
  dry: shirt(y).replace('<path', '<path transform="translate(3 9) scale(.88)"') + line('M16 9q3-3 0-6M24 9q3-3 0-6M32 9q3-3 0-6', b, 2.600),
  cool: dot(24, 26, 14, '#a9683a') + fill('M10 24a14 14 0 0 1 28 0q-7-7-14-6-8 0-14 6z') + dot(19, 27, 1.900) + dot(29, 27, 1.900) + line('M18 34l3-2 3 2 3-2 3 2', k, 2.200) + line('M4 18v8M44 18v8', b, 3),
  load: `<rect x="7" y="27" width="16" height="11" rx="2" fill="${r}"/><rect x="25" y="27" width="16" height="11" rx="2" fill="${r}"/><rect x="16" y="14" width="16" height="11" rx="2" fill="${y}"/>` + line('M24 3v7', k),
  hull: fill('M5 18h38c-2 13-9 19-19 19S7 31 5 18z', r) + fill('M12 18h24c-2 7-6 10-12 10s-10-3-12-10z', w) + line('M4 18h40', k, 3),
  salt: fill('M16 16h16l4 24H12z', '#fff') + `<path d="M16 16h16l4 24H12z" fill="none" stroke="${k}" stroke-width="3" stroke-linejoin="round"/>` + fill('M17 15a7 7 0 0 1 14 0z') + dot(21, 28, 1.700) + dot(27, 26, 1.700) + dot(24, 34, 1.700) + dot(30, 34, 1.700),
  deep: waves(10) + line('M24 18v22M17 33l7 8 7-8', k, 3.600),
  dens: `<rect x="8" y="8" width="32" height="32" rx="5" fill="${w}" stroke="${k}" stroke-width="3"/>` + [15, 24, 33].map((x) => [15, 24, 33].map((z) => dot(x, z, 3.400, r)).join('')).join(''),
  sink: boat(24) + waves(33) + waves(41),
  rope: line('M14 4v30M34 4v30', n, 3.200) + `<rect x="9" y="33" width="30" height="6" rx="3" fill="${r}"/>`,
  child: dot(24, 14, 8, '#a9683a') + fill('M16 13a8 8 0 0 1 16 0q-8-5-16 0z') + fill('M10 42c0-12 5-18 14-18s14 6 14 18z', g),
  push: fill('M8 30V16a3 3 0 0 1 6 0V9a3 3 0 0 1 6 0V7a3 3 0 0 1 6 0v3a3 3 0 0 1 6 0v17l4-5a3.600 3.600 0 0 1 5 5l-9 13q-3 4-9 4h-4Q8 44 8 34z', '#a9683a').replace('<path', '<path transform="translate(1 0)"'),
  grav: dot(24, 48, 19, g) + dot(24, 9, 5.500, r) + line('M24 17v8M19 21l5 6 5-6', k, 3),
  time: dot(24, 25, 17, '#fff') + `<circle cx="24" cy="25" r="17" fill="none" stroke="${k}" stroke-width="3.400"/>` + fill('M24 25V11a14 14 0 0 1 12 21z', y) + line('M24 14v11l8 5', r, 3),
  count: line('M10 10v28M18 10v28M26 10v28M34 10v28', k, 3.600) + line('M4 34L42 14', r, 3.600),
  tight: `<rect x="20" y="20" width="8" height="25" rx="3" fill="${n}"/>` + fill('M10 6h28q4 8-6 15H16Q6 14 10 6z', r) + line('M36 36a14 14 0 0 1-22 4M14 40l0-6M14 40l6 1', k, 2.600),
  len: line('M6 24h36M12 17l-7 7 7 7M36 17l7 7-7 7', r, 3.600) + line('M6 9v30M42 9v30', k, 3),
  thick: line('M6 13h36', k, 2) + line('M6 23h36', k, 5) + line('M8 36h32', r, 10),
  pluck: line('M4 34h40', k, 2.600) + fill('M24 33L13 9q11-7 22 0z', y) + line('M24 33L13 9q11-7 22 0z', r, 2.600),
  shake: line('M4 24q10-17 20 0t20 0', r, 3) + line('M4 24q10 17 20 0t20 0', k, 3) + line('M4 24h40', b, 1.800),
  pitch: fill('M8 30q3-13 16-12l7-7q8-3 9 6l5 2-5 3q-2 14-16 14-9 0-16-6z', g) + dot(34, 16, 2, w) + line('M16 27q7 5 13-3', w, 2.600) + line('M22 37v6M28 36v7', k, 2.600),
  loud: fill('M5 19h9l12-10v30L14 29H5z', r) + line('M32 17q5 7 0 14M38 11q10 13 0 26', k, 3.400),
  wire: line('M3 32q4 0 5-6 2-14 6-14t4 14-3 8 5-8 5-14 4 14-3 8 5-8 5-14 3 14q1 6 5 6', r, 3),
  fat: dot(14, 24, 5, k) + dot(33, 24, 13, r) + dot(33, 24, 7, y),
  cells: `<rect x="5" y="15" width="35" height="19" rx="4" fill="${g}"/><rect x="5" y="15" width="12" height="19" rx="4" fill="${k}"/><rect x="40" y="20" width="4" height="9" rx="1.500" fill="${k}"/>` + line('M28 20v9M23.500 24.500h9', w, 3),
  res: line('M2 24h7l3-10 6 20 6-20 6 20 6-20 3 10h7', r, 3.400),
  cur: fill('M27 3L10 27h11l-4 18 20-26H25z', y) + line('M27 3L10 27h11l-4 18 20-26H25z', k, 2.600),
  glow: fill('M24 5a14 14 0 0 0-8 25v5h16v-5a14 14 0 0 0-8-25z', y) + `<rect x="17" y="35" width="14" height="8" rx="2" fill="${k}"/>` + line('M20 30v-8l4 4 4-4v8', r, 2.400) + line('M3 19h4M41 19h4M8 5l3 3M40 5l-3 3', r, 2.800),
  hill: fill('M2 41L19 11l9 14 5-7 13 23z', b) + fill('M19 11l-6 11 4-1 3 3 3-4 3 1z', '#fff'),
  lid: fill('M17 6h14v16H17z', r) + fill('M12 22h24v7H12z') + `<rect x="21" y="29" width="6" height="9" fill="${n}"/>` + line('M6 12q-3 4 0 8M42 12q3 4 0 8', b, 2.800) + fill('M4 44q20-12 40 0z', '#8f97b8'),
  flame: fill('M24 3q13 13 13 25a13 13 0 0 1-26 2q0-7 6-13 1 6 4 6 5-7 3-20z', r) + fill('M24 24q7 7 6 13a6.500 6.500 0 0 1-12 0q0-6 6-13z', y),
  press: `<rect x="13" y="19" width="22" height="10" rx="3" fill="${r}"/>` + line('M24 2v11M19 9l5 5 5-5M24 46V35M19 39l5-5 5 5', k, 3.400),
  boil: fill('M20 6a4 4 0 0 1 8 0v22a9 9 0 1 1-8 0z', '#fff') + `<path d="M20 6a4 4 0 0 1 8 0v22a9 9 0 1 1-8 0z" fill="none" stroke="${k}" stroke-width="3"/>` + dot(24, 36, 5.500, r) + line('M24 36V13', r, 4) + dot(40, 12, 3, b) + dot(8, 20, 3.500, b) + dot(40, 27, 2.400, b),
};
