/**
 * Small, dependency-free SVG drawings for the published snapshots: a line chart, a front-view
 * geometry drawing and a roll-centre migration plot. Colours come from CSS custom properties with a
 * prefers-color-scheme switch, so one file reads well on a dark or a light page when shown as <img>.
 * Used by scripts/hardpoint/snapshots.ts.
 */
// Shapes of the Hardpoint engine values these drawings read (kept loose: the engine lives in another repo).
type V3 = [number, number, number];
export interface RcPoint { lateral: number; height: number }
export interface RcMigration { static: RcPoint | null; range: RcPoint[]; paths: { id: string; label: string; points: RcPoint[] }[] }
interface SceneLink { kind: string; a: V3; b: V3 }
export interface Scene {
  points: { pos: V3 }[];
  links: SceneLink[];
  wheels: { center: V3; axis: V3; radius: number; width: number }[];
  markers: { kind: string; pos: V3 }[];
  guides: { a: V3; b: V3 }[];
}

export interface Line {
  label: string;
  x: readonly number[];
  y: readonly number[];
  /** 0 = first palette colour. */
  color?: number;
  dashed?: boolean;
}

const W = 640;
const H = 400;
const FONT = `font-family="Inter, system-ui, -apple-system, 'Segoe UI', sans-serif"`;

const STYLE = `<style>
  svg { --fg: #fcf7f0; --muted: #94a3b8; --grid: #1e293b; --bg: #0f172a; --c0: #6b93f7; --c1: #f65e79; --c2: #34d399; --c3: #f3de40; --c4: #b07ad8; }
  @media (prefers-color-scheme: light) {
    svg { --fg: #1a1a1a; --muted: #57534e; --grid: #e7e5e4; --bg: #f9f9f9; --c0: #2f5fd8; --c1: #d63a57; --c2: #059669; --c3: #b08900; --c4: #7c3aad; }
  }
  .bg { fill: var(--bg); } .fg { fill: var(--fg); } .muted { fill: var(--muted); }
  .grid { stroke: var(--grid); stroke-width: 1; } .axis { stroke: var(--muted); stroke-width: 1; }
  .c0 { stroke: var(--c0); } .c1 { stroke: var(--c1); } .c2 { stroke: var(--c2); } .c3 { stroke: var(--c3); } .c4 { stroke: var(--c4); }
  .f0 { fill: var(--c0); } .f1 { fill: var(--c1); } .f2 { fill: var(--c2); } .f3 { fill: var(--c3); } .f4 { fill: var(--c4); }
</style>`;

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const r1 = (v: number) => Math.round(v * 10) / 10;

/** "Nice" tick values covering [lo, hi]. */
export function ticks(lo: number, hi: number, target = 5): number[] {
  if (!(hi > lo)) return [lo];
  const raw = (hi - lo) / target;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? 10 * mag;
  const out: number[] = [];
  for (let v = Math.ceil(lo / step - 1e-9) * step; v <= hi + step * 1e-9; v += step) out.push(Math.abs(v) < step * 1e-9 ? 0 : v);
  return out;
}

const fmt = (v: number, step: number) => {
  const d = step >= 1 ? 0 : Math.min(3, Math.ceil(-Math.log10(step) - 1e-9));
  return v.toFixed(d).replace(/^-0(\.0+)?$/, '0');
};

function header(title: string, subtitle: string | undefined, w: number, h: number): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" ${FONT} font-size="12">${STYLE}
<rect class="bg" width="${w}" height="${h}" rx="8"/>
<text class="fg" x="16" y="26" font-size="15" font-weight="600">${esc(title)}</text>
${subtitle ? `<text class="muted" x="16" y="44" font-size="11.5">${esc(subtitle)}</text>` : ''}`;
}

function footer(credit: string, w: number): string {
  return `<text class="muted" x="${w - 14}" y="24" font-size="10" text-anchor="end">${esc(credit)}</text></svg>\n`;
}

export interface ChartOpts {
  title: string;
  subtitle?: string;
  xLabel: string;
  yLabel: string;
  lines: Line[];
  credit: string;
  /** Vertical marker lines (e.g. ride height at x = 0). */
  xMarks?: { x: number; label: string }[];
  /** Force the y range to include these values (e.g. 0). */
  yInclude?: number[];
  /** Minimum span of the y axis, so a nearly flat line does not look dramatic. */
  yMinSpan?: number;
}

export function chartSvg(o: ChartOpts): string {
  const P = { l: 62, r: 18, t: o.subtitle ? 62 : 46, b: 58 };
  const xs = o.lines.flatMap((l) => l.x as number[]).filter(Number.isFinite);
  const ys = o.lines.flatMap((l) => l.y as number[]).filter(Number.isFinite).concat(o.yInclude ?? []);
  const [x0, x1] = [Math.min(...xs), Math.max(...xs)];
  let [y0, y1] = [Math.min(...ys), Math.max(...ys)];
  const span = Math.max(o.yMinSpan ?? 0, y1 - y0, 1e-6);
  const mid = (y0 + y1) / 2;
  if (y1 - y0 < span) [y0, y1] = [mid - span / 2, mid + span / 2];
  const pad = (y1 - y0) * 0.06;
  y0 -= pad;
  y1 += pad;
  const xt = ticks(x0, x1, 6);
  const yt = ticks(y0, y1, 5);
  [y0, y1] = [Math.min(y0, yt[0]), Math.max(y1, yt[yt.length - 1])];
  if (x1 === x0) x1 = x0 + 1;
  const X = (v: number) => r1(P.l + ((v - x0) / (x1 - x0)) * (W - P.l - P.r));
  const Y = (v: number) => r1(H - P.b - ((v - y0) / (y1 - y0)) * (H - P.t - P.b));
  const xStep = xt.length > 1 ? xt[1] - xt[0] : 1;
  const yStep = yt.length > 1 ? yt[1] - yt[0] : 1;
  let s = header(o.title, o.subtitle, W, H);
  for (const v of yt) s += `<line class="grid" x1="${P.l}" x2="${W - P.r}" y1="${Y(v)}" y2="${Y(v)}"/><text class="muted" x="${P.l - 6}" y="${Y(v) + 4}" text-anchor="end">${fmt(v, yStep)}</text>`;
  for (const v of xt) s += `<line class="grid" y1="${P.t}" y2="${H - P.b}" x1="${X(v)}" x2="${X(v)}"/><text class="muted" x="${X(v)}" y="${H - P.b + 16}" text-anchor="middle">${fmt(v, xStep)}</text>`;
  if (y0 < 0 && y1 > 0) s += `<line class="axis" x1="${P.l}" x2="${W - P.r}" y1="${Y(0)}" y2="${Y(0)}"/>`;
  for (const m of o.xMarks ?? []) {
    if (m.x < x0 || m.x > x1) continue;
    s += `<line class="axis" stroke-dasharray="3 3" y1="${P.t}" y2="${H - P.b}" x1="${X(m.x)}" x2="${X(m.x)}"/><text class="muted" x="${X(m.x) + 4}" y="${P.t + 12}" font-size="10.5">${esc(m.label)}</text>`;
  }
  s += `<text class="fg" x="${(P.l + W - P.r) / 2}" y="${H - P.b + 34}" text-anchor="middle">${esc(o.xLabel)}</text>`;
  s += `<text class="fg" transform="translate(16 ${(P.t + H - P.b) / 2}) rotate(-90)" text-anchor="middle">${esc(o.yLabel)}</text>`;
  o.lines.forEach((l, i) => {
    const pts = l.x.map((x, j) => (Number.isFinite(x) && Number.isFinite(l.y[j]) ? `${X(x)},${Y(l.y[j])}` : null)).filter(Boolean);
    const c = l.color ?? i;
    s += `<polyline fill="none" class="c${c}" stroke-width="2.25" stroke-linejoin="round"${l.dashed ? ' stroke-dasharray="7 5"' : ''} points="${pts.join(' ')}"/>`;
  });
  if (o.lines.length > 1) {
    let lx = P.l + 8;
    const ly = H - 12;
    o.lines.forEach((l, i) => {
      const c = l.color ?? i;
      s += `<line class="c${c}" stroke-width="2.25"${l.dashed ? ' stroke-dasharray="7 5"' : ''} x1="${lx}" x2="${lx + 22}" y1="${ly - 4}" y2="${ly - 4}"/><text class="fg" x="${lx + 28}" y="${ly}">${esc(l.label)}</text>`;
      lx += 40 + l.label.length * 6.6;
    });
  }
  return s + footer(o.credit, W);
}

/** Front (or rear) view of one end at its current pose: arms, uprights, spring/shock, wheels, IC lines and roll centre. */
export function frontViewSvg(o: { title: string; subtitle?: string; scene: Scene; credit: string; units: string; scale?: number }): string {
  const sc0 = o.scale ?? 1;
  const sc = o.scene;
  const w = 720;
  const h = 440;
  const P = { l: 20, r: 20, t: o.subtitle ? 60 : 44, b: 30 };
  // front view: lateral = x, vertical = y (scene frame), ground at y = 0
  const wheelPts = sc.wheels.flatMap((wh) => [wh.center[0] - wh.axis[0] * wh.width, wh.center[0] + wh.axis[0] * wh.width]);
  const xs = [...sc.points.map((p) => p.pos[0]), ...wheelPts];
  const top = Math.max(...sc.points.map((p) => p.pos[1]), ...sc.wheels.map((wh) => wh.center[1] + wh.radius));
  const half = Math.max(...xs.map(Math.abs)) * 1.06;
  const yLo = -top * 0.12;
  const yHi = top * 1.08;
  const k = Math.min((w - P.l - P.r) / (2 * half), (h - P.t - P.b) / (yHi - yLo));
  const cx = w / 2;
  const X = (v: number) => r1(cx + v * k);
  const Y = (v: number) => r1(h - P.b - (v - yLo) * k);
  const clipX = (v: number) => Math.max(-half, Math.min(half, v));
  let s = header(o.title, o.subtitle, w, h);
  s += `<line class="axis" x1="${P.l}" x2="${w - P.r}" y1="${Y(0)}" y2="${Y(0)}"/><line class="grid" stroke-dasharray="4 4" x1="${cx}" x2="${cx}" y1="${P.t}" y2="${Y(0)}"/>`;
  // IC construction lines, clipped to the frame
  for (const g of sc.guides) {
    const [a, b] = [g.a, g.b];
    let bx = b[0];
    let by = b[1];
    if (Math.abs(bx) > half) {
      const t = (clipX(bx) - a[0]) / (bx - a[0]);
      bx = a[0] + (bx - a[0]) * t;
      by = a[1] + (by - a[1]) * t;
    }
    s += `<line class="c4" stroke-width="1" stroke-dasharray="5 4" opacity="0.8" x1="${X(a[0])}" y1="${Y(a[1])}" x2="${X(bx)}" y2="${Y(by)}"/>`;
  }
  for (const wh of sc.wheels) {
    const inX = wh.center[0] - (wh.axis[0] * wh.width) / 2;
    const outX = wh.center[0] + (wh.axis[0] * wh.width) / 2;
    const [l, r] = [Math.min(inX, outX), Math.max(inX, outX)];
    s += `<rect class="grid" fill="none" stroke-width="2" x="${X(l)}" y="${Y(wh.center[1] + wh.radius)}" width="${r1((r - l) * k)}" height="${r1(2 * wh.radius * k)}" rx="${r1(wh.width * k * 0.25)}"/>`;
  }
  const cls: Record<string, [number, number]> = {
    upperArm: [0, 3], lowerArm: [0, 3], upright: [2, 3], spindle: [2, 2], tieRod: [3, 2], spring: [1, 2], shock: [1, 1.5], strut: [1, 2.5], rollBar: [4, 1.5],
  };
  for (const ln of sc.links) {
    const c = cls[ln.kind];
    if (!c) continue;
    s += `<line class="c${c[0]}" stroke-width="${c[1]}" stroke-linecap="round" x1="${X(ln.a[0])}" y1="${Y(ln.a[1])}" x2="${X(ln.b[0])}" y2="${Y(ln.b[1])}"/>`;
  }
  for (const p of sc.points) s += `<circle class="fg" r="2.4" cx="${X(p.pos[0])}" cy="${Y(p.pos[1])}"/>`;
  for (const m of sc.markers) {
    if (m.kind === 'rollCenter') {
      s += `<circle class="f1" r="5.5" cx="${X(m.pos[0])}" cy="${Y(m.pos[1])}"/><text class="fg" x="${X(m.pos[0]) + 9}" y="${Y(m.pos[1]) + 4}" font-weight="600">RC ${(m.pos[1] * sc0).toFixed(0)} ${o.units} high</text>`;
    } else if (m.kind === 'frontViewIC' && Math.abs(m.pos[0]) <= half) {
      s += `<circle class="f4" r="4" cx="${X(m.pos[0])}" cy="${Y(m.pos[1])}"/><text class="muted" x="${X(m.pos[0])}" y="${Y(m.pos[1]) - 8}" text-anchor="middle" font-size="10.5">IC</text>`;
    }
  }
  return s + footer(o.credit, w);
}

/** Roll-centre migration: the reachable cloud (heave x roll grid) with the heave and roll paths over it. */
export function rcMigrationSvg(o: { title: string; subtitle?: string; mig: RcMigration; credit: string; units: string; scale?: number }): string {
  const k = o.scale ?? 1;
  const sp = (p: RcPoint): RcPoint => ({ ...p, lateral: p.lateral * k, height: p.height * k });
  const m = { ...o.mig, static: o.mig.static ? sp(o.mig.static) : null, range: o.mig.range.map(sp), paths: o.mig.paths.map((p) => ({ ...p, points: p.points.map(sp) })) };
  const grid = m.range;
  const paths = m.paths.filter((p) => p.id === 'heave' || p.id === 'roll' || p.id === 'steer');
  const all = [...grid, ...paths.flatMap((p) => p.points), ...(m.static ? [m.static] : [])];
  let [x0, x1] = [Math.min(...all.map((p) => p.lateral)), Math.max(...all.map((p) => p.lateral))];
  let [y0, y1] = [Math.min(...all.map((p) => p.height)), Math.max(...all.map((p) => p.height))];
  const span = Math.max(x1 - x0, 40);
  [x0, x1] = [(x0 + x1) / 2 - span * 0.55, (x0 + x1) / 2 + span * 0.55];
  const ys = Math.max(y1 - y0, 20);
  [y0, y1] = [(y0 + y1) / 2 - ys * 0.6, (y0 + y1) / 2 + ys * 0.6];
  const P = { l: 62, r: 18, t: o.subtitle ? 62 : 46, b: 58 };
  const xt = ticks(x0, x1, 6);
  const yt = ticks(y0, y1, 5);
  const X = (v: number) => r1(P.l + ((v - x0) / (x1 - x0)) * (W - P.l - P.r));
  const Y = (v: number) => r1(H - P.b - ((v - y0) / (y1 - y0)) * (H - P.t - P.b));
  const xStep = xt.length > 1 ? xt[1] - xt[0] : 1;
  const yStep = yt.length > 1 ? yt[1] - yt[0] : 1;
  let s = header(o.title, o.subtitle, W, H);
  for (const v of yt) s += `<line class="grid" x1="${P.l}" x2="${W - P.r}" y1="${Y(v)}" y2="${Y(v)}"/><text class="muted" x="${P.l - 6}" y="${Y(v) + 4}" text-anchor="end">${fmt(v, yStep)}</text>`;
  for (const v of xt) s += `<line class="grid" y1="${P.t}" y2="${H - P.b}" x1="${X(v)}" x2="${X(v)}"/><text class="muted" x="${X(v)}" y="${H - P.b + 16}" text-anchor="middle">${fmt(v, xStep)}</text>`;
  if (y0 < 0 && y1 > 0) s += `<line class="axis" x1="${P.l}" x2="${W - P.r}" y1="${Y(0)}" y2="${Y(0)}"/>`;
  for (const p of grid) s += `<circle class="f0" opacity="0.28" r="2.6" cx="${X(p.lateral)}" cy="${Y(p.height)}"/>`;
  paths.forEach((p, i) => {
    s += `<polyline fill="none" class="c${i + 1}" stroke-width="2.25" points="${p.points.map((q) => `${X(q.lateral)},${Y(q.height)}`).join(' ')}"/>`;
  });
  if (m.static) s += `<circle class="fg" r="5" cx="${X(m.static.lateral)}" cy="${Y(m.static.height)}"/>`;
  s += `<text class="fg" x="${(P.l + W - P.r) / 2}" y="${H - P.b + 34}" text-anchor="middle">Roll centre lateral position, ${o.units} (+ right)</text>`;
  s += `<text class="fg" transform="translate(16 ${(P.t + H - P.b) / 2}) rotate(-90)" text-anchor="middle">Roll centre height, ${o.units}</text>`;
  let lx = P.l + 8;
  const ly = H - 12;
  const legend: [string, string][] = [['f0', 'every heave + roll pose'], ...paths.map((p, i): [string, string] => [`c${i + 1}`, p.label]), ['fg', 'ride height']];
  for (const [c, label] of legend) {
    s += c.startsWith('c')
      ? `<line class="${c}" stroke-width="2.25" x1="${lx}" x2="${lx + 18}" y1="${ly - 4}" y2="${ly - 4}"/>`
      : `<circle class="${c}"${c === 'f0' ? ' opacity="0.5"' : ''} r="4" cx="${lx + 9}" cy="${ly - 4}"/>`;
    s += `<text class="fg" x="${lx + 24}" y="${ly}">${esc(label)}</text>`;
    lx += 36 + label.length * 6.4;
  }
  return s + footer(o.credit, W);
}
