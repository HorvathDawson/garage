// Build-time plugins: <head> metadata, garage post index, search index, sitemap.
import fs from 'node:fs'
import path from 'node:path'
import type { Plugin } from 'vite'
import { Marked, type Token } from 'marked'
import markedKatex from 'marked-katex-extension'
import { GARAGE_DESCRIPTION, GARAGE_TITLE, SITE_NAME, absoluteUrl } from './src/data/site'
import { carAndSlug, parseFrontmatter, toPostMeta } from './src/blog/frontmatter'
import { substitutePostBody } from './src/blog/a40Constants'
import { headingSlugger } from './src/blog/markdown'

const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/** The portfolio site's share image (served by the portfolio at /assets/og/). */
const OG_IMAGE = { path: '/assets/og/home.jpg', width: 1200, height: 630, alt: 'Illustrated mountain landscape with climbers, a mountain biker and forest' }

/**
 * The garage's <head> metadata. Link-preview bots don't run JS, so this static
 * copy is what they see on every garage route; usePageMeta updates it per
 * route for browsers and search engines that render JS.
 */
export function garageMetaTags(): Plugin {
  const meta = (attr: 'name' | 'property', key: string, content: string | number) =>
    `<meta ${attr}="${key}" content="${escapeHtml(String(content))}" />`
  const url = absoluteUrl('/garage')
  const tags = [
    `<title>${escapeHtml(GARAGE_TITLE)}</title>`,
    meta('name', 'description', GARAGE_DESCRIPTION),
    `<link rel="canonical" href="${url}" />`,
    meta('property', 'og:type', 'website'),
    meta('property', 'og:site_name', SITE_NAME),
    meta('property', 'og:url', url),
    meta('property', 'og:title', GARAGE_TITLE),
    meta('property', 'og:description', GARAGE_DESCRIPTION),
    meta('property', 'og:image', absoluteUrl(OG_IMAGE.path)),
    meta('property', 'og:image:width', OG_IMAGE.width),
    meta('property', 'og:image:height', OG_IMAGE.height),
    meta('property', 'og:image:alt', OG_IMAGE.alt),
    meta('name', 'twitter:card', 'summary_large_image'),
    meta('name', 'twitter:title', GARAGE_TITLE),
    meta('name', 'twitter:description', GARAGE_DESCRIPTION),
    meta('name', 'twitter:image', absoluteUrl(OG_IMAGE.path)),
  ]
  return {
    name: 'garage-meta-tags',
    transformIndexHtml: (html) => html.replace('<!-- garage-meta-tags -->', tags.join('\n    ')),
  }
}

/**
 * `/content/<car>/<post>.md?meta` → the post's frontmatter as a JS object
 * (src/blog/postIndex.ts), so lists and the car selector never bundle post text.
 */
export function garageMeta(): Plugin {
  return {
    name: 'garage-meta',
    enforce: 'pre',
    load(id) {
      const [file, query] = id.split('?')
      if (query !== 'meta' || !file.endsWith('.md')) return
      this.addWatchFile(file)
      const { car, slug } = carAndSlug(file)
      const { meta } = parseFrontmatter(fs.readFileSync(file, 'utf8'))
      return `export default ${JSON.stringify(toPostMeta(meta, car, slug))}`
    },
  }
}

/* ── Search index ─────────────────────────────────── */

const SEARCH_ID = 'virtual:garage-search'
const ENTITIES: Record<string, string> = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'" }
const decodeEntities = (s: string) => s.replace(/&(amp|lt|gt|quot|#39);/g, (e) => ENTITIES[e])
// Callout markers (`> [!decision]`) are syntax, not text.
const plainText = (html: string) => decodeEntities(html.replace(/<[^>]+>/g, ' ')).replace(/\[![a-z]+\]/gi, '').replace(/\s+/g, ' ').trim()

export interface SearchSection { id: string; heading: string; text: string }
export interface SearchDoc { car: string; slug: string; title: string; sections: SearchSection[] }

/** One post → its sections (intro + one per heading), as plain text. */
function searchDoc(file: string, raw: string): SearchDoc {
  const { car, slug } = carAndSlug(file)
  const { meta, body: md } = parseFrontmatter(raw)
  const body = substitutePostBody(car, slug, md) // A40 {{constants}}, same as the rendered post
  // Headings use the same KaTeX rendering as the post, so their ids match;
  // section text keeps $maths$ as written (readable and searchable).
  const withMath = new Marked().use(markedKatex({ throwOnError: false, nonStandard: true }))
  const plain = new Marked()
  const slugger = headingSlugger()
  const sections: SearchSection[] = []
  let current: SearchSection = { id: '', heading: '', text: '' }
  let pending: Token[] = []
  const flush = () => {
    current.text = plainText(plain.parser(pending))
    if (current.heading || current.text) sections.push(current)
    pending = []
  }
  for (const token of plain.lexer(body)) {
    if (token.type === 'heading') {
      flush()
      const inner = withMath.parseInline(token.text, { async: false }) as string
      current = { id: slugger(inner), heading: plainText(plain.parseInline(token.text, { async: false }) as string), text: '' }
    } else {
      pending.push(token)
    }
  }
  flush()
  return { car, slug, title: toPostMeta(meta, car, slug).title, sections }
}

/**
 * `virtual:garage-search` → every post's title, headings and plain text, for
 * the sidebar search. Imported lazily (on first search), so it is its own
 * chunk and never part of the initial bundle.
 */
export function garageSearch(contentDir: string): Plugin {
  const resolved = '\0' + SEARCH_ID
  return {
    name: 'garage-search',
    resolveId: (id) => (id === SEARCH_ID ? resolved : undefined),
    load(id) {
      if (id !== resolved) return
      const docs: SearchDoc[] = []
      for (const car of fs.readdirSync(contentDir).sort()) {
        const dir = path.join(contentDir, car)
        if (!fs.existsSync(path.join(dir, 'car.json'))) continue
        for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.md')).sort()) {
          const full = path.resolve(dir, file)
          this.addWatchFile(full)
          docs.push(searchDoc(`/content/${car}/${file}`, fs.readFileSync(full, 'utf8')))
        }
      }
      return `export default ${JSON.stringify(docs)}`
    },
    handleHotUpdate({ file, server }) {
      if (!file.endsWith('.md')) return
      const mod = server.moduleGraph.getModuleById(resolved)
      if (mod) server.moduleGraph.invalidateModule(mod)
    },
  }
}

const MODEL_SIZES_ID = 'virtual:garage-model-sizes'

/** The models in content/models/models.json, in page order. */
const listedModels = (contentDir: string) =>
  (JSON.parse(fs.readFileSync(path.join(contentDir, 'models', 'models.json'), 'utf8')) as { groups: { models: { id: string; mesh?: boolean; inCar?: boolean }[] }[] })
    .groups.flatMap((g) => g.models)

/**
 * `virtual:garage-model-sizes` → bytes of each download on /garage/models.
 * A model listed without all of its files fails the build.
 */
export function garageModelSizes(contentDir: string, filesDir: string): Plugin {
  const resolved = '\0' + MODEL_SIZES_ID
  return {
    name: 'garage-model-sizes',
    resolveId: (id) => (id === MODEL_SIZES_ID ? resolved : undefined),
    load(id) {
      if (id !== resolved) return
      const files = listedModels(contentDir).flatMap(({ id: m, mesh, inCar }) =>
        [`${m}.stl`, `${m}.webp`, ...(mesh ? [] : [`${m}.step`]), ...(inCar ? [`${m}-in-a40.step`] : [])])
      return `export default ${JSON.stringify(Object.fromEntries(files.map((f) => [f, fs.statSync(path.join(filesDir, f)).size])))}`
    },
  }
}

/**
 * Emit sitemap.xml (served at /garage/sitemap.xml): the garage, its
 * models, and every car's log, roadmap and posts. The portfolio's robots.txt points to it.
 */
export function sitemap(contentDir: string): Plugin {
  return {
    name: 'sitemap',
    apply: 'build',
    generateBundle() {
      const urls: { path: string; lastmod?: string }[] = [{ path: '/garage' }]
      urls.push({ path: '/garage/models' }, ...listedModels(contentDir).map(({ id }) => ({ path: `/garage/models/${id}` })))
      const carDirs = fs.readdirSync(contentDir).filter((d) => fs.existsSync(path.join(contentDir, d, 'car.json'))).sort()
      for (const car of carDirs) {
        const dir = path.join(contentDir, car)
        const config = JSON.parse(fs.readFileSync(path.join(dir, 'car.json'), 'utf8')) as { roadmap?: boolean }
        urls.push({ path: `/garage/${car}` })
        if (config.roadmap) urls.push({ path: `/garage/${car}/roadmap` })
        for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.md')).sort()) {
          const meta = toPostMeta(parseFrontmatter(fs.readFileSync(path.join(dir, file), 'utf8')).meta, car, file)
          urls.push({ path: `/garage/${car}/${carAndSlug(`${car}/${file}`).slug}`, lastmod: meta.updated || meta.date || undefined })
        }
      }
      const body = urls
        .map((u) =>
          `  <url><loc>${absoluteUrl(u.path)}</loc>${u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : ''}</url>`)
        .join('\n')
      this.emitFile({
        type: 'asset',
        fileName: 'sitemap.xml',
        source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`,
      })
    },
  }
}
