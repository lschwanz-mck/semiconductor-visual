// Opens the hosted build and the offline file in Chrome and exercises every stop.
// Usage: npm test   (set CHROME to your browser's path if needed)
import { chromium } from 'playwright-core';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve } from 'node:path';
import assert from 'node:assert/strict';

const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.glb': 'model/gltf-binary', '.woff2': 'font/woff2' };
// Served from a subfolder, as GitHub Pages does.
const server = createServer(async (q, r) => {
  const path = q.url.split(/[?#]/)[0].replace(/^\/semiconductor-visual\//, '') || 'index.html';
  try {
    const body = await readFile(resolve('docs', path));
    r.writeHead(200, { 'content-type': types[extname(path)] ?? 'application/octet-stream' }).end(body);
  } catch { r.writeHead(404).end(); }
}).listen(0);
const hosted = `http://localhost:${server.address().port}/semiconductor-visual/`;
const offline = `file://${resolve('docs/downloads/inside-a-chip.html')}`;

const browser = await chromium.launch({
  executablePath: process.env.CHROME ?? '/usr/bin/google-chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
const loaded = (page, n) => page.waitForFunction((n) => document.querySelectorAll('#pins button').length > 0
  && (!n || document.querySelector('#rail [aria-current] .name').textContent === n), n, { timeout: 60000 });

for (const [label, url] of [['hosted', hosted], ['offline', offline]]) {
  const context = await browser.newContext({ viewport: { width: 1000, height: 640 }, reducedMotion: 'reduce', offline: label === 'offline' });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('requestfailed', (r) => errors.push(`failed: ${r.url().slice(0, 100)}`));
  await page.goto(url);
  await loaded(page);
  let stops = 0, parts = 0;
  for (const track of ['Zoom in', 'Make a chip', 'Put it to use']) {
    if ((await page.textContent('#tracks [aria-current]')) !== track) await page.click(`#tracks >> text=${track}`);
    const names = await page.$$eval('#rail > button .name', (x) => x.map((n) => n.textContent));
    assert.equal(names.length, 7);
    for (const name of names) {
      await page.locator('#rail > button', { has: page.locator(`.name:text-is("${name}")`) }).click();
      await loaded(page, name);
      await page.waitForFunction(() => [...document.querySelectorAll('#pins button')].every((p) => p.style.transform || p.style.visibility));
      const pins = await page.$$eval('#pins button', (x) => x.map((p) => ({ part: p.dataset.part, seen: p.style.visibility !== 'hidden' && !!p.style.transform })));
      for (const p of pins) assert.ok(p.seen, `${name}: marker "${p.part}" is missing from the model`);
      for (const p of pins) {
        await page.click('[aria-label="Next part"]');
        assert.ok(page.url().endsWith(`/${p.part}`), `${name}: paging should reach ${p.part}`);
      }
      const dial = page.locator('#dial');
      if (await dial.count()) {
        for (const end of ['min', 'max']) {
          await dial.fill(await dial.getAttribute(end));
          await page.waitForTimeout(60);
          const text = await page.textContent('#readout');
          assert.ok(text && !/NaN|Infinity/.test(text), `${name}: readout "${text}"`);
        }
      }
      for (const b of await page.$$('.choices button')) { await b.click(); await page.waitForTimeout(60); assert.ok(await page.textContent('#readout')); }
      stops++; parts += pins.length;
    }
  }
  // Dive all the way from board to atom using only the "Zoom in to" buttons.
  await page.click('#tracks >> text=Zoom in');
  await loaded(page, 'Board');
  for (const next of ['Package', 'Die', 'Wiring', 'Transistor', 'Crystal', 'Atom']) {
    while (!(await page.locator('.dive').count())) await page.click('[aria-label="Next part"]');
    await page.click('.dive');
    await loaded(page, next);
  }
  await page.keyboard.press('ArrowUp');
  await loaded(page, 'Crystal');
  assert.deepEqual(errors, []);
  if (label === 'hosted') {
    for (const f of ['inside-a-chip.html', 'semiconductor-3d-models.zip']) assert.equal((await page.request.head(hosted + 'downloads/' + f)).status(), 200);
  } else assert.equal(await page.locator('#more').count(), 0);
  console.log(`${label}: ${stops} stops, ${parts} parts, no errors`);
  await context.close();
}
await browser.close();
server.close();
