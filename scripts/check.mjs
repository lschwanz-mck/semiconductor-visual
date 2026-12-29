// Checks the content, then opens the hosted build and the offline file in Chrome and exercises every stop.
// Everything is read from site.json and src/content.ts, so new stops are covered without editing this file.
// Usage: npm test   (set CHROME to your browser's path if it is not found)
import { chromium } from 'playwright-core';
import { createServer } from 'node:http';
import { existsSync, readFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { extname, resolve } from 'node:path';
import assert from 'node:assert/strict';
import { STOPS } from '../src/content.ts';
import { CONCEPTS } from '../src/concepts.ts';

const site = JSON.parse(readFileSync('site.json', 'utf8'));
const inTrack = (id) => STOPS.filter((s) => s.track === id);

/* ---------- Content ---------- */

const material = (name, where) => assert.ok(site.materials[name], `${where}: "${name}" is not a material in site.json`);
const topic = (id, where) => assert.ok(!id || CONCEPTS[id], `${where}: no topic "${id}" in src/concepts.ts`);
assert.match(site.slug, /^[a-z0-9-]+$/, 'slug: use lowercase letters, digits and hyphens');
assert.equal(new Set(STOPS.map((s) => s.id)).size, STOPS.length, 'stop ids must be unique');
for (const [name] of site.key) material(name, 'key');
for (const t of site.tracks) {
  const ids = inTrack(t.id).map((s) => s.id);
  assert.ok(ids.length, `track "${t.id}" has no stops`);
  assert.ok(['ruler', 'steps'].includes(t.layout), `track "${t.id}": layout is ruler or steps`);
  if (t.band) assert.ok(ids.includes(t.band.from) && ids.includes(t.band.to), `track "${t.id}": band names an unknown stop`);
  if (t.layout === 'ruler') {
    const sizes = inTrack(t.id).map((s) => s.metres);
    assert.ok(sizes.every((m, i) => m > 0 && (i === 0 || m < sizes[i - 1])), `track "${t.id}": every stop needs metres, largest first`);
  }
}
for (const s of STOPS) {
  assert.ok(site.tracks.some((t) => t.id === s.track), `${s.id}: no track "${s.track}" in site.json`);
  assert.ok(existsSync(`src/models/${s.id}.glb`), `${s.id}: no model. Add it to blender/stops and run npm run models`);
  assert.equal(new Set(s.parts.map((p) => p.id)).size, s.parts.length, `${s.id}: part ids must be unique`);
  if (s.portal) assert.ok(s.parts.some((p) => p.id === s.portal), `${s.id}: portal is not one of its parts`);
  for (const p of s.parts) {
    topic(p.learn, `${s.id}/${p.id}`);
    for (const i of p.stages ?? []) assert.ok(s.stages?.[i], `${s.id}/${p.id}: no stage ${i}`);
  }
  for (const tale of s.stages ?? [s]) {
    for (const l of site.lenses) assert.ok(tale.lenses[l.id], `${s.id}: "${tale.name}" has no ${l.name} note`);
    for (const id of [tale.learn, ...Object.values(tale.lensLearn ?? {})]) topic(id, s.id);
    if (s.stages) for (const [name] of tale.key) material(name, s.id);
  }
}

/* ---------- In the browser ---------- */

const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.glb': 'model/gltf-binary', '.woff2': 'font/woff2' };
// Served from a subfolder, as GitHub Pages does.
const folder = `/${site.slug}/`;
const server = createServer(async (q, r) => {
  const path = q.url.split(/[?#]/)[0].replace(folder, '') || 'index.html';
  try {
    const body = await readFile(resolve('docs', path));
    r.writeHead(200, { 'content-type': types[extname(path)] ?? 'application/octet-stream' }).end(body);
  } catch { r.writeHead(404).end(); }
}).listen(0);
const hosted = `http://localhost:${server.address().port}${folder}`;
const offline = `file://${resolve(`docs/downloads/${site.slug}.html`)}`;

const browser = await chromium.launch({
  ...(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: 'chrome' }),
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
const loaded = (page, n) => page.waitForFunction((n) => document.querySelectorAll('#pins button').length > 0
  && (!n || document.querySelector('#rail [aria-current] .name').textContent === n), n, { timeout: 60000 });
const openTrack = async (page, t) => {
  if ((await page.textContent('#tracks [aria-current]')) !== t.name) await page.click(`#tracks button:text-is("${t.name}")`);
};
const openStop = async (page, s) => {
  await page.locator('#rail > button', { has: page.locator(`.name:text-is("${s.name}")`) }).click();
  await loaded(page, s.name);
};

for (const [label, url] of [['hosted', hosted], ['offline', offline]]) {
  const context = await browser.newContext({ viewport: { width: 1000, height: 640 }, reducedMotion: 'reduce', colorScheme: 'light', offline: label === 'offline' });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('requestfailed', (r) => errors.push(`failed: ${r.url().slice(0, 100)}`));
  await page.goto(url);
  await loaded(page);
  assert.equal(await page.title(), site.title);
  let parts = 0, topics = 0;
  const openTopics = async (where) => {
    for (const d of await page.$$('.learn')) {
      await d.$eval('summary', (x) => x.click());
      assert.ok(await d.evaluate((x) => x.open && x.querySelector('p').textContent.length > 40), `${where}: empty topic`);
      topics++;
    }
  };
  for (const t of site.tracks) {
    await openTrack(page, t);
    for (const s of inTrack(t.id)) {
      await openStop(page, s);
      await page.waitForFunction(() => [...document.querySelectorAll('#pins button')].every((p) => p.style.transform || p.style.visibility));
      assert.equal(await page.textContent('#headline h2'), s.intro.headline);
      for (const [i, stage] of (s.stages ?? []).entries()) {
        await page.locator('.flow .choices button').nth(i).click();
        assert.equal(await page.textContent('.stage'), `${i + 1}. ${stage.name}`, `${s.id}: card should follow the stage`);
        assert.ok(await page.textContent('#readout'), `${s.id}: stages need a readout in sims.ts`);
      }
      for (const l of site.lenses) {
        await page.click(`[role=tab]:text-is("${l.name}")`);
        assert.equal(await page.textContent('.lens > p'), (s.stages?.at(-1) ?? s).lenses[l.id]);
      }
      await openTopics(s.id);
      for (const p of s.parts) {
        await page.click('[aria-label="Next part"]');
        await openTopics(`${s.id}/${p.id}`);
        assert.ok(page.url().endsWith(`/${s.id}/${p.id}`), `${s.id}: paging should reach ${p.id}`);
        // In a process some parts appear only at certain stages. Choosing one moves to a stage where it can be seen.
        await page.waitForFunction((id) => {
          const pin = document.querySelector(`#pins [data-part="${id}"]`);
          return pin.style.transform && pin.style.visibility !== 'hidden';
        }, p.id, { timeout: 30000 }).catch(() => assert.fail(`${s.id}: part "${p.id}" is not visible in the model`));
        parts++;
      }
      const dial = page.locator('#dial');
      if (await dial.count()) {
        for (const end of ['min', 'max']) {
          await dial.fill(await dial.getAttribute(end));
          await page.waitForTimeout(60);
          assert.doesNotMatch(await page.textContent('#readout'), /NaN|Infinity|undefined/, `${s.id}: readout`);
        }
      }
      for (const b of await page.$$('#control > .choices button')) { await b.click(); await page.waitForTimeout(60); }
    }
  }
  for (const t of site.tracks) {
    const list = inTrack(t.id);
    await openTrack(page, t);
    await openStop(page, list[0]);
    if (t.layout === 'steps') {
      // Follow the blue buttons from the first step to the last.
      for (const [i, s] of list.slice(0, -1).entries()) {
        for (let k = 0; k < (s.stages?.length ?? 1); k++) await page.click(s.stages ? '.next' : '.dive');
        await loaded(page, list[i + 1].name);
      }
    } else {
      // Zoom in through each portal.
      for (const [i, s] of list.slice(0, -1).entries()) {
        if (!s.portal) break;
        while (!(await page.locator('.dive').count())) await page.click('[aria-label="Next part"]');
        await page.click('.dive');
        await loaded(page, list[i + 1].name);
      }
    }
  }
  // Overview, dark mode and reset view.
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
  await page.mouse.move(420, 420);
  await page.mouse.down();
  await page.mouse.move(520, 400, { steps: 4 });
  await page.mouse.up();
  await page.waitForSelector('#recenter', { state: 'visible' });
  await page.click('#recenter');
  assert.ok(await page.isHidden('#recenter'));
  assert.deepEqual(errors, []);
  if (label === 'hosted') {
    for (const f of [`${site.slug}.html`, `${site.slug}-3d-models.zip`]) assert.equal((await page.request.head(hosted + 'downloads/' + f)).status(), 200);
  } else assert.equal(await page.locator('#more').count(), 0);
  console.log(`${label}: ${STOPS.length} stops, ${parts} parts, ${topics} topics opened, no errors`);
  await context.close();
}
await browser.close();
server.close();
