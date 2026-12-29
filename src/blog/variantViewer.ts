/* ============================================================
   A 3D figure with a row of buttons that swap one part of the
   model (e.g. the A40 with each rear fender style), or the whole
   model when there is no base (e.g. the Autozam console options).
   ------------------------------------------------------------
   `<div class="model-view" data-variants="<folder>/">` loads from
   that folder: variants.json (which parts there are, see `Variants`)
   and one `<id>.bin` per part. A .bin is gzip of
     u32 header length, JSON [[material, bytes], …], then per mesh
     f32×3 origin, f32 scale, u32 vertices, u32 triangles,
     u16×3 vertices, u32×3 triangles (mm, Z up),
   about a fifth of the size of the same STL. A variant is only
   fetched when it is first picked.
   ============================================================ */

import * as THREE from 'three';
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { createStage, reducedMotion } from './modelStage';

interface Variants {
  /** Part that is always shown, if there is one. */
  base?: string;
  /** Variant shown first. */
  start: string;
  /** Point the camera looks at, radius it frames and direction it looks from. */
  view: { target: [number, number, number]; radius: number; from: [number, number, number] };
  /** `label` goes on the button, `note` in the corner while it is shown. */
  variants: { id: string; label: string; note: string }[];
}

const MATERIALS: Record<string, THREE.MeshStandardMaterialParameters> = {
  paint: { color: 0x3f7a62, metalness: 0.25, roughness: 0.42 },
  black: { color: 0x24262b, metalness: 0.2, roughness: 0.5 },
  tyre: { color: 0x1b1c20, metalness: 0, roughness: 0.85 },
  wheel: { color: 0xa9aeb8, metalness: 0.6, roughness: 0.4 },
  part: { color: 0xaeb6c2, metalness: 0.1, roughness: 0.45 },
  scan: { color: 0xc9a274, metalness: 0, roughness: 0.8 },
};

async function loadPart(url: string): Promise<THREE.Group> {
  const res = await fetch(url);
  if (!res.ok || !res.body) throw new Error(`${url}: ${res.status}`);
  const buf = await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const view = new DataView(buf);
  const headerLength = view.getUint32(0, true);
  const meshes: [string, number][] = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, headerLength)));
  const group = new THREE.Group();
  let at = 4 + headerLength;
  for (const [material, bytes] of meshes) {
    const origin = [0, 4, 8].map((o) => view.getFloat32(at + o, true));
    const scale = view.getFloat32(at + 12, true);
    const vertexCount = view.getUint32(at + 16, true);
    const triangleCount = view.getUint32(at + 20, true);
    const packed = new Uint16Array(buf, at + 24, vertexCount * 3);
    // The index can start on a 2-byte boundary, which Uint32Array can't view.
    const indexAt = at + 24 + vertexCount * 6;
    const index = new Uint32Array(buf.slice(indexAt, indexAt + triangleCount * 12));
    const position = Float32Array.from(packed, (q, i) => origin[i % 3] + q * scale);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
    geometry.setIndex(new THREE.BufferAttribute(index, 1));
    group.add(new THREE.Mesh(
      toCreasedNormals(geometry, THREE.MathUtils.degToRad(40)),
      new THREE.MeshStandardMaterial({ ...MATERIALS[material], side: THREE.DoubleSide }),
    ));
    geometry.dispose();
    at += bytes;
  }
  return group;
}

/** Mounts the viewer in `el` for the parts in the folder `base`. Returns a cleanup function. */
export function mountVariants(el: HTMLElement, base: string): () => void {
  let disposed = false;
  const stage = createStage(el, () => { disposed = true; });
  stage.controls.autoRotate = !reducedMotion();
  stage.controls.autoRotateSpeed = 0.6;
  const caption = stage.caption();
  const bar = document.createElement('div');
  bar.className = 'model-variants';
  bar.setAttribute('role', 'group');
  bar.setAttribute('aria-label', 'Choose a version');

  const start = async () => {
    const info: Variants = await fetch(`${base}variants.json`).then((r) => r.json());
    const loaded = new Map<string, Promise<THREE.Group>>();
    let shown: THREE.Group | undefined;
    let wanted = info.start;
    const part = (id: string) => {
      let p = loaded.get(id);
      if (!p) {
        p = loadPart(`${base}${id}.bin`);
        loaded.set(id, p);
        p.catch(() => loaded.delete(id)); // a failed download can be tried again
      }
      return p;
    };

    const buttons = info.variants.map((v) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'model-hint';
      b.textContent = v.label;
      b.title = v.note;
      b.addEventListener('click', () => { void show(v.id); });
      bar.appendChild(b);
      return b;
    });

    const show = async (id: string) => {
      wanted = id;
      buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(info.variants[i].id === id)));
      const note = info.variants.find((v) => v.id === id)?.note ?? '';
      caption.textContent = note;
      try {
        const next = await part(id);
        if (disposed || wanted !== id) return; // another one was picked while this loaded
        if (shown) stage.scene.remove(shown);
        stage.scene.add(next);
        shown = next;
        stage.kick();
      } catch {
        if (!disposed && wanted === id) caption.textContent = `${note} (could not be loaded)`;
      }
    };

    const [body] = await Promise.all([info.base ? part(info.base) : undefined, part(info.start)]);
    if (disposed) return;
    if (body) stage.scene.add(body);
    await show(info.start);
    if (disposed) return;
    el.appendChild(bar);
    stage.status();
    const { target, radius, from } = info.view;
    stage.frame(new THREE.Vector3(...target), radius, new THREE.Vector3(...from));
  };
  start().catch(() => { if (!disposed) stage.status('The model could not be loaded.'); });

  return stage.dispose;
}
