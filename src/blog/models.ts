/* ============================================================
   Models to download (/garage/models)
   ------------------------------------------------------------
   content/models/models.json lists them in groups. The files are in
   public/assets/garage/models/: <id>.step, <id>.stl (also what the
   viewer shows) and <id>.webp (card picture). A `mesh` has no STEP;
   an `inCar` model also has <id>-in-a40.step.
   File sizes and picture addresses come from vite.plugins.ts at build time.
   ============================================================ */

import data from '../../content/models/models.json';
import { pictures, sizes } from 'virtual:garage-model-files';

export interface Model {
  id: string;
  name: string;
  /** Name on the card, where the group already says which car it is from. */
  short: string;
  about: string;
  /** Where the model's origin is and which way its axes point. */
  origin: string;
  /** Key dimensions, `[what, value]`. */
  dims: [string, string][];
  /** Anything that is a guess, or left out. */
  caveat?: string;
  /** STL only: cleaned up from a scan, so there are no solids for a STEP. */
  mesh?: boolean;
  /** Also has a STEP placed in the A40's origin. */
  inCar?: boolean;
}

export interface ModelGroup {
  title: string;
  note?: string;
  models: Model[];
}

export const modelGroups = (data as unknown as { groups: ModelGroup[] }).groups;

export const getModel = (id: string | undefined): Model | undefined =>
  modelGroups.flatMap((g) => g.models).find((m) => m.id === id);

const modelUrl = (file: string) => `${import.meta.env.BASE_URL}assets/garage/models/${file}`;
export const modelStl = (m: Model) => modelUrl(`${m.id}.stl`);
export const modelPicture = (m: Model) => pictures[m.id];

export interface Download {
  label: string;
  what: string;
  href: string;
  /** "3.1 MB" or "700 KB". */
  size: string;
}

function download(label: string, what: string, file: string): Download {
  const bytes = sizes[file] ?? 0;
  const size = bytes >= 1e6 ? `${(bytes / 1e6).toFixed(1)} MB` : `${Math.round(bytes / 1e3)} KB`;
  return { label, what, href: modelUrl(file), size };
}

/** A model's downloads, the best one for CAD first. */
export const modelDownloads = ({ id, mesh, inCar }: Model): Download[] => [
  ...(mesh ? [] : [download('STEP', 'for CAD', `${id}.step`)]),
  ...(inCar ? [download('STEP in A40', "for CAD, in my A40's origin", `${id}-in-a40.step`)] : []),
  download('STL', mesh ? 'the mesh' : 'for printing', `${id}.stl`),
];
