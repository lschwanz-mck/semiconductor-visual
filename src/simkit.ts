/** Building blocks for the animations in sims.ts. */
import * as THREE from 'three';
import type { Model, Piece } from './viewer';

/** Blender is z-up, three.js is y-up. Takes Blender's coordinates. */
export const B = (x: number, y: number, z: number) => new THREE.Vector3(x, z, -y);

export interface Sim {
  group: THREE.Group;
  set(value: number): void;
  tick(dt: number, time: number): void;
  /** One short line describing the current state. */
  readout?(): string;
  /** Adjust colours that would be lost against a dark page. */
  dark?(on: boolean): void;
  /** SVG for the tab marked `diagram` in site.json. */
  diagram?(): string;
}

const rand = (a: number, b: number) => a + Math.random() * (b - a);
export const clamp = THREE.MathUtils.clamp;
export const lerp = THREE.MathUtils.lerp;
const v = new THREE.Vector3(), mtx = new THREE.Matrix4();

/** Instanced dots. Each has a phase `u` in 0..1 and random seeds; `at` turns those into a position. */
export class Dots {
  mesh: THREE.InstancedMesh;
  u: Float32Array;
  seeds: number[][];
  /** Fraction of dots drawn. */
  share = 1;
  speed = 1;

  constructor(group: THREE.Group, count: number, hex: string, radius: number,
    public at: (u: number, s: number[], out: THREE.Vector3, time: number) => void) {
    const mat = new THREE.MeshStandardMaterial({ color: hex, roughness: 0.35, emissive: hex, emissiveIntensity: 0.35 });
    this.mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(radius, 14, 10), mat, count);
    this.mesh.frustumCulled = false;
    this.u = Float32Array.from({ length: count }, () => Math.random());
    this.seeds = Array.from({ length: count }, () => [Math.random(), Math.random(), Math.random(), rand(0.75, 1.25)]);
    group.add(this.mesh);
  }

  paint(hex: string) {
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
export const drift = (seed: number, time: number, k: number) => Math.sin(time * (0.7 + seed) + seed * 40 + k * 2.1);

/** A group for things the animation adds to the model. */
export function base(model: Model) {
  const group = new THREE.Group();
  model.root.add(group);
  return group;
}

const smooth = (k: number) => THREE.MathUtils.smoothstep(k, 0, 1);
/** Progress through the part of a stage between a and b, eased. */
export const span = (k: number, a: number, b: number) => smooth(clamp((k - a) / (b - a), 0, 1));

/** A process shown in stages. Choosing a stage plays it once; choosing it again replays it. */
export class Stages {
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
  /** Shift pieces from where they were modelled, in Blender's axes. Works while the model is taken apart too. */
  move(tag: string, x: number, y: number, z: number) {
    for (const p of this.m.tagged(tag)) p.pivot.position.copy(p.origin).addScaledVector(p.explode, this.m.apart).add(B(x, y, z));
  }
}

/** Set a piece's own glow. Hover highlighting is layered on top of it. */
export function glow(p: Piece, color: THREE.Color, strength: number) {
  const g = (p.mat.userData.glow ??= { color: new THREE.Color(), strength: 0 });
  g.color.copy(color);
  g.strength = strength;
}

/* ---------- Diagrams: 280 by 118, styled under `.figure` in style.css ---------- */

const W = 280, H = 118;
export const svg = (label: string, body: string) =>
  `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${label}">${body}</svg>`;
export const line = (d: string, cls = 'band') => `<path class="${cls}" d="${d}"/>`;
export const text = (x: number, y: number, s: string, anchor = 'start') => `<text x="${x}" y="${y}" text-anchor="${anchor}">${s}</text>`;
export const dot = (x: number, y: number, cls = 'e') => `<circle class="${cls}" cx="${x}" cy="${y}" r="4"/>`;
