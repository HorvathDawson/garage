/* ============================================================
   The 3D car on /garage/<car>/3d
   ------------------------------------------------------------
   Draws the parts listed in car3d.ts. The page tells it what to
   show (`show`): the whole car or one system, how far apart, which
   part is lit up. It works out where every part goes, moves the
   camera to fit, and reports taps. Files load a system at a time:
   the body and wheels first, then the rest behind them.
   ============================================================ */

import * as THREE from 'three';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import type { Car3d, Look, Part, System } from './car3d';
import { motionAt } from './carMotion';
import { createStage, reducedMotion } from './modelStage';
import { retry } from './retryImport';

export interface Shown {
  /** Picked system; undefined is the whole car. */
  system?: string;
  /** Picked part. */
  part?: string;
  /** 0 together, 1 apart. */
  apart: number;
  travel: number;
  steering: number;
}

export interface CarStageEvents {
  /** The first picture is up. */
  onReady: () => void;
  /** How many files are still to come, and whether any failed. */
  onProgress: (left: number, failed: boolean) => void;
  onPick: (system: string, part: string) => void;
}

export interface CarStage {
  show: (s: Shown) => void;
  /** Back to the starting view of what is shown. */
  resetView: () => void;
  retry: () => void;
  dispose: () => void;
}

const LOOKS: Record<Look, THREE.MeshStandardMaterialParameters> = {
  paint: { color: 0x3f7a62, metalness: 0.25, roughness: 0.42 },
  steel: { color: 0x7d879c, metalness: 0.45, roughness: 0.5 },
  arm: { color: 0x5f7fb0, metalness: 0.3, roughness: 0.5 },
  cast: { color: 0x9a9489, metalness: 0.35, roughness: 0.6 },
  alloy: { color: 0xa9b1bf, metalness: 0.5, roughness: 0.42 },
  brake: { color: 0xb0483c, metalness: 0.3, roughness: 0.5 },
  shock: { color: 0xe3b83a, metalness: 0.3, roughness: 0.45 },
  spring: { color: 0xd8dbe6, metalness: 0.4, roughness: 0.4 },
  dark: { color: 0x3b4152, metalness: 0.2, roughness: 0.65 },
  wheel: { color: 0xa9aeb8, metalness: 0.6, roughness: 0.4 },
  tyre: { color: 0x1b1c20, metalness: 0, roughness: 0.85 },
  hot: { color: 0xb98a68, metalness: 0.5, roughness: 0.42 },
  cream: { color: 0xe9dfc8, metalness: 0.05, roughness: 0.5 },
  chrome: { color: 0xd3d7de, metalness: 0.8, roughness: 0.25 },
  glass: { color: 0xe8ecf2, metalness: 0.1, roughness: 0.15 },
  leather: { color: 0x7a4b34, metalness: 0, roughness: 0.75 },
  figure: { color: 0x8a93ad, metalness: 0, roughness: 0.9 },
};
const DRAFT = 0x7cc4ff;
const DIM = new THREE.Color(0x222c49);
const FIRST_FILES = ['body', 'wheels'];
const WHOLE_FROM = new THREE.Vector3(-0.85, -1, 0.4).normalize();

interface Drawn {
  part: Part;
  system: System;
  meshes: { mesh: THREE.Mesh; right: boolean }[];
  material: THREE.MeshStandardMaterial;
  color: THREE.Color;
  edges?: THREE.LineBasicMaterial;
  /** A sample of its surface, for fitting it in the picture. */
  points: THREE.Vector3[];
  /** Where it is on its way to, and where it is now. */
  goal: THREE.Vector3;
  offset: THREE.Vector3;
  shown: 'full' | 'dim' | 'off';
  opacity: number;
}

interface Head { id: string; vertices: number; indices: number; bytes: [number, number]; origin: number[]; scale: number }

/** One .bin (scripts/car3d/pack.mjs) → the geometry of each part in it. */
async function loadFile(url: string): Promise<Map<string, THREE.BufferGeometry>> {
  const res = await fetch(url);
  if (!res.ok || !res.body) throw new Error(`${url}: ${res.status}`);
  const [buf] = await Promise.all([
    new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(),
    MeshoptDecoder.ready,
  ]);
  const length = new DataView(buf).getUint32(0, true);
  const heads: Head[] = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, length)));
  let at = 4 + length;
  const next = (bytes: number) => new Uint8Array(buf, (at += bytes) - bytes, bytes);
  return new Map(heads.map((h) => {
    const packed = new Uint8Array(h.vertices * 12);
    MeshoptDecoder.decodeVertexBuffer(packed, h.vertices, 12, next(h.bytes[0]));
    const index = new Uint32Array(h.indices);
    MeshoptDecoder.decodeIndexBuffer(new Uint8Array(index.buffer), h.indices, 4, next(h.bytes[1]));
    const u16 = new Uint16Array(packed.buffer);
    const i8 = new Int8Array(packed.buffer);
    const position = new Float32Array(h.vertices * 3);
    const normal = new Int8Array(h.vertices * 3);
    for (let i = 0; i < h.vertices; i++) {
      for (let k = 0; k < 3; k++) {
        position[i * 3 + k] = h.origin[k] + u16[i * 6 + k] * h.scale;
        normal[i * 3 + k] = i8[i * 12 + 8 + k];
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(position, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(normal, 3, true));
    g.setIndex(new THREE.BufferAttribute(index, 1));
    return [h.id, g];
  }));
}

/** The .bin a part is in. */
const fileOf = (partId: string) => partId.split('/')[0];
const MIRROR = new THREE.Matrix4().makeScale(-1, 1, 1);
/** About 80 points spread over a part. */
function sample(g: THREE.BufferGeometry): THREE.Vector3[] {
  const p = g.getAttribute('position');
  const step = Math.max(1, Math.floor(p.count / 80));
  return Array.from({ length: Math.ceil(p.count / step) }, (_, i) => new THREE.Vector3().fromBufferAttribute(p, i * step));
}
const smooth = (t: number, from: number, to: number) => THREE.MathUtils.smoothstep(t, from, to);
const vec = (a: number[] = [0, 0, 0]) => new THREE.Vector3(...a);

export function mountCar(el: HTMLElement, car: Car3d, events: CarStageEvents): CarStage {
  let disposed = false;
  const stage = createStage(el, () => { disposed = true; });
  const { scene, camera, controls, kick } = stage;
  const canvas = controls.domElement as HTMLCanvasElement;
  const still = reducedMotion();
  stage.status();
  // The car is the page here, so it turns from the first touch.
  controls.enabled = true;
  canvas.style.touchAction = 'none';
  controls.autoRotate = !still;
  controls.autoRotateSpeed = 0.5;
  controls.minDistance = 250;
  controls.maxDistance = 16000;
  camera.near = 60;
  camera.far = 40000;
  const label = stage.caption();
  label.hidden = true;

  const drawn = new Map<string, Drawn>();
  let state: Shown = { apart: 0, travel: 0, steering: 0 };
  let moving = motionAt(0, 0);
  /** Camera on its way: to this target and distance, and direction until the reader turns the car. */
  const aim = { target: new THREE.Vector3(0, 1300, 450), distance: 7000, from: undefined as THREE.Vector3 | undefined, going: false };
  let fitted = 0;

  /* ── Placing parts ── */

  const system = () => car.systems.find((s) => s.id === state.system);

  function goalOf({ part, system: own }: Drawn): THREE.Vector3 {
    const t = state.apart;
    const picked = system();
    if (picked) return own === picked ? vec(part.apart).multiplyScalar(smooth(t, 0, 1)) : new THREE.Vector3();
    // Whole car: the body lifts off first, then everything under it moves out.
    const e = own.id === 'body' ? smooth(t, 0, 0.7) : smooth(t, 0.3, 1);
    return vec(own.apart).addScaledVector(vec(part.apart), own.id === 'suspension' ? 0.8 : own.id === 'body' ? 1 : 0.35).multiplyScalar(e);
  }

  function shownAs({ part, system: own }: Drawn): Drawn['shown'] {
    const picked = system();
    if (!picked) return part.only ? 'off' : 'full';
    return own === picked ? 'full' : picked.with?.includes(part.id) ? 'dim' : 'off';
  }

  function place(d: Drawn) {
    for (const { mesh, right } of d.meshes) {
      mesh.matrix.makeTranslation(d.offset.x, d.offset.y, d.offset.z);
      if (d.part.moves) mesh.matrix.multiply(moving(d.part.moves, right));
      if (right) mesh.matrix.premultiply(MIRROR);
      mesh.matrixWorldNeedsUpdate = true;
    }
  }

  function paint(d: Drawn) {
    const lit = d.part.id === state.part;
    const { material: m, edges } = d;
    const base = d.part.draft ? 0.2 : 1;
    m.opacity = d.opacity * (lit && d.part.draft ? 0.5 : base);
    const clear = m.opacity < 1;
    if (m.transparent !== clear) { m.transparent = clear; m.needsUpdate = true; }
    m.depthWrite = !clear;
    m.color.copy(d.color);
    if (d.shown === 'dim') m.color.lerp(DIM, 0.86);
    m.emissive.set(lit ? 0xf3de40 : 0);
    m.emissiveIntensity = lit ? 0.38 : 0;
    if (edges) edges.opacity = d.opacity * 0.75;
    for (const { mesh } of d.meshes) mesh.visible = d.opacity > 0.01;
  }

  /* ── Camera ── */

  /** Target and distance that fit what is shown, seen from `from`. */
  function fit(from: THREE.Vector3): { target: THREE.Vector3; distance: number } {
    const points = [...drawn.values()].filter((d) => d.shown === 'full').flatMap((d) => {
      const at = d.points.map((p) => p.clone().add(d.goal));
      return d.part.pair ? at.concat(at.map((p) => p.clone().applyMatrix4(MIRROR))) : at;
    });
    if (!points.length) return { target: aim.target.clone(), distance: aim.distance };
    const target = new THREE.Box3().setFromPoints(points).getCenter(new THREE.Vector3());
    const right = new THREE.Vector3().crossVectors(camera.up, from).normalize();
    const up = new THREE.Vector3().crossVectors(from, right);
    const tanV = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * 0.88;
    const tanH = tanV * camera.aspect;
    const seen = points.map((p) => p.sub(target)).map((p) => ({ x: p.dot(right), y: p.dot(up), near: p.dot(from) }));
    // Centre what is seen from here. Near things look bigger, so it takes a few rounds.
    let [x, y, distance] = [0, 0, 0];
    for (let i = 0; i < 4; i++) {
      distance = Math.max(...seen.map((p) => p.near + Math.max(Math.abs(p.x - x) / tanH, Math.abs(p.y - y) / tanV)));
      const middle = (k: 'x' | 'y', at: number) => {
        const ratios = seen.map((p) => (p[k] - at) / (distance - p.near));
        return at + ((Math.min(...ratios) + Math.max(...ratios)) / 2) * distance;
      };
      [x, y] = [middle('x', x), middle('y', y)];
    }
    return { target: target.addScaledVector(right, x).addScaledVector(up, y), distance: distance * 1.02 };
  }

  /** Sends the camera to fit what is shown; `from` also turns it. Otherwise the reader's own zoom and angle are kept. */
  function go(from?: THREE.Vector3) {
    const dir = from ?? camera.position.clone().sub(controls.target).normalize();
    const f = fit(dir);
    const zoom = from || !fitted ? 1 : THREE.MathUtils.clamp(aim.going ? aim.distance / fitted : camera.position.distanceTo(controls.target) / fitted, 0.15, 3);
    fitted = f.distance;
    aim.target.copy(f.target);
    aim.distance = f.distance * zoom;
    aim.from = from?.clone();
    aim.going = true;
    kick();
  }

  const homeView = () => { const s = system(); return s ? vec(s.from).normalize() : WHOLE_FROM; };

  /* ── Every frame ── */

  let jump = true; // the first frame starts in place
  stage.onFrame((dt) => {
    const k = still || jump ? 1 : 1 - Math.exp(-dt * 7);
    let busy = false;
    for (const d of drawn.values()) {
      if (d.offset.distanceToSquared(d.goal) > 0.25) {
        d.offset.lerp(d.goal, k);
        place(d);
        busy = true;
      }
      const want = d.shown === 'off' ? 0 : 1;
      if (d.opacity !== want) {
        d.opacity = Math.abs(want - d.opacity) < 0.02 ? want : THREE.MathUtils.lerp(d.opacity, want, k);
        paint(d);
        busy = true;
      }
    }
    if (aim.going) {
      const offset = camera.position.clone().sub(controls.target);
      let distance = offset.length();
      const dir = offset.normalize();
      if (aim.from) {
        // Swing round the car rather than cut through it.
        const a = new THREE.Spherical().setFromVector3(new THREE.Vector3(dir.x, dir.z, -dir.y));
        const b = new THREE.Spherical().setFromVector3(new THREE.Vector3(aim.from.x, aim.from.z, -aim.from.y));
        const turn = THREE.MathUtils.euclideanModulo(b.theta - a.theta + Math.PI, 2 * Math.PI) - Math.PI;
        a.theta += turn * k;
        a.phi += (b.phi - a.phi) * k;
        const p = new THREE.Vector3().setFromSpherical(a);
        dir.set(p.x, -p.z, p.y);
      }
      distance = THREE.MathUtils.lerp(distance, aim.distance, k);
      controls.target.lerp(aim.target, k);
      camera.position.copy(controls.target).addScaledVector(dir, distance);
      camera.lookAt(controls.target);
      const there = controls.target.distanceTo(aim.target) < 1 && Math.abs(distance - aim.distance) < 2 && (!aim.from || dir.distanceTo(aim.from) < 0.002);
      if (there) aim.going = false; else busy = true;
    }
    if (drawn.size) jump = false;
    return busy;
  });

  /* ── Files ── */

  const owners = new Map(car.systems.flatMap((s) => s.parts.map((part) => [part.id, { part, system: s }] as const)));
  const wanted = new Map<string, Promise<void>>();
  const failed = new Set<string>();
  let left = 0;
  const report = () => { if (!disposed) events.onProgress(left, failed.size > 0); };

  function add(id: string, geometry: THREE.BufferGeometry) {
    const { part, system: own } = owners.get(id)!;
    const color = new THREE.Color(part.draft ? DRAFT : LOOKS[part.look ?? 'steel'].color);
    const material = new THREE.MeshStandardMaterial({
      ...(part.draft ? { metalness: 0, roughness: 1 } : LOOKS[part.look ?? 'steel']), color, side: THREE.DoubleSide,
    });
    const edges = part.draft ? new THREE.LineBasicMaterial({ color: DRAFT, transparent: true }) : undefined;
    const lines = edges && new THREE.EdgesGeometry(geometry, 30);
    const meshes = (part.pair ? [false, true] : [false]).map((right) => {
      const mesh = new THREE.Mesh(geometry, material);
      mesh.matrixAutoUpdate = false;
      mesh.userData.id = id;
      if (edges && lines) mesh.add(new THREE.LineSegments(lines, edges));
      scene.add(mesh);
      return { mesh, right };
    });
    const d: Drawn = { part, system: own, meshes, material, color, edges, points: sample(geometry), goal: new THREE.Vector3(), offset: new THREE.Vector3(), shown: 'off', opacity: 0 };
    drawn.set(id, d);
    d.goal = goalOf(d);
    d.offset.copy(d.goal);
    d.shown = shownAs(d);
    if (jump) d.opacity = d.shown === 'off' ? 0 : 1;
    place(d);
    paint(d);
  }

  function want(file: string): Promise<void> {
    let p = wanted.get(file);
    if (!p) {
      left++;
      failed.delete(file);
      p = retry(() => loadFile(car.files[file])).then(
        (parts) => { if (disposed) return; parts.forEach((g, id) => { if (owners.has(id)) add(id, g); }); if (ready) refit(); },
        () => { failed.add(file); wanted.delete(file); },
      ).then(() => { left--; report(); });
      wanted.set(file, p);
      report();
    }
    return p;
  }

  let ready = false;
  let started = false;
  /** A part of the picked system arrived: fit again unless the reader has already moved. */
  const refit = () => { if (!touched) go(aim.going ? aim.from : undefined); kick(); };
  const filesOf = (s?: System) => s ? [...new Set([...s.parts.map((p) => p.id), ...(s.with ?? [])].map(fileOf))] : FIRST_FILES;

  async function loadAll() {
    await Promise.all(filesOf(system()).map(want));
    if (disposed || !drawn.size) return;
    if (!ready) {
      ready = true;
      go(homeView());
      stage.onFrame(() => { if (!disposed && !el.classList.contains('is-drawn')) { el.classList.add('is-drawn'); events.onReady(); } return false; });
    }
    for (const s of car.systems) await Promise.all(filesOf(s).map(want)); // one system after another
  }

  /* ── Taps ── */

  let touched = false;
  let down: { x: number; y: number; at: number } | undefined;
  const ray = new THREE.Raycaster();
  function under(e: PointerEvent): Drawn | undefined {
    const r = canvas.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2), camera);
    const solid = [...drawn.values()].filter((d) => d.shown === 'full' && d.opacity > 0.5).flatMap((d) => d.meshes.map((m) => m.mesh));
    const hit = ray.intersectObjects(solid, false)[0];
    return hit && drawn.get(hit.object.userData.id as string);
  }
  const onDown = (e: PointerEvent) => {
    down = e.isPrimary ? { x: e.clientX, y: e.clientY, at: e.timeStamp } : undefined;
    controls.autoRotate = false;
    touched = true;
    aim.going = false;
  };
  const onUp = (e: PointerEvent) => {
    const d = down;
    down = undefined;
    if (!d || e.timeStamp - d.at > 600 || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 8) return;
    const hit = under(e);
    if (hit) events.onPick(hit.system.id, hit.part.id);
  };
  let hovering = 0;
  let hovered: Part | undefined;
  /** Names the part under the mouse, or else the one that was tapped. */
  const caption = () => {
    const part = hovered ?? (state.part ? owners.get(state.part)?.part : undefined);
    label.textContent = part?.name ?? '';
    label.hidden = !part;
  };
  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse' || e.buttons || hovering) return;
    hovering = requestAnimationFrame(() => {
      hovering = 0;
      if (disposed) return;
      const hit = under(e);
      canvas.style.cursor = hit ? 'pointer' : '';
      hovered = hit?.part;
      caption();
    });
  };
  const onLeave = () => { hovered = undefined; caption(); };
  const onWheel = () => { controls.autoRotate = false; touched = true; aim.going = false; };
  el.addEventListener('pointerdown', onDown, true);
  canvas.addEventListener('wheel', onWheel, { passive: true });
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerleave', onLeave);
  // A turned phone or a resized window: fit again.
  let aspect = 0;
  const ro = new ResizeObserver(() => {
    const a = el.clientWidth / el.clientHeight;
    if (ready && Math.abs(a - aspect) > 0.05) go();
    aspect = a;
  });
  ro.observe(el);

  camera.position.copy(aim.target).addScaledVector(WHOLE_FROM, aim.distance);
  controls.target.copy(aim.target);

  return {
    show(next) {
      const before = state;
      state = next;
      const changed = next.system !== before.system;
      if (next.travel !== before.travel || next.steering !== before.steering) moving = motionAt(next.travel, next.steering);
      for (const d of drawn.values()) {
        d.goal = goalOf(d);
        d.shown = shownAs(d);
        place(d);
        paint(d);
      }
      if (changed) {
        if (next.system) controls.autoRotate = false;
        touched = false;
        filesOf(system()).forEach((f) => void want(f));
      }
      if (ready && changed) go(homeView());
      else if (ready && next.apart !== before.apart) go();
      caption();
      if (!started) { started = true; void loadAll(); }
      kick();
    },
    resetView: () => { touched = false; go(homeView()); },
    retry: () => { [...failed].forEach((f) => void want(f)); void loadAll(); },
    dispose: () => {
      cancelAnimationFrame(hovering);
      ro.disconnect();
      el.removeEventListener('pointerdown', onDown, true);
      canvas.removeEventListener('wheel', onWheel);
      canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerleave', onLeave);
      drawn.forEach((d) => {
        d.edges?.dispose();
        d.meshes.forEach(({ mesh }) => mesh.children.forEach((c) => (c as THREE.LineSegments).geometry.dispose()));
      });
      stage.dispose();
      el.classList.remove('is-drawn');
    },
  };
}
