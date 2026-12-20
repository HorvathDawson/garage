/* ============================================================
   3D model figures (STL) in posts.
   ------------------------------------------------------------
   A post writes `<div class="model-view" data-stl="…"></div>`
   inside a figure; decoratePost wraps it in the figure card and
   useModelViewers (postDom.ts) mounts this viewer when it scrolls
   near the screen. three.js is only loaded for posts that have
   a model. The model turns slowly until it is touched; dragging
   rotates, the wheel / pinch zooms once the viewer is active.
   ============================================================ */

import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader.js';

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Mounts a viewer in `el` for the STL at `url`. Returns a cleanup function. */
export function mountModel(el: HTMLElement, url: string): () => void {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.domElement.className = 'model-canvas';
  el.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xdfe6ff, 0x1a1f33, 1.4));
  const key = new THREE.DirectionalLight(0xfff4e0, 2.2);
  key.position.set(1, 1.4, 2);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x9fb4ff, 0.9);
  rim.position.set(-2, -1, 0.6);
  scene.add(rim);

  const camera = new THREE.PerspectiveCamera(30, 1, 1, 10000);
  camera.up.set(0, 0, 1);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.enabled = false;
  controls.autoRotate = !reducedMotion();
  controls.autoRotateSpeed = 0.6;
  // OrbitControls blocks touch scrolling on its canvas; allow it until active.
  renderer.domElement.style.touchAction = 'pan-y';

  const status = document.createElement('p');
  status.className = 'model-status';
  status.textContent = 'Loading model…';
  el.appendChild(status);

  const hint = document.createElement('button');
  hint.type = 'button';
  hint.className = 'model-hint';
  hint.textContent = 'Drag to rotate';
  hint.hidden = true;
  el.appendChild(hint);

  let mesh: THREE.Mesh | undefined;
  let home: { pos: THREE.Vector3; target: THREE.Vector3 } | undefined;
  let visible = true;
  let frame = 0;
  let disposed = false;

  const size = () => {
    const w = el.clientWidth;
    const h = el.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };

  const render = () => {
    frame = 0;
    if (disposed) return;
    const moved = controls.update();
    renderer.render(scene, camera);
    if (visible && (controls.autoRotate || moved)) frame = requestAnimationFrame(render);
  };
  const kick = () => { if (!frame) frame = requestAnimationFrame(render); };
  controls.addEventListener('change', kick);

  // Inactive until touched, so a finger or wheel passing over the figure
  // still scrolls the page.
  const activate = () => {
    if (controls.enabled) return;
    controls.enabled = true;
    controls.autoRotate = false;
    el.classList.add('is-active');
    renderer.domElement.style.touchAction = 'none';
    hint.textContent = 'Reset view';
    kick();
  };
  const onHint = (e: MouseEvent) => {
    e.stopPropagation();
    if (!controls.enabled) return activate();
    if (home) {
      camera.position.copy(home.pos);
      controls.target.copy(home.target);
      controls.update();
      kick();
    }
  };
  hint.addEventListener('click', onHint);
  renderer.domElement.addEventListener('pointerdown', activate);

  const ro = new ResizeObserver(() => { size(); kick(); });
  ro.observe(el);
  const io = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) kick();
  });
  io.observe(el);

  new STLLoader().load(
    url,
    (geometry) => {
      if (disposed) return geometry.dispose();
      geometry.computeVertexNormals();
      geometry.computeBoundingBox();
      const box = geometry.boundingBox!;
      const center = box.getCenter(new THREE.Vector3());
      geometry.translate(-center.x, -center.y, -center.z);
      const material = new THREE.MeshStandardMaterial({
        color: 0x9da3b4,
        metalness: 0.35,
        roughness: 0.5,
        side: THREE.DoubleSide,
        flatShading: false,
      });
      mesh = new THREE.Mesh(geometry, material);
      scene.add(mesh);

      // Frame the part: look down at it from the front-left, like a
      // drawing's isometric view, at a distance that fits its bounding sphere.
      geometry.computeBoundingSphere();
      const r = geometry.boundingSphere!.radius;
      const dist = r / Math.sin(THREE.MathUtils.degToRad(camera.fov / 2)) * 0.72;
      const dir = new THREE.Vector3(-0.55, -0.8, 1.05).normalize();
      camera.near = dist / 50;
      camera.far = dist * 10;
      camera.position.copy(dir.multiplyScalar(dist));
      controls.target.set(0, 0, 0);
      controls.minDistance = r * 0.6;
      controls.maxDistance = dist * 2.5;
      controls.update();
      home = { pos: camera.position.clone(), target: controls.target.clone() };

      status.remove();
      hint.hidden = false;
      size();
      kick();
    },
    undefined,
    () => { status.textContent = 'The model could not be loaded.'; },
  );

  return () => {
    disposed = true;
    cancelAnimationFrame(frame);
    ro.disconnect();
    io.disconnect();
    hint.removeEventListener('click', onHint);
    renderer.domElement.removeEventListener('pointerdown', activate);
    controls.dispose();
    if (mesh) {
      mesh.geometry.dispose();
      (mesh.material as THREE.Material).dispose();
    }
    renderer.dispose();
    el.replaceChildren();
    el.classList.remove('is-active');
  };
}
