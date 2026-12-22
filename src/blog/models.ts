/* ============================================================
   Models to download (/garage/models)
   ------------------------------------------------------------
   content/models/models.json lists them in groups. Each model has
   three files in public/assets/garage/models/: <id>.step, <id>.stl
   (also what the viewer shows) and <id>.webp (card picture).
   File sizes come from vite.plugins.ts at build time.
   ============================================================ */

import data from '../../content/models/models.json';
import sizes from 'virtual:garage-model-sizes';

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
}

export interface ModelGroup {
  title: string;
  note?: string;
  models: Model[];
}

export const modelGroups = (data as unknown as { groups: ModelGroup[] }).groups;

export const getModel = (id: string | undefined): Model | undefined =>
  modelGroups.flatMap((g) => g.models).find((m) => m.id === id);

export type ModelFile = 'step' | 'stl' | 'webp';
export const modelFile = (id: string, ext: ModelFile) => `${import.meta.env.BASE_URL}assets/garage/models/${id}.${ext}`;

/** "3.1 MB" or "700 KB". */
export function modelSize(id: string, ext: ModelFile): string {
  const bytes = sizes[`${id}.${ext}`] ?? 0;
  return bytes >= 1e6 ? `${(bytes / 1e6).toFixed(1)} MB` : `${Math.round(bytes / 1e3)} KB`;
}
