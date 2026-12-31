/* ============================================================
   Roadmaps, one per car, read from content/<car>/roadmap.yaml
   ------------------------------------------------------------
   Every car with a roadmap.yaml gets the same pages (list, tree,
   map) from the same code. The file format is described at the
   top of content/a40/roadmap.yaml.

   The views work on the "active" roadmap: CarRoadmap calls
   setActiveRoadmap(car) before rendering, and the exports below
   (roadmap, roadmapCar, getTask, bottleneckScores, ...) follow it
   as live bindings.
   ============================================================ */

import { load as loadYaml } from 'js-yaml';
import { cars, postSlugs, type Car, type Epic } from './cars';
import type { Status } from './frontmatter';
import { substituteConstants } from './a40Constants';

export type TaskId = string;

/** What kind of effort a job needs. */
export type JobType = 'buy' | 'decide' | 'design' | 'build';
/** Older three-way split still used by the tree and map. */
export type TaskKind = 'task' | 'purchase' | 'decision';

export interface Stream {
  id: string;
  name: string;
}

export interface RoadmapTask {
  id: TaskId;
  title: string;
  summary?: string;
  status: Status;
  /** Phase id: the map's swim lane. */
  epic: Epic['id'];
  type: JobType;
  kind: TaskKind;
  stream: string;
  posts?: string[];
  /** Manual horizontal-position hint within a lane. */
  order?: number;
  notes?: string[];
  /** For decisions: the chosen outcome. */
  decision?: string;
  /** Can be figured out during the build; the reason is shown. */
  deferrable?: string;
}

export interface RoadmapEdge {
  from: TaskId;
  to: TaskId;
  /** `hard` = must be done first (`needs`); `soft` = should come first (`after`). */
  kind: 'hard' | 'soft';
  label?: string;
}

/** A step of the buy list: what to get before the next step, most important first. */
export interface BuyGroup {
  title: string;
  why?: string;
  jobs: TaskId[];
}

export interface Roadmap {
  car: string;
  phases: Epic[];
  streams: Stream[];
  tasks: RoadmapTask[];
  edges: RoadmapEdge[];
  /** The open buy jobs in the order they matter; empty when the file has no `buy_order`. */
  buyOrder: BuyGroup[];
}

/* ── Reading the files ────────────────────────────── */

const files = import.meta.glob('/content/*/roadmap.yaml', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

type Ref = string | { id: string; why?: string };
interface JobFile {
  id: string;
  title: string;
  type: JobType;
  stream: string;
  phase: string;
  status: Status;
  needs?: Ref[];
  after?: Ref[];
  posts?: string[];
  order?: number;
  summary?: string;
  decision?: string;
  deferrable?: string;
  notes?: string[];
}
interface RoadmapFile {
  phases: { id: string; title: string; status: Status }[];
  streams: Stream[];
  buy_order?: BuyGroup[];
  jobs: JobFile[];
}

const KIND: Record<JobType, TaskKind> = { buy: 'purchase', decide: 'decision', design: 'task', build: 'task' };
const TYPES = new Set(Object.keys(KIND));

function parse(car: string, text: string): Roadmap {
  const where = `content/${car}/roadmap.yaml`;
  const f = loadYaml(text) as RoadmapFile;
  const sub = (s: string | undefined) => (s === undefined ? undefined : car === 'a40' ? substituteConstants(s, where) : s);
  const tasks: RoadmapTask[] = [];
  const edges: RoadmapEdge[] = [];
  for (const j of f.jobs ?? []) {
    tasks.push({
      id: j.id,
      title: j.title,
      status: j.status,
      epic: j.phase,
      type: j.type,
      kind: KIND[j.type],
      stream: j.stream,
      posts: j.posts,
      order: j.order,
      summary: sub(j.summary),
      decision: sub(j.decision),
      deferrable: sub(j.deferrable),
      notes: j.notes?.map((n) => sub(n)!),
    });
    for (const [list, kind] of [[j.needs, 'hard'], [j.after, 'soft']] as const) {
      for (const r of list ?? []) {
        const id = typeof r === 'string' ? r : r.id;
        const why = typeof r === 'string' ? undefined : r.why;
        edges.push({ from: id, to: j.id, kind, ...(why ? { label: why } : {}) });
      }
    }
  }
  const rm: Roadmap = {
    car,
    phases: (f.phases ?? []).map((p, i) => ({ ...p, order: i })),
    streams: f.streams ?? [],
    tasks,
    edges,
    buyOrder: f.buy_order ?? [],
  };
  validate(rm, where);
  return rm;
}

function validate(rm: Roadmap, where: string): void {
  const errors: string[] = [];
  const ids = new Set<string>();
  for (const t of rm.tasks) {
    if (ids.has(t.id)) errors.push(`duplicate job id ${t.id}`);
    ids.add(t.id);
  }
  const phases = new Set(rm.phases.map((p) => p.id));
  const streams = new Set(rm.streams.map((s) => s.id));
  const slugs = new Set(postSlugs(rm.car));
  for (const t of rm.tasks) {
    if (!t.title) errors.push(`${t.id}: no title`);
    if (!TYPES.has(t.type)) errors.push(`${t.id}: type must be buy, decide, design or build (got ${t.type})`);
    if (!phases.has(t.epic)) errors.push(`${t.id}: unknown phase ${t.epic}`);
    if (!streams.has(t.stream)) errors.push(`${t.id}: unknown stream ${t.stream}`);
    for (const s of t.posts ?? []) if (!slugs.has(s)) errors.push(`${t.id}: unknown post ${s}`);
  }
  for (const e of rm.edges) {
    if (!ids.has(e.from)) errors.push(`${e.to}: needs unknown job ${e.from}`);
    if (e.from === e.to) errors.push(`${e.to}: needs itself`);
  }
  // A purchase has to feed something.
  const feeds = new Set(rm.edges.map((e) => e.from));
  for (const t of rm.tasks) if (t.kind === 'purchase' && !feeds.has(t.id)) errors.push(`${t.id}: a buy job nothing needs`);
  // No loops.
  const next = new Map<string, string[]>(rm.tasks.map((t) => [t.id, []]));
  for (const e of rm.edges) next.get(e.from)?.push(e.to);
  const state = new Map<string, number>();
  const loop = (u: string, path: string[]): string[] | null => {
    state.set(u, 1);
    for (const v of next.get(u) ?? []) {
      if (state.get(v) === 1) return [...path.slice(path.indexOf(v)), u, v];
      if (!state.get(v)) {
        const c = loop(v, [...path, u]);
        if (c) return c;
      }
    }
    state.set(u, 2);
    return null;
  };
  for (const id of ids) {
    if (state.get(id)) continue;
    const c = loop(id, []);
    if (c) {
      errors.push(`loop: ${c.join(' -> ')}`);
      break;
    }
  }
  if (rm.buyOrder.length) errors.push(...buyOrderErrors(rm));
  if (errors.length) throw new Error(`[roadmap] ${where}:\n  - ${errors.join('\n  - ')}`);
}

/** The buy list has every open buy job once, and nothing sits above a purchase it waits on. */
function buyOrderErrors(rm: Roadmap): string[] {
  const errors: string[] = [];
  const open = new Map(rm.tasks.filter((t) => t.status !== 'complete' && t.status !== 'decided').map((t) => [t.id, t]));
  const place = new Map<TaskId, number>();
  for (const id of rm.buyOrder.flatMap((g) => g.jobs)) {
    if (place.has(id)) errors.push(`buy_order: ${id} is listed twice`);
    if (rm.tasks.find((t) => t.id === id)?.type !== 'buy') errors.push(`buy_order: ${id} is not a buy job`);
    place.set(id, place.size);
  }
  const needs = new Map<TaskId, TaskId[]>();
  for (const e of rm.edges) if (e.kind === 'hard' && open.has(e.from)) needs.set(e.to, [...(needs.get(e.to) ?? []), e.from]);
  for (const t of open.values()) {
    if (t.type !== 'buy') continue;
    const at = place.get(t.id);
    if (at === undefined) {
      errors.push(`buy_order: ${t.id} is missing`);
      continue;
    }
    const seen = new Set<TaskId>();
    const todo = [...(needs.get(t.id) ?? [])];
    for (let id = todo.pop(); id !== undefined; id = todo.pop()) {
      if (seen.has(id)) continue;
      seen.add(id);
      if ((place.get(id) ?? -1) > at) errors.push(`buy_order: ${t.id} is above ${id}, which it waits on`);
      todo.push(...(needs.get(id) ?? []));
    }
  }
  return errors;
}

/** Every car's roadmap, by car id. */
export const roadmaps: Map<string, Roadmap> = new Map(
  Object.entries(files).map(([path, text]) => {
    const car = path.split('/')[2];
    return [car, parse(car, text)];
  }),
);

/** Cars that have a roadmap, in garage order. */
export const roadmapCars: Car[] = cars.filter((c) => roadmaps.has(c.id));
export const hasRoadmap = (car: string): boolean => roadmaps.has(car);

/* ── Derived numbers for one roadmap ──────────────── */

interface Derived {
  taskMap: Map<TaskId, RoadmapTask>;
  bottleneckCount: Map<TaskId, number>;
  bottleneckScores: Map<TaskId, number>;
  maxPurchaseBottleneck: number;
  topBlockerIds: TaskId[];
  bottleneckTier: (id: TaskId) => 0 | 1 | 2 | 3;
  purchaseRank: (id: TaskId) => number;
  topBlockerRank: (id: TaskId) => number;
}

function derive(roadmap: Roadmap): Derived {
  const taskMap = new Map(roadmap.tasks.map((t) => [t.id, t]));
  /* ── Bottleneck ranking ───────────────────────────────
     For each task, compute a score that combines:
       • how many incomplete tasks it transitively gates via hard edges, and
       • how soon those tasks land in the build (their topological depth).

     A purchase that gates a near-term task (low depth) is more urgent than
     one that only gates a far-future task, even if the count is similar.

     score(t) = sum over incomplete hard descendants v of 100 / (1 + depth(v))

     `bottleneckCount` is exposed separately for tooltips.
     ──────────────────────────────────────────────────── */

  // Topological depth over the full graph (longest path from any root).
  const fullDepth: Map<TaskId, number> = (() => {
    const depth = new Map<TaskId, number>();
    const indeg = new Map<TaskId, number>();
    const adj = new Map<TaskId, TaskId[]>();
    for (const t of roadmap.tasks) {
      indeg.set(t.id, 0);
      adj.set(t.id, []);
      depth.set(t.id, 0);
    }
    for (const e of roadmap.edges) {
      if (!indeg.has(e.from) || !indeg.has(e.to)) continue;
      adj.get(e.from)!.push(e.to);
      indeg.set(e.to, (indeg.get(e.to) ?? 0) + 1);
    }
    const q: TaskId[] = [];
    for (const [id, n] of indeg) if (n === 0) q.push(id);
    while (q.length > 0) {
      const u = q.shift()!;
      const du = depth.get(u) ?? 0;
      for (const v of adj.get(u) ?? []) {
        depth.set(v, Math.max(depth.get(v) ?? 0, du + 1));
        indeg.set(v, (indeg.get(v) ?? 0) - 1);
        if ((indeg.get(v) ?? 0) === 0) q.push(v);
      }
    }
    return depth;
  })();

  const hardSucc = new Map<TaskId, TaskId[]>();
  for (const t of roadmap.tasks) hardSucc.set(t.id, []);
  for (const e of roadmap.edges) {
    if (e.kind === 'hard' && hardSucc.has(e.from) && taskMap.has(e.to)) {
      hardSucc.get(e.from)!.push(e.to);
    }
  }

  /** Raw count of hard incomplete descendants. */
  const bottleneckCount: Map<TaskId, number> = new Map();
  /** Urgency-weighted score (see header). */
  const bottleneckScores: Map<TaskId, number> = new Map();

  for (const t of roadmap.tasks) {
    if (t.status === 'complete' || t.status === 'decided') {
      bottleneckCount.set(t.id, 0);
      bottleneckScores.set(t.id, 0);
      continue;
    }
    const seen = new Set<TaskId>();
    const queue: TaskId[] = [t.id];
    let score = 0;
    while (queue.length > 0) {
      const u = queue.shift()!;
      for (const v of hardSucc.get(u) ?? []) {
        if (seen.has(v)) continue;
        const vt = taskMap.get(v);
        if (!vt) continue;
        seen.add(v);
        if (vt.status !== 'complete' && vt.status !== 'decided') {
          const d = fullDepth.get(v) ?? 0;
          // Weight: closer-to-the-root tasks are more urgent.
          score += 100 / (1 + d);
          queue.push(v);
        }
      }
    }
    bottleneckCount.set(t.id, seen.size);
    bottleneckScores.set(t.id, Math.round(score));
  }

  /** Maximum bottleneck score across purchase tasks — used to scale UI tiers. */
  const maxPurchaseBottleneck: number = (() => {
    let m = 0;
    for (const t of roadmap.tasks) {
      const k = t.kind;
      if (k !== 'purchase') continue;
      const s = bottleneckScores.get(t.id) ?? 0;
      if (s > m) m = s;
    }
    return m;
  })();

  function bottleneckTier(id: TaskId): 0 | 1 | 2 | 3 {
    const s = bottleneckScores.get(id) ?? 0;
    if (s <= 0 || maxPurchaseBottleneck <= 0) return 0;
    const r = s / maxPurchaseBottleneck;
    if (r >= 0.66) return 3;
    if (r >= 0.33) return 2;
    return 1;
  }

  /* ── Purchase priority ranking ─────────────────────────
     Purchases ranked 1..N where 1 = buy first. Sorted by
     bottleneckScores DESC (= most-urgent first). Ties get
     the same rank (standard competition ranking: 1, 2, 2, 4).
     Already-complete purchases get rank 0 (not shown).

     Tiebreak inside identical scores: shallower-depth task
     first (closer to the root → needed sooner in the build).
     ──────────────────────────────────────────────────── */

  const purchaseRankMap = new Map<TaskId, number>();
  (() => {
    const purchases = roadmap.tasks
      .filter((t) => {
        const k = t.kind;
        return k === 'purchase';
      })
      .filter((t) => t.status !== 'complete' && t.status !== 'decided')
      .filter((t) => (bottleneckCount.get(t.id) ?? 0) > 0)
      .map((t) => ({
        id: t.id,
        score: bottleneckScores.get(t.id) ?? 0,
        depth: fullDepth.get(t.id) ?? 0,
      }))
      .sort((a, b) => {
        if (b.score !== a.score) return b.score - a.score;
        return a.depth - b.depth;
      });

    // Competition ranking: same score → same rank, next distinct score skips.
    let lastScore = Infinity;
    let lastRank = 0;
    for (let i = 0; i < purchases.length; i++) {
      const p = purchases[i];
      if (p.score !== lastScore) {
        lastRank = i + 1;
        lastScore = p.score;
      }
      purchaseRankMap.set(p.id, lastRank);
    }
  })();

  function purchaseRank(id: TaskId): number {
    return purchaseRankMap.get(id) ?? 0;
  }

  /* ── Top blockers ─────────────────────────────────────
     "Top N" tasks that are CURRENTLY ACTIONABLE (all hard
     incoming deps complete/decided) AND gate the most/soonest
     downstream work. These are the "what should I do next"
     highlights — surfaced in the UI with a vivid border.

     Selection:
       1. status not complete/decided
       2. all hard upstream deps are complete/decided
       3. bottleneckCount > 0  (must actually block something)
       4. not marked `deferrable` (those can be figured out
          during the build — they don't belong in "do next")
       5. sort by bottleneckScores desc, take top N

     Tiebreak: prefer decision > task > purchase (decisions
     unblock thinking before they unblock fab).
     ──────────────────────────────────────────────────── */

  const TOP_BLOCKER_N = 5;

  const incomingByTask = new Map<TaskId, RoadmapEdge[]>();
  for (const t of roadmap.tasks) incomingByTask.set(t.id, []);
  for (const e of roadmap.edges) {
    if (incomingByTask.has(e.to)) incomingByTask.get(e.to)!.push(e);
  }

  function isActionable(t: RoadmapTask): boolean {
    if (t.status === 'complete' || t.status === 'decided') return false;
    for (const e of incomingByTask.get(t.id) ?? []) {
      if (e.kind !== 'hard') continue;
      const up = taskMap.get(e.from);
      if (!up) continue;
      if (up.status !== 'complete' && up.status !== 'decided') return false;
    }
    return true;
  }

  function kindRank(t: RoadmapTask): number {
    const k = t.kind;
    if (k === 'decision') return 0;
    if (k === 'purchase') return 2;
    return 1;
  }

  const topBlockerList: RoadmapTask[] = roadmap.tasks
    .filter(isActionable)
    .filter((t) => (bottleneckCount.get(t.id) ?? 0) > 0)
    .filter((t) => !t.deferrable)
    .sort((a, b) => {
      const ds = (bottleneckScores.get(b.id) ?? 0) - (bottleneckScores.get(a.id) ?? 0);
      if (ds !== 0) return ds;
      return kindRank(a) - kindRank(b);
    })
    .slice(0, TOP_BLOCKER_N);

  /** Ordered list of top-N actionable blockers (rank 1 = most blocking). */
  const topBlockerIds: TaskId[] = topBlockerList.map((t) => t.id);

  const topBlockerRankMap = new Map<TaskId, number>(
    topBlockerList.map((t, i) => [t.id, i + 1]),
  );

  function topBlockerRank(id: TaskId): number {
    return topBlockerRankMap.get(id) ?? 0;
  }

  return { taskMap, bottleneckCount, bottleneckScores, maxPurchaseBottleneck, topBlockerIds, bottleneckTier, purchaseRank, topBlockerRank };
}

const derivedCache = new Map<string, Derived>();
const derivedFor = (rm: Roadmap): Derived => {
  let d = derivedCache.get(rm.car);
  if (!d) derivedCache.set(rm.car, (d = derive(rm)));
  return d;
};

/* ── The active roadmap (live bindings) ───────────── */

const first = roadmapCars[0];
export let roadmapCar: Car = first;
export let roadmap: Roadmap = roadmaps.get(first.id)!;
let d: Derived = derivedFor(roadmap);
export let bottleneckCount: Map<TaskId, number> = d.bottleneckCount;
export let bottleneckScores: Map<TaskId, number> = d.bottleneckScores;
export let maxPurchaseBottleneck: number = d.maxPurchaseBottleneck;
export let topBlockerIds: TaskId[] = d.topBlockerIds;

/** Point the roadmap views at a car's roadmap. Returns false when it has none. */
export function setActiveRoadmap(car: string): boolean {
  const rm = roadmaps.get(car);
  if (!rm) return false;
  if (rm === roadmap) return true;
  roadmap = rm;
  roadmapCar = cars.find((c) => c.id === car)!;
  d = derivedFor(rm);
  bottleneckCount = d.bottleneckCount;
  bottleneckScores = d.bottleneckScores;
  maxPurchaseBottleneck = d.maxPurchaseBottleneck;
  topBlockerIds = d.topBlockerIds;
  return true;
}

export const getTask = (id: TaskId): RoadmapTask | undefined => d.taskMap.get(id);
export const incomingEdges = (id: TaskId): RoadmapEdge[] => roadmap.edges.filter((e) => e.to === id);
export const outgoingEdges = (id: TaskId): RoadmapEdge[] => roadmap.edges.filter((e) => e.from === id);
export const bottleneckTier = (id: TaskId): 0 | 1 | 2 | 3 => d.bottleneckTier(id);
export const purchaseRank = (id: TaskId): number => d.purchaseRank(id);
export const topBlockerRank = (id: TaskId): number => d.topBlockerRank(id);
