/* ============================================================
   Garage: page chunks and fetching them early
   ------------------------------------------------------------
   Each page is its own chunk, and each post's text is another.
   prefetchPath() starts both as soon as someone is about to
   follow a link, so the page is there by the time they click.
   ============================================================ */

import { lazy, type ComponentType } from 'react';
import { getCar } from './cars';
import { loadPost } from './blogData';
import { retryImport } from './retryImport';

interface Page { default: ComponentType }

/**
 * A page component in its own chunk. Like React.lazy, except that a chunk
 * already downloaded renders at once: lazy() alone always shows the loading
 * state first, and React then keeps that up for at least 300 ms.
 */
function page(load: () => Promise<Page>) {
  let ready: Page | undefined;
  const fetchPage = () => load().then((m) => (ready = m));
  const Component = lazy(() => {
    const m = ready;
    return m ? ({ then: (done: (m: Page) => void) => done(m) } as Promise<Page>) : retryImport(fetchPage);
  });
  return { Component, load: fetchPage };
}

export const selectorPage = page(() => import('./GarageSelector').then((m) => ({ default: m.GarageSelector })));
export const logPage = page(() => import('./GarageBlog').then((m) => ({ default: m.GarageBlog })));
export const roadmapPage = page(() => import('./RoadmapViews').then((m) => ({ default: m.CarRoadmap })));
export const car3dPage = page(() => import('./Car3dPage').then((m) => ({ default: m.Car3dPage })));
export const modelsPage = page(() => import('./ModelsPage').then((m) => ({ default: m.ModelsPage })));
export const modelPage = page(() => import('./ModelsPage').then((m) => ({ default: m.ModelPage })));

/** Fetch what `pathname` needs. Failures are ignored: the real navigation tries again. */
export async function prefetchPath(pathname: string): Promise<void> {
  const [base, carId, slug] = pathname.split('/').filter(Boolean);
  if (base !== 'garage') return;
  if (carId === 'models') {
    await Promise.allSettled([slug ? modelPage.load() : modelsPage.load()]);
    return;
  }
  if (carId && !getCar(carId)) return;
  const parts: Promise<unknown>[] = !carId ? [selectorPage.load()]
    : slug === 'roadmap' ? [roadmapPage.load()]
      : slug === '3d' ? [car3dPage.load()]
      : slug ? [logPage.load(), loadPost(carId, slug)]
        : [logPage.load()];
  await Promise.allSettled(parts);
}

/** Prefetch in-app links on hover, touch or keyboard focus. */
export function prefetchOnIntent(): void {
  const onIntent = (e: Event) => {
    const a = (e.target as Element | null)?.closest?.('a');
    if (a && a.origin === window.location.origin) void prefetchPath(a.pathname);
  };
  for (const type of ['pointerover', 'touchstart', 'focusin']) document.addEventListener(type, onIntent, { passive: true });
}
