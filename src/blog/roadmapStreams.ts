/* ============================================================
   The list page's view of a roadmap: Next up and the streams.
   Streams and job types come from the roadmap file
   (content/<car>/roadmap.yaml).
   ============================================================ */

import { roadmap as defaultRoadmap, type JobType, type Roadmap, type RoadmapTask, type Stream, type TaskId } from './roadmapData';
import { indexOf, isDone } from './roadmapPlan';

export type { JobType, Stream };

export const jobType = (t: RoadmapTask): JobType => t.type;

const NAMES = new Set(
  'Miata Mustang Prius Austin Haltech Bilstein Nissan Mazda Ford Toyota Godot Pi Onshape Hardpoint Ackermann Devon Wilwood Garrett Civic Mishimoto Vibrant Flyin'.split(' '),
);

/** "Buy: Miata NA Rear Suspension" -> "Miata NA rear suspension". */
export function plainTitle(title: string): string {
  const s = title.replace(/^(Decide|Buy):\s*/, '');
  return s
    .split(' ')
    .map((w, i) => {
      const core = w.replace(/[^A-Za-z0-9-]/g, '');
      const keep = i === 0 || NAMES.has(core) || /\d/.test(core) || (core.length > 1 && core.slice(1).toLowerCase() !== core.slice(1));
      return keep ? w : w.toLowerCase();
    })
    .join(' ');
}

export interface Plan {
  done: number;
  total: number;
  /** Jobs that can be worked on now: in progress, or nothing they need is left. */
  now: Set<TaskId>;
  /** For each job, how many waiting jobs it holds up. */
  holds: Map<TaskId, number>;
  /** For a waiting job, the jobs you can work on now that it waits on. */
  waitsOn: (id: TaskId) => RoadmapTask[];
  nextUp: RoadmapTask[];
  streams: {
    stream: Stream;
    done: number;
    total: number;
    now: RoadmapTask[];
    later: RoadmapTask[];
    /** Other streams this one is waiting on, most first. */
    waitsOnStreams: Stream[];
  }[];
}

export function makePlan(rm: Roadmap = defaultRoadmap): Plan {
  const idx = indexOf(rm);
  const todo = rm.tasks.filter((t) => !isDone(t));
  const preds = (id: TaskId) =>
    (idx.inc.get(id) ?? []).filter((e) => e.kind === 'hard').map((e) => idx.task.get(e.from)!).filter((t) => !isDone(t));

  const now = new Set(todo.filter((t) => t.status === 'in-progress' || preds(t.id).length === 0).map((t) => t.id));

  const rootCache = new Map<TaskId, Set<TaskId>>();
  const roots = (id: TaskId, seen = new Set<TaskId>()): Set<TaskId> => {
    const hit = rootCache.get(id);
    if (hit) return hit;
    const out = new Set<TaskId>();
    if (seen.has(id)) return out;
    seen.add(id);
    for (const p of preds(id)) {
      if (now.has(p.id)) out.add(p.id);
      else for (const r of roots(p.id, seen)) out.add(r);
    }
    rootCache.set(id, out);
    return out;
  };

  const holds = new Map<TaskId, number>();
  for (const t of todo) {
    if (now.has(t.id)) continue;
    for (const r of roots(t.id)) holds.set(r, (holds.get(r) ?? 0) + 1);
  }
  const byHolds = (a: RoadmapTask, b: RoadmapTask) =>
    (holds.get(b.id) ?? 0) - (holds.get(a.id) ?? 0) ||
    Number(b.status === 'in-progress') - Number(a.status === 'in-progress') ||
    a.title.localeCompare(b.title);

  const waitsOn = (id: TaskId) => [...roots(id)].map((r) => idx.task.get(r)!).sort(byHolds);

  const nextUp = todo.filter((t) => now.has(t.id)).sort(byHolds).slice(0, 3);

  const streamById = new Map(rm.streams.map((s) => [s.id, s]));
  const streamOf = (t: RoadmapTask): Stream => streamById.get(t.stream)!;
  const streams = rm.streams.map((stream) => {
    const all = rm.tasks.filter((t) => t.stream === stream.id);
    const left = all.filter((t) => !isDone(t));
    const other = new Map<Stream, number>();
    for (const t of left) {
      if (now.has(t.id)) continue;
      for (const r of roots(t.id)) {
        const s = streamOf(idx.task.get(r)!);
        if (s !== stream) other.set(s, (other.get(s) ?? 0) + 1);
      }
    }
    return {
      stream,
      done: all.length - left.length,
      total: all.length,
      now: left.filter((t) => now.has(t.id)).sort(byHolds),
      later: left.filter((t) => !now.has(t.id)).sort(byHolds),
      waitsOnStreams: [...other.entries()].sort((a, b) => b[1] - a[1]).map(([s]) => s),
    };
  }).filter((s) => s.total > 0);

  return { done: rm.tasks.length - todo.length, total: rm.tasks.length, now, holds, waitsOn, nextUp, streams };
}
