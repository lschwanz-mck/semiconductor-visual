import '@fontsource-variable/archivo/wdth.css';
import './style.css';
import { STOPS, story, type Stop } from './content';
import { CONCEPTS, type Concept, type ConceptId } from './concepts';
import { SITE, hex, type Track } from './site';
import { Viewer } from './viewer';

declare const __OFFLINE__: boolean;

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, props: Record<string, unknown> = {}, ...kids: (Node | string)[]) => {
  const e = Object.assign(document.createElement(tag), props);
  e.append(...kids);
  return e;
};

const card = $('card'), rail = $('rail'), pins = $('pins'), control = $('control'), tip = $('tip');
const TRACKS = SITE.tracks;
const inTrack = (id: string) => STOPS.filter((s) => s.track === id);
const trackOf = (s: Stop): Track => TRACKS.find((t) => t.id === s.track)!;
const capital = (s: string) => s[0].toUpperCase() + s.slice(1);

for (const s of STOPS) if (s.stages) s.control = { label: 'Stage', value: 0 };

let stop: Stop = STOPS[0];
let part: string | null = null;
let lens = SITE.lenses[0].id;
let names = false;
let ready = false;
let viewer: Viewer;

try {
  viewer = new Viewer($<HTMLCanvasElement>('view'));
} catch (error) {
  fail('This guide needs WebGL, which is turned off or unavailable in this browser.');
  throw error;
}

function fail(message: string) {
  $('fail').textContent = message;
  $('fail').hidden = false;
}

/* ---------- Address: #track/stop/part ---------- */

function readAddress(): [Stop, string | null] {
  const [, id, p] = location.hash.slice(1).split('/');
  const s = STOPS.find((x) => x.id === id) ?? STOPS[0];
  return [s, s.parts.some((x) => x.id === p) ? p : null];
}
const writeAddress = () => history.replaceState(null, '', `#${stop.track}/${stop.id}${part ? `/${part}` : ''}`);

/* ---------- Navigation ---------- */

async function go(next: Stop, pick: string | null = null) {
  if (next === stop && ready) return choose(pick);
  const a = STOPS.indexOf(stop), b = STOPS.indexOf(next);
  const move = !ready || stop.track !== next.track || trackOf(next).layout !== 'ruler' ? 'cut' : b > a ? 'in' : 'out';
  stop = next;
  part = null;
  // A process always starts from its beginning, so it follows on from the step before.
  if (stop.stages) stop.control!.value = 0;
  opened.clear();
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
    if (!(await viewer.show(stop, move))) return;
  } catch (error) {
    console.error(error);
    fail('This model did not load. Check your connection and choose the stop again.');
    return;
  }
  ready = true;
  $('apart').setAttribute('aria-pressed', String(viewer.model!.scene.open));
  if (stop.control) viewer.model?.sim?.set(stop.control.value);
  drawCard();
  drawPins();
  viewer.preload(STOPS[b + 1]?.id);
  viewer.preload(STOPS[b - 1]?.id);
  if (pick) choose(pick);
}

function choose(id: string | null) {
  if (!ready) return;
  if (id !== part) opened.clear();
  part = id;
  const seen = stop.parts.find((p) => p.id === id)?.stages;
  if (seen && !seen.includes(stop.control!.value)) setStage(seen[0]);
  tip.hidden = true;
  $('recenter').hidden = true;
  viewer.select(id);
  drawCard();
  writeAddress();
  if (id) $('hint').hidden = true;
}

function stepPart(d: number) {
  const list = stop.parts, i = list.findIndex((p) => p.id === part);
  choose(list[(i < 0 ? (d > 0 ? 0 : list.length - 1) : i + d + list.length) % list.length].id);
}

function stepStop(d: number) {
  const list = inTrack(stop.track), next = list[list.indexOf(stop) + d];
  if (next) void go(next);
}

function setStage(i: number) {
  stop.control!.value = i;
  viewer.model?.sim?.set(i);
  opened.clear();
  if (part && stop.parts.find((p) => p.id === part)?.stages?.includes(i) === false) return choose(null), drawControl();
  drawCard();
  drawControl();
}

/* ---------- Drawing ---------- */

function drawNav() {
  $('tracks').replaceChildren(...TRACKS.map((t) => {
    const b = el('button', { textContent: t.name, onclick: () => { if (stop.track !== t.id) void go(inTrack(t.id)[0]); } });
    if (t.id === stop.track) b.setAttribute('aria-current', 'page');
    return b;
  }));

  const list = inTrack(stop.track), at = list.indexOf(stop), track = trackOf(stop), last = Math.max(1, list.length - 1);
  rail.className = track.layout;
  const top = Math.log10(list[0].metres ?? 1), span = top - Math.log10(list[list.length - 1].metres ?? 0.1) || 1;
  const items = list.map((s, i) => {
    const b = el('button', { onclick: () => void go(s) }, el('span', { className: 'name', textContent: s.name }));
    b.append(el('span', { className: 'size', textContent: s.size ?? String(i + 1) }));
    if (s === stop) b.setAttribute('aria-current', 'step');
    // The ruler is a true log scale, so big jumps in size are visible.
    b.style.setProperty('--at', String(s.metres ? (top - Math.log10(s.metres)) / span : i / last));
    return b;
  });
  const ticks = el('div', { className: 'ticks' });
  if (track.layout === 'ruler') {
    for (let d = Math.floor(top); d >= top - span; d--) {
      const t = el('i');
      t.style.setProperty('--at', String((top - d) / span));
      ticks.append(t);
    }
  }
  if (track.band) {
    const { from, to, label } = track.band;
    const band = el('div', { className: 'closeup', textContent: label });
    band.style.setProperty('--from', String(list.findIndex((s) => s.id === from) / last));
    band.style.setProperty('--to', String(list.findIndex((s) => s.id === to) / last));
    ticks.append(band);
  }
  const arrow = (d: number, label: string, sign: string) => el('button', { className: 'hop', ariaLabel: label, textContent: sign, disabled: !list[at + d], onclick: () => stepStop(d) });
  rail.replaceChildren(ticks, ...items,
    el('div', { className: 'compact' }, arrow(-1, 'Previous stop', '‹'),
      el('span', {}, el('b', { textContent: stop.name }), ` ${stop.size ?? `${track.unit} ${at + 1}`}`), arrow(1, 'Next stop', '›')));
}

function drawHeadline() {
  const t = trackOf(stop), list = inTrack(stop.track);
  const box = $('headline');
  box.querySelector('.where')!.textContent = `${t.headline}: ${t.unit} ${list.indexOf(stop) + 1} of ${list.length}`;
  box.querySelector('h2')!.textContent = stop.intro.headline;
  box.querySelector('.intro')!.textContent = stop.intro.text;
}

/** Topics the reader has open. They stay open while the same card is redrawn. */
const opened = new Set<ConceptId>();

function learnMore(id: ConceptId) {
  const c: Concept = CONCEPTS[id];
  const box = el('details', { className: 'learn', open: opened.has(id) }, el('summary', { textContent: `Learn more: ${c.topic}` }));
  if (c.figure) box.append(el('div', { className: 'figure', innerHTML: c.figure }));
  box.append(...c.text.map((t) => el('p', { textContent: t })));
  box.addEventListener('toggle', () => {
    if (box.open) { opened.add(id); box.scrollIntoView({ block: 'nearest' }); } else opened.delete(id);
  });
  return box;
}

function drawCard() {
  const p = stop.parts.find((x) => x.id === part);
  const i = p ? stop.parts.indexOf(p) : -1;
  const list = inTrack(stop.track), next = list[list.indexOf(stop) + 1];
  const body: Node[] = [], tale = story(stop);
  if (p) {
    body.push(
      el('button', { className: 'back', textContent: `‹ ${stop.title}`, onclick: () => choose(null) }),
      el('h1', { textContent: p.name }), el('p', { className: 'lead', textContent: p.text }));
    if (p.learn) body.push(learnMore(p.learn));
    if (p.id === stop.portal && next) {
      body.push(el('button', { className: 'dive', textContent: `Zoom in to the ${next.name.toLowerCase()}`, onclick: () => void go(next) }));
    }
  } else {
    body.push(
      el('p', { className: stop.stages ? 'compare spare' : 'compare', textContent: stop.size ? `${stop.size}. ${stop.compare}` : stop.compare }),
      el('h1', { textContent: stop.title }),
      // On a phone there is no room above the model, so the introduction sits here instead.
      ...(stop.stages && stop.control!.value > 0 ? [] : [el('p', { className: 'lead brief', textContent: stop.intro.text })]));
    if (stop.stages) {
      const at = stop.control!.value, stage = stop.stages[at];
      body.push(el('h2', { className: 'stage', textContent: `${at + 1}. ${stage.name}` }), el('p', { className: 'lead', textContent: stage.text }),
        el('ul', { className: 'colours', ariaLabel: 'Colours in the model' }, ...stage.key.map(([material, label]) => {
          const dot = el('i');
          dot.style.background = hex(material);
          return el('li', {}, dot, label);
        })));
    } else body.push(el('p', { className: 'lead', textContent: tale.text }));
    if (tale.learn) body.push(learnMore(tale.learn));
    const tabs = el('div', { className: 'tabs' });
    tabs.setAttribute('role', 'tablist');
    for (const { id, name } of SITE.lenses) {
      const b = el('button', { textContent: name, onclick: () => { lens = id; drawCard(); card.querySelector<HTMLElement>('[aria-selected=true]')?.focus(); } });
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-selected', String(id === lens));
      tabs.append(b);
    }
    const panel = el('div', { className: 'lens' }, el('p', { textContent: tale.lenses[lens] }));
    panel.setAttribute('role', 'tabpanel');
    if (SITE.lenses.find((l) => l.id === lens)?.diagram && viewer.model?.stop === stop && viewer.model.sim?.diagram) panel.prepend(el('div', { id: 'diagram', className: 'figure' }));
    const more = tale.lensLearn?.[lens];
    if (more && more !== tale.learn) panel.append(learnMore(more));
    body.push(tabs, panel);
    if (trackOf(stop).layout === 'steps' && !stop.stages && next) body.push(el('button', { className: 'dive', textContent: `${capital(trackOf(stop).unit)} ${list.indexOf(next) + 1}: ${next.name} ›`, onclick: () => void go(next) }));
  }
  card.replaceChildren(
    el('div', { className: 'body' }, ...body),
    el('div', { className: 'pager' },
      el('button', { ariaLabel: 'Previous part', textContent: '‹', onclick: () => stepPart(-1) }),
      el('span', { textContent: p ? `Part ${i + 1} of ${stop.parts.length}` : `${stop.parts.length} parts` }),
      el('button', { ariaLabel: 'Next part', textContent: '›', onclick: () => stepPart(1) })));
  drawState();
  for (const pin of pins.children) pin.classList.toggle('on', (pin as HTMLElement).dataset.part === part);
}

function drawControl() {
  const c = stop.control;
  control.hidden = !c;
  $('key').hidden = !!stop.stages;
  if (!c) return control.replaceChildren();
  if (stop.stages) return drawStages(stop.stages.map((x) => x.name), c.value);
  const set = (x: number) => { c.value = x; viewer.model?.sim?.set(x); drawState(); };
  const out = el('output', { id: 'readout' });
  if (c.range) {
    const [min, max, step] = c.range;
    const input = el('input', { type: 'range', id: 'dial', min: String(min), max: String(max), step: String(step) });
    input.value = String(c.value);
    input.oninput = () => set(Number(input.value));
    control.replaceChildren(el('div', { className: 'row' }, el('label', { htmlFor: 'dial', textContent: c.label }), out), input,
      el('div', { className: 'row ends' }, el('span', { textContent: c.ends?.[0] }), el('span', { textContent: c.ends?.[1] })));
  } else {
    const group = el('div', { className: 'choices' });
    group.setAttribute('role', 'group');
    group.setAttribute('aria-label', c.label);
    c.options?.forEach((o, i) => {
      const b = el('button', { textContent: o, onclick: () => { set(i); [...group.children].forEach((k, j) => k.setAttribute('aria-pressed', String(i === j))); } });
      b.setAttribute('aria-pressed', String(i === c.value));
      group.append(b);
    });
    control.replaceChildren(el('div', { className: 'row' }, el('span', { className: 'label', textContent: c.label }), out), group);
  }
}

/** Numbered stages, with one button that leads through them and on to the next step. */
function drawStages(list: string[], at: number) {
  const focus = control.contains(document.activeElement) ? (document.activeElement as HTMLElement).dataset.act : null;
  const group = el('div', { className: 'choices' });
  group.setAttribute('role', 'group');
  group.setAttribute('aria-label', 'Stage');
  list.forEach((name, i) => {
    const b = el('button', { textContent: name, title: i === at ? 'Play again' : '', onclick: () => setStage(i) });
    b.dataset.act = name;
    b.setAttribute('aria-pressed', String(i === at));
    group.append(b);
  });
  const track = inTrack(stop.track), after = track[track.indexOf(stop) + 1], last = at === list.length - 1;
  const beyond = TRACKS[TRACKS.indexOf(trackOf(stop)) + 1];
  const [label, onward] = after ? [`${capital(trackOf(stop).unit)} ${track.indexOf(after) + 1}: ${after.name} ›`, after]
    : beyond ? [`${beyond.name} ›`, inTrack(beyond.id)[0]] : ['Start again ›', STOPS[0]];
  const next = el('button', { className: 'next', textContent: last ? label : 'Next ›', onclick: () => (last && onward !== stop ? void go(onward) : setStage(last ? 0 : at + 1)) });
  next.dataset.act = 'next';
  control.replaceChildren(
    el('div', { className: 'row' }, el('span', { className: 'label', textContent: `Stage ${at + 1} of ${list.length}` }), el('output', { id: 'readout' })),
    el('div', { className: 'flow' }, group, next));
  if (focus) control.querySelector<HTMLElement>(`[data-act="${focus}"]`)?.focus();
  drawState();
}

/** Refresh the text and diagram that follow the simulation. */
function drawState() {
  const sim = ready ? viewer.model?.sim : undefined;
  const out = document.getElementById('readout'), dia = document.getElementById('diagram');
  const line = sim?.readout?.() ?? '';
  if (out && out.textContent !== line) out.textContent = line;
  if (dia) {
    const s = sim?.diagram?.() ?? '';
    if (dia.dataset.s !== s) { dia.innerHTML = s; dia.dataset.s = s; }
  }
}

function drawPins() {
  pins.replaceChildren(...stop.parts.map((p) => {
    const b = el('button', { onclick: () => choose(part === p.id ? null : p.id) }, el('i'), el('span', { textContent: p.name }));
    b.dataset.part = p.id;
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
      // Nudge names down until they stop overlapping.
      const w = pin.offsetWidth;
      for (const t of taken) if (Math.abs(t.x - at.x) < (t.w + w) / 2 + 60 && y < t.y + 27 && y > t.y - 27) y = t.y + 27;
      taken.push({ x: at.x, y, w });
    }
    pin.style.visibility = '';
    pin.style.transform = `translate(${at.x.toFixed(1)}px, ${y.toFixed(1)}px)`;
  }
}

/* ---------- Layout ---------- */

function layout() {
  const w = innerWidth, h = innerHeight;
  const c = card.getBoundingClientRect(), r = rail.getBoundingClientRect(), k = control.hidden ? null : control.getBoundingClientRect();
  const head = document.querySelector('header')!.getBoundingClientRect().bottom;
  const top = $('headline').hidden ? head : $('headline').getBoundingClientRect().bottom;
  viewer.free = w > 820
    ? { left: r.right, right: w - c.left, top, bottom: k ? h - k.top : 40 }
    : { left: 0, right: 0, top: k ? k.bottom : r.bottom, bottom: h - c.top };
  viewer.resize();
}

/* ---------- Wiring ---------- */

viewer.onPick = (p) => {
  if (!ready || (!p && !part)) return;
  choose(p === part ? null : p);
};
viewer.onHover = (p, x, y) => {
  const found = p && p !== part ? stop.parts.find((q) => q.id === p) : null;
  tip.hidden = !found || names;
  if (found) { tip.textContent = found.name; tip.style.transform = `translate(${x + 14}px, ${y + 16}px)`; }
};
viewer.onFrame = () => { placePins(); drawState(); };

$('apart').onclick = () => {
  const on = $('apart').getAttribute('aria-pressed') !== 'true';
  $('apart').setAttribute('aria-pressed', String(on));
  viewer.takeApart(on);
};
$('names').onclick = () => {
  names = !names;
  $('names').setAttribute('aria-pressed', String(names));
  pins.classList.toggle('named', names);
};

/* The theme is kept for good. A hidden overview is kept only for this tab, so every new visit starts with it on.
   Storage can be blocked, so failures are ignored. */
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
  const file = (name: string, note: string, href: string) => el('a', { href, download: '' }, el('b', { textContent: name }), el('span', { textContent: note }));
  sheet.append(copy,
    file('Offline copy', 'One file. Opens in any browser, no internet.', `./downloads/${SITE.slug}.html`),
    file('3D models', 'For Blender, PowerPoint or 3D viewers.', `./downloads/${SITE.slug}-3d-models.zip`));
  more.onclick = () => toggleSheet(!!sheet.hidden);
  document.addEventListener('pointerdown', (e) => { if (!more.parentElement!.contains(e.target as Node)) toggleSheet(false); });
}

addEventListener('keydown', (e) => {
  const t = e.target as HTMLElement;
  if (e.metaKey || e.ctrlKey || e.altKey || t.matches('input')) return;
  const act: Record<string, () => void> = {
    ArrowRight: () => stepPart(1), ArrowLeft: () => stepPart(-1),
    ArrowDown: () => stepStop(1), ArrowUp: () => stepStop(-1),
    d: toggleDark, o: toggleAbout, r: recenter,
    Escape: () => (sheet.hidden ? choose(null) : toggleSheet(false)),
  };
  if (act[e.key]) { e.preventDefault(); act[e.key](); }
});
addEventListener('resize', () => { layout(); if (ready && !part) viewer.reset(); });
addEventListener('hashchange', () => { const [s, p] = readAddress(); void go(s, p); });
$('view').addEventListener('pointerdown', () => { $('hint').hidden = true; }, { once: true });

$('key').replaceChildren(...SITE.key.map(([material, label]) => {
  const dot = el('i');
  dot.style.background = hex(material);
  return el('li', {}, dot, label);
}));

const [first, firstPart] = readAddress();
stop = first;
setDark(isDark());
setAbout(visit.get('overview') !== 'off');
void document.fonts.ready.then(() => go(first, firstPart));
