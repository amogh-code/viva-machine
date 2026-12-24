// Takes the pictures on the Product page by playing the real thing, in every language, at laptop and phone size.
// Needs Playwright and Python with Pillow. Serve the folder first: node tools/pictures.mjs http://localhost:8123/ [languages]
import { mkdirSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const pw = await import(process.env.PLAYWRIGHT ?? 'playwright'), { chromium } = pw.chromium ? pw : pw.default;
const base = process.argv[2] ?? 'http://localhost:8123/', langs = (process.argv[3] ?? 'en,hi,bn,mr,gu,pa,or,ta,te,kn,ml').split(','), out = new URL('../shots/', import.meta.url).pathname;
const SIZES = [['', { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1.25 }], ['-p', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 1.5, hasTouch: true, isMobile: true }]];
const browser = await chromium.launch();

/** Play the exam on the drying machine as someone who thinks damp air dries clothes faster, up to the asked-for moment. */
const step = (until) => {
  const a = viva.exam?.act; if (!a) return false; if (a.type === until) return viva.act === a; if (viva.act !== a || document.querySelector('#chips .picked')) return false;
  const m = viva.exam.m, sign = (p) => p.slice(1).reduce((s, w, i) => s * m.links.find((l) => l.from === p[i] && l.to === w).sign, 1);
  if (a.type === 'predict') viva.give(a.path.join('>') === 'damp>dry' ? -sign(a.path) : sign(a.path)); else if (a.type === 'why') { const l = m.links[a.link]; viva.give(`${l.from}>${l.to}`); } else viva.give(false);
  return false;
};
async function take(lang, name, [end, size]) {
  const c = await browser.newContext(size), p = await c.newPage(); await p.route('**/signature.js', (r) => r.fulfill({ contentType: 'text/javascript', body: '' }));   // the credit is on the page around the picture
  await p.goto(`${base}play.html?l=${lang}${name === 'move' ? '' : '&go=exam'}`); await p.waitForFunction(() => window.viva?.board); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(900);
  if (name === 'move') { const w = await p.evaluate(() => { const r = [...document.querySelectorAll('#board .wheel, #board [role=slider]')][0].getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r.width / 2]; }); await p.mouse.move(w[0], w[1] - w[2] * 0.7); await p.mouse.down(); for (let i = 1; i <= 16; i++) { const a = -Math.PI / 2 + i * 0.12; await p.mouse.move(w[0] + Math.cos(a) * w[2] * 0.7, w[1] + Math.sin(a) * w[2] * 0.7); await p.waitForTimeout(16); } await p.waitForTimeout(1600); }
  else { const until = { why: 'why', run: 'tarka' }[name]; for (let i = 0; i < 400 && !(await p.evaluate(step, until)); i++) await p.waitForTimeout(120); if (!(await p.evaluate(step, until))) throw new Error(`${lang} never reached ${name}`); await p.waitForTimeout(2600); }
  const f = join(tmpdir(), `viva-${lang}-${name}${end}.png`); await p.screenshot({ path: f }); await c.close(); mkdirSync(join(out, lang), { recursive: true });
  const r = spawnSync('python3', ['-c', 'import sys;from PIL import Image;Image.open(sys.argv[1]).convert("RGB").save(sys.argv[2],"WEBP",quality=70,method=5)', f, join(out, lang, `${name}${end}.webp`)]); if (r.status) throw new Error(String(r.stderr)); rmSync(f);
}
for (const lang of langs) { await Promise.all(['move', 'why', 'run'].flatMap((n) => SIZES.map((s) => take(lang, n, s)))); console.log(lang); }
await browser.close();
