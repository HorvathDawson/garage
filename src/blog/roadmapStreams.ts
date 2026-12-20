/* ============================================================
   Work streams and job types for the roadmap page.
   ------------------------------------------------------------
   A stream is a run of work that can go ahead on its own
   (suspension, frame and body, ...). Jobs are sorted into one by
   their id. The type says what kind of effort a job needs:
   buy (money), decide (a choice), design (CAD / sums), build
   (hands on the car).
   ============================================================ */

import { roadmap as defaultRoadmap, type Roadmap, type RoadmapTask, type TaskId } from './roadmapData';
import { indexOf, isDone, kindOf } from './roadmapPlan';

export type JobType = 'buy' | 'decide' | 'design' | 'build';

const DESIGN_EPICS = new Set(['project', 'research', 'narrowing', 'design']);

export function jobType(t: RoadmapTask): JobType {
  const k = kindOf(t);
  if (k === 'purchase') return 'buy';
  if (k === 'decision') return 'decide';
  return DESIGN_EPICS.has(t.epic) ? 'design' : 'build';
}

export interface Stream {
  id: string;
  name: string;
  match: RegExp;
}

/** First match wins, so the order matters. */
export const STREAMS: Stream[] = [
  { id: 'susp', name: 'Suspension and steering', match: /susp|shock|arb|track|tire|tyre|narrowing|sa-v2|scan-donor|miata|steer|rack|epas|quick-release|wheel|alignment|bump|control-arm|hubs|measure-donor|scan-front|scan-rear/ },
  { id: 'frame', name: 'Frame and body', match: /frame|jig|metal|mandrel|body|firewall|floor|wheelwell|tubbing|media|rust|seam|cavity|paint|cage|glass|bodywork|design-overview|design-finalization/ },
  { id: 'drive', name: 'Engine and driveline', match: /engine|trans|clutch|driveshaft|driveline|rx8|half-shaft|pinion|final-drive|motor|shifter|irs|rear-suspension/ },
  { id: 'air', name: 'Cooling, intake and fuel', match: /cooling|radiator|intercooler|intake|exhaust|turbo|fan|coolant|oil-cooler|catch-can|fuel|hvac|ac-scope|heat/ },
  { id: 'brake', name: 'Brakes and pedals', match: /brake|caliper|prop-valve|ebrake|pedal|dbw/ },
  { id: 'elec', name: 'Electrics and dash', match: /dash|wiring|harness|ecu|charging|battery|kill|can-hat|gateway|lighting|horn|wipers/ },
  { id: 'cabin', name: 'Interior and road legal', match: /.*/ },
];

export const streamOf = (t: RoadmapTask): Stream => STREAMS.find((s) => s.match.test(t.id))!;

const NAMES = new Set(
  'Miata Prius Austin Haltech Bilstein Nissan Mazda Ford Toyota Godot Pi Onshape Hardpoint Ackermann Devon Wilwood Garrett Civic Mishimoto Vibrant Flyin'.split(' '),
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

  const streams = STREAMS.map((stream) => {
    const all = rm.tasks.filter((t) => streamOf(t) === stream);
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
