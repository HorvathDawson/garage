/* ============================================================
   The press animation for a stamping post: a flat blank slides
   between the two die halves, the ram winds up and slams the
   dies shut, the press opens and the pressed part comes out and
   is trimmed to the finished patch.
   ------------------------------------------------------------
   `<div class="model-view" data-press="<folder>/">` loads from
   that folder: die-top.stl, die-bottom.stl, floor-patch-smooth.stl (all
   in the dies' own coordinates, mm, Z up) and press-hf.json, the
   height of each die's forming face on a grid (made from the dies
   with a script). The blank is that grid: it is pushed down by
   the top die's face and stopped by the bottom die's, so it takes
   the shape as the press closes.
   The press is drawn cartoon style (flat toon shading, ink
   outlines); its frame is a stand-in, not the real press. The
   steel stays shiny so it reads as the part being made.
   ============================================================ */

import * as THREE from 'three';
import { createStage, loadStl, reducedMotion } from './modelStage';

interface HeightField { x0: number; y0: number; step: number; nx: number; ny: number; th: number; bottom: number[]; top: number[] }

const OPEN = 150; // ram lift when open, mm
const WINDUP = 18; // extra lift before the stamp, mm
const STEPS: [number, string][] = [
  [0, '01 Blank in'],
  [1.4, '02 Stamp'],
  [3.6, '03 Open'],
  [5.0, '04 Out and trim'],
  [7.0, '05 Floor patch'],
];
const LOOP = 10.6;
const IMPACT = 2.5; // the dies close
/** Pin hole centres in the dies, mm. */
const PINS: [number, number][] = [[314.9, 55.1], [-1.7, -4.4]];
const INK = 0x0b1024;

const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const smooth = (t: number) => { t = clamp01(t); return t * t * (3 - 2 * t); };
const easeIn = (t: number) => { t = clamp01(t); return t * t * t; };
const backOut = (t: number) => { t = clamp01(t); const c = 1.9; return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2; };
const span = (t: number, a: number, b: number) => (t - a) / (b - a);

/** Ram lift (mm) at time t: open, wind up, slam, dwell, open. */
const ramLift = (t: number) => {
  if (t < 1.4) return OPEN;
  if (t < 1.9) return OPEN + WINDUP * smooth(span(t, 1.4, 1.9));
  if (t < IMPACT) return (OPEN + WINDUP) * (1 - easeIn(span(t, 1.9, IMPACT)));
  if (t < 3.6) return 0;
  return OPEN * smooth(span(t, 3.6, 5.0));
};

export function mountPress(el: HTMLElement, base: string): () => void {
  let disposed = false;
  const stage = createStage(el, () => { disposed = true; });
  const caption = stage.caption();
  const world = new THREE.Group();
  stage.scene.add(world);
  // Toon shading bands each light on its own, so the stage's lights are
  // turned down here; otherwise every face lands in the brightest band.
  stage.scene.traverse((o) => { if (o instanceof THREE.Light) o.intensity *= 0.5; });
  // A low light from the side rakes across the steel so the rib shows.
  const rake = new THREE.DirectionalLight(0xffffff, 1.4);
  rake.position.set(0.3, 1, 0.45); // across the rib, which runs along x
  stage.scene.add(rake);

  // Three-band toon ramp.
  const ramp = new THREE.DataTexture(new Uint8Array([90, 170, 255]), 3, 1, THREE.RedFormat);
  ramp.minFilter = ramp.magFilter = THREE.NearestFilter;
  ramp.needsUpdate = true;
  // Faces sit a hair behind their ink lines so the outlines don't flicker.
  const toon = (color: number) =>
    new THREE.MeshToonMaterial({ color, gradientMap: ramp, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
  const ink = new THREE.LineBasicMaterial({ color: INK });
  const mat = {
    frame: toon(0x35b3a2),
    ram: toon(0x34477a),
    rod: toon(0xd5dae4),
    plate: toon(0xaab2c2),
    pla: toon(0xfbf8f0),
    black: toon(0x3a3f4d),
    // The steel stays shiny (it is the part being made); satin rather than
    // mirror, so small ripples in the part don't turn into streaks.
    steel: new THREE.MeshStandardMaterial({ color: 0xaab2c0, roughness: 0.48, metalness: 0.5, side: THREE.DoubleSide, transparent: true }),
    patch: new THREE.MeshStandardMaterial({ color: 0xb4bcca, roughness: 0.48, metalness: 0.5, side: THREE.DoubleSide, transparent: true, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }),
    flash: new THREE.MeshBasicMaterial({ color: 0xf3de40, transparent: true, depthWrite: false, side: THREE.DoubleSide }),
  };
  /** A mesh with an ink outline on its creases. */
  const inked = (g: THREE.BufferGeometry, m: THREE.Material, angle = 30) => {
    const mesh = new THREE.Mesh(g, m);
    mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(g, angle), ink));
    return mesh;
  };
  const box = (m: THREE.Material, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => {
    const b = inked(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), m);
    b.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    return b;
  };
  const cyl = (m: THREE.Material, r: number, h: number) => {
    const c = inked(new THREE.CylinderGeometry(r, r, h, 40), m);
    c.rotation.x = Math.PI / 2;
    return c;
  };

  Promise.all([
    loadStl(`${base}die-top.stl`),
    loadStl(`${base}die-bottom.stl`),
    loadStl(`${base}floor-patch-smooth.stl`), // display copy, skins lightly smoothed
    fetch(`${base}press-hf.json`).then((r) => (r.ok ? (r.json() as Promise<HeightField>) : Promise.reject(r.status))),
  ]).then(
    ([topG, botG, patchG, hf]) => {
      if (disposed) return;
      botG.computeBoundingBox();
      const bb = botG.boundingBox!;
      const cx = (bb.min.x + bb.max.x) / 2;
      const cy = (bb.min.y + bb.max.y) / 2;

      // Fixed: bed, columns, crown, cylinder, base plate, bottom die and pins.
      const fixed = new THREE.Group();
      fixed.add(box(mat.plate, bb.min.x - 15, bb.max.x + 15, bb.min.y - 15, bb.max.y + 15, bb.min.z - 25, bb.min.z));
      for (const y of [cy - 55, cy + 55]) fixed.add(box(mat.frame, cx - 300, cx + 300, y - 22, y + 22, bb.min.z - 95, bb.min.z - 25));
      for (const x of [cx - 280, cx + 280]) fixed.add(box(mat.frame, x - 25, x + 25, cy - 80, cy + 80, bb.min.z - 330, 470));
      fixed.add(box(mat.frame, cx - 310, cx + 310, cy - 80, cy + 80, 420, 480));
      const cylinder = cyl(mat.ram, 40, 170);
      cylinder.position.set(cx, cy, 335);
      fixed.add(cylinder);
      const gland = cyl(mat.ram, 30, 20);
      gland.position.set(cx, cy, 240);
      fixed.add(gland);
      fixed.add(inked(botG, mat.black));
      for (const [x, y] of PINS) {
        // Up to just inside the top plate, so they don't poke through it when closed.
        const pin = cyl(mat.rod, 2.9, 41);
        pin.position.set(x, y, -4.5);
        fixed.add(pin);
      }
      world.add(fixed);

      // Moving: top die, top plate and ram foot; the rod stretches to reach them.
      const ram = new THREE.Group();
      ram.add(inked(topG, mat.pla));
      topG.computeBoundingBox();
      const tz = topG.boundingBox!.max.z;
      // Top plate flush with the die's straight front edge, so the white die shows under it.
      ram.add(box(mat.plate, bb.min.x, bb.max.x, bb.min.y, bb.max.y, tz, tz + 12));
      const foot = cyl(mat.rod, 42, 14);
      foot.position.set(cx, cy, tz + 19);
      ram.add(foot);
      world.add(ram);
      const rod = cyl(mat.rod, 17, 1);
      world.add(rod);
      const rodBottom = tz + 26;

      // Impact flash: a gold ring that bursts out from the dies.
      const flash = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 64), mat.flash);
      flash.position.set(cx, cy, tz + 13);
      world.add(flash);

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
      const patch = inked(patchG, mat.patch, 50);
      const patchInk = patch.children[0] as THREE.LineSegments;
      patchInk.material = new THREE.LineBasicMaterial({ color: INK, transparent: true });
      // The part (blank, then patch) moves as one about the die centre.
      const part = new THREE.Group();
      const pivot = new THREE.Group();
      pivot.position.set(cx, cy, 0);
      sheet.position.set(-cx, -cy, 0);
      patch.position.set(-cx, -cy, 0);
      pivot.add(sheet, patch);
      part.add(pivot);
      world.add(part);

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
        const d = ramLift(t);
        ram.position.z = d;
        const top = 230;
        const bottom = rodBottom + d;
        rod.scale.y = top - bottom;
        rod.position.set(cx, cy, (top + bottom) / 2);
        form(t < IMPACT ? Math.min(OPEN, d) : t < LOOP - 0.6 ? 0 : OPEN);

        // Impact: a short shake of the whole press and the ring flash.
        const hit = span(t, IMPACT, IMPACT + 0.45);
        const shake = hit >= 0 && hit < 1 ? (1 - hit) ** 2 : 0;
        world.position.set(Math.sin(t * 90) * 3 * shake, 0, Math.cos(t * 70) * 4 * shake);
        flash.visible = shake > 0;
        flash.scale.setScalar(150 + 260 * Math.sqrt(Math.max(hit, 0)));
        mat.flash.opacity = 0.85 * shake;

        // Out of the press: forward and up, then tilted to face the camera and swayed.
        const slide = 1 - smooth(span(t, 0, 1));
        const out = smooth(span(t, 5.0, 6.0));
        const show = smooth(span(t, 7.0, 9.6));
        part.position.set(-60 * out - 90 * show, -300 * slide - 200 * out - 180 * show, 120 * out + 70 * show);
        pivot.rotation.x = 0.55 * show;
        pivot.rotation.z = 0.3 * Math.sin(show * Math.PI * 1.5);
        // Trim: the blank fades as the patch pops in.
        const trim = clamp01(span(t, 6.1, 6.9));
        const fadeOut = clamp01(span(t, LOOP - 0.6, LOOP));
        mat.steel.opacity = 1 - trim;
        mat.steel.depthWrite = trim < 0.5;
        sheet.visible = trim < 1;
        patch.visible = trim > 0 && fadeOut < 1;
        mat.patch.opacity = Math.min(trim, 1 - fadeOut);
        (patchInk.material as THREE.LineBasicMaterial).opacity = mat.patch.opacity;
        pivot.scale.setScalar(trim > 0 && trim < 1 ? 0.92 + 0.08 * backOut(trim) : 1);
        caption.textContent = [...STEPS].reverse().find(([at]) => t >= at)![1];
      };

      // data-press-t freezes the animation at that time (for checking frames).
      const fixedT = el.dataset.pressT;
      let t = fixedT ? Number(fixedT) : 0;
      let playing = !reducedMotion() && !fixedT;
      const toggle = stage.button(playing ? 'Pause' : 'Play', () => {
        playing = !playing;
        if (playing && reducedMotion() && t >= 7) t = 0;
        toggle.textContent = playing ? 'Pause' : 'Play';
        stage.kick();
      });
      toggle.hidden = false;
      if (!playing && !fixedT) t = 8.6; // reduced motion: show the finished patch, still
      pose(t);
      stage.onFrame((dt) => {
        if (!playing) return false;
        t += dt;
        if (t >= LOOP) {
          if (reducedMotion()) { t = 8.6; playing = false; toggle.textContent = 'Play'; }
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

  return () => {
    ramp.dispose();
    ink.dispose();
    stage.dispose();
  };
}
