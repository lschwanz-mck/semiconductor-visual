import '@fontsource-variable/archivo/wdth.css';
import '../style.css';
import './style.css';
import { LENSES, VIEWS, type Lens, type View } from './content';
import { LOADS, THERAPIES, run, type Scenario } from './scenarios';
import { SIMS, STATE } from './sims';
import { Viewer, byName } from '../viewer';

declare const __OFFLINE__: boolean;

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, props: Record<string, unknown> = {}, ...kids: (Node | string)[]) => {
  const e = Object.assign(document.createElement(tag), props);
  e.append(...kids);
  return e;
};
const pct = (x: number) => `${Math.round(x * 100)}%`;
/** The offline copy is one file, so it points at the page on the web instead. */
const SOURCES = __OFFLINE__ ? 'https://lschwanz-mck.github.io/visualization-projects/sarcomere-sources.html' : './sarcomere-sources.html';

const card = $('card'), rail = $('rail'), pins = $('pins'), control = $('control'), tip = $('tip'), panel = $('panel');

let view: View = VIEWS[0];
let part: string | null = null;
let lens: Lens = 'what';
let step = 0;
let names = false;
let ready = false;
let playing = true;

const scenario: Scenario = { disease: false, on: [], start: 5, load: 1, coverage: 0.8 };

let viewer: Viewer;
try {
  viewer = new Viewer($<HTMLCanvasElement>('view'), SIMS, byName(import.meta.glob('./models/*.glb', { query: '?url', import: 'default', eager: true })));
} catch (error) {
  fail('This guide needs WebGL, which is turned off or unavailable in this browser.');
  throw error;
}

function fail(message: string) {
  $('fail').textContent = message;
  $('fail').hidden = false;
}

/* ---------- Address: #sarcomere/titin ---------- */

function readAddress(): [View, string | null] {
  const [id, p] = location.hash.slice(1).split('/');
  const v = VIEWS.find((x) => x.id === id) ?? VIEWS[0];
  return [v, v.parts.some((x) => x.id === p) ? p : null];
}
const writeAddress = () => history.replaceState(null, '', `#${view.id}${part ? `/${part}` : ''}`);

/* ---------- Navigation ---------- */

async function go(next: View, pick: string | null = null) {
  if (next === view && ready) return choose(pick);
  const move = !ready ? 'cut' : VIEWS.indexOf(next) > VIEWS.indexOf(view) ? 'in' : 'out';
  view = next;
  part = null;
  step = 0;
  ready = false;
  pins.replaceChildren();
  tip.hidden = true;
  $('recenter').hidden = true;
  drawNav();
  drawHeadline();
  drawCard();
  drawControl();
  layout();
  writeAddress();
  $('fail').hidden = true;
  try {
    if (!(await viewer.show(view, move))) return;
  } catch (error) {
    console.error(error);
    fail('This model did not load. Check your connection and choose the view again.');
    return;
  }
  ready = true;
  viewer.model?.sim?.set(step);
  viewer.model?.sim?.play?.(playing);
  drawState();
  drawPins();
  for (const v of VIEWS) if (v !== view) viewer.preload(v.id);
  if (pick) choose(pick);
}

function choose(id: string | null) {
  if (!ready) return;
  part = id;
  tip.hidden = true;
  $('recenter').hidden = true;
  viewer.select(id);
  drawCard();
  writeAddress();
  if (id) $('hint').hidden = true;
}

function stepPart(d: number) {
  const list = view.parts, i = list.findIndex((p) => p.id === part);
  choose(list[(i < 0 ? (d > 0 ? 0 : list.length - 1) : i + d + list.length) % list.length].id);
}

function setStep(i: number) {
  step = (i + view.steps.length) % view.steps.length;
  viewer.model?.sim?.set(step);
  viewer.model?.sim?.play?.(playing);
  drawCard();
  drawControl();
}

/* ---------- Drawing ---------- */

function drawNav() {
  $('tracks').replaceChildren(...VIEWS.map((v) => {
    const b = el('button', { textContent: v.name, onclick: () => void go(v) });
    if (v === view) b.setAttribute('aria-current', 'page');
    return b;
  }));
  const top = Math.log10(Math.max(...VIEWS.map((v) => v.metres)));
  const span = top - Math.log10(Math.min(...VIEWS.map((v) => v.metres)));
  const items = VIEWS.map((v) => {
    const b = el('button', { onclick: () => void go(v) }, el('span', { className: 'name', textContent: v.name }),
      el('span', { className: 'size', textContent: v.size }));
    if (v === view) b.setAttribute('aria-current', 'step');
    b.style.setProperty('--at', String((top - Math.log10(v.metres)) / span));
    return b;
  });
  const ticks = el('div', { className: 'ticks' });
  for (let d = Math.floor(top); d >= top - span; d--) {
    const t = el('i');
    t.style.setProperty('--at', String((top - d) / span));
    ticks.append(t);
  }
  const at = VIEWS.indexOf(view);
  const arrow = (d: number, label: string, sign: string) =>
    el('button', { className: 'hop', ariaLabel: label, textContent: sign, disabled: !VIEWS[at + d], onclick: () => VIEWS[at + d] && void go(VIEWS[at + d]) });
  rail.className = 'ruler';
  rail.replaceChildren(ticks, ...items,
    el('div', { className: 'compact' }, arrow(-1, 'Previous view', '‹'),
      el('span', {}, el('b', { textContent: view.name }), ` ${view.size}`), arrow(1, 'Next view', '›')));
}

function drawHeadline() {
  const box = $('headline');
  box.querySelector('.where')!.textContent = `View ${VIEWS.indexOf(view) + 1} of ${VIEWS.length} · ${view.size} across`;
  box.querySelector('h2')!.textContent = view.intro.headline;
  box.querySelector('.intro')!.textContent = view.intro.text;
}

function drawCard() {
  const p = view.parts.find((x) => x.id === part);
  const body: Node[] = [];
  if (p) {
    body.push(
      el('button', { className: 'back', textContent: `‹ ${view.title}`, onclick: () => choose(null) }),
      el('h1', { textContent: p.name }),
      el('p', { className: 'measure', textContent: p.size }),
      el('p', { className: 'lead', textContent: p[lens] }),
      ...(p.only ? [el('p', { className: 'only', textContent: p.only })] : []));
  } else {
    const s = view.steps[step];
    body.push(
      el('p', { className: 'compare', textContent: `${view.size}. ${view.compare}` }),
      el('h1', { textContent: view.title }),
      el('details', { className: 'learn scale' }, el('summary', { textContent: 'What is to scale here' }),
        el('p', { textContent: view.scale })),
      el('h2', { className: 'stage', textContent: `${step + 1}. ${s.headline}` }),
      el('p', { className: 'lead', textContent: lens === 'what' ? s.text : s[lens] }),
      el('ul', { className: 'colours', ariaLabel: 'Colours in the model' }, ...s.key.map(([hex, label]) => {
        const dot = el('i');
        dot.style.background = hex;
        return el('li', {}, dot, label);
      })));
  }
  const tabs = el('div', { className: 'tabs' });
  tabs.setAttribute('role', 'tablist');
  for (const [id, name] of LENSES) {
    const b = el('button', { textContent: name, onclick: () => { lens = id; drawCard(); card.querySelector<HTMLElement>('[aria-selected=true]')?.focus(); } });
    b.setAttribute('role', 'tab');
    b.setAttribute('aria-selected', String(id === lens));
    tabs.append(b);
  }
  card.replaceChildren(
    el('div', { className: 'body' }, ...body, tabs),
    el('div', { className: 'pager' },
      el('button', { ariaLabel: 'Previous part', textContent: '‹', onclick: () => stepPart(-1) }),
      el('span', { textContent: p ? `Part ${view.parts.indexOf(p) + 1} of ${view.parts.length}` : `${view.parts.length} parts` }),
      el('button', { ariaLabel: 'Next part', textContent: '›', onclick: () => stepPart(1) })));
  drawState();
  for (const pin of pins.children) pin.classList.toggle('on', (pin as HTMLElement).dataset.part === part);
}

function drawControl() {
  const group = el('div', { className: 'choices' });
  group.setAttribute('role', 'group');
  group.setAttribute('aria-label', 'Step');
  view.steps.forEach((s, i) => {
    const b = el('button', { textContent: s.name, title: i === step ? 'Play again' : '', onclick: () => setStep(i) });
    b.dataset.act = s.name;
    b.setAttribute('aria-pressed', String(i === step));
    group.append(b);
  });
  const play = el('button', { className: 'next', id: 'play', textContent: playing ? 'Pause' : 'Play', onclick: togglePlay });
  const next = el('button', { className: 'next', textContent: 'Next ›', onclick: () => setStep(step + 1) });
  control.replaceChildren(
    el('div', { className: 'row' },
      el('span', { className: 'label', textContent: `Step ${step + 1} of ${view.steps.length}: ${view.steps[step].name}` }),
      el('output', { id: 'readout' })),
    el('div', { className: 'flow' }, group, play, next));
  drawState();
}

function togglePlay() {
  playing = !playing;
  viewer.model?.sim?.play?.(playing);
  const button = document.getElementById('play');
  if (button) button.textContent = playing ? 'Pause' : 'Play';
}

function drawState() {
  const sim = ready ? viewer.model?.sim : undefined;
  const out = document.getElementById('readout');
  const line = sim?.readout?.() ?? '';
  if (out && out.textContent !== line) out.textContent = line;
  // The model runs on from step to step by itself; follow it.
  const now = sim?.step?.();
  if (now !== undefined && now !== step) { step = now; drawCard(); drawControl(); }
}

function drawPins() {
  pins.replaceChildren(...view.parts.map((p) => {
    const b = el('button', { onclick: () => choose(part === p.id ? null : p.id) }, el('i'), el('span', { textContent: p.name }));
    b.dataset.part = p.id;
    if (p.only) b.dataset.only = 'yes';
    b.setAttribute('aria-label', p.name);
    return b;
  }));
}

function placePins() {
  if (!ready) return;
  const taken: { x: number; y: number; w: number }[] = [];
  const list = ([...pins.children] as HTMLElement[]).map((pin) => ({ pin, at: viewer.project(pin.dataset.part!) }));
  list.sort((a, b) => (a.at?.y ?? 0) - (b.at?.y ?? 0));
  for (const { pin, at } of list) {
    if (!at) { pin.style.visibility = 'hidden'; continue; }
    let y = at.y;
    if (names) {
      const w = pin.offsetWidth;
      for (const t of taken) if (Math.abs(t.x - at.x) < (t.w + w) / 2 + 60 && y < t.y + 27 && y > t.y - 27) y = t.y + 27;
      taken.push({ x: at.x, y, w });
    }
    pin.style.visibility = '';
    pin.style.transform = `translate(${at.x.toFixed(1)}px, ${y.toFixed(1)}px)`;
  }
}

/* ---------- Scenario panel ---------- */

function recalc() {
  STATE.scenario = scenario;
  STATE.outcome = run(scenario);
  drawOutcome();
}

function chart(curve: { age: number; fn: number }[], walking: number | null) {
  const x = (a: number) => ((a - 2) / 16) * 300;
  const y = (f: number) => 74 - (f / 100) * 68;
  const line = curve.map((p, i) => `${i ? 'L' : 'M'}${x(p.age).toFixed(1)} ${y(p.fn).toFixed(1)}`).join(' ');
  const mark = walking !== null ? `<line class="loss" x1="${x(walking).toFixed(1)}" y1="6" x2="${x(walking).toFixed(1)}" y2="74"/>
      <text class="tiny" x="${Math.min(254, x(walking) + 4).toFixed(1)}" y="16">walking lost ${walking.toFixed(1)} y</text>` : '<text class="tiny" x="196" y="16">walking kept to 18</text>';
  return `<svg viewBox="0 0 304 92" role="img" aria-label="Modelled muscle function from age 2 to 18">
    <line class="axis" x1="0" y1="74" x2="300" y2="74"/>
    <line class="axis thin" x1="0" y1="${y(50)}" x2="300" y2="${y(50)}"/>
    <path class="curve" d="${line}"/>${mark}
    <text class="tiny" x="0" y="88">age 2</text><text class="tiny" x="272" y="88">18</text>
    <text class="tiny" x="0" y="${(y(50) - 3).toFixed(1)}">walking threshold</text>
  </svg>`;
}

function drawOutcome() {
  const o = STATE.outcome;
  const box = $('outcome');
  const rows: [string, string][] = [
    ['Dystrophin', scenario.disease ? `${o.dystrophin < 1 ? '<1' : o.dystrophin.toFixed(0)}% of normal` : '100% of normal'],
    ['Membrane protection', pct(o.protection)],
    ['Calcium inside the fibre', `${o.calcium.toFixed(1)}× healthy`],
    ['Damage rate', scenario.disease ? `${o.tears < 10 ? o.tears.toFixed(1) : Math.round(o.tears)}× healthy` : 'healthy'],
    ['Scar and fat', pct(o.scar)],
    ['Strength at 18', `${Math.round(o.functionNow)}% of healthy`],
  ];
  box.replaceChildren(
    el('div', { className: 'figure', innerHTML: chart(o.curve, o.walking) }),
    el('dl', {}, ...rows.flatMap(([k, val]) => [el('dt', { textContent: k }), el('dd', { textContent: val })])));
}

function drawPanel() {
  const head = el('div', { className: 'row' }, el('span', { className: 'label', textContent: 'Scenario' }),
    el('button', { className: 'shut', ariaLabel: 'Hide the scenario panel', textContent: '×', onclick: () => showPanel(false) }));
  const state = el('div', { className: 'choices' });
  state.setAttribute('role', 'group');
  state.setAttribute('aria-label', 'State');
  (['Healthy', 'Duchenne'] as const).forEach((name, i) => {
    const b = el('button', { textContent: name, onclick: () => { scenario.disease = i === 1; drawPanel(); recalc(); } });
    b.setAttribute('aria-pressed', String(scenario.disease === (i === 1)));
    state.append(b);
  });

  const list = el('div', { className: 'drugs' });
  for (const t of THERAPIES) {
    const on = scenario.on.includes(t.id);
    const row = el('label', { className: `drug ${t.stage}` });
    const box = el('input', { type: 'checkbox', checked: on, disabled: !scenario.disease });
    box.onchange = () => {
      scenario.on = box.checked ? [...scenario.on, t.id] : scenario.on.filter((x) => x !== t.id);
      drawPanel();
      recalc();
    };
    row.append(box, el('span', { className: 'what' }, el('b', { textContent: t.name }),
      el('span', { className: 'badge', textContent: badge(t.stage) })));
    const info = el('button', { className: 'why', textContent: 'How it works', type: 'button' });
    info.onclick = (e) => { e.preventDefault(); openDrug(t.id); };
    row.append(info);
    list.append(row);
  }

  const dials = el('div', { className: 'dials' });
  const slider = (label: string, min: number, max: number, stepSize: number, value: number, text: (x: number) => string, set: (x: number) => void) => {
    const out = el('output', { textContent: text(value) });
    const input = el('input', { type: 'range', min: String(min), max: String(max), step: String(stepSize), disabled: !scenario.disease });
    input.value = String(value);
    input.oninput = () => { set(Number(input.value)); out.textContent = text(Number(input.value)); recalc(); };
    return el('div', { className: 'dial' }, el('div', { className: 'row' }, el('span', { textContent: label }), out), input);
  };
  dials.append(
    slider('Treatment starts at', 2, 14, 0.5, scenario.start, (x) => `${x} years old`, (x) => { scenario.start = x; }),
    slider('Fibres reached', 0.1, 1, 0.05, scenario.coverage, (x) => pct(x), (x) => { scenario.coverage = x; }));
  const loads = el('div', { className: 'choices' });
  loads.setAttribute('role', 'group');
  loads.setAttribute('aria-label', 'Daily load');
  for (const l of LOADS) {
    const b = el('button', { textContent: l.name, title: l.note, onclick: () => { scenario.load = l.value; drawPanel(); recalc(); } });
    b.setAttribute('aria-pressed', String(scenario.load === l.value));
    loads.append(b);
  }

  panel.replaceChildren(head, state, list, dials, el('div', { className: 'row sub' }, el('span', { textContent: 'Daily load' })), loads,
    el('div', { id: 'outcome', className: 'outcome' }),
    el('p', { className: 'caveat' },
      'A teaching model built on published equations and fitted to approximate ages at which walking is lost. It compares mechanisms; it does not predict any individual’s course. ',
      el('a', { href: SOURCES, textContent: 'Sources and limits' })));
  drawOutcome();
}

function badge(stage: string) {
  return { approved: 'approved', decision: 'FDA decision due', trial: 'in trials', stopped: 'stopped', care: 'standard care' }[stage] ?? stage;
}

function openDrug(id: string) {
  const t = THERAPIES.find((x) => x.id === id)!;
  const box = $('drugsheet');
  box.replaceChildren(
    el('button', { className: 'shut', ariaLabel: 'Close', textContent: '×', onclick: () => { box.hidden = true; } }),
    el('h2', { textContent: t.name }),
    el('p', { className: 'measure', textContent: `${t.brand ? `${t.brand} · ` : ''}${t.kind}` }),
    el('p', { className: 'tag', textContent: t.status }),
    el('h3', { textContent: 'How it works' }), el('p', { textContent: t.how }),
    el('h3', { textContent: 'What the evidence shows' }), el('p', { textContent: t.evidence }),
    ...(t.caution ? [el('h3', { textContent: 'Watch out for' }), el('p', { textContent: t.caution })] : []),
    el('button', {
      className: 'dive', textContent: 'Show where it acts',
      onclick: () => {
        box.hidden = true;
        if (!scenario.disease) { scenario.disease = true; drawPanel(); recalc(); }
        void go(VIEWS.find((v) => v.id === (t.act === 'force' ? 'bridge' : 'membrane'))!).then(() => {
          setStep(t.act === 'force' ? 4 : 5);
          choose(t.where);
        });
      },
    }));
  box.hidden = false;
}

function showPanel(on: boolean) {
  panel.hidden = !on;
  $('scenario').setAttribute('aria-pressed', String(on));
  layout();
}

/* ---------- Layout ---------- */

function layout() {
  const w = innerWidth, h = innerHeight;
  const c = card.getBoundingClientRect(), r = rail.getBoundingClientRect();
  const k = control.hidden ? null : control.getBoundingClientRect();
  const p = panel.hidden ? null : panel.getBoundingClientRect();
  const headBottom = document.querySelector('header')!.getBoundingClientRect().bottom;
  const top = $('headline').hidden ? headBottom : $('headline').getBoundingClientRect().bottom;
  viewer.free = w > 980
    ? { left: Math.max(r.right, p ? p.right : 0), right: w - c.left, top, bottom: k ? h - k.top : 40 }
    : { left: 0, right: 0, top: k ? k.bottom : r.bottom, bottom: h - c.top };
  viewer.resize();
}

/* ---------- Wiring ---------- */

viewer.onPick = (p) => { if (ready && (p || part)) choose(p === part ? null : p); };
viewer.onHover = (p, x, y) => {
  const found = p && p !== part ? view.parts.find((q) => q.id === p) : null;
  tip.hidden = !found || names;
  if (found) { tip.textContent = found.name; tip.style.transform = `translate(${x + 14}px, ${y + 16}px)`; }
};
viewer.onFrame = () => { placePins(); drawState(); };

$('names').onclick = () => {
  names = !names;
  $('names').setAttribute('aria-pressed', String(names));
  pins.classList.toggle('named', names);
};
$('apart').onclick = () => {
  const on = $('apart').getAttribute('aria-pressed') !== 'true';
  $('apart').setAttribute('aria-pressed', String(on));
  viewer.takeApart(on);
};
$('scenario').onclick = () => showPanel(panel.hidden !== false);

const saved = (store: () => Storage) => ({
  get: (key: string) => { try { return store().getItem(key); } catch { return null; } },
  set: (key: string, value: string) => { try { store().setItem(key, value); } catch { /* not saved */ } },
});
const always = saved(() => localStorage), visit = saved(() => sessionStorage);

function setAbout(on: boolean) {
  $('headline').hidden = !on;
  $('about').setAttribute('aria-pressed', String(on));
  $('hint').classList.toggle('away', on);
  if (!ready) return;
  layout();
  if (!part) viewer.reset();
}
const toggleAbout = () => { const on = !!$('headline').hidden; setAbout(on); visit.set('overview', on ? 'on' : 'off'); };
$('about').onclick = toggleAbout;
$('unabout').onclick = () => { toggleAbout(); $('about').focus(); };

function setDark(on: boolean) {
  document.documentElement.dataset.theme = on ? 'dark' : 'light';
  document.querySelector('meta[name=theme-color]')!.setAttribute('content', on ? '#161e1c' : '#e6ebe9');
  $('theme').setAttribute('aria-pressed', String(on));
  viewer.setDark(on);
}
const isDark = () => document.documentElement.dataset.theme === 'dark';
const toggleDark = () => { setDark(!isDark()); always.set('theme', isDark() ? 'dark' : 'light'); };
$('theme').onclick = toggleDark;
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => { if (!always.get('theme')) setDark(e.matches); });

viewer.onMoved = () => { $('recenter').hidden = false; };
const recenter = () => { $('recenter').hidden = true; if (part) choose(null); else viewer.reset(); };
$('recenter').onclick = recenter;

const sheet = $('sheet'), more = $('more');
const toggleSheet = (on: boolean) => { sheet.hidden = !on; more.setAttribute('aria-expanded', String(on)); };
if (__OFFLINE__) {
  more.parentElement!.remove();
} else {
  const copy = el('button', { textContent: 'Copy link to this view' });
  copy.onclick = async () => {
    try { await navigator.clipboard.writeText(location.href); copy.textContent = 'Link copied'; }
    catch { copy.textContent = 'Copy the address bar instead'; }
    setTimeout(() => { copy.textContent = 'Copy link to this view'; }, 2200);
  };
  const file = (name: string, note: string, href: string, download = true) => {
    const a = el('a', { href }, el('b', { textContent: name }), el('span', { textContent: note }));
    if (download) a.setAttribute('download', '');
    return a;
  };
  sheet.append(copy,
    file('Offline copy', 'One file. Opens in any browser, no internet.', './downloads/inside-a-sarcomere.html'),
    file('3D models', 'For Blender, PowerPoint or 3D viewers.', './downloads/sarcomere-3d-models.zip'),
    file('Sources and limits', 'Every number, and where it comes from.', SOURCES, false),
    file('Inside a Chip', 'The other guide: semiconductors, board to atom.', './index.html', false));
  more.onclick = () => toggleSheet(!!sheet.hidden);
  document.addEventListener('pointerdown', (e) => { if (!more.parentElement!.contains(e.target as Node)) toggleSheet(false); });
}

addEventListener('keydown', (e) => {
  const t = e.target as HTMLElement;
  if (e.metaKey || e.ctrlKey || e.altKey || t.matches('input')) return;
  const act: Record<string, () => void> = {
    ArrowRight: () => stepPart(1), ArrowLeft: () => stepPart(-1),
    ArrowDown: () => setStep(step + 1), ArrowUp: () => setStep(step - 1),
    ' ': () => { togglePlay(); drawControl(); },
    d: toggleDark, o: toggleAbout, r: recenter, s: () => showPanel(panel.hidden !== false),
    Escape: () => { if (!$('drugsheet').hidden) $('drugsheet').hidden = true; else if (!sheet.hidden) toggleSheet(false); else choose(null); },
  };
  if (act[e.key]) { e.preventDefault(); act[e.key](); }
});
addEventListener('resize', () => { layout(); if (ready && !part) viewer.reset(); });
addEventListener('hashchange', () => { const [v, p] = readAddress(); void go(v, p); });
$('view').addEventListener('pointerdown', () => { $('hint').hidden = true; }, { once: true });

const [first, firstPart] = readAddress();
view = first;
setDark(isDark());
setAbout(visit.get('overview') !== 'off');
drawPanel();
recalc();
void document.fonts.ready.then(() => go(first, firstPart));
