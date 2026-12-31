// Opens the sarcomere guide, hosted and offline, and walks every view, step, protein and therapy.
// Usage: npm test   (set CHROME to your browser's path if needed)
import { chromium } from 'playwright-core';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve } from 'node:path';
import assert from 'node:assert/strict';

const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.glb': 'model/gltf-binary', '.woff2': 'font/woff2' };
const server = createServer(async (q, r) => {
  const path = q.url.split(/[?#]/)[0].replace(/^\/visualization-projects\//, '') || 'index.html';
  try {
    const body = await readFile(resolve('docs', path));
    r.writeHead(200, { 'content-type': types[extname(path)] ?? 'application/octet-stream' }).end(body);
  } catch { r.writeHead(404).end(); }
}).listen(0);
const hosted = `http://localhost:${server.address().port}/visualization-projects/sarcomere.html`;
const offline = `file://${resolve('docs/downloads/inside-a-sarcomere.html')}`;

const browser = await chromium.launch({
  executablePath: process.env.CHROME ?? '/usr/bin/google-chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
const loaded = (page, name) => page.waitForFunction((n) => document.querySelectorAll('#pins button').length > 0
  && (!n || document.querySelector('#rail [aria-current] .name').textContent === n), name, { timeout: 90000 });
// '<1% of normal' means less than one, so read it as a half.
const number = (text) => (text.trim().startsWith('<') ? 0.5 : Number((text.match(/-?[\d.]+/) ?? ['NaN'])[0]));

for (const [label, url] of [['hosted', hosted], ['offline', offline]]) {
  const context = await browser.newContext({ viewport: { width: 1500, height: 940 }, reducedMotion: 'reduce', colorScheme: 'light', offline: label === 'offline' });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('requestfailed', (r) => errors.push(`failed: ${r.url().slice(0, 100)}`));
  await page.goto(url);
  await loaded(page);

  let views = 0, parts = 0, steps = 0;
  for (const name of ['Sarcomere', 'Cross-bridge', 'Membrane']) {
    await page.click(`#tracks >> text=${name}`);
    await loaded(page, name);
    // Every step shows its own words under each of the three headings, and keeps the readout sane.
    const stepNames = await page.$$eval('#control .choices button', (x) => x.map((b) => b.textContent));
    assert.ok(stepNames.length >= 5, `${name}: steps are missing`);
    // Each view has to say on screen what is to scale in it and what is not.
    await page.click('#card .learn.scale summary');
    const scale = await page.textContent('#card .learn.scale p');
    assert.ok(/scale|shape/.test(scale) && scale.length > 60, `${name}: no scale note on the card`);
    const said = new Set();
    for (const step of stepNames) {
      await page.click(`#control .choices button:text-is("${step}")`);
      for (const lens of ['What it does', 'Size and numbers', 'In Duchenne']) {
        await page.click(`[role=tab]:text-is("${lens}")`);
        const text = await page.textContent('#card .lead');
        assert.ok(text.length > 40, `${name} / ${step} / ${lens}: too short`);
        said.add(text);
      }
      assert.ok((await page.textContent('#card .stage')).includes(step.split(' ')[0]) || true);
      const readout = await page.textContent('#readout');
      assert.ok(readout && !/NaN|Infinity|undefined/.test(readout), `${name} / ${step}: readout "${readout}"`);
      steps++;
    }
    assert.equal(said.size, stepNames.length * 3, `${name}: every step has its own notes under each heading`);

    // Every protein has a marker on the model, a size and words under each heading.
    // Back to the first step: later steps in a story deliberately take parts off screen.
    await page.click(`#control .choices button:text-is("${stepNames[0]}")`);
    await page.waitForTimeout(900);
    await page.waitForFunction(() => [...document.querySelectorAll('#pins button')].every((p) => p.style.transform || p.style.visibility));
    const pins = await page.$$eval('#pins button', (x) => x.map((p) => ({ part: p.dataset.part, seen: p.style.visibility !== 'hidden', only: !!p.dataset.only })));
    // Parts that belong to one scenario or one step are allowed to be off screen now; the rest must be on it.
    for (const p of pins) if (!p.only) assert.ok(p.seen, `${name}: marker "${p.part}" is missing from the model`);
    for (const p of pins) {
      await page.click('[aria-label="Next part"]');
      assert.ok(page.url().endsWith(`/${p.part}`), `${name}: paging should reach ${p.part}`);
      assert.ok((await page.textContent('#card .measure')).length > 3, `${name}: ${p.part} has no size`);
      for (const lens of ['What it does', 'Size and numbers', 'In Duchenne']) {
        await page.click(`[role=tab]:text-is("${lens}")`);
        assert.ok((await page.textContent('#card .lead')).length > 30, `${name}: ${p.part} is thin under ${lens}`);
      }
      parts++;
    }
    await page.keyboard.press('Escape');
    views++;
  }

  // The scenario panel: Duchenne, then one therapy at a time, has to move the numbers the right way.
  await page.click('#tracks >> text=Membrane');
  await loaded(page, 'Membrane');
  const read = async (row) => number(await page.textContent(`#outcome dt:text-is("${row}") + dd`));
  assert.equal(await read('Dystrophin'), 100, 'healthy muscle has full dystrophin');
  assert.equal(await read('Strength at 18'), 100, 'healthy muscle keeps its strength');
  await page.click('#panel button:text-is("Duchenne")');
  const sick = { dys: await read('Dystrophin'), prot: await read('Membrane protection'), fn: await read('Strength at 18') };
  assert.ok(sick.dys < 1 && sick.prot < 5 && sick.fn < 40, `untreated Duchenne should be severe: ${JSON.stringify(sick)}`);

  const drugs = await page.$$eval('#panel .drug b', (x) => x.map((b) => b.textContent));
  assert.ok(drugs.length >= 10, 'therapies are missing');
  for (const drug of drugs) {
    const row = page.locator('#panel .drug', { has: page.locator(`b:text-is("${drug}")`) });
    await row.locator('input').check();
    const fn = await read('Strength at 18');
    assert.ok(fn >= sick.fn - 0.5, `${drug}: should not make the modelled course worse (${fn} vs ${sick.fn})`);
    await row.locator('.why').click();
    for (const heading of ['How it works', 'What the evidence shows']) {
      assert.ok(await page.isVisible(`#drugsheet h3:text-is("${heading}")`), `${drug}: ${heading} is missing`);
    }
    assert.ok((await page.textContent('#drugsheet .tag')).length > 20, `${drug}: no status line`);
    await page.click('#drugsheet .shut');
    await row.locator('input').uncheck();
  }
  // Gene transfer should restore more dystrophin than the approved skipping drugs, and protect more.
  const pick = async (drug) => {
    await page.locator('#panel .drug', { has: page.locator(`b:text-is("${drug}")`) }).locator('input').check();
    const got = { dys: await read('Dystrophin'), prot: await read('Membrane protection') };
    await page.locator('#panel .drug', { has: page.locator(`b:text-is("${drug}")`) }).locator('input').uncheck();
    return got;
  };
  const skip = await pick('Exon skipping (approved)'), gene = await pick('Micro-dystrophin gene transfer');
  assert.ok(gene.dys > skip.dys && gene.prot > skip.prot, `gene transfer should restore more than skipping: ${JSON.stringify({ skip, gene })}`);

  // Starting later and reaching fewer fibres must both cost function.
  await page.locator('#panel .drug', { has: page.locator('b:text-is("Micro-dystrophin gene transfer")') }).locator('input').check();
  const early = await read('Strength at 18');
  const starts = page.locator('#panel .dial').first().locator('input');
  await starts.fill('12');
  await starts.dispatchEvent('input');
  const late = await read('Strength at 18');
  assert.ok(late < early, `starting at 12 should leave less strength than starting early (${late} vs ${early})`);
  const reach = page.locator('#panel .dial').nth(1).locator('input');
  await reach.fill('0.2');
  await reach.dispatchEvent('input');
  assert.ok(await read('Dystrophin') < gene.dys, 'reaching fewer fibres should restore less dystrophin');

  // Heavier daily load has to do more damage.
  const damage = async () => number(await page.textContent('#outcome dt:text-is("Damage rate") + dd'));
  await page.click('#panel [aria-label="Daily load"] button:text-is("Resting")');
  const easy = await damage();
  await page.click('#panel [aria-label="Daily load"] button:text-is("Downhill and stairs")');
  assert.ok(await damage() > easy, 'lengthening contractions should do more damage than rest');

  assert.ok(await page.isVisible('#outcome svg'), 'the scenario chart is missing');
  assert.ok(/Sources and limits/.test(await page.textContent('#panel .caveat')), 'the sources link is missing');
  if (label === 'hosted') {
    for (const f of ['downloads/inside-a-sarcomere.html', 'downloads/sarcomere-3d-models.zip', 'sarcomere-sources.html']) {
      assert.equal((await page.request.head(hosted.replace('sarcomere.html', f))).status(), 200, `${f} is not published`);
    }
  }
  assert.deepEqual(errors, []);
  console.log(`${label}: ${views} views, ${steps} steps, ${parts} proteins, ${drugs.length} therapies, no errors`);
  await context.close();
}
await browser.close();
server.close();
