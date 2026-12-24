// Opens every page at seven screen sizes and tries every toy by mouse, touch and keyboard.
// Needs Playwright (set PLAYWRIGHT to its path if it is not installed here). Serve the folder, then:
//   node test/pages.mjs http://localhost:8123/ [sizes, like 390x844,1440x900] [languages, like en,ta]
const pw = await import(process.env.PLAYWRIGHT ?? 'playwright'), { chromium } = pw.chromium ? pw : pw.default;
const base = process.argv[2] ?? 'http://localhost:8123/', sizes = (process.argv[3] ?? '1440x900,1280x680,820x1180,390x844,360x640,320x568,740x360').split(',').map((s) => s.split('x').map(Number)), langs = (process.argv[4] ?? 'en').split(',');
const PAGES = ['index.html', 'product.html', 'about.html', 'made.html', 'play.html'], browser = await chromium.launch(); let bad = 0, good = 0;
const ok = (yes, what) => { if (yes) good++; else { bad++; console.log('  ✗', what); } };

/** Every link and button: does a press in its middle reach it, and is it big enough? */
const presses = async (touch) => {
  const out = [], wait = (ms) => new Promise((r) => setTimeout(r, ms)), list = [...document.querySelectorAll('a[href],button,input,summary,[role=slider]')];
  for (const e of list) {
    if (e.disabled || !e.checkVisibility({ visibilityProperty: true, opacityProperty: true })) continue; const own = e.closest('.thumb,#tags') && getComputedStyle(e.closest('.thumb,#tags')).position === 'fixed';
    if (!own) e.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' }); await wait(own ? 0 : 40); const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, hit = document.elementFromPoint(x, y), name = `${e.tagName.toLowerCase()} "${(e.textContent || e.ariaLabel || e.id).trim().slice(0, 24)}"${e.closest('#tags') ? ' in tags' : ''}`;
    if (!hit || !(e.contains(hit) || hit.contains(e) && e.matches('[role=slider]'))) out.push(`${name} is covered by ${hit?.tagName} ${hit?.id || hit?.className?.baseVal || hit?.className || ''}`);
    const reach = (dx, dy) => { const h = document.elementFromPoint(x + dx, y + dy); return !h || e.contains(h) || h.contains(e); }; if (touch && (r.height < 43.5 && !(reach(0, 21) && reach(0, -21)) || r.width < 43.5 && !(reach(21, 0) && reach(-21, 0)))) out.push(`${name} is only ${Math.round(r.width)}x${Math.round(r.height)}`);
  }
  scrollTo({ top: 0, behavior: 'instant' }); return out;
};

for (const [width, height] of sizes) for (const lang of langs) {
  const touch = width < 900, c = await browser.newContext({ viewport: { width, height }, hasTouch: touch, isMobile: touch }); await Promise.all(PAGES.map(async (file) => {
    if (file === 'made.html' && lang !== 'en') return; const p = await c.newPage(); p.setDefaultTimeout(6000); const at = `${file} ${width}x${height} ${lang}`, before = bad; try { p.on('pageerror', (e) => ok(false, `${at}: ${e.message}`)); p.on('console', (m) => { if (m.type() === 'error') ok(false, `${at}: ${m.text()} ${m.location().url}`); });
    await p.goto(`${base}${file}?l=${lang}`); await p.waitForTimeout(1500); const press = (l) => (touch ? l.tap() : l.click());
    const wide = () => p.evaluate(() => [document.documentElement.scrollWidth, innerWidth, screen.width]), w = await wide(); ok(w[0] <= width && w[1] <= width, `${at}: page is ${w} wide`);
    if (file !== 'play.html') ok(await p.evaluate(() => [...document.querySelectorAll('a[href="play.html"]')].some((a) => { const r = a.getBoundingClientRect(); return r.width > 40 && r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth && getComputedStyle(a).visibility === 'visible'; })), `${at}: Start is not in sight`);
    const corner = await p.evaluate(() => { const own = document.getElementById('amogh-signature'); own && (own.style.display = 'none'); const e = document.elementFromPoint(100, innerHeight - 24); own && (own.style.display = ''); return e.closest('a,button,h1,h2,img,canvas')?.outerHTML.slice(0, 80); }); if (file !== 'play.html' && !(touch && height > width)) ok(!corner, `${at}: ${corner} is under the credit`);
    for (const x of await p.evaluate(presses, touch)) ok(false, `${at}: ${x}`); ok(true);
    if (touch && height > width && file !== 'play.html') { await press(p.locator('#menu')); await p.waitForTimeout(700); for (const x of await p.evaluate(presses, touch)) if (/ in tags/.test(x)) ok(false, `${at}: open menu, ${x}`); ok(await p.locator('#tags a').first().isVisible(), `${at}: the wheel does not open the tags`); await p.keyboard.press('Escape'); await p.waitForTimeout(300); ok(await p.locator('#tags a').first().isHidden(), `${at}: Escape does not close the tags`); }

    /** Turn a wheel by a quarter, with a mouse or a real finger, and say how far it says it went. */
    const turn = async (sel) => {
      const g = p.locator(sel).first(); await g.evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' })); await p.waitForTimeout(400); const b = await g.locator('circle').first().boundingBox(), cx = b.x + b.width / 2, cy = b.y + b.height / 2, R = b.width * 0.36, y0 = await p.evaluate(() => scrollY), pt = (i) => [cx + R * Math.sin(i * 0.15), cy - R * Math.cos(i * 0.15)], val = async () => +(await g.getAttribute('aria-valuenow')); let v0 = 0;
      if (touch) { const s = await c.newCDPSession(p), send = (type, q) => s.send('Input.dispatchTouchEvent', { type, touchPoints: q ? [{ x: q[0], y: q[1] }] : [] }); await send('touchStart', pt(0)); v0 = await val(); for (let i = 1; i <= 10; i++) { await send('touchMove', pt(i)); await p.waitForTimeout(16); } await send('touchEnd'); }
      else { await p.mouse.move(...pt(0)); await p.mouse.down(); v0 = await val(); for (let i = 1; i <= 10; i++) await p.mouse.move(...pt(i)); await p.mouse.up(); }
      ok(Math.abs(await p.evaluate(() => scrollY) - y0) < 3, `${at}: the page scrolled while turning ${sel}`); const v = await val(); ok(v - v0 > 15 || v === 100, `${at}: ${sel} did not turn (${v0} to ${v})`);
      await g.focus(); await p.keyboard.press('ArrowLeft'); ok(await val() < v, `${at}: arrow keys do not turn ${sel}`);
    };
    if (file === 'index.html') { await press(p.locator('#picks button').nth(2)); await p.waitForTimeout(400); ok(await p.locator('#tell').isVisible(), `${at}: the guess leads nowhere`); for (let i = 0; i < 3; i++) { await press(p.locator('#wins button').nth(i)); await p.waitForTimeout(700); ok(await p.locator('#wins button').nth(i).evaluate((e) => e.classList.contains('on')), `${at}: window ${i + 1} does not wake`); } }
    if (file === 'product.html') {
      for (let i = 0; i < 3; i++) { await press(p.locator('#whys')); await p.waitForTimeout(250); } await p.waitForTimeout(1200); ok(await p.locator('#lines li').count() === 4 && await p.locator('#end').isVisible(), `${at}: the answer never runs out`);
      for (let i = 0; i < 3; i++) { await press(p.locator('#steps button').nth(i)); await p.waitForTimeout(900); const im = await p.locator('#steps img').nth(i).evaluate((e) => [e.naturalWidth, e.currentSrc, e.closest('li').classList.contains('on')]); ok(im[0] > 300 && im[2] && im[1].includes(`/${lang}/`) && im[1].includes('-p.') === (touch && height > width), `${at}: step ${i + 1} shows ${im}`); }
      const m = p.locator('#says button').nth(2); await press(m); await p.waitForTimeout(1500); ok(!(await m.evaluate((e) => e.classList.contains('bad'))), `${at}: she did not speak`);
      await p.locator('#kept').scrollIntoViewIfNeeded(); await p.waitForTimeout(1500); ok(await p.locator('#kept').evaluate((e, l) => e.naturalWidth > 300 && (l === 'en') === e.src.endsWith('.webp'), lang), `${at}: the picture you keep is missing`);
      ok(await p.locator('#shelf a').count() === 6, `${at}: six machines`);
    }
    if (file === 'about.html') { await turn('#idea [role=slider]'); const said = new Set(); for (let i = 0; i < 5; i++) { await press(p.locator('#five button').nth(i)); await p.waitForTimeout(150); said.add(await p.locator('#line').textContent()); } ok(said.size === 5, `${at}: five steps say ${said.size} things`); await p.keyboard.press('ArrowLeft'); }
    if (file === 'made.html') {
      let n = 0; while (await p.locator('#ask').textContent() !== 'Another student' && n++ < 25) { await press(p.locator('#ask')); await p.waitForTimeout(1100); } ok(await p.locator('#count').textContent() === '1', `${at}: she never finds the student (${n})`); await press(p.locator('#ask')); await p.waitForTimeout(300); ok(await p.locator('#count').textContent() === '1,024', `${at}: no new student`);
      const w0 = await p.locator('#bars u').evaluateAll((e) => e.map((x) => x.style.cssText).join()); await press(p.locator('#again')); await p.waitForTimeout(1200); ok(w0 !== await p.locator('#bars u').evaluateAll((e) => e.map((x) => x.style.cssText).join()), `${at}: the bars do not change`);
      const said = []; for (let i = 0; i < 5; i++) { await press(p.locator('#eg button').nth(i)); await p.waitForTimeout(700); said.push(await p.locator('#got').textContent()); } ok(said.join() === 'Faster,Slower,No change,Faster,Slower', `${at}: she read ${said}`); await p.locator('#said').fill('slowly'); await p.keyboard.press('Enter'); await p.waitForTimeout(900); ok(await p.locator('#got').textContent() === 'Slower', `${at}: typing is not read`);
      await turn('#cords [role=slider]'); await turn('#idea [role=slider]'); await press(p.locator('#run .picks button').nth(1)); await press(p.locator('summary')); ok(await p.locator('.src').isVisible(), `${at}: the sources stay folded`);
    }
    const w2 = await wide(); ok(w2[0] <= width && w2[1] <= width, `${at}: after use the page is ${w2} wide`);
    ok(await p.evaluate(() => [...document.images].every((i) => !i.complete || i.naturalWidth > 0 || i.loading === 'lazy')), `${at}: an image is broken`); if (bad === before) console.log('✓', at);
    } catch (e) { ok(false, `${at}: ${e.message.split('\n')[0]}`); } await p.close();
  })); await c.close();
}
await browser.close(); console.log(`${good} fine, ${bad} wrong`); process.exit(bad ? 1 : 0);
