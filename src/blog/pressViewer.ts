/* ============================================================
   The press animation for a stamping post: a flat blank slides
   between the two die halves, the ram closes them, the press
   opens and the pressed part comes out and is trimmed to the
   finished patch.
   ------------------------------------------------------------
   `<div class="model-view" data-press="<folder>/">` loads from
   that folder: die-top.stl, die-bottom.stl, floor-patch.stl (all
   in the dies' own coordinates, mm, Z up) and press-hf.json, the
   height of each die's forming face on a grid (made from the dies
   with a script). The blank is that grid: each frame it is
   pushed down by the top die's face and stopped by the bottom
   die's, so it takes the shape as the press closes.
   The press frame is drawn here from boxes; it is a stand-in, not
   the real press.
   ============================================================ */

import * as THREE from 'three';
import { createStage, loadStl, reducedMotion } from './modelStage';

interface HeightField { x0: number; y0: number; step: number; nx: number; ny: number; th: number; bottom: number[]; top: number[] }

const OPEN = 150; // ram lift when open, mm
const STEPS: [number, string][] = [
  [0, '01 Blank in'],
  [1.4, '02 Press'],
  [4.0, '03 Open'],
  [5.4, '04 Out and trim'],
  [7.4, '05 Floor patch'],
];
const LOOP = 11;
/** Pin hole centres in the dies, mm. */
const PINS: [number, number][] = [[314.9, 55.1], [-1.7, -4.4]];

const ease = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
const span = (t: number, a: number, b: number) => ease((t - a) / (b - a));

export function mountPress(el: HTMLElement, base: string): () => void {
  let disposed = false;
  const stage = createStage(el, () => { disposed = true; });
  const { scene } = stage;
  const caption = stage.caption();

  const mat = {
    frame: new THREE.MeshStandardMaterial({ color: 0x3e9e93, roughness: 0.65, metalness: 0.15 }),
    ram: new THREE.MeshStandardMaterial({ color: 0x26324f, roughness: 0.45, metalness: 0.5 }),
    rod: new THREE.MeshStandardMaterial({ color: 0xaeb4c0, roughness: 0.25, metalness: 0.9 }),
    alu: new THREE.MeshStandardMaterial({ color: 0x8d939e, roughness: 0.4, metalness: 0.8 }),
    pla: new THREE.MeshStandardMaterial({ color: 0xf4f1ea, emissive: 0x3a3833, roughness: 0.85, side: THREE.DoubleSide }),
    black: new THREE.MeshStandardMaterial({ color: 0x2b2e36, roughness: 0.7, side: THREE.DoubleSide }),
    steel: new THREE.MeshStandardMaterial({ color: 0xa9afba, roughness: 0.38, metalness: 0.7, side: THREE.DoubleSide, transparent: true }),
    patch: new THREE.MeshStandardMaterial({ color: 0xa9afba, roughness: 0.45, metalness: 0.6, side: THREE.DoubleSide, transparent: true }),
  };
  const box = (m: THREE.Material, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), m);
    b.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    return b;
  };
  const cyl = (m: THREE.Material, r: number, h: number) => {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 40), m);
    c.rotation.x = Math.PI / 2;
    return c;
  };

  Promise.all([
    loadStl(`${base}die-top.stl`),
    loadStl(`${base}die-bottom.stl`),
    loadStl(`${base}floor-patch.stl`),
    fetch(`${base}press-hf.json`).then((r) => (r.ok ? (r.json() as Promise<HeightField>) : Promise.reject(r.status))),
  ]).then(
    ([topG, botG, patchG, hf]) => {
      if (disposed) return;
      botG.computeBoundingBox();
      const bb = botG.boundingBox!;
      const cx = (bb.min.x + bb.max.x) / 2;
      const cy = (bb.min.y + bb.max.y) / 2;
      const px0 = bb.min.x - 15, px1 = bb.max.x + 15, py0 = bb.min.y - 15, py1 = bb.max.y + 15;

      // Fixed: bed, columns, crown, cylinder, base plate and bottom die.
      const fixed = new THREE.Group();
      fixed.add(box(mat.alu, px0, px1, py0, py1, bb.min.z - 25, bb.min.z));
      for (const y of [cy - 55, cy + 55]) fixed.add(box(mat.frame, cx - 300, cx + 300, y - 22, y + 22, bb.min.z - 95, bb.min.z - 25));
      for (const x of [cx - 280, cx + 280]) fixed.add(box(mat.frame, x - 25, x + 25, cy - 80, cy + 80, bb.min.z - 330, 470));
      fixed.add(box(mat.frame, cx - 310, cx + 310, cy - 80, cy + 80, 420, 480));
      const cylinder = cyl(mat.ram, 40, 170);
      cylinder.position.set(cx, cy, 335);
      fixed.add(cylinder);
      const gland = cyl(mat.ram, 30, 20);
      gland.position.set(cx, cy, 240);
      fixed.add(gland);
      fixed.add(new THREE.Mesh(botG, mat.black));
      // Alignment pins, standing in the bottom die (hole centres from the die model).
      for (const [x, y] of PINS) {
        // Up to just inside the top plate, so they don't poke through it when closed.
        const pin = cyl(mat.rod, 2.9, 41);
        pin.position.set(x, y, -4.5);
        fixed.add(pin);
      }
      scene.add(fixed);

      // Moving: top die, top plate and ram foot; the rod stretches to reach them.
      const ram = new THREE.Group();
      ram.add(new THREE.Mesh(topG, mat.pla));
      topG.computeBoundingBox();
      const tz = topG.boundingBox!.max.z;
      // Top plate flush with the die's straight front edge, so the white die shows under it.
      ram.add(box(mat.alu, bb.min.x, bb.max.x, bb.min.y, bb.max.y, tz, tz + 12));
      const foot = cyl(mat.rod, 42, 14);
      foot.position.set(cx, cy, tz + 19);
      ram.add(foot);
      scene.add(ram);
      const rod = cyl(mat.rod, 17, 1);
      scene.add(rod);
      const rodBottom = tz + 26;

      // The blank: a grid, one vertex per height-field sample.
      const { nx, ny, step, x0, y0, th } = hf;
      const flat = Math.max(...hf.bottom);
      const pos = new Float32Array(nx * ny * 3);
      for (let j = 0; j < ny; j++)
        for (let i = 0; i < nx; i++) {
          const k = (j * nx + i) * 3;
          pos[k] = x0 + i * step;
          pos[k + 1] = y0 + j * step;
          pos[k + 2] = flat + th / 2;
        }
      const idx: number[] = [];
      for (let j = 0; j < ny - 1; j++)
        for (let i = 0; i < nx - 1; i++) {
          const a = j * nx + i;
          idx.push(a, a + 1, a + nx, a + 1, a + nx + 1, a + nx);
        }
      const sheetG = new THREE.BufferGeometry();
      sheetG.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      sheetG.setIndex(idx);
      sheetG.computeVertexNormals();
      const sheet = new THREE.Mesh(sheetG, mat.steel);
      const patch = new THREE.Mesh(patchG, mat.patch);
      // The part (blank, then patch) moves as one about the die centre.
      const part = new THREE.Group();
      const pivot = new THREE.Group();
      pivot.position.set(cx, cy, 0);
      sheet.position.set(-cx, -cy, 0);
      patch.position.set(-cx, -cy, 0);
      pivot.add(sheet, patch);
      part.add(pivot);
      scene.add(part);

      // Sheet underside: pushed down by the top die, stopped by the bottom die.
      // `low` is the lowest the top die has been (lift, mm): the sheet stays
      // bent when the die lifts again.
      let formed = -1;
      const form = (low: number) => {
        const z = Math.round(low * 10);
        if (z === formed) return;
        formed = z;
        for (let n = 0; n < nx * ny; n++) {
          const under = Math.max(hf.bottom[n], Math.min(flat, hf.top[n] + low - th));
          pos[n * 3 + 2] = under + th / 2;
        }
        sheetG.attributes.position.needsUpdate = true;
        sheetG.computeVertexNormals();
      };

      const pose = (t: number) => {
        const d = t < 1.4 ? OPEN : t < 3.4 ? OPEN * (1 - span(t, 1.4, 3.4)) : t < 4 ? 0 : OPEN * span(t, 4, 5.4);
        ram.position.z = d;
        const top = 240 - 10;
        const bottom = rodBottom + d;
        rod.scale.y = top - bottom;
        rod.position.set(cx, cy, (top + bottom) / 2);
        form(t < 3.4 ? d : 0);

        const slide = 1 - span(t, 0, 1);
        const out = span(t, 5.4, 6.6);
        const show = span(t, 7.4, 10.2);
        // Out of the press: forward and up, then tilted to face the camera and swayed.
        // Toward the camera (its view direction is about (-0.45, -1, 0.3)).
        part.position.set(-60 * out - 90 * show, -300 * slide - 200 * out - 180 * show, 120 * out + 70 * show);
        pivot.rotation.x = 0.55 * show;
        pivot.rotation.z = 0.3 * Math.sin(show * Math.PI * 1.5);
        const trim = span(t, 6.6, 7.4);
        const fadeOut = span(t, 10.4, 11);
        mat.steel.opacity = 1 - trim;
        sheet.visible = trim < 1;
        patch.visible = trim > 0;
        mat.patch.opacity = Math.min(trim, 1 - fadeOut);
        mat.steel.depthWrite = trim < 0.5;
        caption.textContent = [...STEPS].reverse().find(([at]) => t >= at)![1];
      };

      // data-press-t freezes the animation at that time (for checking frames).
      const fixedT = el.dataset.pressT;
      let t = fixedT ? Number(fixedT) : 0;
      let playing = !reducedMotion() && !fixedT;
      const toggle = stage.button(playing ? 'Pause' : 'Play', () => {
        playing = !playing;
        if (playing && reducedMotion() && t >= 7.4) t = 0;
        toggle.textContent = playing ? 'Pause' : 'Play';
        stage.kick();
      });
      toggle.hidden = false;
      if (!playing && !fixedT) t = 8.8; // reduced motion: show the finished patch, still
      pose(t);
      stage.onFrame((dt) => {
        if (!playing) return false;
        t += dt;
        if (t >= LOOP) {
          if (reducedMotion()) { t = 8.8; playing = false; toggle.textContent = 'Play'; }
          else t -= LOOP;
        }
        pose(t);
        return playing;
      });

      stage.status();
      stage.frame(new THREE.Vector3(cx - 40, cy - 120, 130), 470, new THREE.Vector3(-0.45, -1, 0.3));
    },
    () => stage.status('The animation could not be loaded.'),
  );

  return stage.dispose;
}
