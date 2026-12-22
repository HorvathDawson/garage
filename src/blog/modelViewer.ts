/* ============================================================
   3D model figures (STL) in posts.
   ------------------------------------------------------------
   A post writes `<div class="model-view" data-stl="…"></div>`
   inside a figure; decoratePost wraps it in the figure card and
   useModelViewers (postDom.ts) mounts this viewer when it scrolls
   near the screen. three.js is only loaded for posts that have
   a model. The model turns slowly until it is touched.
   ============================================================ */

import * as THREE from 'three';
import { createStage, loadStl, reducedMotion } from './modelStage';

/**
 * Mounts a viewer in `el` for the STL at `url`. Returns a cleanup function.
 * `whole` stands far enough back that no part of the model is ever cropped,
 * even in a tall box (posts sit closer, for flat parts in a wide figure).
 * `el` gets the class `is-drawn` once the model is on screen.
 */
export function mountModel(el: HTMLElement, url: string, whole = false): () => void {
  let disposed = false;
  const stage = createStage(el, () => { disposed = true; });
  stage.controls.autoRotate = !reducedMotion();
  stage.controls.autoRotateSpeed = 0.6;

  const load = () => loadStl(url, (percent) => { if (!disposed) stage.status(`Loading model… ${percent}%`); }).then(
    (geometry) => {
      if (disposed) return geometry.dispose();
      again.remove();
      geometry.center();
      geometry.computeBoundingSphere();
      const mesh = new THREE.Mesh(
        geometry,
        new THREE.MeshStandardMaterial({ color: 0x8890a4, metalness: 0.3, roughness: 0.55, side: THREE.DoubleSide }),
      );
      stage.scene.add(mesh);
      stage.status();
      // Look down at it from the front-left, like a drawing's isometric view.
      const back = whole ? 1.5 / Math.min(1, el.clientWidth / el.clientHeight) : 1;
      stage.frame(new THREE.Vector3(), geometry.boundingSphere!.radius * back, new THREE.Vector3(-0.55, -0.8, 1.05));
      el.classList.add('is-drawn');
    },
    () => {
      if (disposed) return;
      stage.status("The model didn't download.");
      again.hidden = false;
    },
  );
  const again = stage.button('Try again', () => {
    again.hidden = true;
    stage.status('Loading model…');
    void load();
  });
  void load();

  return () => {
    stage.dispose();
    el.classList.remove('is-drawn');
  };
}
