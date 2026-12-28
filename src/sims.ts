import * as THREE from 'three';
import { B, glow, type Model, type Piece } from './viewer';

export const BLUE = 0x0f3ad6, RED = 0xc4290c, BLUE_ON_DARK = 0x5c86ff, RED_ON_DARK = 0xff6a48, VIOLET = 0x8a5cf0, SUN = 0xf2a900,
  TEAL = 0x0f9d9d, GREEN = 0x3fa34d, GAS = 0x9aa7ad, PINK = 0xb0487f, COPPER = 0xcf7440, MARK = 0x1f55f5;

export interface Sim {
  group: THREE.Group;
  set(value: number): void;
  tick(dt: number, time: number): void;
  /** One short line describing the current state. */
  readout?(): string;
  /** Lighten carriers that float against the page, so they show on a dark one. */
  dark?(on: boolean): void;
  /** SVG for the Energy tab. */
  diagram?(): string;
}

const rand = (a: number, b: number) => a + Math.random() * (b - a);
const clamp = THREE.MathUtils.clamp;
const lerp = THREE.MathUtils.lerp;
const color = (hex: string | number) => new THREE.Color(hex);
const v = new THREE.Vector3(), mtx = new THREE.Matrix4();

/** Instanced dots. Each has a phase `u` in 0..1 and random seeds; `at` turns those into a position. */
class Dots {
  mesh: THREE.InstancedMesh;
  u: Float32Array;
  seeds: number[][];
  /** Fraction of dots drawn. */
  share = 1;
  speed = 1;

  constructor(group: THREE.Group, count: number, hex: number, radius: number,
    public at: (u: number, s: number[], out: THREE.Vector3, time: number) => void) {
    const mat = new THREE.MeshStandardMaterial({ color: hex, roughness: 0.35, emissive: hex, emissiveIntensity: 0.35 });
    this.mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(radius, 14, 10), mat, count);
    this.mesh.frustumCulled = false;
    this.u = Float32Array.from({ length: count }, () => Math.random());
    this.seeds = Array.from({ length: count }, () => [Math.random(), Math.random(), Math.random(), rand(0.75, 1.25)]);
    group.add(this.mesh);
  }

  paint(hex: number) {
    const mat = this.mesh.material as THREE.MeshStandardMaterial;
    mat.color.set(hex);
    mat.emissive.set(hex);
  }

  tick(dt: number, time: number) {
    const n = this.u.length, live = Math.round(n * this.share);
    for (let i = 0; i < live; i++) {
      this.u[i] = (this.u[i] + dt * this.speed * this.seeds[i][3] + 1) % 1;
      this.at(this.u[i], this.seeds[i], v, time);
      // Grow in and shrink out so dots never pop at the ends of a path.
      const s = clamp(Math.min(this.u[i], 1 - this.u[i]) * 14, 0.01, 1);
      this.mesh.setMatrixAt(i, mtx.makeScale(s, s, s).setPosition(v));
    }
    this.mesh.count = live;
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

/** Slow random-looking drift that stays within ±1. */
const drift = (seed: number, time: number, k: number) => Math.sin(time * (0.7 + seed) + seed * 40 + k * 2.1);

function base(model: Model) {
  const group = new THREE.Group();
  model.root.add(group);
  return group;
}

/* ---------- Steps 3 to 6: one speck of silicon ---------- */

/** Layout shared with blender/stops/make.py. */
const FINS = [-3.6, -1.8, 0, 1.8, 3.6], GAPS = [-2.7, -0.9, 0.9, 2.7];
const FLOOR = 1.4, TOP = 3.4, GLASS = 2.4, SKY = 7.6;
const pick = <T>(list: T[], s: number) => list[Math.min(list.length - 1, Math.floor(s * list.length))];
const smooth = (k: number) => THREE.MathUtils.smoothstep(k, 0, 1);

/** A process shown in stages. Choosing a stage plays it once; choosing it again replays it. */
class Stages {
  stage = 0;
  t = 0;
  constructor(private m: Model, private seconds: number[]) {}
  set(x: number) { this.stage = x; this.t = 0; }
  tick(dt: number) { this.t += dt; }
  /** Progress through stage `i`: 0 before it, 1 after it. */
  k(i = this.stage) { return i < this.stage ? 1 : i > this.stage ? 0 : clamp(this.t / this.seconds[i], 0, 1); }
  get busy() { return this.k() < 1; }
  show(tag: string, on: boolean) { for (const p of this.m.tagged(tag)) p.mesh.visible = on; }
  /** Grow a layer from its base; it vanishes at zero. */
  grow(tag: string, k: number) {
    for (const p of this.m.tagged(tag)) { p.pivot.scale.y = Math.max(0.001, k); p.mesh.visible = k > 0.004; }
  }
}

/** The whole wafer, before and after the close-up. Written y-up: `B` is not ready while this module loads. */
const HOME = new THREE.Vector3(0, 2.2, 0), ALOFT = new THREE.Vector3(0, 7.5, 0), SMALL = 0.5, CHIP = new THREE.Vector3(0, 2.3, 0.7), PITCH = 0.7, WAFER_R = 4.3;
const FAILED = [[-3, 2], [2, 3], [4, -1], [-2, -4], [1, -3]];
const ORIGIN = new THREE.Vector3();
/** Progress through the part of a stage between a and b, eased. */
const span = (k: number, a: number, b: number) => smooth(clamp((k - a) / (b - a), 0, 1));

/** Move and scale pieces together, as if `anchor` were picked up and put down at `to`. */
function carry(m: Model, pieces: Piece[], anchor: THREE.Vector3, to: THREE.Vector3, size: number) {
  for (const p of pieces) {
    p.pivot.position.copy(p.origin).addScaledVector(p.explode, m.apart).sub(anchor).multiplyScalar(size).add(to);
    p.pivot.scale.setScalar(Math.max(size, 0.0001));
  }
}

/** See-through sides joining a chip on the wafer to the enlarged speck, like the lines around a magnified inset. */
function magnifier(group: THREE.Group) {
  const at = new THREE.BufferAttribute(new Float32Array(24), 3);
  const sides = new THREE.BufferGeometry().setAttribute('position', at), edges = new THREE.BufferGeometry().setAttribute('position', at);
  sides.setIndex([0, 1, 5, 0, 5, 4, 1, 2, 6, 1, 6, 5, 2, 3, 7, 2, 7, 6, 3, 0, 4, 3, 4, 7]);
  edges.setIndex([0, 4, 1, 5, 2, 6, 3, 7]);
  const fill = new THREE.MeshBasicMaterial({ color: MARK, transparent: true, opacity: 0.09, side: THREE.DoubleSide, depthWrite: false });
  const line = new THREE.LineBasicMaterial({ color: MARK, transparent: true, opacity: 0.75, depthTest: false });
  const parts = [new THREE.Mesh(sides, fill), new THREE.LineSegments(edges, line)];
  for (const p of parts) { p.frustumCulled = false; p.renderOrder = 6; group.add(p); }
  return {
    /** From a chip of half-width `half` to the top of the speck: [x0, x1, y0, y1, z] in Blender's axes, scaled and shifted. */
    set(on: boolean, chip: THREE.Vector3, half: number, top: [number, number, number, number, number], to: THREE.Vector3, size: number) {
      for (const p of parts) p.visible = on;
      if (!on) return;
      const [x0, x1, y0, y1, z] = top;
      [[-1, -1, x0, y0], [1, -1, x1, y0], [1, 1, x1, y1], [-1, 1, x0, y1]].forEach(([i, j, x, y], n) => {
        at.setXYZ(n, chip.x + i * half, chip.y, chip.z - j * half);
        v.copy(B(x, y, z)).multiplyScalar(size).add(to);
        at.setXYZ(n + 4, v.x, v.y, v.z);
      });
      at.needsUpdate = true;
    },
    dark(on: boolean) { fill.color.set(on ? BLUE_ON_DARK : MARK); line.color.set(on ? BLUE_ON_DARK : MARK); },
  };
}

/* ---------- Energy diagrams ---------- */

const W = 280, H = 118;
const svg = (label: string, body: string) =>
  `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${label}">${body}</svg>`;
const line = (d: string, cls = 'band') => `<path class="${cls}" d="${d}"/>`;
const text = (x: number, y: number, s: string, anchor = 'start') => `<text x="${x}" y="${y}" text-anchor="${anchor}">${s}</text>`;
const dot = (x: number, y: number, cls = 'e') => `<circle class="${cls}" cx="${x}" cy="${y}" r="4"/>`;

export function wavelengthColor(nm: number) {
  const stops: [number, string][] = [[400, '#6a2cf0'], [440, '#3b3df5'], [470, '#1f6bff'], [495, '#00b3c8'], [525, '#12b04a'],
    [565, '#9cc21a'], [585, '#f0b400'], [605, '#f57c1a'], [635, '#ee3a24'], [700, '#c8201c']];
  for (let i = 1; i < stops.length; i++) {
    if (nm <= stops[i][0]) {
      const [a, ca] = stops[i - 1], [b, cb] = stops[i];
      return color(ca).lerp(color(cb), clamp((nm - a) / (b - a), 0, 1));
    }
  }
  return color(stops[stops.length - 1][1]);
}

const hue = (nm: number) => (nm < 450 ? 'violet' : nm < 490 ? 'blue' : nm < 510 ? 'cyan' : nm < 565 ? 'green' : nm < 590 ? 'yellow' : nm < 620 ? 'orange' : 'red');

export const SIMS: Record<string, (m: Model) => Sim> = {
  transistor(m) {
    const group = base(m);
    const channel = m.pieces.find((p) => p.part === 'channel')!;
    const off = channel.mat.color.clone(), on = color('#7398f3');
    let vg = 0, current = 0;
    const flow = new Dots(group, 60, BLUE, 0.095, (u, s, out) => {
      const x = lerp(-4.1, 4.1, u);
      out.copy(B(x, (s[0] - 0.5) * 0.98, 1.3 + s[1] * 1.6));
      // Carriers hug the fin surface under the gate, where the field is strongest.
      if (Math.abs(x) < 0.95) out.z = Math.sign(s[0] - 0.5 || 1) * -0.47;
    });
    const wait = new Dots(group, 26, BLUE, 0.095, (_u, s, out, t) => {
      const side = s[2] > 0.5 ? 1 : -1;
      out.copy(B(side * (2.4 + drift(s[0], t, 0) * 1.1), Math.sign(s[1] - 0.5) * (0.98 + 0.02 * s[0]), 1.95 + drift(s[1], t, 1) * 0.25));
    });
    wait.speed = 0.12;
    return {
      group,
      set(x) {
        vg = x;
        current = clamp((x - 0.35) / 0.65, 0, 1);
        flow.share = current > 0 ? 0.12 + 0.88 * current : 0;
        flow.speed = 0.12 + 0.3 * current;
        channel.mat.color.copy(off).lerp(on, clamp(current * 1.3, 0, 0.9));
      },
      tick(dt, t) { flow.tick(dt, t); wait.tick(dt, t); },
      readout: () => `${vg.toFixed(2)} V. ${current === 0 ? 'Off: almost no current' : current < 0.4 ? 'Turning on' : 'On: current flows'}`,
      diagram() {
        const top = lerp(26, 74, clamp(vg / 0.75, 0, 1));
        const run = current > 0;
        return svg('Energy hill between source and drain',
          (run ? line('M88 74 C102 74 100 26 114 26 H166 C180 26 178 96 192 96', 'gap') : '') +
          line(`M8 74 H88 C102 74 100 ${top} 114 ${top} H166 C180 ${top} 178 96 192 96 H272`) +
          dot(30, 66) + dot(50, 66) + dot(70, 66) + (run ? dot(128, top - 8) + dot(152, top - 8) + dot(214, 88) + dot(240, 88) : '') +
          text(8, 112, 'Source') + text(140, 112, run ? 'Hill lowered' : 'Hill blocks', 'middle') + text(272, 112, 'Drain', 'end'));
      },
    };
  },

  crystal(m) {
    const group = base(m);
    const dopant = m.tagged('dopant')[0];
    const plain = dopant.mat.color.clone();
    let mode = 0;
    // Free carriers wander through the open space of the lattice.
    const wander = (_u: number, s: number[], out: THREE.Vector3, t: number) => {
      const k = t * 0.55;
      out.copy(B(drift(s[0], k, 0) * 2.9, drift(s[1], k, 1) * 2.9, 3.2 + drift(s[2], k, 2) * 2.9));
    };
    const electrons = new Dots(group, 5, BLUE, 0.15, wander);
    const holes = new Dots(group, 5, RED, 0.15, wander);
    electrons.speed = holes.speed = 0.02;
    return {
      group,
      set(x) {
        mode = x;
        electrons.share = x === 1 ? 1 : 0;
        holes.share = x === 2 ? 1 : 0;
        dopant.mat.color.copy(x === 0 ? plain : color(x === 1 ? '#3468f0' : '#e8573a'));
        glow(dopant, dopant.mat.color, x === 0 ? 0 : 0.35);
        dopant.pivot.scale.setScalar(x === 0 ? 0.92 : x === 1 ? 1.12 : 0.86);
      },
      tick(dt, t) { electrons.tick(dt, t); holes.tick(dt, t); },
      dark(on) { electrons.paint(on ? BLUE_ON_DARK : BLUE); holes.paint(on ? RED_ON_DARK : RED); },
      readout: () => ['Almost no free charge', 'Electrons to spare: n-type', 'Electrons missing: p-type'][mode],
      diagram() {
        return svg('Energy bands of silicon',
          `<rect class="zone" x="30" y="6" width="242" height="24"/><rect class="zone full" x="30" y="82" width="242" height="24"/>` +
          text(36, 22, 'Free to move') + text(36, 98, 'Held in bonds') +
          (mode === 1 ? line('M150 40 H262', 'level n') + [190, 214, 238].map((x) => dot(x, 20)).join('') + text(146, 44, 'Phosphorus', 'end') : '') +
          (mode === 2 ? line('M150 72 H262', 'level p') + [190, 214, 238].map((x) => dot(x, 93, 'h')).join('') + text(146, 76, 'Boron', 'end') : '') +
          (mode === 0 ? line('M160 80 V34', 'gap') + text(168, 61, '1.12 eV gap') : ''));
      },
    };
  },

  atom(m) {
    const group = base(m);
    const c = B(0, 0, 3.4);
    for (const [r, n, speed, part] of [[1.35, 2, 0.12, 0], [2.35, 8, 0.075, 0], [3.7, 4, 0.045, 1]] as const) {
      const ring = new THREE.InstancedMesh(new THREE.SphereGeometry(part ? 0.17 : 0.12, 20, 14),
        new THREE.MeshStandardMaterial({ color: part ? BLUE : 0x8b979d, roughness: 0.35 }), n);
      ring.userData = { r, n, speed };
      ring.frustumCulled = false;
      group.add(ring);
    }
    return {
      group,
      set() {},
      dark(on) {
        const outer = group.children[2] as THREE.InstancedMesh;
        (outer.material as THREE.MeshStandardMaterial).color.set(on ? BLUE_ON_DARK : BLUE);
      },
      tick(_dt, t) {
        for (const o of group.children) {
          const ring = o as THREE.InstancedMesh, { r, n, speed } = ring.userData;
          for (let i = 0; i < n; i++) {
            const a = (i / n + t * speed) * Math.PI * 2;
            ring.setMatrixAt(i, mtx.makeTranslation(c.x + r * Math.cos(a), c.y, c.z + r * Math.sin(a)));
          }
          ring.instanceMatrix.needsUpdate = true;
        }
      },
    };
  },

  grow(m) {
    const group = base(m);
    return { group, set() {}, tick(dt) { for (const p of m.tagged('spin')) p.mesh.parent!.rotation.y += dt * 0.5; } };
  },

  slice(m) {
    const group = base(m), run = new Stages(m, [7, 5, 6]);
    const of = (...ids: string[]) => m.pieces.filter((p) => ids.includes(p.part));
    const block = of('ingot', 'blanks', 'saw'), blanks = m.tagged('blank'), saw = m.tagged('saw'), pads = m.tagged('pad');
    const wafer = [...m.tagged('disc'), ...m.tagged('sites')], face = of('wafer')[0], speck = m.tagged('speck'), chip = of('chip')[0];
    const lens = magnifier(group), blue = color(MARK);
    const at = new THREE.Vector3(), chipAt = new THREE.Vector3(), to = new THREE.Vector3();
    const show = (list: Piece[], on: boolean) => { for (const p of list) p.mesh.visible = on; };
    return {
      group,
      set(x) { run.set(x); },
      tick(dt, t) {
        run.tick(dt);
        const cut = run.k(0), polish = run.k(1), zoom = run.k(2);
        show(block, run.stage === 0);
        show(wafer, run.stage > 0);
        show(pads, run.stage === 1);
        for (const p of saw) p.pivot.position.copy(p.origin).addScaledVector(p.explode, m.apart).setY(p.origin.y + p.explode.y * m.apart - 5 * span(cut, 0, 0.7));
        blanks.forEach((p, i) => { p.pivot.position.x = p.origin.x + p.explode.x * m.apart + (i + 1) * 0.26 * span(cut, 0.72, 1); });
        face.mat.roughness = lerp(0.7, 0.12, polish);
        for (const p of pads) {
          p.pivot.position.set(2.3 * Math.cos(t), p.origin.y, 2.3 * Math.sin(t));
          p.pivot.rotation.y += dt * 4;
        }
        // The wafer backs away while the speck grows out of the marked chip and fills the view.
        const sites = span(zoom, 0, 0.12), away = span(zoom, 0.25, 0.7), near = span(zoom, 0.35, 0.95), size = lerp(1, SMALL, away);
        carry(m, wafer, HOME, at.lerpVectors(HOME, ALOFT, away), size);
        for (const p of m.tagged('sites')) p.mesh.visible = run.stage === 2 && sites > 0.02;
        glow(chip, blue, 0.35 + 0.3 * Math.sin(t * 4));
        chipAt.copy(CHIP).sub(HOME).multiplyScalar(size).add(at);
        carry(m, speck, ORIGIN, to.lerpVectors(chipAt, ORIGIN, near), near);
        show(speck, near > 0.01);
        lens.set(near > 0.01, chipAt, PITCH * 0.5 * size, [-4.5, 4.5, -2.8, 2.8, TOP], to, near);
      },
      dark: lens.dark,
      readout: () => [['Sawing', 'Cut into wafers'], ['Polishing', 'Mirror smooth'], ['Zooming in on one chip', 'About 2 million times closer']][run.stage][run.busy ? 0 : 1],
    };
  },

  print(m) {
    const group = base(m), run = new Stages(m, [2.2, 3.5, 3.5]);
    const lit = m.pieces.find((p) => p.part === 'exposed')!;
    const fresh = lit.mat.color.clone(), changed = color('#e9a9c9');
    const drops = new Dots(group, 60, PINK, 0.08, (u, s, out) => out.copy(B((s[0] - 0.5) * 8.6, (s[1] - 0.5) * 5.2, lerp(SKY, TOP + 0.2, u))));
    const path = [B(-4.2, 0, 6.7), B(-3.1, 0, 5.2), B(-2.4, 0, 8.1), B(-1.2, 0, 5.9), B(2.4, 0, 7.7)];
    const light = new Dots(group, 80, VIOLET, 0.055, (u, s, out) => {
      const leg = Math.floor(u * 5);
      if (leg < 4) out.lerpVectors(path[leg], path[leg + 1], u * 5 - leg);
      else out.lerpVectors(path[4], B(pick(GAPS, s[0]) + (s[1] - 0.5) * 0.8, (s[2] - 0.5) * 5, TOP + 0.5), u * 5 - 4);
      if (leg < 4) { out.x += (s[0] - 0.5) * 0.24; out.z += (s[1] - 0.5) * 0.24; }
    });
    const liquid = new Dots(group, 110, TEAL, 0.075, (u, s, out) =>
      out.copy(B(pick(GAPS, s[0]) + (s[1] - 0.5) * 0.8, lerp(2.8, -3.1, u), TOP + 0.1 + s[2] * 0.45)));
    drops.speed = 0.8; light.speed = 0.22; liquid.speed = 0.4;
    return {
      group,
      set(x) { run.set(x); },
      tick(dt, t) {
        run.tick(dt);
        const film = lerp(0.03, 1, smooth(run.k(0)));
        for (const p of m.tagged('film')) if (p !== lit) p.pivot.scale.y = film;
        lit.pivot.scale.y = film * Math.max(0.002, 1 - smooth(run.k(2)));
        lit.mesh.visible = run.k(2) < 0.995;
        lit.mat.color.copy(fresh).lerp(changed, smooth(run.k(1)));
        run.show('optics', run.stage === 1);
        drops.share = run.stage === 0 && run.k() < 0.8 ? 1 : 0;
        light.share = run.stage === 1 ? 1 : 0;
        liquid.share = run.stage === 2 && run.busy ? 1 : 0;
        for (const d of [drops, light, liquid]) d.tick(dt, t);
      },
      readout: () => [['Coating', 'Evenly coated'], ['Changing where light lands', 'Pattern is in the film'], ['Washing away', 'Stencil ready']][run.stage][run.busy ? 0 : 1],
    };
  },

  etch(m) {
    const group = base(m), run = new Stages(m, [0.1, 8, 3.5]);
    const depth = () => run.k(1), floor = () => lerp(TOP, FLOOR, depth());
    const inGap = (s: number[]) => pick(GAPS, s[0]) + (s[1] - 0.5) * 0.75;
    const ions = new Dots(group, 45, VIOLET, 0.07, (u, s, out) => out.copy(B(inGap(s), (s[2] - 0.5) * 5.4, lerp(SKY, floor() + 0.05, u))));
    // Neutral atoms wander in, unlike the ions, which fall straight.
    const atoms = new Dots(group, 60, GREEN, 0.085, (u, s, out, t) => {
      const low = run.stage === 1 ? floor() + 0.08 : TOP + 0.5, loose = clamp((lerp(SKY, low, u) - TOP) / 1.5, 0, 1);
      const x = run.stage === 1 ? inGap(s) : pick(FINS, s[0]) + (s[1] - 0.5) * 0.7;
      out.copy(B(x + Math.sin(t * 2 + s[2] * 30) * 0.5 * loose, (s[2] - 0.5) * 5.4, lerp(SKY, low, u)));
    });
    const gas = new Dots(group, 60, GAS, 0.11, (u, s, out, t) => {
      const low = run.stage === 1 ? floor() + 0.1 : TOP + 0.3, z = lerp(low, 7, u), loose = clamp((z - TOP - 0.4) / 2, 0, 1);
      const x = run.stage === 1 ? inGap(s) : pick(FINS, s[0]) + (s[1] - 0.5) * 0.7;
      out.copy(B(x + (1.6 * (s[2] - 0.3) + Math.sin(t + s[1] * 20) * 0.3) * loose, (s[2] - 0.5) * 5.4, z));
    });
    ions.speed = 0.9; atoms.speed = 0.4; gas.speed = 0.35;
    return {
      group,
      set(x) { run.set(x); },
      tick(dt, t) {
        run.tick(dt);
        run.grow('trench', 1 - depth());
        run.grow('stencil', 1 - smooth(run.k(2)));
        run.show('plasma', run.stage > 0);
        ions.share = run.stage === 1 && run.busy ? 1 : 0;
        atoms.share = gas.share = run.stage > 0 && run.busy ? 1 : 0;
        for (const d of [ions, atoms, gas]) d.tick(dt, t);
      },
      readout: () => (run.stage === 0 ? 'Ready to etch' : run.stage === 1 ? (run.busy ? `${Math.round(depth() * 100)}% of target depth` : 'Target depth reached') : run.busy ? 'Removing the stencil' : 'Fins left standing'),
    };
  },

  dope(m) {
    const group = base(m), run = new Stages(m, [3, 3, 5, 4]);
    const ends = m.tagged('dose')[0], hot = [...m.tagged('dose'), ...m.tagged('body'), ...m.tagged('fill')];
    const plain = ends.mat.color.clone(), metal = ends.mat.metalness, blue = color('#7398f3'), ember = color('#ff9a00');
    const ions = new Dots(group, 110, TEAL, 0.07, (u, s, out) => {
      const x = (s[0] - 0.5) * 8.8, y = (s[1] - 0.5) * 5.4;
      const onFin = FINS.some((f) => Math.abs(f - x) < 0.4);
      out.copy(B(x, y, lerp(SKY, Math.abs(y) < 0.7 ? 4.25 : onFin ? TOP + 0.04 : GLASS + 0.04, u)));
    });
    ions.speed = 0.8;

    // Resting places on the faces of the fin ends that can be seen: top, front and right.
    const places = FINS.flatMap((x) => {
      const spots: [number, number, number][] = [];
      for (const y of [-2.5, -1.95, -1.4, 1.4, 1.95, 2.5]) spots.push([x - 0.2, y, TOP + 0.02], [x + 0.2, y, TOP + 0.02], [x + 0.42, y, 2.9]);
      for (const z of [2.65, 3.1]) spots.push([x - 0.2, -2.83, z], [x + 0.2, -2.83, z]);
      return spots;
    }).sort(() => Math.random() - 0.5);
    let settled = 0;
    const resting = new Dots(group, places.length, TEAL, 0.075, (_u, s, out) => {
      const [x, y, z, a, b] = s, loose = 1 - settled;
      const top = z > TOP, front = y < -2.7;
      out.copy(B(x + (top || front ? a * 0.17 * loose : 0), y + (front ? 0 : b * 0.24 * loose), z + (top ? 0 : b * 0.18 * loose)));
    });
    resting.speed = 0;
    resting.u.fill(0.5);
    resting.seeds = places.map((p) => [...p, rand(-1, 1), rand(-1, 1)]);
    const electrons = new Dots(group, 46, BLUE, 0.06, (_u, s, out, t) => {
      const x = pick(FINS, s[0]), side = s[1] > 0.45 ? -1 : 1, y = side * (1.8 + drift(s[2], t, 0) * 0.85);
      out.copy(s[2] > 0.6 ? B(x + 0.42, y, 2.9 + drift(s[1], t, 1) * 0.4) : B(x + drift(s[1], t, 1) * 0.33, y, TOP + 0.03));
    });
    electrons.speed = 0.05;
    return {
      group,
      set(x) { run.set(x); },
      tick(dt, t) {
        run.tick(dt);
        run.grow('fill', smooth(run.k(0)));
        run.grow('film', smooth(clamp(run.k(1) * 2.5, 0, 1)));
        run.grow('gate', smooth(clamp(run.k(1) * 1.8 - 0.8, 0, 1)));
        run.show('ions', run.stage === 2);
        run.show('dose', run.stage > 1);
        const heat = run.k(3), flash = run.stage === 3 ? Math.sin(Math.PI * clamp(heat / 0.6, 0, 1)) : 0;
        settled = smooth(clamp((heat - 0.1) / 0.4, 0, 1));
        const active = smooth(clamp((heat - 0.4) / 0.5, 0, 1));
        ends.mat.color.copy(plain).lerp(blue, active);
        ends.mat.metalness = lerp(metal, 0.1, active);
        for (const p of hot) glow(p, ember, flash * 1.3);
        ions.share = run.stage === 2 && run.busy ? 1 : 0;
        resting.share = run.k(2);
        electrons.share = active;
        for (const d of [ions, resting, electrons]) d.tick(dt, t);
      },
      readout: () => [['Filling the trenches', 'Fins separated'], ['Building the gate', 'Gate in place'], ['Phosphorus landing', 'In the silicon, not yet active'], ['Heating', 'n-type: electrons free to move']][run.stage][run.busy ? 0 : 1],
    };
  },

  wire(m) {
    const group = base(m), run = new Stages(m, [2.5, 4.5, 5, 6]);
    const LINES = FINS.slice(0, 4), LOW = 4.7, HIGH = 6;
    const pads = m.tagged('pad');
    const ions = new Dots(group, 60, VIOLET, 0.07, (u, s, out) => {
      // The insulator's trench floor drops as its plug shrinks toward the base it is scaled from.
      out.copy(B(pick(LINES, s[0]) + (s[1] - 0.5) * 0.8, lerp(-1.4, 2.7, s[2]), lerp(8.2, lerp(HIGH, LOW, run.k(1)) + 0.05, u)));
    });
    const metal = new Dots(group, 60, COPPER, 0.075, (u, s, out) =>
      out.copy(B(lerp(-4.4, 2.7, s[0]), lerp(-1.4, 2.7, s[1]), lerp(8.2, HIGH + 0.1, u))));
    ions.speed = 0.9; metal.speed = 0.6;
    return {
      group,
      set(x) { run.set(x); },
      tick(dt, t) {
        run.tick(dt);
        const cover = smooth(run.k(0)), carve = run.k(1), fill = run.k(2), polish = run.k(3);
        run.grow('cover', cover);
        run.grow('plug', carve >= 1 ? 0 : cover * lerp(1, (LOW - GLASS) / (HIGH - GLASS), carve));
        run.show('stencil', run.stage === 1);
        run.show('hole', carve >= 1 && fill < 0.08);
        run.show('via', fill >= 0.08);
        run.show('liner', fill >= 0.18);
        run.grow('lines', smooth(clamp((fill - 0.25) / 0.45, 0, 1)));
        run.grow('over', smooth(clamp((fill - 0.7) / 0.3, 0, 1)) * (1 - smooth(clamp(polish * 1.15, 0, 1))));
        run.show('pad', run.stage === 3);
        const a = t * 1.1;
        for (const p of pads) {
          p.pivot.position.copy(p.origin).addScaledVector(p.explode, m.apart);
          p.pivot.position.x += 1.7 * Math.cos(a);
          p.pivot.position.y += m.tagged('over')[0].mesh.visible ? 0.45 * m.tagged('over')[0].pivot.scale.y : 0;
          p.pivot.position.z += 0.8 * Math.sin(a);
          p.pivot.rotation.y += dt * 4;
        }
        ions.share = run.stage === 1 && run.busy ? 1 : 0;
        metal.share = run.stage === 2 && fill > 0.2 && run.busy ? 1 : 0;
        ions.tick(dt, t); metal.tick(dt, t);
      },
      readout: () => [['Covering', 'Transistors buried'], ['Cutting channels', 'Channels and holes open'], ['Filling with metal', 'Full, and joined on top'], ['Grinding flat', 'Separate wires']][run.stage][run.busy ? 0 : 1],
    };
  },

  pack(m) {
    const group = base(m), run = new Stages(m, [6, 8, 11, 7]);
    const of = (id: string) => m.pieces.filter((p) => p.part === id);
    const speck = [...of('speck'), ...of('layers')], levels = [0, 1, 2].map((i) => m.tagged(`layer${i}`));
    const mark = of('chip'), bad = m.tagged('bad'), wafer = [...m.tagged('disc'), ...bad, ...mark];
    const tape = of('tape'), probe = of('probe'), blade = of('blade'), carrier = of('base'), die = of('die'), lid = of('lid');
    const lens = magnifier(group), blue = color(MARK), fine = bad[0].mat.color.clone(), dead = color('#2a3033');
    const at = new THREE.Vector3(), chipAt = new THREE.Vector3(), to = new THREE.Vector3(), low = B(0, 0, 0);
    const show = (list: Piece[], on: boolean) => { for (const p of list) p.mesh.visible = on; };

    // Every whole chip, row by row and back again, as a tester would visit them.
    const n = 6, tour: [number, number][] = [];
    for (let j = n; j >= -n; j--) {
      const row: [number, number][] = [];
      for (let i = -n; i <= n; i++) if (Math.hypot((Math.abs(i) + 0.5) * PITCH, (Math.abs(j) + 0.5) * PITCH) < WAFER_R * 0.97) row.push([i, j]);
      tour.push(...(tour.length && tour[tour.length - 1][0] > 0 ? row.reverse() : row));
    }
    const turnOf = FAILED.map(([i, j]) => tour.findIndex(([a, b]) => a === i && b === j));

    // Saw cuts: first every line one way, then every line the other way.
    const lines = Array.from({ length: 12 }, (_, i) => (i - 5.5) * PITCH);
    const cuts = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: 0x14231f, roughness: 0.9 }), lines.length * 2);
    cuts.frustumCulled = false;
    group.add(cuts);
    const reach = (c: number) => Math.sqrt(Math.max(0, WAFER_R ** 2 - c ** 2));

    return {
      group,
      set(x) { run.set(x); },
      tick(dt, t) {
        run.tick(dt);
        const stack = run.k(0), out = run.k(1), work = run.k(2), join = run.k(3);

        // Step back in two moves, pausing with speck and wafer both in view.
        const half = span(out, 0, 0.25), gone = span(out, 0.6, 0.95), size = lerp(1, 0.5, half) * (1 - gone);
        const lift = span(join, 0, 0.25), wide = (run.stage < 3 ? lerp(SMALL * half, 1, gone) : lerp(1, SMALL, lift));
        at.lerpVectors(ALOFT, HOME, run.stage < 3 ? gone : 1 - lift);
        carry(m, [...wafer, ...tape], HOME, at, wide);
        chipAt.copy(CHIP).sub(HOME).multiplyScalar(wide).add(at);
        show(wafer, run.stage > 0 && wide > 0.01);
        show(tape, run.stage > 1);
        show(mark, run.stage > 0 && join < 0.25);
        glow(mark[0], blue, run.stage === 1 ? 0.35 + 0.3 * Math.sin(t * 4) : 0.2);

        carry(m, speck, ORIGIN, to.lerpVectors(low, chipAt, gone), size);
        show(speck, run.stage < 2 && size > 0.01);
        levels.forEach((list, i) => {
          const k = span(stack, 0.08 + i * 0.3, 0.34 + i * 0.3);
          for (const p of list) { p.pivot.scale.y *= Math.max(k, 0.001); p.mesh.visible &&= k > 0.004; }
        });
        lens.set(run.stage === 1 && half > 0.3 && size > 0.01, chipAt, PITCH * 0.5 * wide, [-4.5, 2.8, -1.5, 2.8, 8.4], to, size);

        // Test, then cut.
        show(probe, run.stage === 2); show(blade, run.stage === 2);
        const test = clamp((work - 0.04) / 0.4, 0, 1), visit = Math.min(tour.length - 1, Math.floor(test * tour.length)), [i, j] = tour[visit];
        const parked = Math.max(1 - span(work, 0, 0.04), span(work, 0.44, 0.52));
        for (const p of probe) p.pivot.position.lerp(v.copy(B(lerp(i * PITCH, -4, parked), lerp(j * PITCH, 2, parked), 2.3 + parked * 3.5)), work < 0.02 ? 1 : 1 - Math.exp(-dt * 30));
        bad.forEach((p, q) => p.mat.color.copy(fine).lerp(dead, run.stage > 2 || (run.stage === 2 && visit >= turnOf[q]) ? 1 : 0));
        const saw = clamp((work - 0.52) / 0.44, 0, 1) * lines.length * 2, now = Math.min(lines.length * 2 - 1, Math.floor(saw)), across = now >= lines.length;
        const c = lines[now % lines.length], r = reach(c), y = lerp(r, -r, saw - now), idle = Math.max(1 - span(work, 0.46, 0.52), span(work, 0.96, 1));
        for (const p of blade) {
          p.pivot.position.copy(B(lerp(across ? -y : c, 3.4, idle), lerp(across ? c : y, 1.5, idle), 2.3 + idle * 2.4));
          p.pivot.rotation.set(0, across ? Math.PI / 2 : 0, 0);
        }
        cuts.visible = run.stage > 1;
        for (let q = 0; q < lines.length * 2; q++) {
          const d = lines[q % lines.length], e = reach(d), part = run.stage > 2 ? 1 : clamp(saw - q, 0, 1), len = Math.max(0.0001, 2 * e * part), mid = q < lines.length ? e - len / 2 : -e + len / 2;
          const local = q < lines.length ? B(d, mid, 0.075) : B(mid, d, 0.075);
          v.copy(local).multiplyScalar(wide).add(at);
          mtx.makeScale((q < lines.length ? 0.05 : len) * wide, (part > 0 ? 0.05 : 0.0001) * wide, (q < lines.length ? len : 0.05) * wide).setPosition(v);
          cuts.setMatrixAt(q, mtx);
        }
        cuts.instanceMatrix.needsUpdate = true;

        // The marked chip leaves the wafer, turns over and lands on its base.
        const fly = span(join, 0.25, 0.65), flip = span(join, 0.38, 0.62), arrive = span(join, 0.05, 0.25);
        show(carrier, run.stage === 3 && arrive > 0.01);
        for (const p of carrier) p.pivot.scale.setScalar(Math.max(arrive, 0.001));
        show(die, run.stage === 3 && join >= 0.25);
        for (const p of die) {
          p.pivot.position.copy(p.origin).addScaledVector(p.explode, m.apart);
          p.pivot.position.lerpVectors(chipAt, p.pivot.position, fly).y += Math.sin(Math.PI * fly) * 0.6;
          p.pivot.scale.setScalar(lerp((PITCH * wide) / 2.8, 1, fly));
          p.pivot.rotation.x = Math.PI * (1 - flip);
        }
        show(lid, run.stage === 3 && arrive > 0.01);
        for (const p of lid) {
          p.pivot.position.copy(p.origin).addScaledVector(p.explode, m.apart).add(v.set(lerp(5.2, 0, span(join, 0.68, 0.95)), 0, 0));
          p.pivot.scale.setScalar(Math.max(arrive, 0.001));
        }
      },
      dark: lens.dark,
      readout() {
        if (run.stage === 2 && run.busy) return run.k() < 0.5 ? 'Testing every chip' : 'Sawing between chips';
        return [['Adding layers', 'Wiring complete'], ['Zooming back out', 'Whole wafer in view'], ['', 'Tested and cut apart'], ['Turning over and joining', 'Ready for a circuit board']][run.stage][run.busy ? 0 : 1];
      },
    };
  },

  diode(m) {
    const group = base(m);
    const zone = m.tagged('depletion')[0];
    let volts = 0, width = 1, current = 0;
    const z = 1.5;
    const side = (k: number) => (_u: number, s: number[], out: THREE.Vector3, t: number) => {
      const lo = width / 2 + 0.12;
      const x = lo + ((drift(s[0], t * 0.5, 0) + 1) / 2) * (3.7 - lo);
      // Kept on the front and top faces, where they can be seen.
      out.copy(s[2] > 0.45 ? B(k * x, -1.24, z + (s[1] - 0.5) * 2.1) : B(k * x, (s[1] - 0.5) * 2.1, z + 1.24));
    };
    const stream = (k: number) => (u: number, s: number[], out: THREE.Vector3) => {
      const x = k * lerp(3.7, -0.35 * s[3], u);
      out.copy(s[2] > 0.45 ? B(x, -1.24, z + (s[1] - 0.5) * 2.1) : B(x, (s[1] - 0.5) * 2.1, z + 1.24));
    };
    const restN = new Dots(group, 34, BLUE, 0.085, side(1)), restP = new Dots(group, 34, RED, 0.085, side(-1));
    const flowN = new Dots(group, 40, BLUE, 0.085, stream(1)), flowP = new Dots(group, 40, RED, 0.085, stream(-1));
    restN.speed = restP.speed = 0.05;
    return {
      group,
      set(x) {
        volts = x;
        width = 1.1 * Math.sqrt(Math.max(0.02, 1 - x / 0.8));
        current = clamp((x - 0.55) / 0.3, 0, 1);
        zone.pivot.scale.x = Math.max(0.05, width);
        restN.share = restP.share = 1 - current * 0.8;
        flowN.share = flowP.share = current;
        flowN.speed = flowP.speed = 0.15 + current * 0.3;
      },
      tick(dt, t) { for (const d of [restN, restP, flowN, flowP]) d.tick(dt, t); },
      readout: () => `${volts.toFixed(2).replace('-', '−')} V. ${current > 0 ? 'Conducting' : volts < -0.02 ? 'Blocking: wider zone' : 'Blocked'}`,
      diagram() {
        const step = clamp(30 * (0.75 - volts) + 4, 3, 58), y = 40 + step;
        return svg('Energy step at the junction',
          line(`M8 40 H110 C140 40 140 ${y} 170 ${y} H272`) +
          [190, 212, 234, 256].map((x) => dot(x, y - 8)).join('') + (current > 0 ? dot(96, 32) + dot(72, 32) : '') +
          text(8, 114, 'p-type') + text(272, 114, 'n-type', 'end') +
          text(8, 22, current > 0 ? 'Low step: electrons cross' : 'High step: electrons stay put'));
      },
    };
  },

  logic(m) {
    const group = base(m);
    const lamp = m.tagged('lamp')[0], input = m.tagged('input'), output = m.tagged('output');
    const channels = m.pieces.filter((p) => p.part === 'pmos' || p.part === 'nmos');
    const own = new Map(channels.map((p) => [p, p.mat.color.clone()]));
    const amber = color('#ffb11a'), idle = color('#8a7a58'), lit = color('#ffc21a'), dark = color('#59646a'), grey = color('#b4bcc0');
    let x = 0;
    return {
      group,
      set(value) {
        x = value;
        for (const p of input) { p.mat.color.copy(x ? amber : idle); glow(p, amber, x ? 0.35 : 0); }
        const on = x === 0;
        lamp.mat.color.copy(on ? lit : dark);
        glow(lamp, lit, on ? 1 : 0);
        for (const p of output) glow(p, lit, on ? 0.18 : 0);
        for (const p of channels) {
          const active = (p.part === 'pmos') === on;
          p.mat.color.copy(own.get(p)!);
          if (!active) p.mat.color.lerp(grey, 0.72);
        }
      },
      tick() {},
      readout: () => (x ? 'Input 1, output 0: joined to ground' : 'Input 0, output 1: joined to power'),
    };
  },

  memory(m) {
    const group = base(m);
    const gate = m.tagged('wordline')[0];
    let action = 0, charge = 0.1, flash = 0;
    const dots = new Dots(group, 80, RED, 0.085, (_u, s, out, t) => {
      const r = 0.72 * Math.sqrt(s[0]), a = s[1] * 6.283 + t * 0.2 * (s[2] - 0.5);
      out.copy(B(1.6 + r * Math.cos(a), r * Math.sin(a), 1.6 + s[2] * 5 + drift(s[0], t, 1) * 0.06));
    });
    dots.speed = 0.05;
    return {
      group,
      set(x) { action = x; if (x === 1 && charge < 0.5) charge = Math.min(charge, 0.02); },
      tick(dt, t) {
        flash = Math.max(0, flash - dt * 1.5);
        if (action === 0) charge += (1 - charge) * (1 - Math.exp(-dt * 3));
        else if (action === 2) charge *= Math.exp(-dt * 4);
        else if (charge > 0.5) {
          charge -= dt * 0.07;
          if (charge < 0.65) { charge = 1; flash = 1; }
        }
        glow(gate, gate.mat.color, action !== 1 ? 0.45 : flash * 0.7);
        dots.share = charge;
        dots.tick(dt, t);
      },
      readout: () => {
        const bit = charge > 0.5 ? 1 : 0;
        if (action === 1) return flash > 0.1 ? 'Refreshed: charge topped up' : bit ? `Leaking: ${Math.round(charge * 100)}% left, still a 1` : 'Empty: holds a 0';
        return action === 0 ? 'Gate open: charge flows in' : 'Gate open: charge drains out';
      },
    };
  },

  storage(m) {
    const group = base(m);
    const sel = m.tagged('selected')[0];
    let trapped = 0, goal = 0;
    const dots = new Dots(group, 46, BLUE, 0.06, (_u, s, out, t) => {
      const a = lerp(0.06, 3.08, s[1]);
      const r = lerp(0.64, 1.12, clamp(trapped * 1.6 - s[0] * 0.6, 0, 1));
      const x = r * Math.cos(a), front = s[2] > 0.5;
      const z = 3.9 + (s[3] - 1) * 1.05 + drift(s[0], t, 0) * 0.02;
      // Half the dots sit on the cut face so the layer they occupy is obvious.
      out.copy(front ? B(Math.sign(x) * (r + (s[0] - 0.5) * 0.14), -0.04, z) : B(x, r * Math.sin(a), z));
    });
    dots.speed = 0.01;
    return {
      group,
      set(x) { goal = x === 0 ? 1 : 0; },
      tick(dt, t) {
        trapped += (goal - trapped) * (1 - Math.exp(-dt * 2.2));
        glow(sel, sel.mat.color, 0.18 + 0.5 * Math.abs(goal - trapped));
        dots.tick(dt, t);
      },
      readout: () => (goal ? 'Electrons trapped: reads as 0' : 'Electrons released: reads as 1'),
    };
  },

  light(m) {
    const group = base(m);
    const wells = m.tagged('wells')[0];
    let ev = 2.7;
    const photons = new Dots(group, 80, 0xffffff, 0.075, (u, s, out) => {
      const x = -0.95 + (s[0] - 0.5) * 5.6, y = (s[1] - 0.5) * 5;
      out.copy(B(x + (s[2] - 0.5) * 5 * u, y + (s[0] * 7 % 1 - 0.5) * 5 * u, 3.3 + u * 4.2));
    });
    photons.speed = 0.4;
    const mat = photons.mesh.material as THREE.MeshStandardMaterial;
    const nm = () => 1240 / ev;
    return {
      group,
      set(x) {
        ev = x;
        const c = wavelengthColor(nm());
        wells.mat.color.copy(c);
        glow(wells, c, 0.9);
        mat.color.copy(c);
        mat.emissive.copy(c);
        mat.emissiveIntensity = 0.7;
      },
      tick(dt, t) { photons.tick(dt, t); },
      readout: () => `${ev.toFixed(2)} eV gives ${Math.round(nm())} nm: ${hue(nm())}`,
      diagram() {
        const gap = lerp(34, 64, (ev - 1.8) / 1.2), top = 56 - gap / 2, bottom = 56 + gap / 2;
        const c = `#${wavelengthColor(nm()).getHexString()}`;
        return svg('Electron falling across the energy gap',
          line(`M8 ${top} H150`) + line(`M8 ${bottom} H150`) + dot(80, top - 8) + dot(80, bottom + 8, 'h') +
          line(`M80 ${top + 4} V${bottom - 4}`, 'gap') +
          `<path d="M160 56 q8 -14 16 0 t16 0 t16 0 t16 0 t16 0" fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round"/>` +
          text(92, 60, `${ev.toFixed(1)} eV`) + text(200, 88, 'light out', 'middle'));
      },
    };
  },

  solar(m) {
    const group = base(m);
    let sun = 0;
    const photons = new Dots(group, 70, SUN, 0.085, (u, s, out) => {
      const x = (s[0] - 0.5) * 8.6, y = (s[1] - 0.5) * 5.6;
      out.copy(B(x - (1 - u) * 1.6, y, lerp(8, 2.85, u)));
    });
    // Drawn on the cut faces; electrons inside the block would be hidden.
    const electrons = new Dots(group, 60, BLUE, 0.08, (u, s, out) => {
      const z = lerp(0.5 + s[1] * 1.2, 2.5, Math.min(1, u * 2));
      const side = Math.max(0, u * 2 - 1);
      out.copy(s[2] > 0.4 ? B(lerp((s[0] - 0.5) * 8.6, Math.round((s[0] - 0.5) * 8), side), -3.05, z) : B(4.55, (s[0] - 0.5) * 5.6, z));
    });
    photons.speed = 0.55; electrons.speed = 0.3;
    return {
      group,
      set(x) { sun = x; photons.share = electrons.share = x; },
      tick(dt, t) { photons.tick(dt, t); electrons.tick(dt, t); },
      readout: () => (sun < 0.01 ? 'Dark: no current' : `About ${Math.round(40 * sun)} mA/cm² at ${(0.7 + 0.026 * Math.log(sun)).toFixed(2)} V open-circuit`),
      diagram: () => svg('Light lifting an electron across the gap',
        line('M100 30 H272') + line('M100 86 H272') +
        `<path d="M12 58 q8 -14 16 0 t16 0 t16 0 t16 0 t16 0" fill="none" stroke="#e09a00" stroke-width="3" stroke-linecap="round"/>` +
        line('M150 82 V36', 'gap') + dot(150, 22) + dot(150, 94, 'h') + text(162, 62, '1.12 eV') + text(12, 86, 'light in')),
    };
  },

  power(m) {
    const group = base(m);
    const gate = m.tagged('gate')[0];
    const PERIOD = 2.4;
    let duty = 0.1, gain = 0;
    const flow = new Dots(group, 90, BLUE, 0.085, (u, s, out) => {
      const t = s[0] > 0.5 ? 2.25 : -2.25, k = s[1] > 0.5 ? 1 : -1;
      const x = t + k * (0.84 + 0.05 * s[2]);
      const z = lerp(5.95, 0.4, u);
      // Down the trench wall, then spreading out through the drift region.
      out.copy(B(x + k * (s[2] - 0.35) * 1.5 * Math.max(0, (4 - z) / 4), -2.68, z));
    });
    flow.speed = 0.55;
    return {
      group,
      set(x) { duty = x; },
      tick(dt, t) {
        // Very short pulses would be invisible, so the animation has a minimum on-time.
        const on = (t % PERIOD) / PERIOD < Math.max(duty, 0.08);
        gain += ((on ? 1 : 0) - gain) * (1 - Math.exp(-dt * 14));
        flow.share = gain;
        glow(gate, gate.mat.color, gain * 0.6);
        flow.tick(dt, t);
      },
      readout: () => `12 V in, ${(12 * duty).toFixed(1)} V out`,
      diagram() {
        const w = 62, y = 86 - 60 * duty;
        const pulses = [0, 1, 2, 3].map((i) => `M${16 + i * w} 86 V26 H${16 + i * w + w * duty} V86 H${16 + (i + 1) * w}`).join(' ');
        return svg('Switching pulses and their average',
          line(pulses, 'band thin') + line(`M16 ${y} H264`, 'level n') + text(16, 18, '12 V pulses') + text(264, 108, `average ${(12 * duty).toFixed(1)} V`, 'end'));
      },
    };
  },
};
