/** What moves in each model: the contraction cycle, the cross-bridge cycle, and the damage chain. */
import * as THREE from 'three';
import { B, glow, type Model, type Piece, type Sim, type Sims } from '../viewer';
import { run, type Outcome, type Scenario } from './scenarios';

export const CA = 0xffd23f, ATP = 0x5ad1c8, FUEL = 0x5b8c3a, TEAR = 0xd4495e, DRUG = 0x1f55f5, CK = 0xc2408f;

/** The scenario panel writes here; every model reads it. */
export const STATE: { scenario: Scenario; outcome: Outcome } = {
  scenario: { disease: false, on: [], start: 2, load: 1, coverage: 0.8 },
  outcome: run({ disease: false, on: [], start: 2, load: 1, coverage: 0.8 }),
};

const clamp = THREE.MathUtils.clamp;
const lerp = THREE.MathUtils.lerp;
const smooth = (k: number) => THREE.MathUtils.smoothstep(k, 0, 1);
const v = new THREE.Vector3(), mtx = new THREE.Matrix4(), q = new THREE.Quaternion();

/** Instanced dots moving along a path. `at` turns a phase 0..1 into a position. */
class Dots {
  mesh: THREE.InstancedMesh;
  u: Float32Array;
  seeds: number[][];
  share = 0;
  speed = 1;
  size = 1;

  constructor(group: THREE.Group, count: number, hex: number, radius: number,
    public at: (u: number, s: number[], out: THREE.Vector3, time: number) => void) {
    const mat = new THREE.MeshStandardMaterial({ color: hex, roughness: 0.3, emissive: hex, emissiveIntensity: 0.55 });
    this.mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(radius, 12, 9), mat, count);
    this.mesh.frustumCulled = false;
    this.u = Float32Array.from({ length: count }, () => Math.random());
    this.seeds = Array.from({ length: count }, () => [Math.random(), Math.random(), Math.random(), 0.75 + Math.random() * 0.5]);
    group.add(this.mesh);
  }

  paint(hex: number) {
    const m = this.mesh.material as THREE.MeshStandardMaterial;
    m.color.set(hex);
    m.emissive.set(hex);
  }

  tick(dt: number, time: number) {
    const live = Math.round(this.u.length * clamp(this.share, 0, 1));
    for (let i = 0; i < live; i++) {
      this.u[i] = (this.u[i] + dt * this.speed * this.seeds[i][3] + 1) % 1;
      this.at(this.u[i], this.seeds[i], v, time);
      const s = clamp(Math.min(this.u[i], 1 - this.u[i]) * 12, 0.01, 1) * this.size;
      this.mesh.setMatrixAt(i, mtx.makeScale(s, s, s).setPosition(v));
    }
    this.mesh.count = live;
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

/** Steps that play one after another, each taking its own time. */
class Steps {
  at = 0;
  t = 0;
  playing = true;
  /** Steps run on from one to the next while playing, and start again at the end. */
  constructor(public seconds: number[]) {}
  set(i: number) { this.at = (i + this.seconds.length) % this.seconds.length; this.t = 0; }
  tick(dt: number) {
    if (!this.playing) return;
    this.t += dt;
    if (this.t > this.seconds[this.at] + 0.9) { this.at = (this.at + 1) % this.seconds.length; this.t = 0; }
  }
  /** Progress through step `i`: 0 before it, 1 after it. */
  k(i = this.at) { return i < this.at ? 1 : i > this.at ? 0 : clamp(this.t / this.seconds[i], 0, 1); }
  get done() { return this.k() >= 1; }
  /** Eased progress through the part of this step between a and b. */
  span(a: number, b: number, i = this.at) { return smooth(clamp((this.k(i) - a) / (b - a), 0, 1)); }
}

function base(model: Model) {
  const g = new THREE.Group();
  model.root.add(g);
  return g;
}

const show = (ps: Piece[], on: boolean) => { for (const p of ps) p.mesh.visible = on; };
const fade = (ps: Piece[], k: number) => {
  for (const p of ps) {
    p.mesh.visible = k > 0.01;
    p.mat.opacity = p.opacity * k;
    p.mat.transparent = k < 1 || p.opacity < 1;
  }
};

/* ---------------- The sarcomere: one contraction, start to finish ---------------- */

const Z0 = 14, AEND = 8, MEM = -6.4, TOP = 2.9, SLIDE = 2;

function sarcomere(m: Model): Sim {
  const g = base(m);
  const steps = new Steps([2.4, 3.6, 3.0, 3.0, 2.6, 5.0, 4.4, 4.0]);
  const moving = m.pieces.filter((p) => p.tag && /^(L|R|tm[LR]\d+|spring[LR])$/.test(p.tag));
  const springs = m.pieces.filter((p) => p.tag?.startsWith('spring'));
  const twist = m.pieces.filter((p) => p.tag?.startsWith('tm'));
  const heads = m.pieces.filter((p) => p.part === 'head');
  const dystrophin = m.pieces.filter((p) => p.part === 'dystrophin');
  const dgc = m.pieces.filter((p) => p.part === 'dgc');
  const scar = m.pieces.filter((p) => p.part === 'scar');
  const mito = m.pieces.filter((p) => p.part === 'mito');
  const ryr = m.pieces.filter((p) => p.part === 'ryr');
  const serca = m.pieces.filter((p) => p.part === 'serca');
  const tube = m.pieces.filter((p) => p.part === 'ttubule');
  const membrane = m.pieces.filter((p) => p.part === 'membrane');
  const troponin = m.pieces.filter((p) => p.part === 'troponin');
  const home = new Map(m.pieces.map((p) => [p, p.origin.clone()]));

  // Calcium leaves the store beside each T-tubule, spreads over the filaments, and is pumped back.
  const calcium = new Dots(g, 260, CA, 0.11, (u, s, out) => {
    const x = (s[0] - 0.5) * 2 * AEND;
    const from = B(s[1] < 0.5 ? -AEND - 0.4 : AEND + 0.4, -1.7 + s[2] * 4, TOP);
    const to = B(x, -1.4 + s[1] * 3.4, lerp(1.6, -1.2, s[2]));
    out.copy(from).lerp(to, smooth(u)).addScaledVector(v.set(0.1, 0.1, 0.1), Math.sin(u * 20 + s[0] * 9));
  });
  const backCa = new Dots(g, 200, CA, 0.1, (u, s, out) => {
    const from = B((s[0] - 0.5) * 2 * AEND, -1.4 + s[1] * 3.4, lerp(1.6, -1.2, s[2]));
    const to = B((s[0] - 0.5) * 2 * AEND, -1.7 + s[1] * 4, TOP - 0.2);
    out.copy(from).lerp(to, smooth(u));
  });
  // Fuel in from the capillary, through the gates, to the mitochondria.
  const fuel = new Dots(g, 90, FUEL, 0.14, (u, s, out) => {
    const gate = [-10.5, -1, 1, 10.5][Math.floor(s[0] * 4)];
    const from = B(gate, 0.2, MEM - 3.3);
    const mid = B(gate, -1.6, MEM + 0.3);
    const to = B(s[1] < 0.5 ? -4.2 : 4.2, -1.4 + (s[2] - 0.5), -4.2);
    out.copy(u < 0.45 ? from.lerp(mid, smooth(u / 0.45)) : mid.lerp(to, smooth((u - 0.45) / 0.55)));
  });
  // ATP out of the mitochondria to the heads and to the pumps.
  const atp = new Dots(g, 150, ATP, 0.1, (u, s, out) => {
    const from = B(s[0] < 0.5 ? -4.2 : 4.2, -1.4, -4.2);
    const to = s[1] < 0.6 ? B((s[2] - 0.5) * 14, -1.2 + s[0] * 2.6, lerp(-1.2, 1.4, s[1])) : B((s[2] - 0.5) * 12, -1.7 + s[0] * 4, TOP - 0.2);
    out.copy(from).lerp(to, smooth(u));
  });
  // In Duchenne: calcium through the torn membrane, and enzymes leaking out.
  const leak = new Dots(g, 150, CA, 0.12, (u, s, out) => {
    const x = (s[0] - 0.5) * 26;
    out.copy(B(x, -1 + s[1] * 3, MEM)).lerp(B(x, -1 + s[1] * 3, lerp(-3, 0.6, s[2])), smooth(u));
  });
  const out = new Dots(g, 90, CK, 0.11, (u, s, o) => {
    const x = (s[0] - 0.5) * 26;
    o.copy(B(x, -1 + s[1] * 3, MEM - 0.2)).lerp(B(x, -1 + s[1] * 3, MEM - 3.2), smooth(u));
  });
  const tears = new THREE.InstancedMesh(new THREE.SphereGeometry(0.62, 14, 10),
    new THREE.MeshStandardMaterial({ color: TEAR, emissive: TEAR, emissiveIntensity: 1.1, roughness: 0.4, transparent: true }), 14);
  tears.frustumCulled = false;
  g.add(tears);
  // Force leaving the Z-discs, drawn as a pair of arrows.
  const arrows = [-1, 1].map((sg) => {
    const a = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.5, 16),
      new THREE.MeshStandardMaterial({ color: 0x46565f, emissive: 0x46565f, emissiveIntensity: 0.25, roughness: 0.4, transparent: true }));
    a.rotation.z = sg > 0 ? -Math.PI / 2 : Math.PI / 2;
    a.frustumCulled = false;
    g.add(a);
    return a;
  });

  let slid = 0, caLevel = 0, open = 0, tension = 0;

  const sim: Sim = {
    group: g,
    set(i: number) { steps.set(i); },
    tick(dt, time) {
      steps.tick(dt);
      const at = steps.at, k = steps.k();
      const sick = STATE.scenario.disease;
      const o = STATE.outcome;

      // Calcium: released at step 3, held through the pull, pumped back at step 7.
      const target = at < 3 ? 0 : at === 3 ? steps.span(0.15, 0.8) : at < 7 ? 1 : 1 - steps.span(0.1, 0.9);
      caLevel += (target - caLevel) * (1 - Math.exp(-dt * 4));
      const floor = sick ? clamp((o.calcium - 1) / 2.6, 0, 0.45) : 0.02;
      caLevel = Math.max(caLevel, floor);
      open = at === 3 ? Math.sin(Math.PI * clamp(k * 1.2, 0, 1)) : 0;

      // Sliding: the thin filaments and their Z-discs come in during the pull and go back on relaxing.
      const want = at < 5 ? 0 : at === 5 ? steps.span(0.1, 1) : at < 7 ? 1 : 1 - steps.span(0.25, 1);
      slid += (want - slid) * (1 - Math.exp(-dt * 3.2));
      const d = slid * SLIDE * (1 - 0.45 * (STATE.outcome.force < 60 && sick ? 0.5 : 0));
      for (const p of moving) {
        const sg = p.tag!.includes('L') ? 1 : -1;
        p.pivot.position.copy(home.get(p)!);
        p.pivot.position.x += sg * d;
      }
      for (const p of springs) p.pivot.scale.x = clamp((Z0 - AEND - d) / (Z0 - AEND), 0.25, 1);
      // Tropomyosin rolls aside when calcium is on the troponin.
      const rolled = at >= 4 ? (at === 4 ? steps.span(0.1, 0.8) : at < 7 ? 1 : 1 - steps.span(0.3, 1)) : 0;
      for (const p of twist) p.pivot.rotation.x = rolled * THREE.MathUtils.degToRad(25) * (p.tag!.includes('L') ? 1 : -1);
      for (const p of troponin) glow(p, new THREE.Color(CA), rolled * 0.5);

      // Heads lean into the stroke while the filaments are moving.
      const stroke = at === 5 ? Math.sin(time * 7) * 0.5 + 0.5 : 0;
      for (const p of heads) {
        const n = Number(p.tag!.slice(1)) || 0;
        const phase = (Math.sin(time * 6 + n * 1.6) * 0.5 + 0.5) * stroke;
        p.pivot.rotation.x = phase * 0.5 * (p.tag!.startsWith('L') ? 1 : -1);
        glow(p, new THREE.Color(0xff8a5c), phase * 0.35);
      }

      // Gates, pumps and tubule light up when they are doing something.
      for (const p of ryr) glow(p, new THREE.Color(CA), open * 1.2);
      for (const p of serca) glow(p, new THREE.Color(ATP), at === 7 ? 0.8 : 0);
      for (const p of tube) glow(p, new THREE.Color(0x6fa8dc), at === 2 ? Math.sin(Math.PI * clamp(k * 1.4, 0, 1)) * 0.9 : 0);
      for (const p of membrane) glow(p, new THREE.Color(at === 2 ? 0x6fa8dc : TEAR), at === 2 ? steps.span(0, 0.6) * 0.5 : 0);

      calcium.share = at === 3 ? clamp(k * 2, 0, 1) * 0.9 : at > 3 && at < 7 ? 0.55 : 0;
      calcium.speed = 1.4;
      backCa.share = at === 7 ? 0.8 : 0;
      backCa.speed = 0.9;
      fuel.share = at >= 1 ? 0.8 : 0.15;
      fuel.speed = 0.45;
      atp.share = at >= 1 ? (at === 5 || at === 7 ? 1 : 0.5) : 0.1;
      atp.speed = 0.8;

      // Duchenne: no dystrophin, a complex that has fallen away, tears, and scar between the fibres.
      const missing = sick ? 1 - clamp(o.dystrophin / 60, 0, 1) : 0;
      fade(dystrophin, 1 - missing);
      for (const p of dgc) {
        p.pivot.position.copy(home.get(p)!);
        p.pivot.position.y -= missing * 0.6;
        p.pivot.rotation.z = missing * 0.25;
      }
      tension = lerp(tension, at === 6 ? 1 : 0, 1 - Math.exp(-dt * 3));
      const harm = sick ? clamp(1 - o.protection, 0, 1) * tension : 0;
      tears.count = Math.round(harm * 14);
      for (let i = 0; i < tears.count; i++) {
        const x = ((i * 3.9) % 25) - 12.5, y = -2.4 + ((i * 1.7) % 5);
        const s = (0.65 + 0.35 * Math.sin(time * 5 + i)) * clamp(harm * 1.5, 0, 1);
        tears.setMatrixAt(i, mtx.makeScale(s, s, s).setPosition(B(x, y, MEM)));
      }
      tears.instanceMatrix.needsUpdate = true;
      leak.share = harm * 0.8;
      leak.speed = 1.1;
      out.share = harm * 0.6;
      out.speed = 0.7;
      const grown = sick ? clamp((o.scar - 0.08) / 0.5, 0, 1) : 0;
      fade(scar, grown);
      for (const p of mito) glow(p, new THREE.Color(sick ? TEAR : ATP), sick ? 0.15 : 0.05 + (at >= 1 ? 0.25 : 0));

      // Force out of the Z-discs, longer when the muscle is making more of it.
      const pull = (at === 5 ? steps.span(0.3, 1) : at === 6 ? 1 : at === 7 ? 1 - steps.span(0, 0.6) : 0) * (sick ? o.force / 100 : 1);
      arrows.forEach((a, i) => {
        const sg = i ? 1 : -1;
        a.visible = pull > 0.02;
        a.scale.setScalar(clamp(pull, 0.001, 1));
        a.position.copy(B(sg * (Z0 + 1.6 + pull * 1.2 - d * 0), 0.4, 0));
        (a.material as THREE.MeshStandardMaterial).opacity = clamp(pull, 0, 1);
        (a.material as THREE.MeshStandardMaterial).transparent = true;
      });

      for (const dots of [calcium, backCa, fuel, atp, leak, out]) dots.tick(dt, time);
    },
    play(on) { steps.playing = on; },
    step() { return steps.at; },
    readout() {
      const o = STATE.outcome, sick = STATE.scenario.disease;
      const ca = (0.1 + caLevel * 9.9).toFixed(1);
      const len = (2.8 - (slid * SLIDE * 2) / 10).toFixed(2);
      return `Calcium ${ca} µM · sarcomere ${len} µm · ${sick ? `membrane protection ${Math.round(o.protection * 100)}%` : 'membrane intact'}`;
    },
  };
  return sim;
}

/* ---------------- One cross-bridge, five steps ---------------- */

const JOINT = -5.2, LEVER = 2.2, STROKE = 1.25;

function bridge(m: Model): Sim {
  const g = base(m);
  const steps = new Steps([2.0, 2.0, 2.4, 2.2, 2.6]);
  const ids = ['0', '1', '2'];
  const parts = ids.map((id) => ({
    id,
    lever: m.pieces.filter((p) => p.tag === `lever${id}`),
    motor: m.pieces.filter((p) => p.tag === `motor${id}`),
  }));
  const thin = m.pieces.filter((p) => ['actin', 'tropomyosin', 'troponin'].includes(p.part));
  const blocker = m.pieces.filter((p) => p.tag === 'blocker');
  const home = new Map(m.pieces.map((p) => [p, p.origin.clone()]));
  const nucleotide = new Dots(g, 40, ATP, 0.16, (u, s, out) => {
    const head = [-STROKE * 0, 0, 0][0];
    const from = B(head + (s[0] - 0.5) * 9, -3 - s[1] * 3, JOINT + LEVER + 0.7);
    const to = B(head + 0.32, -0.56, JOINT + LEVER + 0.7);
    out.copy(from).lerp(to, smooth(u));
  });
  const spent = new Dots(g, 40, CK, 0.14, (u, s, out) => {
    const from = B(0.32, -0.56, JOINT + LEVER + 0.7);
    out.copy(from).lerp(B((s[0] - 0.5) * 9, -3 - s[1] * 3, JOINT + LEVER + 2.4), smooth(u));
  });

  // The filament keeps the ground each stroke gains, and wraps after one actin repeat (36 nm)
  // so it never slides out of the view.
  const REPEAT = 9;
  let swung = 0, lifted = 0, shift = 0, travel = 0, strokes = 0, counted = false;

  const swing = (ps: Piece[], angle: number, drop: number) => {
    for (const p of ps) {
      const pivot = new THREE.Vector3(home.get(p)!.x, B(0, 0, JOINT).y, home.get(p)!.z);
      q.setFromAxisAngle(new THREE.Vector3(0, 0, 1), 0);
      p.pivot.rotation.set(angle, 0, 0);
      // Turn about the joint, not about the piece's own origin.
      const o = home.get(p)!.clone().sub(pivot);
      const rotated = o.clone().applyAxisAngle(new THREE.Vector3(1, 0, 0), angle);
      p.pivot.position.copy(pivot).add(rotated);
      p.pivot.position.y -= drop;
    }
  };

  return {
    group: g,
    set(i) { steps.set(i); },
    tick(dt, time) {
      steps.tick(dt);
      const at = steps.at;
      const on = STATE.scenario.on.includes('myosin') && STATE.scenario.disease;
      show(blocker, on);
      // Cocked at -0.5 rad, post-stroke at +0.45 rad; the head lifts off while it resets.
      const want = at <= 1 ? 0.45 : at === 2 ? -0.5 : at === 3 ? -0.5 : lerp(-0.5, 0.45, steps.span(0.2, 0.95));
      const off = at === 1 ? steps.span(0.1, 0.9) : at === 2 ? 1 : at === 3 ? 1 - steps.span(0.2, 0.9) : 0;
      swung += (want - swung) * (1 - Math.exp(-dt * 6));
      lifted += (off - lifted) * (1 - Math.exp(-dt * 5));
      parts.forEach((p, i) => {
        // With the drug on, the middle head stays back and never pulls.
        const stuck = on && i === 1;
        const angle = stuck ? -0.5 : swung;
        const drop = (stuck ? 1 : lifted) * 0.55;
        swing(p.lever, angle, drop);
        swing(p.motor, angle, drop);
        for (const q2 of p.motor) glow(q2, new THREE.Color(stuck ? DRUG : 0xff8a5c), at === 4 && !stuck ? 0.5 : 0.1);
      });
      const slip = on ? 0.72 : 1;  // a head held back by the drug contributes nothing to the stroke
      const want2 = at === 4 ? steps.span(0.2, 0.95) * STROKE * slip : 0;
      shift += (want2 - shift) * (1 - Math.exp(-dt * 6));
      if (at === 4 && steps.k() > 0.98 && !counted) { counted = true; strokes++; }
      if (at !== 4 && counted) { counted = false; travel = (travel + shift) % REPEAT; shift = 0; }
      for (const p of thin) {
        p.pivot.position.copy(home.get(p)!);
        p.pivot.position.x += travel + shift;
      }
      nucleotide.share = at === 1 ? 0.8 : 0;
      nucleotide.speed = 1.6;
      spent.share = at === 3 || at === 4 ? 0.7 : 0;
      spent.speed = 1.3;
      spent.paint(at === 3 ? 0xf08a3c : CK);
      nucleotide.tick(dt, time);
      spent.tick(dt, time);
    },
    play(on) { steps.playing = on; },
    step() { return steps.at; },
    readout() {
      const on = STATE.scenario.on.includes('myosin') && STATE.scenario.disease;
      const names = ['attached, no fuel', 'ATP bound, head free', 'ATP split, head cocked', 'bound, phosphate leaving', 'stroke'];
      const stroke = STROKE * 4 * (on ? 0.72 : 1);
      return `${names[steps.at]} · ${stroke.toFixed(1)} nm per stroke · ${strokes} stroke${strokes === 1 ? '' : 's'}, ${(strokes * stroke).toFixed(0)} nm and one ATP each${on ? ' · one head held back by the drug' : ''}`;
    },
  };
}

/* ---------------- The membrane: damage, and where drugs act ---------------- */

function membrane(m: Model): Sim {
  const g = base(m);
  const steps = new Steps([2.6, 3.0, 3.4, 3.2, 3.4, 4.0]);
  const full = m.pieces.filter((p) => p.tag === 'full');
  const exon = m.pieces.filter((p) => p.tag === 'exon');
  const micro = m.pieces.filter((p) => p.tag === 'micro');
  const complex = m.pieces.filter((p) => ['dystroglycan', 'sarcoglycan', 'syntrophin', 'nnos'].includes(p.part));
  const pull = m.pieces.filter((p) => p.tag === 'pull');
  const patch = m.pieces.filter((p) => p.part === 'patch');
  const vector = m.pieces.filter((p) => p.part === 'vector');
  const immune = m.pieces.filter((p) => p.part === 'immune');
  const scar = m.pieces.filter((p) => p.part === 'scar');
  const hdac = m.pieces.filter((p) => p.part === 'hdac');
  const channel = m.pieces.filter((p) => p.part === 'channel');
  const skipped = m.pieces.filter((p) => p.tag === 'e51');
  const membranePieces = m.pieces.filter((p) => p.part === 'membrane');
  const home = new Map(m.pieces.map((p) => [p, p.origin.clone()]));

  const inflow = new Dots(g, 160, CA, 0.2, (u, s, out) => {
    const x = -9 + s[0] * 18;
    out.copy(B(x, -2 + s[1] * 4, -3.5)).lerp(B(x, -2 + s[1] * 4, 4), smooth(u));
  });
  const leaked = new Dots(g, 80, CK, 0.19, (u, s, out) => {
    const x = -9 + s[0] * 18;
    out.copy(B(x, -2 + s[1] * 4, 0.4)).lerp(B(x, -2 + s[1] * 4, -6), smooth(u));
  });
  const tears = new THREE.InstancedMesh(new THREE.SphereGeometry(0.7, 14, 10),
    new THREE.MeshStandardMaterial({ color: TEAR, emissive: TEAR, emissiveIntensity: 0.8, roughness: 0.4, transparent: true }), 8);
  tears.frustumCulled = false;
  g.add(tears);

  let strain = 0, missing = 0, built = 0;

  return {
    group: g,
    set(i) { steps.set(i); },
    tick(dt, time) {
      steps.tick(dt);
      const at = steps.at, k = steps.k();
      const s = STATE.scenario, o = STATE.outcome;
      const treating = at === 5;
      const sick = s.disease || at >= 1;
      const acts = (id: string) => treating && s.on.includes(id) && s.disease;

      // How much dystrophin there is: full length from skipping, a short one from gene transfer.
      const fullShare = treating ? clamp(((acts('skip') ? 3 : 0) + (acts('nextskip') ? 15 : 0) + (acts('readthrough') ? 5 : 0)) / 6, 0, 1)
        : sick ? 0 : 1;
      const microShare = treating && (acts('genetx') || acts('nextgene')) ? 1 : 0;
      missing = lerp(missing, 1 - clamp(fullShare + microShare, 0, 1), 1 - Math.exp(-dt * 3));
      fade(full, sick ? clamp(fullShare, 0, 1) : 1);
      fade(exon, sick && acts('skip') ? 0 : sick ? clamp(fullShare, 0, 1) : 1);
      fade(micro, microShare);
      fade(skipped, acts('skip') || acts('nextskip') ? 0 : 1);
      show(patch, acts('skip') || acts('nextskip'));
      show(vector, acts('genetx') || acts('nextgene'));
      for (const p of hdac) glow(p, new THREE.Color(DRUG), acts('givinostat') ? 1 : 0);
      for (const p of immune) glow(p, new THREE.Color(DRUG), acts('steroid') || acts('vamorolone') ? 0.9 : 0);

      // The complex falls away when there is nothing holding it.
      for (const p of complex) {
        p.pivot.position.copy(home.get(p)!);
        p.pivot.position.y -= missing * (p.part === 'nnos' || p.part === 'syntrophin' ? 2.2 : 0.7);
        p.pivot.rotation.z = missing * (p.part === 'sarcoglycan' ? 0.5 : 0.2);
      }
      // The filament pulls, over and over.
      strain = (Math.sin(time * 1.6) * 0.5 + 0.5) * (at >= 2 ? 1 : at === 0 ? 0.5 : 0.25);
      for (const p of pull) {
        p.pivot.position.copy(home.get(p)!);
        p.pivot.position.x -= strain * 0.9;
      }
      const harm = clamp(missing, 0, 1) * strain * (at >= 2 ? 1 : 0.15) * (treating ? 1 - (s.disease ? o.protection : 1) : 1);
      tears.count = at >= 2 ? Math.round(clamp(harm * 8, 0, 8)) : 0;
      for (let i = 0; i < tears.count; i++) {
        const x = -8 + ((i * 3.3) % 16), y = -1.5 + ((i * 1.9) % 3);
        const sc = (0.7 + 0.3 * Math.sin(time * 6 + i)) * clamp(harm * 1.4, 0, 1);
        tears.setMatrixAt(i, mtx.makeScale(sc, sc, sc).setPosition(B(x, y, 0)));
      }
      tears.instanceMatrix.needsUpdate = true;
      for (const p of membranePieces) glow(p, new THREE.Color(TEAR), harm * 0.5);
      for (const p of channel) glow(p, new THREE.Color(CA), harm * 0.9);
      inflow.share = at >= 2 ? clamp(harm * 1.2, 0, 1) * 0.8 : 0;
      inflow.speed = 1.1;
      leaked.share = at >= 2 ? clamp(harm, 0, 1) * 0.5 : 0;
      leaked.speed = 0.8;
      show(immune, at >= 3);
      built = lerp(built, at === 4 ? 1 : at === 5 ? clamp((o.scar - 0.08) / 0.5, 0, 1) : at >= 3 ? 0.25 : 0, 1 - Math.exp(-dt * 2));
      fade(scar, built);
      inflow.tick(dt, time);
      leaked.tick(dt, time);
      if (at === 3) for (const p of immune) p.pivot.position.copy(home.get(p)!).addScaledVector(B(0, 0, 1), smooth(k) * 1.4);
    },
    play(on) { steps.playing = on; },
    step() { return steps.at; },
    readout() {
      const o = STATE.outcome, s = STATE.scenario;
      if (!s.disease && steps.at < 1) return 'Healthy: dystrophin spreads each pull across the membrane';
      return `Dystrophin ${o.dystrophin < 1 ? '<1' : o.dystrophin.toFixed(0)}% of normal · membrane protection ${Math.round(o.protection * 100)}% · tearing ${o.tears.toFixed(1)}× healthy`;
    },
  };
}

export const SIMS: Sims = { sarcomere, bridge, membrane };
