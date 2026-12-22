/* ============================================================
   A post's Markdown → the HTML the site ships.
   ------------------------------------------------------------
   Runs at build time only (garagePosts() in vite.plugins.ts),
   so readers never download marked or KaTeX's script.
   ============================================================ */

import { parseFrontmatter } from './frontmatter';
import { substitutePostBody } from './a40Constants';
import { decodeEntities, renderMarkdown } from './markdown';

const postPath = (car: string, slug: string) => `/garage/${car}/${slug}`;

/** First paragraph of rendered HTML as plain text, cut to about `max` characters. */
function excerpt(html: string, max = 160): string {
  const text = decodeEntities((html.match(/<p>([\s\S]*?)<\/p>/)?.[1] ?? '').replace(/<[^>]+>/g, ''))
    .replace(/\s+/g, ' ')
    .trim();
  if (text.length <= max) return text;
  return text.slice(0, text.lastIndexOf(' ', max - 1)).replace(/[,;:.\s]+$/, '') + '…';
}

/** Render raw Markdown (with frontmatter) for `car`. `imgAttrs` adds to each image, given its src. */
export function renderPost(raw: string, car: string, slug: string, imgAttrs: (tag: string) => string = (tag) => tag): { html: string; excerpt: string } {
  const { body: md } = parseFrontmatter(raw);
  // A40 posts write numbers as {{constant}} (content/a40/constants.yaml); unknown names throw.
  const body = substitutePostBody(car, slug, md);
  const html = renderMarkdown(body)
    // Lazy-load post images so long posts don't download every plot up front.
    .replace(/<img [^>]*>/g, (tag) => imgAttrs(tag).replace('<img ', '<img loading="lazy" decoding="async" '))
    // Post-to-post links are written relative (./slug). Make them absolute so
    // they resolve the same from /garage/<car> and /garage/<car>/<slug>.
    .replace(/href="\.\/([^"]*)"/g, (_, rest: string) => `href="${postPath(car, rest)}"`);
  return { html, excerpt: excerpt(html) };
}
