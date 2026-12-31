// Packs the parts of a car's 3D page (/garage/<car>/3d) into the files the page loads.
//
//   node scripts/car3d/pack.mjs <parts folder> [file ...]
//
// The parts folder has one STL per part, <file>/<part>.stl, in the car's origin
// (mm, x left, y back, z up). content/a40/car3d.json says which parts there are;
// each <file> becomes public/assets/garage/a40-3d/<file>.bin. Name files to redo
// only those, so swapping a part is: replace its STL, then
//   node scripts/car3d/pack.mjs <parts folder> frame
//
// Only our own models and the A40's own cleaned body scans may go in here, plus the
// BRZ steering column, a free download that stays off the models page. The
// engine is only the plain shape in engine-plain/. The detailed models of it never
// go public, not even our own (plainOnly below stops them).
//
// A .bin is gzip of: u32 header length, header JSON (one entry per part: vertex and
// triangle counts, byte lengths, origin and scale), then per part the meshopt-coded
// vertices (u16×3 position, u16 pad, i8×3 normal, i8 pad) and triangle indices.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';

const ENGINE = /engine|sr20|block|cam-?cover|oil-?pan|alternator/i;
/** Stops anything named like the engine, unless it's the plain shape and simple enough to be it. */
function plainOnly(part, triangles) {
  const plain = part.id.startsWith('engine-plain/') && !part.file && triangles < 10000;
  if (!plain && ENGINE.test(`${part.id} ${part.file ?? ''}`)) throw new Error(`${part.id}: the detailed engine model must not be published`);
}
const OUT = 'public/assets/garage/a40-3d';
const [dir, ...only] = process.argv.slice(2);
if (!dir) throw new Error('usage: node scripts/car3d/pack.mjs <parts folder> [file ...]');
await Promise.all([MeshoptEncoder.ready, MeshoptSimplifier.ready]);

/** STL → vertices shared between triangles. */
function readStl(file) {
  const b = fs.readFileSync(file);
  const n = b.readUInt32LE(80);
  const at = new Map();
  const position = [];
  const index = [];
  for (let t = 0; t < n; t++) {
    const tri = [0, 1, 2].map((c) => {
      const o = 84 + t * 50 + 12 + c * 12;
      const p = [b.readFloatLE(o), b.readFloatLE(o + 4), b.readFloatLE(o + 8)];
      const key = p.map((v) => Math.round(v * 100)).join();
      if (!at.has(key)) { at.set(key, position.length / 3); position.push(...p); }
      return at.get(key);
    });
    if (tri[0] !== tri[1] && tri[1] !== tri[2] && tri[0] !== tri[2]) index.push(...tri);
  }
  return { position: new Float32Array(position), index: new Uint32Array(index) };
}

/** Splits vertices at edges sharper than `degrees` and gives each one a normal. */
function crease({ position: p, index }, degrees) {
  const limit = Math.cos((degrees * Math.PI) / 180);
  const faces = index.length / 3;
  const area = new Float64Array(faces * 3); // face normal × twice its area
  const unit = new Float64Array(faces * 3);
  const around = Array.from({ length: p.length / 3 }, () => []);
  for (let f = 0; f < faces; f++) {
    const [a, b, c] = [0, 1, 2].map((k) => index[f * 3 + k] * 3);
    const u = [0, 1, 2].map((k) => p[b + k] - p[a + k]);
    const v = [0, 1, 2].map((k) => p[c + k] - p[a + k]);
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const l = Math.hypot(...n) || 1;
    for (let k = 0; k < 3; k++) { area[f * 3 + k] = n[k]; unit[f * 3 + k] = n[k] / l; around[index[f * 3 + k]].push(f); }
  }
  const made = new Map();
  const verts = [];
  const out = new Uint32Array(index.length);
  for (let i = 0; i < index.length; i++) {
    const f = Math.floor(i / 3) * 3;
    const n = [0, 0, 0];
    for (const g of around[index[i]]) {
      if (unit[f] * unit[g * 3] + unit[f + 1] * unit[g * 3 + 1] + unit[f + 2] * unit[g * 3 + 2] < limit) continue;
      for (let k = 0; k < 3; k++) n[k] += area[g * 3 + k];
    }
    const l = Math.hypot(...n) || 1;
    const q = n.map((v) => Math.round((v / l) * 127));
    const key = `${index[i]},${q}`;
    if (!made.has(key)) { made.set(key, verts.length); verts.push([index[i], q]); }
    out[i] = made.get(key);
  }
  return { verts, index: out };
}

function pack(part, file) {
  let mesh = readStl(file);
  const before = mesh.index.length / 3;
  plainOnly(part, before);
  if (part.tris && before > part.tris) {
    const [index] = MeshoptSimplifier.simplify(mesh.index, mesh.position, 3, part.tris * 3, 0.01, []);
    mesh = { ...mesh, index };
  }
  const { verts, index } = crease(mesh, part.crease ?? 35);
  const lo = [Infinity, Infinity, Infinity];
  let size = 0;
  for (const [v] of verts) for (let k = 0; k < 3; k++) lo[k] = Math.min(lo[k], mesh.position[v * 3 + k]);
  for (const [v] of verts) for (let k = 0; k < 3; k++) size = Math.max(size, mesh.position[v * 3 + k] - lo[k]);
  const scale = size / 65535;

  const [remap, unique] = MeshoptEncoder.reorderMesh(index, true, true); // rewrites index
  const data = new Uint8Array(unique * 12);
  const view = new DataView(data.buffer);
  verts.forEach(([v, n], i) => {
    if (remap[i] === 0xffffffff) return;
    const o = remap[i] * 12;
    for (let k = 0; k < 3; k++) {
      view.setUint16(o + k * 2, Math.round((mesh.position[v * 3 + k] - lo[k]) / scale), true);
      view.setInt8(o + 8 + k, n[k]);
    }
  });
  const vertices = MeshoptEncoder.encodeVertexBuffer(data, unique, 12);
  const indices = MeshoptEncoder.encodeIndexBuffer(new Uint8Array(index.buffer), index.length, 4);
  console.log(`  ${part.id.padEnd(34)} ${String(before).padStart(7)} → ${String(index.length / 3).padStart(6)} triangles`);
  return {
    head: { id: part.id, vertices: unique, indices: index.length, bytes: [vertices.length, indices.length], origin: lo.map((v) => +v.toFixed(3)), scale },
    data: [vertices, indices],
  };
}

const { systems } = JSON.parse(fs.readFileSync('content/a40/car3d.json', 'utf8'));
const files = Map.groupBy(systems.flatMap((s) => s.parts), (p) => p.id.split('/')[0]);
fs.mkdirSync(OUT, { recursive: true });
let total = 0;
for (const [name, parts] of files) {
  if (only.length && !only.includes(name)) continue;
  const packed = parts.map((p) => pack(p, path.join(dir, name, `${p.file ?? p.id.split('/')[1]}.stl`)));
  const json = Buffer.from(JSON.stringify(packed.map((p) => p.head)));
  const length = Buffer.alloc(4);
  length.writeUInt32LE(json.length);
  const bin = zlib.gzipSync(Buffer.concat([length, json, ...packed.flatMap((p) => p.data)]), { level: 9 });
  fs.writeFileSync(path.join(OUT, `${name}.bin`), bin);
  total += bin.length;
  console.log(`${name}.bin  ${Math.round(bin.length / 1000)} kB`);
}
console.log(`total ${Math.round(total / 1000)} kB`);
