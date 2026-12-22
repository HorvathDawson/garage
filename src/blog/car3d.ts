/* ============================================================
   A car taken apart in 3D (/garage/<car>/3d)
   ------------------------------------------------------------
   content/a40/car3d.json lists the car's systems and their parts.
   The meshes are public/assets/garage/a40-3d/<file>.bin, packed by
   scripts/car3d/pack.mjs. vite.plugins.ts (car3d) checks the list,
   fills in its {{constants}} and adds the files' addresses.
   ============================================================ */

import data from '../../content/a40/car3d.json';

/** How far the page's sliders go: wheel travel in mm (droop, bump) and the left wheel's steering in degrees. */
export const TRAVEL = [-60, 70] as const;
export const LOCK = 30; // about where the rack's 56 mm runs out

export type Vec3 = [number, number, number];

/** What a part is made of (colours in carStage.ts). */
export type Look = 'paint' | 'steel' | 'arm' | 'cast' | 'alloy' | 'brake' | 'shock' | 'spring' | 'dark' | 'wheel' | 'tyre' | 'hot' | 'cream' | 'chrome' | 'glass' | 'leather' | 'figure';

export interface Part {
  /** `<file>/<part>`. */
  id: string;
  name: string;
  look?: Look;
  /** Still being designed: drawn see-through, like a drawing. */
  draft?: boolean;
  /** Drawn on the left, mirrored for the right. */
  pair?: boolean;
  /** How far it moves when the car is taken apart (mm; for a pair, on the left). */
  apart?: Vec3;
  /** What moves it when the wheels travel or steer: `<axle>.<link>` in the motion file, `rack` or `tie`. */
  moves?: string;
  /** Only shown when its own system is picked. */
  only?: boolean;
  /** A size or so, after its name. */
  info?: string;
}

export interface System {
  id: string;
  name: string;
  text: string;
  /** What isn't settled yet. */
  note?: string;
  posts: string[];
  /** The build fills in the names. */
  models: { id: string; name: string }[];
  parts: Part[];
  /** Other parts shown dimly around it. */
  with?: string[];
  /** How far the whole system moves when the car is taken apart. */
  apart: Vec3;
  /** Direction it is looked at from. */
  from: Vec3;
  motion?: 'travel' | 'steer';
}

export interface Car3d {
  about: string;
  caveat: string;
  systems: System[];
  /** Address of each .bin, added at build time. */
  files: Record<string, string>;
  /** Address of the picture shown until the model is drawn, added at build time. */
  poster: string;
}

export const car3d = data as unknown as Car3d;
export const getSystem = (id: string | null): System | undefined => car3d.systems.find((s) => s.id === id);
