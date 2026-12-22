/* ============================================================
   Garage: page chunks and fetching them early
   ------------------------------------------------------------
   Each page is its own chunk, and each post's text is another.
   prefetchPath() starts both as soon as someone is about to
   follow a link, so the page is there by the time they click.
   ============================================================ */

import { getCar, loadPostBody } from './cars';

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const RELOAD_KEY = 'garage:chunk-reload';

/**
 * Runs a dynamic import, trying again when the connection drops. A chunk
 * that keeps failing while online has usually been replaced by a newer
 * deploy, so the page is reloaded once to pick up the new file names.
 */
export async function retryImport<T>(load: () => Promise<T>): Promise<T> {
  for (const ms of [400, 1500]) {
    try {
      return await load();
    } catch {
      await wait(ms);
    }
  }
  try {
    return await load();
  } catch (error) {
    if (navigator.onLine && Date.now() - reloadedAt() > 60_000) {
      try {
        sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
        window.location.reload();
        await new Promise(() => undefined); // the page is going away
      } catch {
        /* storage blocked: don't risk a reload loop */
      }
    }
    throw error;
  }
}

function reloadedAt(): number {
  try {
    return Number(sessionStorage.getItem(RELOAD_KEY)) || 0;
  } catch {
    return Date.now();
  }
}

export const loadSelector = () => import('./GarageSelector').then((m) => ({ default: m.GarageSelector }));
export const loadLog = () => import('./GarageBlog').then((m) => ({ default: m.GarageBlog }));
export const loadRoadmap = () => import('./RoadmapViews').then((m) => ({ default: m.CarRoadmap }));

/** Fetch what `pathname` needs. Failures are ignored: the real navigation tries again. */
export function prefetchPath(pathname: string): void {
  const [base, carId, slug] = pathname.split('/').filter(Boolean);
  if (base !== 'garage') return;
  const ignore = () => undefined;
  if (!carId) loadSelector().catch(ignore);
  else if (!getCar(carId)) return;
  else if (slug === 'roadmap') loadRoadmap().catch(ignore);
  else {
    loadLog().catch(ignore);
    if (slug) loadPostBody(carId, slug)?.catch(ignore);
  }
}

/** Prefetch in-app links on hover, touch or keyboard focus. */
export function prefetchOnIntent(): void {
  const onIntent = (e: Event) => {
    const a = (e.target as Element | null)?.closest?.('a');
    if (a && a.origin === window.location.origin) prefetchPath(a.pathname);
  };
  for (const type of ['pointerover', 'touchstart', 'focusin']) document.addEventListener(type, onIntent, { passive: true });
}
