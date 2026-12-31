import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

/** A model that moves. Each app supplies its own, keyed by stop id. */
export interface Sim {
  group: THREE.Group;
  set(value: number): void;
  tick(dt: number, time: number): void;
  /** One short line describing the current state. */
  readout?(): string;
  /** Run or hold the step the model is playing. */
  play?(on: boolean): void;
  /** The step being played now, when the model plays itself through a sequence. */
  step?(): number;
  /** Lighten carriers that float against the page, so they show on a dark one. */
  dark?(on: boolean): void;
  /** SVG for a figure beside the text. */
  diagram?(): string;
}

/** What the viewer needs to know about a model. Each app's own stop type extends this. */
export interface ViewStop {
  id: string;
  /** Opening camera azimuth and elevation in degrees. Keep in step with the Blender builder. */
  view?: [number, number];
  open?: boolean;
  /** Extra height to keep in frame above the model, for falling or rising particles. */
  headroom?: number;
  /** Use a fixed frame, so nothing jumps between stops that hand over to one another. */
  frame?: boolean;
  portal?: string;
}

export type Sims = Record<string, ((m: Model) => Sim) | undefined>;

/** Model urls by stop id. Each app passes its own, so one app's models never land in the other's bundle. */
export type Files = Record<string, string>;

/** Turn a `import.meta.glob` result into that map. */
export const byName = (found: Record<string, string>): Files =>
  Object.fromEntries(Object.entries(found).map(([path, url]) => [path.split('/').pop()!.replace('.glb', ''), url]));

export const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Blender is z-up, three.js is y-up. */
export const B = (x: number, y: number, z: number) => new THREE.Vector3(x, z, -y);

export interface Piece {
  part: string;
  tag?: string;
  pivot: THREE.Group;
  mesh: THREE.Mesh;
  mat: THREE.MeshPhysicalMaterial;
  origin: THREE.Vector3;
  explode: THREE.Vector3;
  opacity: number;
  shown: number;
}

export class Model {
  root = new THREE.Group();
  pieces: Piece[] = [];
  markers = new Map<string, { piece: Piece; local: THREE.Vector3 }>();
  sphere = new THREE.Sphere();
  sim?: Sim;
  apart = 0;
  apartTarget = 0;
  floor = 0;

  constructor(public stop: ViewStop, scene: THREE.Group, sims: Sims = {}) {
    const meshes: THREE.Mesh[] = [];
    scene.updateMatrixWorld(true);
    scene.traverse((o) => { if ((o as THREE.Mesh).isMesh) meshes.push(o as THREE.Mesh); });
    for (const mesh of meshes) {
      // Compression can nest the mesh below the node that carries Blender's custom properties.
      let node: THREE.Object3D | null = mesh;
      while (node && !node.userData.part) node = node.parent;
      if (!node) continue;
      const data = node.userData;
      const origin = B(...(data.origin as [number, number, number]));
      const explode = B(...(data.ex as [number, number, number]));
      const pivot = new THREE.Group();
      pivot.position.copy(origin);
      const world = mesh.matrixWorld.clone();
      const mat = (mesh.material as THREE.MeshPhysicalMaterial).clone();
      mat.side = mat.opacity < 1 ? THREE.FrontSide : THREE.DoubleSide;
      mat.depthWrite = mat.opacity === 1;
      mesh.removeFromParent();
      world.premultiply(new THREE.Matrix4().makeTranslation(-origin.x, -origin.y, -origin.z));
      world.decompose(mesh.position, mesh.quaternion, mesh.scale);
      mesh.material = mat;
      mesh.castShadow = mat.opacity === 1;
      mesh.receiveShadow = mat.opacity === 1;
      pivot.add(mesh);
      this.root.add(pivot);
      const piece: Piece = { part: data.part, tag: data.tag, pivot, mesh, mat, origin, explode, opacity: mat.opacity, shown: 1 };
      mesh.userData.piece = piece;
      this.pieces.push(piece);
      if (data.marker) this.markers.set(data.part, { piece, local: B(...(data.marker as [number, number, number])).sub(origin) });
    }
    if (stop.open) this.apart = this.apartTarget = 1;
    this.place(this.apart);
    this.measure();
    this.sim = sims[stop.id]?.(this);
  }

  tagged(tag: string) { return this.pieces.filter((p) => p.tag === tag); }

  place(e: number) {
    for (const p of this.pieces) p.pivot.position.copy(p.origin).addScaledVector(p.explode, e);
  }

  measure() {
    const box = new THREE.Box3().setFromObject(this.root);
    this.floor = this.stop.frame ? 0 : box.min.y;
    // Stops that hand over to one another share a frame, so nothing jumps between them.
    if (this.stop.frame) box.set(B(-4.5, 2.8, 0), B(4.5, -2.8, 8.4));
    box.max.y += this.stop.headroom ?? 0;
    box.getBoundingSphere(this.sphere);
  }

  marker(part: string, out: THREE.Vector3) {
    const m = this.markers.get(part);
    // Follows a piece that moves or shrinks, but not its spin: the marker would circle out of sight.
    return m ? out.copy(m.local).multiply(m.piece.pivot.scale).add(m.piece.pivot.position) : null;
  }

  dispose() {
    this.root.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); }
    });
  }
}

type Tween = { t: number; time: number; step: (k: number) => void; done: () => void };
const ease = (k: number) => (k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2);

export class Viewer {
  renderer: THREE.WebGLRenderer;
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(30, 1, 0.1, 400);
  controls: OrbitControls;
  model?: Model;
  selected: string | null = null;
  hovered: string | null = null;
  onPick: (part: string | null) => void = () => {};
  onHover: (part: string | null, x: number, y: number) => void = () => {};
  onFrame: () => void = () => {};
  /** Called when the user turns or zooms the model by hand. */
  onMoved: () => void = () => {};
  dark = false;
  /** Screen area not covered by panels, in pixels. */
  free = { left: 0, right: 0, top: 0, bottom: 0 };

  private loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  private raw = new Map<string, Promise<ArrayBuffer>>();
  private key = new THREE.DirectionalLight(0xffffff, 1.7);
  private ground = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.ShadowMaterial({ opacity: 0.16 }));
  private tweens = new Set<Tween>();
  private ray = new THREE.Raycaster();
  private turning = false;
  private clock = 0;
  private ticket = 0;

  constructor(private canvas: HTMLCanvasElement, private sims: Sims = {}, private files: Files = {}) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.scene.environment = new THREE.PMREMGenerator(this.renderer).fromScene(studio(), 0.02).texture;
    this.scene.environmentIntensity = 0.8;
    this.key.castShadow = true;
    this.key.shadow.mapSize.set(1536, 1536);
    this.key.shadow.radius = 5;
    this.key.shadow.normalBias = 0.04;
    this.ground.rotation.x = -Math.PI / 2;
    this.ground.receiveShadow = true;
    this.scene.add(this.key, this.key.target, this.ground);

    this.controls = new OrbitControls(this.camera, canvas);
    Object.assign(this.controls, { enableDamping: true, dampingFactor: 0.08, maxPolarAngle: Math.PI * 0.94, zoomSpeed: 0.8 });
    this.controls.addEventListener('start', () => {
      this.stopTweens();
      this.turning = true;
    });
    this.controls.addEventListener('change', () => {
      if (this.turning) { this.turning = false; this.onMoved(); }
    });
    this.controls.addEventListener('end', () => { this.turning = false; });

    let down = { x: 0, y: 0 };
    canvas.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY }; });
    canvas.addEventListener('pointerup', (e) => {
      if (e.button === 0 && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 6) this.onPick(this.pick(e));
    });
    canvas.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch' || e.buttons) return;
      this.hovered = this.pick(e);
      canvas.style.cursor = this.hovered ? 'pointer' : 'grab';
      this.onHover(this.hovered, e.clientX, e.clientY);
    });
    canvas.addEventListener('pointerleave', () => { this.hovered = null; this.onHover(null, 0, 0); });
    this.renderer.setAnimationLoop((now) => this.frame(now));
  }

  resize() {
    const { clientWidth: w, clientHeight: h } = this.canvas;
    if (!w || !h) return;
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    const f = this.free;
    this.camera.setViewOffset(w, h, (f.right - f.left) / 2, (f.bottom - f.top) / 2, w, h);
    this.camera.updateProjectionMatrix();
  }

  private pick(e: PointerEvent): string | null {
    if (!this.model) return null;
    const r = this.canvas.getBoundingClientRect();
    // setViewOffset is baked into the projection matrix, so plain screen coordinates work.
    const p = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    this.ray.setFromCamera(p, this.camera);
    const hits = this.ray.intersectObjects(this.model.pieces.filter((q) => q.mesh.visible).map((q) => q.mesh), false);
    if (!hits.length) return null;
    // Look through glass when something solid lies behind it.
    const solid = hits.find((h) => (h.object.userData.piece as Piece).opacity > 0.5);
    return ((solid ?? hits[0]).object.userData.piece as Piece).part;
  }

  private fetch(id: string) {
    let p = this.raw.get(id);
    if (!p) {
      p = fetchBuffer(this.files[id]);
      p.catch(() => this.raw.delete(id));
      this.raw.set(id, p);
    }
    return p;
  }

  preload(id?: string) { if (id) this.fetch(id).catch(() => {}); }

  private home(stop: ViewStop) {
    const m = this.model!;
    const [az, el] = (stop.view ?? [32, 26]).map(THREE.MathUtils.degToRad);
    const { clientWidth: w, clientHeight: h } = this.canvas;
    const fw = Math.max(120, w - this.free.left - this.free.right), fh = Math.max(120, h - this.free.top - this.free.bottom);
    const half = THREE.MathUtils.degToRad(this.camera.fov / 2);
    const fit = Math.min(fh, fw * 1.12) / h;
    const dist = (m.sphere.radius * 0.93) / Math.sin(half) / fit;
    const dir = new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
    return { target: m.sphere.center.clone(), dist, dir };
  }

  async show(stop: ViewStop, move: 'in' | 'out' | 'cut') {
    const ticket = ++this.ticket;
    this.stopTweens();
    const buffer = this.fetch(stop.id);
    if (this.model && !still) {
      const portal = move === 'in' && this.model.stop.portal ? this.model.marker(this.model.stop.portal, new THREE.Vector3()) : null;
      const from = this.controls.target.clone(), offset = this.camera.position.clone().sub(from);
      const to = portal ?? from, zoom = move === 'in' ? 0.22 : move === 'out' ? 1.9 : 1;
      await this.tween(move === 'cut' ? 180 : 620, (k) => {
        this.controls.target.lerpVectors(from, to, Math.min(1, k * 1.4));
        this.camera.position.copy(offset).multiplyScalar(zoom ** k).add(this.controls.target);
        this.canvas.style.opacity = String(1 - Math.max(0, k - 0.45) / 0.55);
      });
      if (ticket !== this.ticket) return false;
    }
    const gltf = await this.loader.parseAsync((await buffer).slice(0), '');
    if (ticket !== this.ticket) return false;
    if (this.model) { this.scene.remove(this.model.root); this.model.dispose(); }
    this.selected = this.hovered = null;
    const model = (this.model = new Model(stop, gltf.scene, this.sims));
    this.scene.add(model.root);
    this.paint();
    this.light();

    const { target, dist, dir } = this.home(stop);
    this.controls.minDistance = dist * 0.12;
    this.controls.maxDistance = dist * 2.4;
    const start = move === 'in' ? 2 : move === 'out' ? 0.35 : 1.08;
    this.controls.target.copy(target);
    const put = (k: number) => {
      this.camera.position.copy(dir).multiplyScalar(dist * start ** (1 - k)).add(target);
      this.canvas.style.opacity = String(Math.min(1, k * 2));
    };
    if (still) put(1);
    else { put(0); void this.tween(900, put); }
    return true;
  }

  private light() {
    const { center: c, radius: r } = this.model!.sphere;
    this.key.position.set(c.x - r * 0.9, c.y + r * 2.4, c.z + r * 1.3);
    this.key.target.position.copy(c);
    const cam = this.key.shadow.camera;
    Object.assign(cam, { left: -r * 1.5, right: r * 1.5, top: r * 1.5, bottom: -r * 1.5, near: 0.1, far: r * 6 });
    cam.updateProjectionMatrix();
    this.ground.position.y = this.model!.floor - 0.02;
    // At atomic scale there is no table to cast a shadow on.
    this.ground.visible = !['crystal', 'atom'].includes(this.model!.stop.id);
  }

  setDark(dark: boolean) {
    this.dark = dark;
    this.paint();
  }

  /** Adjust the few things that depend on the page behind the model. */
  private paint() {
    (this.ground.material as THREE.ShadowMaterial).opacity = this.dark ? 0.42 : 0.16;
    this.scene.environmentIntensity = this.dark ? 0.9 : 0.8;
    for (const p of this.model?.pieces ?? []) if (p.part === 'cell') p.mat.color.set(this.dark ? '#dfe9e5' : '#1b2a27');
    this.model?.sim?.dark?.(this.dark);
  }

  /** Return to the opening view. */
  reset() {
    if (!this.model) return;
    const { target, dist, dir } = this.home(this.model.stop);
    this.moveTo(target, dir.multiplyScalar(dist).add(target));
  }

  private moveTo(target: THREE.Vector3, position: THREE.Vector3) {
    this.stopTweens();
    const t0 = this.controls.target.clone(), p0 = this.camera.position.clone();
    void this.tween(still ? 1 : 700, (k) => {
      this.controls.target.lerpVectors(t0, target, k);
      this.camera.position.lerpVectors(p0, position, k);
    });
  }

  select(part: string | null) {
    if (!this.model) return;
    const had = this.selected;
    this.selected = part;
    if (!part) { if (had) this.reset(); return; }
    const box = new THREE.Box3();
    for (const p of this.model.pieces) if (p.part === part) box.expandByObject(p.mesh);
    const s = box.getBoundingSphere(new THREE.Sphere());
    const { target, dist } = this.home(this.model.stop);
    // Lean toward the part, but keep enough around it to show where it sits.
    const goal = target.clone().lerp(s.center, 0.6);
    const d = THREE.MathUtils.clamp((dist * s.radius * 1.5) / this.model.sphere.radius, dist * 0.6, dist);
    const dir = this.camera.position.clone().sub(this.controls.target).normalize();
    this.moveTo(goal, dir.multiplyScalar(d).add(goal));
  }

  takeApart(on: boolean) {
    if (!this.model) return;
    const m = this.model;
    m.apartTarget = on ? 1 : 0;
    if (this.selected) return;
    // Frame the finished arrangement now, so camera and parts move together.
    m.place(m.apartTarget);
    m.measure();
    m.place(m.apart);
    this.reset();
  }

  /** Project a part's marker to CSS pixels. Parts that are not on screen yet have none. */
  project(part: string) {
    const v = this.model?.marker(part, new THREE.Vector3());
    if (!v || !this.model!.pieces.some((p) => p.part === part && p.mesh.visible)) return null;
    v.project(this.camera);
    return v.z > 1 ? null : { x: ((v.x + 1) / 2) * this.canvas.clientWidth, y: ((1 - v.y) / 2) * this.canvas.clientHeight };
  }

  private tween(time: number, step: (k: number) => void) {
    return new Promise<void>((done) => { this.tweens.add({ t: 0, time, step, done }); });
  }

  private stopTweens() {
    // Canvas opacity is animated too, so an interrupted fade must not leave it hidden.
    for (const t of this.tweens) t.done();
    this.tweens.clear();
    this.canvas.style.opacity = '1';
  }

  private frame(now: number) {
    // Capped so a slow machine runs a little behind rather than jumping; raised from 0.05 so that
    // a heavy model in software rendering does not crawl.
    const dt = Math.min(0.09, (now - this.clock) / 1000);
    this.clock = now;
    for (const t of this.tweens) {
      t.t = Math.min(1, t.t + (dt * 1000) / t.time);
      t.step(ease(t.t));
      if (t.t === 1) { this.tweens.delete(t); t.done(); }
    }
    this.controls.update();
    const m = this.model;
    if (m) {
      if (Math.abs(m.apart - m.apartTarget) > 0.0005) {
        m.apart += (m.apartTarget - m.apart) * (still ? 1 : 1 - Math.exp(-dt * 7));
        if (Math.abs(m.apart - m.apartTarget) <= 0.0005) m.apart = m.apartTarget;
        m.place(m.apart);
        if (m.apart === m.apartTarget) { m.measure(); this.light(); }
      }
      m.sim?.tick(still ? dt * 0.35 : dt, now / 1000);
      const fade = 1 - Math.exp(-dt * 10);
      for (const p of m.pieces) {
        const want = this.selected && p.part !== this.selected ? 0.1 : 1;
        p.shown += (want - p.shown) * fade;
        if (Math.abs(want - p.shown) < 0.004) p.shown = want;
        const o = p.opacity * p.shown, clear = o < 1;
        if (p.mat.transparent !== clear) { p.mat.transparent = clear; p.mat.needsUpdate = true; }
        p.mat.opacity = o;
        // Ghosted solids still write depth, so dense models fade to one clean silhouette.
        p.mat.depthWrite = p.opacity === 1;
        p.mesh.renderOrder = p.shown < 1 ? 5 : p.opacity < 1 ? 3 : 0;
        p.mesh.castShadow = p.opacity === 1 && p.shown > 0.6;
        const hot = this.hovered === p.part && this.selected !== p.part;
        p.mesh.userData.heat = THREE.MathUtils.lerp(p.mesh.userData.heat ?? 0, hot ? 1 : 0, fade);
        tint(p, p.mesh.userData.heat);
      }
    }
    this.onFrame();
    this.renderer.render(this.scene, this.camera);
  }
}

/** A bright photo studio: metals need pale walls and a few dark edges to reflect. */
function studio() {
  const scene = new THREE.Scene();
  const panel = (shade: number, w: number, h: number, x: number, y: number, z: number) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color().setScalar(shade), side: THREE.DoubleSide }));
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    scene.add(m);
  };
  scene.background = new THREE.Color().setScalar(0.62);
  panel(4.5, 9, 9, 0, 10, 0);
  panel(3, 5, 9, -10, 3, 4);
  panel(2.2, 4, 10, 9, 3, 6);
  panel(1.6, 10, 4, 0, 5, -10);
  panel(0.12, 24, 3, 0, -1.5, 11);
  panel(0.12, 3, 14, 11, 0, -3);
  panel(0.3, 24, 24, 0, -9, 0);
  return scene;
}

const warm = new THREE.Color();
function tint(p: Piece, heat: number) {
  const base = (p.mat.userData.glow ??= { color: p.mat.emissive.clone(), strength: p.mat.emissiveIntensity });
  if (heat < 0.01) {
    p.mat.emissive.copy(base.color);
    p.mat.emissiveIntensity = base.strength;
    return;
  }
  warm.copy(base.color).multiplyScalar(base.strength).lerp(p.mat.color, heat * 0.35);
  p.mat.emissive.copy(warm);
  p.mat.emissiveIntensity = 1;
}

/** Set a piece's own glow. Hover highlighting is layered on top of it. */
export function glow(p: Piece, color: THREE.Color, strength: number) {
  const g = (p.mat.userData.glow ??= { color: new THREE.Color(), strength: 0 });
  g.color.copy(color);
  g.strength = strength;
}

async function fetchBuffer(url: string): Promise<ArrayBuffer> {
  if (url.startsWith('data:')) {
    // Browsers block fetch() from file:// pages, and the offline copy inlines its models.
    const bin = atob(url.slice(url.indexOf(',') + 1));
    return Uint8Array.from(bin, (c) => c.charCodeAt(0)).buffer;
  }
  const r = await fetch(url);
  if (!r.ok) throw new Error(`Model request failed: ${r.status}`);
  return r.arrayBuffer();
}
