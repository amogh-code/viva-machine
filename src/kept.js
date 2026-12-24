// The picture you leave with, drawn again in the reader's own language.
import { MACHINES } from './machines.js';

export async function kept(lang, W) {
  if (lang === 'en') return 'start/keepsake.webp';
  const [{ keepsake }, r] = await Promise.all([import('./keepsake.js'), fetch(`data/${lang}.json`)]); if (!r.ok) throw new Error(`data ${r.status}`);
  const t = (await r.json()).machines.drying, m = MACHINES.drying;
  return URL.createObjectURL(await keepsake({ machine: 'drying', cords: m.links.map((k) => (k.from === 'damp' ? 'fixed' : 'held')), names: Object.fromEntries(m.wheels.map((w) => [w, t[`${w}.n`]])), title: t.ask, words: { mended: W('mended'), mine: W('mine') } }));
}
