/* ============================================================
   Shared three.js stage for 3D figures in posts (modelViewer.ts,
   pressViewer.ts): renderer, lights, Z-up camera, orbit controls
   that stay off until the figure is touched (so a finger or wheel
   passing over it still scrolls the page), a corner button, and
   a render loop that only runs while something moves on screen.
   ============================================================ */

import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader.js';
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { retry } from './retryImport';

export const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export interface Stage {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  controls: OrbitControls;
  /** True once the reader has touched the figure. */
  active: () => boolean;
  /** Request a frame. */
  kick: () => void;
  /** Called every frame before rendering; return true to keep animating. */
  onFrame: (fn: (dt: number) => boolean) => void;
  /** Frame `radius` around `target`, looking along `dir`; also the Reset view. */
  frame: (target: THREE.Vector3, radius: number, dir: THREE.Vector3) => void;
  /** Status text in the middle of the figure (undefined removes it). */
  status: (text?: string) => void;
  /** Adds a button to the corner bar. */
  button: (label: string, onClick: () => void) => HTMLButtonElement;
  /** Adds a small label in the bottom-left corner. */
  caption: () => HTMLParagraphElement;
  dispose: () => void;
}

export function createStage(el: HTMLElement, onDispose: () => void = () => undefined): Stage {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.domElement.className = 'model-canvas';
  el.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  // A soft studio environment gives metal something to reflect.
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
  scene.environment = env;
  scene.environmentIntensity = 0.6;
  scene.add(new THREE.HemisphereLight(0xdfe6ff, 0x1a1f33, 0.8));
  const key = new THREE.DirectionalLight(0xfff4e0, 2.2);
  key.position.set(1, -1.4, 2);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x9fb4ff, 0.9);
  rim.position.set(-2, 1, 0.6);
  scene.add(rim);

  const camera = new THREE.PerspectiveCamera(30, 1, 1, 10000);
  camera.up.set(0, 0, 1);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.enabled = false;
  // OrbitControls blocks touch scrolling on its canvas; allow it until active.
  renderer.domElement.style.touchAction = 'pan-y';

  const statusEl = document.createElement('p');
  statusEl.className = 'model-status';
  statusEl.textContent = 'Loading model…';
  el.appendChild(statusEl);

  const bar = document.createElement('div');
  bar.className = 'model-bar';
  el.appendChild(bar);

  const hooks: ((dt: number) => boolean)[] = [];
  let home: { pos: THREE.Vector3; target: THREE.Vector3 } | undefined;
  let visible = true;
  let raf = 0;
  let last = 0;
  let disposed = false;

  const size = () => {
    const w = el.clientWidth;
    const h = el.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };

  // `raf` stays set while a frame runs, so a 'change' event fired by
  // controls.update() inside it can't schedule a second loop (each extra loop
  // would double every frame and lock up the page).
  const render = (now: number) => {
    if (disposed) return;
    const dt = last ? Math.min((now - last) / 1000, 0.1) : 0;
    last = now;
    let more = controls.update();
    for (const h of hooks) more = h(dt) || more;
    renderer.render(scene, camera);
    raf = visible && (more || controls.autoRotate) ? requestAnimationFrame(render) : 0;
    if (!raf) last = 0;
  };
  const kick = () => { if (!raf && !disposed) raf = requestAnimationFrame(render); };
  controls.addEventListener('change', kick);

  const button = (label: string, onClick: () => void) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'model-hint';
    b.textContent = label;
    b.hidden = true;
    b.addEventListener('click', (e) => { e.stopPropagation(); onClick(); });
    bar.appendChild(b);
    return b;
  };

  const activate = () => {
    if (controls.enabled) return;
    controls.enabled = true;
    controls.autoRotate = false;
    el.classList.add('is-active');
    renderer.domElement.style.touchAction = 'none';
    resetBtn.textContent = 'Reset view';
    kick();
  };
  const resetBtn = button('Drag to rotate', () => {
    if (!controls.enabled) return activate();
    if (home) {
      camera.position.copy(home.pos);
      controls.target.copy(home.target);
      controls.update();
      kick();
    }
  });
  renderer.domElement.addEventListener('pointerdown', activate);

  const ro = new ResizeObserver(() => { size(); kick(); });
  ro.observe(el);
  const io = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) kick();
  });
  io.observe(el);

  return {
    scene,
    camera,
    controls,
    active: () => controls.enabled,
    kick,
    onFrame: (fn) => { hooks.push(fn); },
    frame: (target, radius, dir) => {
      const dist = (radius / Math.sin(THREE.MathUtils.degToRad(camera.fov / 2))) * 0.72;
      camera.near = dist / 50;
      camera.far = dist * 10;
      camera.position.copy(target).add(dir.clone().normalize().multiplyScalar(dist));
      controls.target.copy(target);
      controls.minDistance = radius * 0.6;
      controls.maxDistance = dist * 2.5;
      controls.update();
      home = { pos: camera.position.clone(), target: controls.target.clone() };
      resetBtn.hidden = false;
      size();
      kick();
    },
    status: (text) => {
      if (text === undefined) statusEl.remove();
      else statusEl.textContent = text;
    },
    button,
    caption: () => {
      const p = document.createElement('p');
      p.className = 'model-caption';
      el.appendChild(p);
      return p;
    },
    dispose: () => {
      disposed = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      renderer.domElement.removeEventListener('pointerdown', activate);
      controls.dispose();
      onDispose();
      scene.traverse((o) => {
        if (o instanceof THREE.Mesh) {
          o.geometry.dispose();
          (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => m.dispose());
        }
      });
      env.dispose();
      renderer.dispose();
      el.replaceChildren();
      el.classList.remove('is-active');
    },
  };
}

/**
 * Loads an STL with smooth normals that stay sharp at real edges (STL
 * triangles share no vertices, so plain vertex normals would look faceted).
 * `onPercent` hears how much of the file is here.
 */
export const loadStl = (url: string, onPercent?: (percent: number) => void) =>
  retry(() => new STLLoader().loadAsync(url, (e) => {
    if (e.lengthComputable) onPercent?.(Math.floor((100 * e.loaded) / e.total));
  })).then((g) => toCreasedNormals(g, THREE.MathUtils.degToRad(35)));
