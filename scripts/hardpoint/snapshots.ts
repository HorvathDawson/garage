/**
 * A40 suspension plots and numbers, built from the A40 design kept in this repo.
 *
 * The design is content/a40/hardpoint/hardpoints.csv (ride-height points, Onshape `name,mm`) plus
 * setup.json (springs, alignment, weights). This script builds the vehicle with the Hardpoint engine
 * (git submodule vendor/hardpoint, pinned) and writes, uncommitted:
 *
 *   public/assets/projects/a40-austin/blog/plots/hardpoint/<id>.svg   the plots
 *   public/assets/projects/a40-austin/hardpoint/Austin Miat-A40.susp   the design as a Hardpoint file (Hardpoint's example)
 *   src/blog/a40-hardpoint.generated.json                              numbers for posts ({{hp_...}}) + plot index
 * then regenerates src/blog/a40-constants.generated.json (its tables quote some hp_ numbers).
 *
 * `npm run build` runs it first. Alone: `npm run snapshots` (HARDPOINT_DIR overrides the submodule).
 */
import { execSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chartSvg, frontViewSvg, rcMigrationSvg, type Line } from './svg';

const here = dirname(fileURLToPath(import.meta.url));
const garage = resolve(here, '../..');
const hp = resolve(process.env.HARDPOINT_DIR ?? join(garage, 'vendor/hardpoint'));
const design = join(garage, 'content/a40/hardpoint');
const coreEntry = join(hp, 'packages/core/src/index.ts');
if (!existsSync(coreEntry)) {
  console.error(`No Hardpoint checkout at ${hp}. Run: git submodule update --init (or set HARDPOINT_DIR).`);
  process.exit(1);
}
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const core: any = await import(pathToFileURL(coreEntry).href);
const { DEFAULT_PREFS, ZERO_MOTION, analyze, buildScene, getTopic, readDocument, rollCenterMigration, runGraph } = core;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const headless: any = await import(pathToFileURL(join(hp, 'packages/core/src/headless.ts')).href);

// Build the A40 from this repo's design files (the double A-arm template ships with Hardpoint).
const SOURCE = 'Austin Miat-A40.susp';
const csvText = readFileSync(join(design, 'hardpoints.csv'), 'utf8');
const setup = JSON.parse(readFileSync(join(design, 'setup.json'), 'utf8'));
// Weights: content/a40/hardpoint/mass.json (parts with positions) gives the CG height and unsprung weight, and the
// corner weights until the car has been on scales (useForCornerWeights false keeps setup.json's measured ones).
const csvNum = (k: string): number => {
  const m = csvText.match(new RegExp(`^${k},(-?[\\d.]+)`, 'm'));
  if (!m) throw new Error(`content/a40/hardpoint/hardpoints.csv has no ${k}`);
  return Number(m[1]);
};
const massPath = join(design, 'mass.json');
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let mass: any = null;
if (existsSync(massPath)) {
  const m = JSON.parse(readFileSync(massPath, 'utf8'));
  mass = headless.massBudget(m.items, {
    axleY: { front: csvNum('fwc_y'), rear: csvNum('rwc_y') },
    groundZ: { front: csvNum('ground_f'), rear: csvNum('ground_r') },
    halfTrack: { front: csvNum('fwc_x'), rear: csvNum('rwc_x') },
    plusX: 'left',
  });
  const r1 = (x: number) => Math.round(x * 10) / 10;
  if (m.useForCornerWeights !== false) {
    const c = mass.cornerKg;
    setup.cornerWeights = { LF: r1(c.LF), RF: r1(c.RF), LR: r1(c.LR), RR: r1(c.RR) };
  }
  setup.cgHeight = r1(mass.cgHeightMm / 10);
  setup.unsprung = { front: r1(mass.unsprungKg.front), rear: r1(mass.unsprungKg.rear) };
  for (const n of mass.notes) console.warn(`  mass: ${n}`);
  console.log(`  mass budget: ${mass.totalKg.toFixed(0)} kg, ${mass.frontPct.toFixed(1)} % front, CG ${mass.cgHeightMm.toFixed(0)} mm, unsprung ${setup.unsprung.front} / ${setup.unsprung.rear} kg`);
}
const template = readFileSync(join(hp, 'packages/core/src/__fixtures__/examples/Lefthander 2002.sa'), 'latin1');
const built = headless.buildFromOnshapeCsv(csvText, setup, template);
for (const w of built.warnings) console.warn(`  design: ${w}`);
const file = readDocument(built.text, SOURCE).file;
// roll and pitch per g from the equilibrium model, with the setup's bars and with none
const gradients = (f: unknown) => {
  const { vm, reason } = core.vehicleEquilibriumModel(f);
  if (!vm) throw new Error(`A40 can't be solved in equilibrium: ${reason}`);
  return core.equilibriumGradients(vm);
};
const grad = gradients(file);
const grad0 = gradients(readDocument(headless.buildFromOnshapeCsv(csvText, { ...setup, rollBars: { front: 0, rear: 0 } }, template).text, SOURCE).file);
// geometric (kinematic) roll centre: the usual one for migration plots
const prefs = { ...DEFAULT_PREFS, rollCenterMethod: 'K' };
// file lengths are cm when metric, inches otherwise; everything here is mm
const toMm = file.metric ? 10 : 25.4;

const git = (args: string, cwd = hp) => { try { return execSync(`git ${args}`, { cwd, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); } catch { return ''; } };
const sha = git('rev-parse --short HEAD') || 'unknown';
const dirty = git('status --porcelain -- packages/core') !== '';
const commit = dirty ? `${sha}+local` : sha;
// Name the design revision instead of today's date, so the same inputs always give the same output.
const designLog = git('log -1 --format=%h_%cs -- content/a40/hardpoint', garage);
const designDirty = git('status --porcelain -- content/a40/hardpoint', garage) !== '';
const [designSha, day] = designLog ? designLog.split('_') : ['new', 'uncommitted'];
const design_ = designDirty ? `${designSha}+local` : designSha;
const credit = `Hardpoint ${commit} · A40 design ${design_} (${day})`;

const travel = { bump: 50, droop: 60, rack: 70, ...(file.onshape?.travel ?? {}) };
const range = (sweep: string) => {
  if (sweep === 'roll' || sweep === 'rearRoll') return { start: -3, goingTo: 3, step: 0.25 };
  const u = 1 / toMm;
  if (sweep === 'steer') return { start: -travel.rack * u, goingTo: travel.rack * u, step: (travel.rack * u) / 14 };
  return { start: -travel.droop * u, goingTo: travel.bump * u, step: 2.5 * u };
};

interface Q { id: number; label: string; scale?: number }
interface GraphSnap { kind: 'graph'; id: string; title: string; sweep: string; quantities: Q[]; yLabel: string; leftOnly?: boolean; yMinSpan?: number; yInclude?: number[]; theory: string[] }
interface ViewSnap { kind: 'view'; id: string; title: string; end: 'front' | 'rear'; theory: string[] }
interface RcSnap { kind: 'rc'; id: string; title: string; end: 'front' | 'rear'; theory: string[] }
type Snap = GraphSnap | ViewSnap | RcSnap;

// Hardpoint quantity ids (series/quantities.ts): 0 toe, 1 caster, 2 camber, 4 RC height, 7 Ackermann error,
// 8 trail, 9 anti-dive, 10 anti-squat, 13 spring motion ratio.
const BUMP = 'Wheel travel, mm (− droop, + bump)';
const SNAPS: Snap[] = [
  { kind: 'view', id: 'front-view', title: 'Front suspension at ride height', end: 'front', theory: ['instant-center-front', 'roll-center-kinematic'] },
  { kind: 'graph', id: 'front-camber-bump', title: 'Front camber through wheel travel', sweep: 'dive', quantities: [{ id: 2, label: 'Camber' }], yLabel: 'Camber, deg (− = top in)', leftOnly: true, yMinSpan: 2, theory: ['camber', 'swing-arm-length'] },
  { kind: 'graph', id: 'front-camber-roll', title: 'Front camber in body roll', sweep: 'roll', quantities: [{ id: 2, label: 'Camber' }], yLabel: 'Camber, deg', yMinSpan: 2, theory: ['camber', 'chassis-motion'] },
  { kind: 'graph', id: 'front-bump-steer', title: 'Front bump steer', sweep: 'dive', quantities: [{ id: 0, label: 'Toe' }], yLabel: 'Toe-in, deg', leftOnly: true, yMinSpan: 0.5, yInclude: [0], theory: ['toe-bump-steer'] },
  { kind: 'graph', id: 'front-rc-height', title: 'Front roll centre height through wheel travel', sweep: 'dive', quantities: [{ id: 4, label: 'RC height', scale: toMm }], yLabel: 'Roll centre height, mm', leftOnly: true, yInclude: [0], theory: ['roll-center-kinematic'] },
  { kind: 'rc', id: 'front-rc-migration', title: 'Front roll centre migration', end: 'front', theory: ['roll-center-kinematic'] },
  { kind: 'graph', id: 'front-motion-ratio', title: 'Front spring motion ratio through wheel travel', sweep: 'dive', quantities: [{ id: 13, label: 'Spring' }], yLabel: 'Motion ratio (spring / wheel)', leftOnly: true, yMinSpan: 0.2, theory: ['motion-ratio', 'wheel-rate'] },
  { kind: 'graph', id: 'front-anti-dive', title: 'Front anti-dive through wheel travel', sweep: 'dive', quantities: [{ id: 9, label: 'Anti-dive' }], yLabel: 'Anti-dive, %', leftOnly: true, yMinSpan: 10, yInclude: [0], theory: ['anti-dive'] },
  { kind: 'graph', id: 'front-ackermann', title: 'Ackermann error across the rack', sweep: 'steer', quantities: [{ id: 7, label: 'Ackermann error' }], yLabel: 'Ackermann error, deg', leftOnly: true, yInclude: [0], theory: ['ackermann-turn-radius'] },
  { kind: 'view', id: 'rear-view', title: 'Rear suspension at ride height', end: 'rear', theory: ['independent-rear', 'roll-center-kinematic'] },
  { kind: 'graph', id: 'rear-camber-bump', title: 'Rear camber through wheel travel', sweep: 'rearSquat', quantities: [{ id: 2, label: 'Camber' }], yLabel: 'Camber, deg (− = top in)', leftOnly: true, yMinSpan: 2, theory: ['camber', 'independent-rear'] },
  { kind: 'graph', id: 'rear-bump-steer', title: 'Rear bump steer', sweep: 'rearSquat', quantities: [{ id: 0, label: 'Toe' }], yLabel: 'Toe-in, deg', leftOnly: true, yMinSpan: 0.5, yInclude: [0], theory: ['toe-bump-steer'] },
  { kind: 'graph', id: 'rear-rc-height', title: 'Rear roll centre height through wheel travel', sweep: 'rearSquat', quantities: [{ id: 4, label: 'RC height', scale: toMm }], yLabel: 'Roll centre height, mm', leftOnly: true, yInclude: [0], theory: ['roll-center-kinematic'] },
  { kind: 'rc', id: 'rear-rc-migration', title: 'Rear roll centre migration', end: 'rear', theory: ['roll-center-kinematic'] },
  { kind: 'graph', id: 'rear-motion-ratio', title: 'Rear spring motion ratio through wheel travel', sweep: 'rearSquat', quantities: [{ id: 13, label: 'Spring' }], yLabel: 'Motion ratio (spring / wheel)', leftOnly: true, yMinSpan: 0.2, theory: ['motion-ratio', 'wheel-rate'] },
];

function render(s: Snap): string {
  if (s.kind === 'graph') {
    const g = runGraph(file, { sweep: s.sweep, quantities: s.quantities.map((q) => q.id), side: s.leftOnly ? 0 : 2, range: range(s.sweep) }, prefs);
    if (g.errors.length) throw new Error(`${s.id}: ${g.errors.join('; ')}`);
    const len = s.sweep === 'dive' || s.sweep === 'rearSquat' || s.sweep === 'steer';
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const lines: Line[] = g.series.map((se: any) => {
      const qi = s.quantities.findIndex((q) => q.id === se.quantity);
      const q = s.quantities[qi];
      return {
        label: s.leftOnly ? q.label : `${q.label} ${se.side === 'L' ? 'left' : 'right'}`,
        x: se.x.map((v: number) => (len ? v * toMm : v)),
        y: se.y.map((v: number) => v * (q.scale ?? 1)),
        color: qi,
        dashed: se.side === 'R',
      };
    });
    const xLabel = s.sweep === 'roll' || s.sweep === 'rearRoll' ? 'Body roll, deg' : s.sweep === 'steer' ? 'Rack travel, mm' : BUMP;
    return chartSvg({ title: s.title, xLabel, yLabel: s.yLabel, lines, credit, yMinSpan: s.yMinSpan, yInclude: s.yInclude, xMarks: s.sweep === 'steer' ? [{ x: 0, label: 'straight ahead' }] : [{ x: 0, label: 'ride height' }] });
  }
  if (s.kind === 'view') {
    const a = analyze(file, ZERO_MOTION, prefs);
    const scene = buildScene({ file, front: a.front, rear: a.rear, motion: ZERO_MOTION, ends: [s.end] });
    return frontViewSvg({ title: s.title, subtitle: 'End view. Dashed lines run from each contact patch through its instant centre and cross at the roll centre.', scene, credit, units: 'mm', scale: toMm });
  }
  const mig = rollCenterMigration(file, prefs, s.end, { steps: 31, gridSteps: 13 });
  return rcMigrationSvg({ title: s.title, subtitle: 'Geometric roll centre over ±3° roll and the full wheel travel', mig, credit, units: 'mm', scale: toMm });
}

// ---- numbers for the posts ({{hp_name}}), in the same shape as a40-constants.generated.json
const at0 = (sweep: string, q: number, scale = 1): number => {
  const g = runGraph(file, { sweep, quantities: [q], side: 0, range: { start: 0, goingTo: 0.5, step: 0.5 } }, prefs);
  return g.series[0].y[0] * scale;
};
const span = (sweep: string, q: number, scale = 1): [number, number] => {
  const g = runGraph(file, { sweep, quantities: [q], side: 0, range: range(sweep) }, prefs);
  const s = g.series[0];
  return [s.y[0] * scale, s.y[s.y.length - 1] * scale];
};
const fo = analyze(file, ZERO_MOTION, prefs).front.L.outputs;
// the measured ride-height points the A40 file is built from (left side, mm from the car centreline)
const csv = Object.fromEntries(
  csvText
    .split('\n')
    .filter((l) => /^[a-z]\w*,-?[\d.]+$/.test(l.trim()))
    .map((l) => { const [k, v] = l.trim().split(','); return [k, Number(v)]; }),
);
const point = (k: string): number => {
  if (!(k in csv)) throw new Error(`content/a40/hardpoint/hardpoints.csv has no ${k}`);
  return csv[k];
};
// Ackermann % the way the app's steering tool shows it (inside wheel against the ideal for the outside wheel's angle)
const ACK_AT = 20; // outside-wheel angle, deg
const ackermann: number | null | undefined = core.ackermannAt(headless.ackermannCurve(file, prefs), ACK_AT)?.ackPct;
if (typeof ackermann !== 'number') throw new Error(`Hardpoint gave no Ackermann % at ${ACK_AT}° of steer`);
// ride frequency per end, mean of left and right (Hz)
const vehicle = core.engineVehicle(file, { front: null, rear: null });
const rideFreq = (end: 'front' | 'rear'): number => {
  const f = vehicle.static?.[end].natFreq;
  if (!f || !Number.isFinite(f.L + f.R)) throw new Error(`Hardpoint gave no ${end} ride frequency: ${vehicle.reason ?? 'no weights'}`);
  return (f.L + f.R) / 2;
};
const values: Record<string, [number, string, number, string]> = {
  // name: [value, unit, decimals, label]  (side-panel name, group and theory link: PANEL below)
  hp_rc_front: [at0('dive', 4, toMm), 'mm', 0, 'Front roll centre height (geometric)'],
  hp_rc_rear: [at0('rearSquat', 4, toMm), 'mm', 0, 'Rear roll centre height (geometric)'],
  hp_caster: [fo.caster.static, '°', 1, 'Caster'],
  hp_kpi: [fo.kingPinAngle.static, '°', 1, 'Kingpin inclination'],
  hp_scrub: [fo.scrubRadius.static * toMm, 'mm', 0, 'Scrub radius'],
  hp_trail: [fo.casterTrail.static * toMm, 'mm', 0, 'Mechanical trail'],
  hp_front_mr: [at0('dive', 13), '', 2, 'Front spring motion ratio'],
  hp_rear_mr: [at0('rearSquat', 13), '', 2, 'Rear spring motion ratio'],
  hp_anti_dive: [at0('dive', 9), '%', 0, 'Front anti-dive'],
  hp_camber_front_droop: [span('dive', 2)[0], '°', 1, 'Front camber at full droop'],
  hp_camber_front_bump: [span('dive', 2)[1], '°', 1, 'Front camber at full bump'],
  hp_camber_rear_droop: [span('rearSquat', 2)[0], '°', 1, 'Rear camber at full droop'],
  hp_camber_rear_bump: [span('rearSquat', 2)[1], '°', 1, 'Rear camber at full bump'],
  hp_travel_bump: [travel.bump, 'mm', 0, 'Wheel travel plotted, bump'],
  hp_travel_droop: [travel.droop, 'mm', 0, 'Wheel travel plotted, droop'],
  hp_lca_pivot: [point('fl1_x'), 'mm', 0, 'Front lower arm inner pivots from the centreline'],
  hp_uca_pivot: [point('fu1_x'), 'mm', 0, 'Front upper arm inner pivots from the centreline'],
  hp_rear_lca_pivot: [point('rl1_x'), 'mm', 0, 'Rear lower arm inner pivots from the centreline'],
  hp_rack_inner: [point('fti_x'), 'mm', 0, 'Rack inner ball joints from the centreline, rack centred'],
  hp_wheelbase: [point('wb'), 'mm', 0, 'Wheelbase'],
  hp_ackermann: [ackermann, '%', 0, `Ackermann with the outside wheel at ${ACK_AT}°`],
  hp_ride_freq_front: [rideFreq('front'), 'Hz', 1, 'Front ride frequency, with the weights from the parts list'],
  hp_ride_freq_rear: [rideFreq('rear'), 'Hz', 1, 'Rear ride frequency, with the weights from the parts list'],
  hp_front_half_track: [point('fwc_x'), 'mm', 0, 'Front wheel centre from the centreline'],
  ...(mass
    ? {
        hp_mass_total: [mass.totalKg, 'kg', 0, 'Estimated weight with driver (mass budget)'],
        hp_mass_front_pct: [mass.frontPct, '%', 1, 'Estimated weight on the front axle'],
        hp_mass_cg: [mass.cgHeightMm, 'mm', 0, 'Estimated CG height'],
        hp_unsprung_front: [mass.unsprungKg.front / 2, 'kg', 1, 'Estimated unsprung weight per front corner'],
        hp_unsprung_rear: [mass.unsprungKg.rear / 2, 'kg', 1, 'Estimated unsprung weight per rear corner'],
        hp_sprung_front: [(mass.cornerKg.LF + mass.cornerKg.RF - mass.unsprungKg.front) / 2, 'kg', 0, 'Estimated sprung weight per front corner'],
        hp_sprung_rear: [(mass.cornerKg.LR + mass.cornerKg.RR - mass.unsprungKg.rear) / 2, 'kg', 0, 'Estimated sprung weight per rear corner'],
        hp_sprung_total: [mass.totalKg - mass.unsprungKg.front - mass.unsprungKg.rear, 'kg', 0, 'Estimated sprung weight'],
        hp_corner_lf: [mass.cornerKg.LF, 'kg', 0, 'Estimated left-front corner weight'],
        hp_corner_rf: [mass.cornerKg.RF, 'kg', 0, 'Estimated right-front corner weight'],
        hp_corner_lr: [mass.cornerKg.LR, 'kg', 0, 'Estimated left-rear corner weight'],
        hp_corner_rr: [mass.cornerKg.RR, 'kg', 0, 'Estimated right-rear corner weight'],
      }
    : {}),
  hp_rear_half_track: [point('rwc_x'), 'mm', 0, 'Rear wheel centre from the centreline'],
  hp_roll_gradient: [grad.rollGradient, '°/g', 2, 'Body roll per g of cornering, with the roll bars'],
  hp_lltd: [grad.lltdFront, '%', 0, 'Front share of the lateral load transfer, with the roll bars'],
  hp_roll_gradient_nobars: [grad0.rollGradient, '°/g', 2, 'Body roll per g of cornering, no roll bars'],
  hp_lltd_nobars: [grad0.lltdFront, '%', 0, 'Front share of the lateral load transfer, no roll bars'],
  hp_pitch_braking: [Math.abs(grad.pitchBraking), '°/g', 2, 'Body pitch per g of braking'],
  hp_bar_front: [setup.rollBars?.front ?? 0, 'kg/cm', 0, 'Front roll bar rate on the shock line (first pass)'],
  hp_bar_rear: [setup.rollBars?.rear ?? 0, 'kg/cm', 0, 'Rear roll bar rate on the shock line (first pass)'],
};
// how the post side panel shows a number: [short name, group, Hardpoint theory topic]
const PANEL: Record<string, [string, string, string?]> = {
  hp_rc_front: ['roll centre', 'Front', 'roll-center-kinematic'],
  hp_caster: ['caster', 'Front', 'caster'],
  hp_kpi: ['KPI', 'Front', 'kingpin-inclination'],
  hp_scrub: ['scrub radius', 'Front', 'scrub-radius'],
  hp_trail: ['trail', 'Front', 'caster-trail'],
  hp_front_mr: ['motion ratio', 'Front', 'motion-ratio'],
  hp_anti_dive: ['anti-dive', 'Front', 'anti-dive'],
  hp_ackermann: ['Ackermann, 20° of steer', 'Front', 'ackermann-turn-radius'],
  hp_ride_freq_front: ['ride frequency', 'Front', 'natural-frequency'],
  hp_ride_freq_rear: ['ride frequency', 'Rear', 'natural-frequency'],
  hp_camber_front_droop: ['camber, full droop', 'Front', 'camber'],
  hp_camber_front_bump: ['camber, full bump', 'Front', 'camber'],
  hp_rc_rear: ['roll centre', 'Rear', 'roll-center-kinematic'],
  hp_rear_mr: ['motion ratio', 'Rear', 'motion-ratio'],
  hp_camber_rear_droop: ['camber, full droop', 'Rear', 'camber'],
  hp_camber_rear_bump: ['camber, full bump', 'Rear', 'camber'],
  hp_travel_bump: ['bump travel', 'Travel'],
  hp_travel_droop: ['droop travel', 'Travel'],
  hp_lca_pivot: ['lower arm pivots', 'Pickups'],
  hp_uca_pivot: ['upper arm pivots', 'Pickups'],
  hp_rear_lca_pivot: ['rear lower arm pivots', 'Pickups'],
  hp_rack_inner: ['rack inner joints', 'Pickups'],
  hp_wheelbase: ['wheelbase', 'Car'],
  hp_front_half_track: ['front wheel centre', 'Pickups'],
  hp_rear_half_track: ['rear wheel centre', 'Pickups'],
  hp_roll_gradient: ['roll per g', 'Car', 'roll-stiffness'],
  hp_lltd: ['front load transfer', 'Car', 'lateral-load-transfer'],
  hp_bar_front: ['front bar', 'Car', 'roll-bar-rate'],
  hp_bar_rear: ['rear bar', 'Car', 'roll-bar-rate'],
};
for (const [k, [, , t]] of Object.entries(PANEL)) if (t && !getTopic(t)) throw new Error(`${k}: Hardpoint has no theory topic "${t}"`);
const fmt = (v: number, d: number) => {
  if (typeof v !== "number") throw new Error(`not a number: ${JSON.stringify(v)}`);
  const s = v.toFixed(d);
  return s.startsWith('-') ? (/^-[0.]+$/.test(s) ? s.slice(1) : `−${s.slice(1)}`) : s;
};
const constants = Object.fromEntries(
  Object.entries(values).map(([k, [v, unit, d, label]]) => {
    const raw = fmt(v, d);
    const suffix = unit === '' ? '' : unit.startsWith('°') || unit === '%' ? unit : ` ${unit}`;
    return [k, { value: Math.round(v * 10 ** d) / 10 ** d, unit, text: raw + suffix, raw, suffix, decimals: d, status: 'engine', kind: 'geometry', label, note: `Hardpoint ${commit}, A40 design ${design_} (${day}).`, ...(PANEL[k] ? { short: PANEL[k][0], group: PANEL[k][1], ...(PANEL[k][2] ? { theory: PANEL[k][2] } : {}) } : {}) }];
  }),
);

const outDir = join(garage, 'public/assets/projects/a40-austin/blog/plots/hardpoint');
if (existsSync(outDir)) for (const f of readdirSync(outDir)) if (f.endsWith('.svg')) rmSync(join(outDir, f));
mkdirSync(outDir, { recursive: true });
const snapshots = SNAPS.map((s) => {
  const t0 = Date.now();
  writeFileSync(join(outDir, `${s.id}.svg`), render(s));
  console.log(`  ${s.id}.svg (${Date.now() - t0} ms)`);
  const theory = s.theory.map((id) => {
    const t = getTopic(id);
    if (!t) throw new Error(`${s.id}: Hardpoint has no theory topic "${id}"`);
    return { id, title: t.title };
  });
  return { id: s.id, title: s.title, theory };
});
// The design as a Hardpoint file: Hardpoint opens this as its "Austin Miat-A40" example (served at
// /garage/assets/projects/a40-austin/hardpoint/), so the app always shows the garage's current car.
const suspDir = join(garage, 'public/assets/projects/a40-austin/hardpoint');
mkdirSync(suspDir, { recursive: true });
writeFileSync(
  join(suspDir, SOURCE),
  headless.buildFromOnshapeCsv(csvText, { ...setup, generator: `garage A40 design ${design_} (${day}), Hardpoint ${commit} (scripts/hardpoint/snapshots.ts)` }, template).text,
);
const json = { _comment: 'Written by scripts/hardpoint/snapshots.ts (npm run snapshots). Do not edit.', hardpoint: commit, design: design_, designDate: day, constants, snapshots };
writeFileSync(join(garage, 'src/blog/a40-hardpoint.generated.json'), JSON.stringify(json, null, 2) + '\n');
// the build-constants tables quote some of these numbers
execSync('python3 scripts/a40_constants.py', { cwd: garage, stdio: 'inherit' });
console.log(`Wrote ${snapshots.length} plots and ${Object.keys(constants).length} numbers from Hardpoint ${commit}.`);
