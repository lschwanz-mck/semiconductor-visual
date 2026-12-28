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
  const context = await browser.newContext({ viewport: { width: 1000, height: 640 }, reducedMotion: 'reduce', colorScheme: 'light', offline: label === 'offline' });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('requestfailed', (r) => errors.push(`failed: ${r.url().slice(0, 100)}`));
  await page.goto(url);
  await loaded(page);
  let stops = 0, parts = 0, topics = 0;
  const intros = new Set();
  for (const track of ['Zoom in', 'Make a chip', 'Put it to use']) {
    if ((await page.textContent('#tracks [aria-current]')) !== track) await page.click(`#tracks >> text=${track}`);
    const names = await page.$$eval('#rail > button .name', (x) => x.map((n) => n.textContent));
    assert.equal(names.length, 7);
    for (const name of names) {
      await page.locator('#rail > button', { has: page.locator(`.name:text-is("${name}")`) }).click();
      await loaded(page, name);
      await page.waitForFunction(() => [...document.querySelectorAll('#pins button')].every((p) => p.style.transform || p.style.visibility));
      const pins = await page.$$eval('#pins button', (x) => x.map((p) => ({ part: p.dataset.part, seen: p.style.visibility !== 'hidden' && !!p.style.transform })));
      // In a staged process some parts appear only at certain stages, so look through all of them.
      const stages = await page.$$eval('.flow .choices button', (x) => x.map((b) => b.textContent));
      const seen = new Set(pins.filter((p) => p.seen).map((p) => p.part)), stories = new Set();
      for (const stage of stages) {
        await page.click(`.choices button:text-is("${stage}")`);
        await page.waitForTimeout(150);
        for (const p of await page.$$eval('#pins button', (x) => x.filter((b) => b.style.visibility !== 'hidden').map((b) => b.dataset.part))) seen.add(p);
        for (const tab of ['Chemistry', 'Energy', 'Engineering']) {
          await page.click(`[role=tab]:text-is("${tab}")`);
          stories.add(await page.textContent('.lens > p'));
        }
        assert.ok((await page.textContent('.stage')).endsWith(stage), `${name}: card should follow stage ${stage}`);
        assert.ok(await page.textContent('#readout'));
      }
      assert.equal(stories.size, stages.length * 3, `${name}: every stage has its own notes`);
      for (const p of pins) assert.ok(seen.has(p.part), `${name}: marker "${p.part}" is missing from the model`);
      intros.add(await page.textContent('#headline h2'));
      const openTopics = async () => {
        for (const d of await page.$$('.learn')) {
          await d.$eval('summary', (x) => x.click());
          assert.ok(await d.evaluate((x) => x.open && x.querySelector('p').textContent.length > 40), `${name}: empty topic`);
          topics++;
        }
      };
      for (const tab of ['Chemistry', 'Energy', 'Engineering']) await page.click(`[role=tab]:text-is("${tab}")`);
      await openTopics();
      for (const p of pins) {
        await page.click('[aria-label="Next part"]');
        await openTopics();
        assert.ok(page.url().endsWith(`/${p.part}`), `${name}: paging should reach ${p.part}`);
        // Choosing a part moves to a stage where it can be seen.
        if (stages.length) await page.waitForFunction((id) => document.querySelector(`#pins [data-part="${id}"]`).style.visibility !== 'hidden', p.part);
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
      for (const b of await page.$$('#control > .choices button')) { await b.click(); await page.waitForTimeout(60); assert.ok(await page.textContent('#readout')); }
      stops++; parts += pins.length;
    }
  }
  // Follow the blue button from bare resist to finished wires.
  await page.click('#tracks >> text=Make a chip');
  await loaded(page, 'Grow');
  await page.locator('#rail > button', { hasText: 'Print' }).click();
  await loaded(page, 'Print');
  for (const [next, clicks] of [['Etch', 3], ['Dope', 3], ['Wire', 4], ['Cut and pack', 4]]) {
    for (let i = 0; i < clicks; i++) await page.click('.next');
    await loaded(page, next);
  }
  // Dive all the way from board to atom using only the "Zoom in to" buttons.
  await page.click('#tracks >> text=Zoom in');
  await loaded(page, 'Board');
  for (const next of ['Package', 'Chip', 'Wiring', 'Transistor', 'Crystal', 'Atom']) {
    while (!(await page.locator('.dive').count())) await page.click('[aria-label="Next part"]');
    await page.click('.dive');
    await loaded(page, next);
  }
  await page.keyboard.press('ArrowUp');
  await loaded(page, 'Crystal');
  // Level introductions, dark mode and reset view.
  assert.equal(intros.size, 21, 'each level has its own introduction');
  const theme = () => page.evaluate(() => document.documentElement.dataset.theme);
  assert.equal(await theme(), 'light');
  await page.click('#unabout');
  await page.click('#theme');
  await page.reload();
  await loaded(page);
  assert.equal(await theme(), 'dark', 'dark mode is remembered');
  assert.ok(await page.isHidden('#headline'), 'hidden overview stays hidden during a visit');
  const fresh = await context.newPage();
  await fresh.goto(url);
  await loaded(fresh);
  assert.ok(await fresh.isVisible('#headline'), 'a new visit starts with the overview on');
  await fresh.close();
  await page.keyboard.press('o');
  assert.ok(await page.isVisible('#headline'));
  assert.ok(await page.isHidden('#recenter'));
  await page.mouse.move(420, 420);
  await page.mouse.down();
  await page.mouse.move(520, 400, { steps: 4 });
  await page.mouse.up();
  await page.waitForSelector('#recenter', { state: 'visible' });
  await page.click('#recenter');
  assert.ok(await page.isHidden('#recenter'));
  assert.deepEqual(errors, []);
  if (label === 'hosted') {
    for (const f of ['inside-a-chip.html', 'semiconductor-3d-models.zip']) assert.equal((await page.request.head(hosted + 'downloads/' + f)).status(), 200);
  } else assert.equal(await page.locator('#more').count(), 0);
  console.log(`${label}: ${stops} stops, ${parts} parts, ${topics} topics opened, no errors`);
  await context.close();
}
await browser.close();
server.close();
