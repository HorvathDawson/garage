/* ============================================================
   Post page DOM helpers: heading anchors + TOC entries, scroll
   hints, and scroll memory for Back. The HTML from markdown.ts
   is decorated here (numbering needs the whole post).
   ============================================================ */

import type React from 'react';
import { useEffect, useRef } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';
import { retry } from './retryImport';

/** Posts with at least this many h2/h3 headings get a table of contents. */
export const TOC_MIN = 4;

/** A TOC line. `no` is the two-digit section number (h2 only). */
export interface TocEntry { id: string; level: 2 | 3; text: string; no?: string }

const ENTITIES: Record<string, string> = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'" };
const toText = (html: string) =>
  html
    // KaTeX: keep the TeX source, drop the rendered glyph markup.
    .replace(/<span class="katex">[\s\S]*?<annotation encoding="application\/x-tex">([\s\S]*?)<\/annotation>[\s\S]*?<\/span><\/span><\/span>/g, '$1')
    .replace(/<[^>]+>/g, '')
    .replace(/&(amp|lt|gt|quot|#39);/g, (e) => ENTITIES[e])
    .replace(/\s+/g, ' ')
    .trim();

const escapeAttr = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

/**
 * Decorates rendered post HTML: a `#` copy-link anchor on each h2–h4, a
 * dimension-line divider (`02 / 07`) above each h2, tables wrapped in a
 * sideways scroll box, figures numbered with a zoom button. Returns the
 * h2/h3 headings for the table of contents.
 */
export function decoratePost(html: string, path: string): { html: string; toc: TocEntry[] } {
  const toc: TocEntry[] = [];
  const h2Total = (html.match(/<h2 id=/g) ?? []).length;
  let h2 = 0;
  let fig = 0;
  const out = html
    .replace(/<h([234]) id="([^"]+)">([\s\S]*?)<\/h\1>/g, (_, level: string, id: string, inner: string) => {
      const text = toText(inner);
      const anchor = `<a class="heading-anchor" href="${escapeAttr(path)}#${id}" aria-label="Copy link to “${escapeAttr(text)}”">#</a>`;
      if (level === '2') {
        h2++;
        const no = String(h2).padStart(2, '0');
        toc.push({ id, level: 2, text, no });
        const dim = `<div class="dimline" aria-hidden="true"><span>${no} <em>/ ${String(h2Total).padStart(2, '0')}</em></span></div>`;
        return `${dim}<h2 id="${id}">${inner}${anchor}</h2>`;
      }
      if (level === '3') toc.push({ id, level: 3, text });
      return `<h${level} id="${id}">${inner}${anchor}</h${level}>`;
    })
    .replace(/<table class="sheet-table">/g, '<div class="scroll-x" role="region" aria-label="Table, scrolls sideways" tabindex="0"><table class="sheet-table">')
    .replace(/<table>/g, '<div class="scroll-x" role="region" aria-label="Table, scrolls sideways" tabindex="0"><table class="sheet-table">')
    .replace(/<\/table>/g, '</table></div>')
    // Markdown task lists: say what the bare checkbox means.
    .replace(/<input (checked="" )?disabled="" type="checkbox">/g, (_, done?: string) => `<input ${done ?? ''}disabled="" type="checkbox" aria-label="${done ? 'Done' : 'To do'}">`)
    // Figures: inline styles from older posts are dropped (the figure component sets the frame).
    .replace(/<figure([^>]*)>([\s\S]*?)<\/figure>/g, (_, attrs: string, inner: string) => {
      fig++;
      const cls = attrs.match(/class="([^"]*)"/)?.[1];
      const body = inner
        .replace(/\sstyle="[^"]*"/g, '')
        .replace(/(<img[^>]*>)/g, `<span class="fig-card">$1<button type="button" class="fig-zoom" data-zoom aria-label="Enlarge figure ${fig}">Zoom</button></span>`)
        // The viewer holds buttons, which role="img" would hide from screen readers.
        .replace(/(<div class="model-view"[^>]*><\/div>)/, (view: string) => `<span class="fig-card fig-card--model">${view.replace('role="img"', 'role="group"')}</span>`)
        .replace(/<figcaption>/, `<figcaption><span class="fig-no">Fig. ${fig}</span> `);
      return `<figure class="fig${cls ? ` fig--${cls}` : ''}">${body}</figure>`;
    });
  return { html: out, toc };
}

/**
 * Marks sideways-scrolling boxes (tables, display maths) that overflow, so
 * CSS can show the scroll hint and they are keyboard-focusable.
 */
export function useOverflowHints(root: React.RefObject<HTMLElement | null>, html: string | undefined) {
  useEffect(() => {
    const el = root.current;
    if (!el || !html) return;
    const boxes = [...el.querySelectorAll<HTMLElement>('.scroll-x, .katex-display')];
    const update = () => {
      for (const b of boxes) {
        const over = b.scrollWidth > b.clientWidth + 1;
        b.toggleAttribute('data-overflow', over);
        if (b.classList.contains('katex-display')) {
          if (over) { b.tabIndex = 0; b.setAttribute('role', 'region'); b.setAttribute('aria-label', 'Equation, scrolls sideways'); }
          else { b.removeAttribute('tabindex'); b.removeAttribute('role'); b.removeAttribute('aria-label'); }
        }
      }
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [root, html]);
}

/* ── Scroll memory (window) ────────────────────────── */

/** Window scroll offset of each history entry, by location.key. */
const positions = new Map<string, number>();

/** The element a `#hash` points at. A malformed hash (`#%E0`) matches nothing. */
function hashTarget(hash: string): HTMLElement | null {
  try {
    return document.getElementById(decodeURIComponent(hash.slice(1)));
  } catch {
    return null;
  }
}

/**
 * Garage pages scroll the window. Remembers the offset per history entry,
 * restores it on Back/Forward, jumps to #hash targets, and starts new pages
 * at the top. After a link to another page, focus moves to <main>, so keyboard
 * and screen reader users start at the new page. `ready` is anything that changes once the content is in the DOM.
 */
export function useScrollMemory(ready: unknown) {
  const location = useLocation();
  const navType = useNavigationType();
  const lastPath = useRef<string | null>(null);

  useEffect(() => {
    const key = location.key;
    const onScroll = () => positions.set(key, window.scrollY);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [location.key]);

  useEffect(() => {
    if (!ready) return;
    const newPage = lastPath.current !== location.pathname;
    lastPath.current = location.pathname;
    if (newPage && navType !== 'POP') document.getElementById('main')?.focus({ preventScroll: true });
    const saved = positions.get(location.key);
    if (navType === 'POP' && saved !== undefined) {
      window.scrollTo(0, saved);
      // Lazy images above the fold can still change height; re-apply once.
      requestAnimationFrame(() => window.scrollTo(0, saved));
      return;
    }
    const target = hashTarget(location.hash);
    if (target) target.scrollIntoView();
    else if (newPage) window.scrollTo(0, 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs per history entry / content, not per render
  }, [ready, location.key]);
}

/** True when the user asked for less motion. */
export const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* Printing straight from the top of a post: load every lazy image first. */
if (typeof window !== 'undefined') {
  window.addEventListener('beforeprint', () => {
    document.querySelectorAll<HTMLImageElement>('img[loading="lazy"]').forEach((img) => { img.loading = 'eager'; });
  });
}

/**
 * Mounts the 3D viewer in each `.model-view` (`data-stl` model, `data-press`
 * animation or `data-variants` parts to choose from) of the post body once
 * it comes near the screen. three.js is fetched only when a post has one.
 */
export function useModelViewers(root: React.RefObject<HTMLElement | null>, html: string | undefined) {
  useEffect(() => {
    const el = root.current;
    if (!el || !html) return;
    const views = [...el.querySelectorAll<HTMLElement>('.model-view[data-stl], .model-view[data-press], .model-view[data-variants]')];
    if (!views.length) return;
    const cleanups: (() => void)[] = [];
    let cancelled = false;
    const io = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const view = entry.target as HTMLElement;
        io.unobserve(view);
        const { stl, press, variants } = view.dataset;
        const mount = press
          ? retry(() => import('./pressViewer')).then(({ mountPress }) => () => mountPress(view, press))
          : variants
            ? retry(() => import('./variantViewer')).then(({ mountVariants }) => () => mountVariants(view, variants))
            : retry(() => import('./modelViewer')).then(({ mountModel }) => () => mountModel(view, stl!));
        mount
          .then((go) => { if (!cancelled) cleanups.push(go()); })
          // The download failed, or the browser has no WebGL.
          .catch(() => {
            const note = document.createElement('p');
            note.className = 'model-status';
            note.textContent = 'The 3D viewer could not be loaded.';
            view.replaceChildren(note);
          });
      }
    }, { rootMargin: '400px 0px' });
    views.forEach((v) => io.observe(v));
    return () => {
      cancelled = true;
      io.disconnect();
      cleanups.forEach((c) => c());
    };
  }, [root, html]);
}

/** Mounts the wheel fitment calculator in each `.flush-calc[data-flush]` of the post body. */
export function useFlushCalcs(root: React.RefObject<HTMLElement | null>, html: string | undefined) {
  useEffect(() => {
    const el = root.current;
    if (!el || !html) return;
    const calcs = [...el.querySelectorAll<HTMLElement>('.flush-calc[data-flush]')];
    if (!calcs.length) return;
    const cleanups: (() => void)[] = [];
    let cancelled = false;
    void retry(() => import('./flushCalc')).then(({ mountFlush }) => {
      if (cancelled) return;
      calcs.forEach((c) => cleanups.push(mountFlush(c, c.dataset.flush!)));
    });
    return () => { cancelled = true; cleanups.forEach((c) => c()); };
  }, [root, html]);
}
