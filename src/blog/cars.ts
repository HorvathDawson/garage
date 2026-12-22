/* ============================================================
   Garage — cars and post loaders
   ------------------------------------------------------------
   Every folder under content/ with a car.json is a car; its
   *.md files are that car's posts. Adding a car = adding a
   folder, no code change.

   Post bodies are lazy imports (one chunk per post), so only
   the post being read is downloaded. Metadata for lists comes
   from postIndex.ts. Importing this module needs no Vite plugin,
   so the roadmap check script (configFile: false) can load it.
   ============================================================ */

import { carAndSlug, type Status } from './frontmatter';

export type CarKind = 'build' | 'garage';

export interface Epic {
  id: string;
  title: string;
  status: Status;
  order: number;
}

interface CarFile {
  name: string;
  /** Title of the car's log, shown in the sidebar and page title. */
  logTitle: string;
  year: string;
  make: string;
  model: string;
  /** One line, shown on the selector and used as the log's meta description. */
  description: string;
  kind: CarKind;
  status: Status;
  /** CSS colour for the car's tile and pages. */
  accent: string;
  /** Selector order (lower first). */
  order?: number;
  art: { outline: string; colored: string; width: number; height: number };
  /** Build cars: top-level threads of the build, in order (groups posts). */
  epics?: Epic[];
  /** Short code for drawing numbers (`A40-FAB-02`). Defaults to the folder name in capitals. */
  code?: string;
  /** Car home "Key numbers": each cell joins the named constants (content/<car>/constants.yaml) with " / ". */
  keyNumbers?: KeyNumber[];
  /** Slug of the post that lists every constant (linked from Key numbers). */
  constantsPost?: string;
  /** Text of the car's 88x31 footer badge, e.g. "SR20 powered" (first word bold). */
  badge?: string;
  /** Car home: a first-person paragraph under the name. Falls back to `description`. */
  intro?: string;
  /** Car home: short `[label, value]` facts under the intro. */
  facts?: [string, string][];
  /** Extra links in the top bar, e.g. Hardpoint. */
  links?: { label: string; href: string }[];
  /** The car has a 3D page (content/<car>/car3d.json). */
  threeD?: boolean;
  /** Reading order, grouped: each section lists post slugs. Posts not listed go in a last "Other" section. Without it, posts are grouped like the sheet index. */
  sections?: { title: string; posts: string[] }[];
}

export interface KeyNumber {
  label: string;
  constants: string[];
}

export interface Car extends CarFile {
  /** Folder name, used in URLs: /garage/<id>. */
  id: string;
  code: string;
  epics: Epic[];
  /** True when content/<id>/roadmap.yaml exists. */
  roadmap: boolean;
}

const carFiles = import.meta.glob<CarFile>('/content/*/car.json', { eager: true, import: 'default' });
// Only the file names: the roadmaps themselves load with the roadmap page.
const roadmapFiles = new Set(Object.keys(import.meta.glob('/content/*/roadmap.yaml')).map((p) => p.split('/')[2]));

export const cars: Car[] = Object.entries(carFiles)
  .map(([path, c]) => ({
    ...c,
    id: path.split('/').slice(-2)[0],
    code: c.code ?? path.split('/').slice(-2)[0].toUpperCase(),
    epics: [...(c.epics ?? [])].sort((a, b) => a.order - b.order),
    roadmap: roadmapFiles.has(path.split('/').slice(-2)[0]),
  }))
  .sort((a, b) => (a.order ?? 99) - (b.order ?? 99) || a.name.localeCompare(b.name));

const carById = new Map(cars.map((c) => [c.id, c]));

export const getCar = (id: string | undefined): Car | undefined => (id ? carById.get(id) : undefined);

/* ── Paths ─────────────────────────────────────────── */

export const GARAGE_PATH = '/garage';
export const carPath = (car: string) => `${GARAGE_PATH}/${car}`;
export const postPath = (car: string, slug: string) => `${GARAGE_PATH}/${car}/${slug}`;
export const roadmapPath = (car: string) => `${GARAGE_PATH}/${car}/roadmap`;
export const car3dPath = (car: string) => `${GARAGE_PATH}/${car}/3d`;

/* ── Lazy post bodies ──────────────────────────────── */

/** A post's text, rendered from Markdown when the site is built. */
export interface PostBody {
  html: string;
  /** Plain-text opening of the post, for meta descriptions. */
  excerpt: string;
}

// `?post` is served by the garagePosts() plugin in vite.plugins.ts.
const postModules = import.meta.glob<PostBody>('/content/*/*.md', { query: '?post', import: 'default' });

const loaders = new Map<string, () => Promise<PostBody>>();
const slugsByCar = new Map<string, string[]>();
for (const [path, load] of Object.entries(postModules)) {
  const { car, slug } = carAndSlug(path);
  loaders.set(`${car}/${slug}`, load);
  slugsByCar.set(car, [...(slugsByCar.get(car) ?? []), slug]);
}

/** Slugs of a car's posts (from filenames only; no post is loaded). */
export const postSlugs = (car: string): string[] => slugsByCar.get(car) ?? [];

/** The body of one post, or undefined if the car has no such post. */
export function loadPostBody(car: string, slug: string): Promise<PostBody> | undefined {
  return loaders.get(`${car}/${slug}`)?.();
}
