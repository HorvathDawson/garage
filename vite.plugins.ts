// Build-time plugins: <head> metadata, garage post index, search index, sitemap.
import fs from 'node:fs'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { imageSize } from 'image-size'
import { transformWithEsbuild, type Plugin } from 'vite'
import { Marked, type Token } from 'marked'
import markedKatex from 'marked-katex-extension'
import { GARAGE_DESCRIPTION, GARAGE_TITLE, SITE_NAME, absoluteUrl } from './src/data/site'
import { carAndSlug, parseFrontmatter, toPostMeta } from './src/blog/frontmatter'
import { substituteConstants, substitutePostBody } from './src/blog/a40Constants'
import { headingSlugger } from './src/blog/markdown'
import { renderPost } from './src/blog/renderPost'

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

/* ── Public images ────────────────────────────────── */

/** `/garage/assets/x.jpg` → its file in public/, if there is one. */
const publicFile = (src: string) => {
  const file = path.resolve('public', src.replace(/^\/garage\//, ''))
  return src.startsWith('/garage/assets/') && fs.existsSync(file) ? file : undefined
}

/**
 * Adds a content version (`?v=1a2b3c4d`) to a public image's address. Its name
 * stays the same when it is redrawn, so without this a browser that kept the
 * old picture (see cacheHeaders) would go on showing it.
 */
const versioned = (src: string) => {
  const file = publicFile(src)
  return file ? `${src}?v=${createHash('sha256').update(fs.readFileSync(file)).digest('hex').slice(0, 8)}` : src
}

/** `<img src="…">` of a post → the same with its version and its size, so the page doesn't move when it arrives. */
function withSize(tag: string): string {
  const src = tag.match(/\ssrc="([^"]+)"/)?.[1]
  const file = src && publicFile(src)
  if (!src || !file) return tag
  const { width, height, orientation = 1 } = imageSize(fs.readFileSync(file))
  const [w, h] = orientation >= 5 ? [height, width] : [width, height]
  const size = /\s(width|height)=/.test(tag) ? '' : ` width="${Math.round(w)}" height="${Math.round(h)}"`
  return tag.replace(`src="${src}"`, `src="${versioned(src)}"${size}`)
}

/** `/content/<car>/<post>.md?post` → the post as finished HTML (src/blog/cars.ts). */
export function garagePosts(): Plugin {
  return {
    name: 'garage-posts',
    enforce: 'pre',
    load(id) {
      const [file, query] = id.split('?')
      if (query !== 'post' || !file.endsWith('.md')) return
      this.addWatchFile(file)
      const { car, slug } = carAndSlug(file)
      return `export default ${JSON.stringify(renderPost(fs.readFileSync(file, 'utf8'), car, slug, withSize))}`
    },
  }
}

/** Versions the car art named in content/<car>/car.json. */
export function artVersions(): Plugin {
  return {
    name: 'art-versions',
    enforce: 'pre',
    transform(code, id) {
      if (!/\/content\/[^/]+\/car\.json$/.test(id)) return
      return { code: code.replace(/"(\/garage\/assets\/[^"]+)"/g, (_, src: string) => `"${versioned(src)}"`), map: null }
    },
  }
}

/* ── The car in 3D ────────────────────────────────── */

/** Where scripts/car3d/pack.mjs puts a car's 3D files. */
const car3dFolder = (car: string) => `assets/garage/${car}-3d`

/**
 * content/<car>/car3d.json (src/blog/car3d.ts): fills in {{constants}}, adds
 * the addresses of its files and the names of its models, and stops the build
 * when it names a post, model, part or file that doesn't exist.
 */
export function car3d(): Plugin {
  return {
    name: 'car3d',
    enforce: 'pre',
    transform(code, id) {
      const car = id.match(/\/content\/([^/]+)\/car3d\.json$/)?.[1]
      if (!car) return
      const where = `content/${car}/car3d.json`
      interface Listed { id: string; posts: string[]; models: string[]; with?: string[]; parts: { id: string }[] }
      const data = JSON.parse(code, (_, v) => (typeof v === 'string' && car === 'a40' ? substituteConstants(v, where) : v)) as { systems: Listed[] }
      const parts = new Set(data.systems.flatMap((s) => s.parts.map((p) => p.id)))
      const models = new Map(listedModels('content').map((m) => [m.id, m.name]))
      for (const s of data.systems) {
        for (const p of s.posts) if (!fs.existsSync(`content/${car}/${p}.md`)) this.error(`${where}: ${s.id}: no post ${p}`)
        for (const m of s.models) if (!models.has(m)) this.error(`${where}: ${s.id}: no model ${m}`)
        for (const p of s.with ?? []) if (!parts.has(p)) this.error(`${where}: ${s.id}: no part ${p}`)
      }
      const url = (file: string) => {
        const src = `/garage/${car3dFolder(car)}/${file}`
        if (!publicFile(src)) this.error(`${where}: ${src} is missing (scripts/car3d/pack.mjs)`)
        return versioned(src)
      }
      const files = Object.fromEntries([...new Set([...parts].map((p) => p.split('/')[0]))].map((f) => [f, url(`${f}.bin`)]))
      const systems = data.systems.map((s) => ({ ...s, models: s.models.map((m) => ({ id: m, name: models.get(m) })) }))
      return { code: JSON.stringify({ ...data, systems, files, poster: url('poster.webp') }), map: null }
    },
  }
}

/* ── First load ───────────────────────────────────── */

/** Inlines src/boot.js (retries for dropped connections) at the top of <head>. */
export function bootScript(): Plugin {
  return {
    name: 'boot-script',
    async transformIndexHtml(html) {
      const { code } = await transformWithEsbuild(fs.readFileSync('src/boot.js', 'utf8'), 'boot.js', { minify: true, target: 'es2019' })
      return html.replace('<!-- boot-script -->', () => `<script>${code.trim()}</script>`)
    },
  }
}

/** Fonts each kind of page starts with (fontsource file names, latin). */
const ROUTE_FONTS = {
  scene: ['space-mono-latin-400-normal', 'playfair-display-latin-700-italic'],
  log: ['space-mono-latin-400-normal', 'space-mono-latin-700-normal', 'lora-latin-400-normal', 'lora-latin-700-normal'],
  roadmap: ['space-mono-latin-400-normal', 'space-mono-latin-700-normal', 'inter-latin-400-normal'],
}

/**
 * An inline script that starts everything the opened page needs at once: its
 * chunk, styles and fonts, and the post's text. Without it the browser finds
 * them one after another, a round trip each time. The car art isn't listed:
 * on a slow connection it would hold back the page around it.
 */
export function routePreload(): Plugin {
  return {
    name: 'route-preload',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        const bundle = ctx.bundle!
        const chunks = Object.values(bundle).filter((f) => f.type === 'chunk')
        const chunkOf = (module: string) => {
          const found = chunks.find((c) => c.facadeModuleId?.endsWith(module))
          if (!found) this.error(`route-preload: no chunk for ${module}`)
          return found
        }
        const entry = chunks.find((c) => c.isEntry)!
        /** A chunk with everything it imports, minus what index.html loads anyway. */
        const filesOf = (module: string) => {
          const seen = new Set<string>()
          const css = new Set<string>()
          const visit = (name: string) => {
            const c = bundle[name]
            if (seen.has(name) || name === entry.fileName || c?.type !== 'chunk') return
            seen.add(name)
            c.imports.forEach(visit)
            c.viteMetadata?.importedCss.forEach((f) => css.add(f))
          }
          visit(chunkOf(module).fileName)
          return { js: [...seen], css: [...css] }
        }
        const fontFiles = (names: string[]) => names.map((n) => {
          const file = Object.keys(bundle).find((f) => f.includes(`/${n}-`) && f.endsWith('.woff2'))
          if (!file) this.error(`route-preload: no font ${n}`)
          return file
        })
        const short = (f: string) => f.replace('assets/build/', '')
        const route = (module: string, fonts: string[]) => {
          const { js, css } = filesOf(module)
          return { js: js.map(short), css: css.map(short), font: fontFiles(fonts).map(short) }
        }
        const cars = fs.readdirSync('content').filter((d) => fs.existsSync(path.join('content', d, 'car.json')))
        const posts: Record<string, string> = {}
        for (const c of chunks) {
          const m = c.facadeModuleId?.match(/\/content\/([^/]+)\/([^/]+)\.md\?post$/)
          if (m) posts[`${m[1]}/${m[2]}`] = short(c.fileName)
        }
        const data = {
          scene: route('/src/blog/GarageSelector.tsx', ROUTE_FONTS.scene),
          log: route('/src/blog/GarageBlog.tsx', ROUTE_FONTS.log),
          roadmap: route('/src/blog/RoadmapViews.tsx', ROUTE_FONTS.roadmap),
          car3d: route('/src/blog/Car3dPage.tsx', ROUTE_FONTS.log),
          models: route('/src/blog/ModelsPage.tsx', ROUTE_FONTS.log),
          cars, posts,
        }
        const script = `(function (d) {
  var p = location.pathname.split('/').filter(Boolean), car = p[1], slug = p[2];
  if (car && car !== 'models' && d.cars.indexOf(car) < 0) return;
  var kind = !car ? 'scene' : car === 'models' ? 'models' : slug === 'roadmap' ? 'roadmap' : slug === '3d' ? 'car3d' : 'log', r = d[kind];
  document.documentElement.dataset.boot = kind;
  function add(href, attrs) { document.head.append(Object.assign(document.createElement('link'), attrs, { href: href })); }
  function each(list, attrs) { list.forEach(function (f) { add('/garage/assets/build/' + f, attrs); }); }
  each(r.css, { rel: 'preload', as: 'style' });
  each(r.js, { rel: 'modulepreload' });
  if (slug && d.posts[car + '/' + slug]) each([d.posts[car + '/' + slug]], { rel: 'modulepreload' });
  each(r.font, { rel: 'preload', as: 'font', type: 'font/woff2', crossOrigin: '', fetchPriority: 'low' });
})(${JSON.stringify(data)})`
        return html.replace('<!-- route-preload -->', () => `<script>${script}</script>`)
      },
    },
  }
}

/**
 * dist/_headers: how long browsers keep each file (Cloudflare's default is to
 * ask about every file again on every visit).
 * - build/ files have a hash in their name: kept for good.
 * - pictures: used straight from the browser's copy for a week, and refreshed
 *   behind the scenes. They carry a version (see `versioned`), so a redrawn
 *   one still shows at once.
 * - the parts of the 3D car: the same, they carry a version too.
 * - other public files (3D models, the dash demo): still checked every time.
 */
export function cacheHeaders(): Plugin {
  return {
    name: 'cache-headers',
    apply: 'build',
    writeBundle({ dir }) {
      const soft = 'public, max-age=600, stale-while-revalidate=604800'
      const rules = [
        ['/garage/assets/build/*', 'public, max-age=31536000, immutable'],
        ...['jpg', 'jpeg', 'png', 'svg', 'webp'].map((ext) => [`/garage/assets/*.${ext}`, soft]),
        ['/garage/assets/garage/a40-3d/*.bin', soft],
      ]
      fs.writeFileSync(path.join(dir!, '..', '_headers'), rules.map(([p, v]) => `${p}\n  Cache-Control: ${v}\n`).join(''))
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

const MODEL_FILES_ID = 'virtual:garage-model-files'

/** The models in content/models/models.json, in page order. */
const listedModels = (contentDir: string) =>
  (JSON.parse(fs.readFileSync(path.join(contentDir, 'models', 'models.json'), 'utf8')) as { groups: { models: { id: string; name: string; mesh?: boolean; inCar?: boolean }[] }[] })
    .groups.flatMap((g) => g.models)

/**
 * `virtual:garage-model-files` → for /garage/models: `sizes`, the bytes of each
 * download, and `pictures`, each model's picture with its version.
 * A model listed without all of its files fails the build.
 */
export function garageModelFiles(contentDir: string, filesDir: string): Plugin {
  const resolved = '\0' + MODEL_FILES_ID
  return {
    name: 'garage-model-files',
    resolveId: (id) => (id === MODEL_FILES_ID ? resolved : undefined),
    load(id) {
      if (id !== resolved) return
      const models = listedModels(contentDir)
      const files = models.flatMap(({ id: m, mesh, inCar }) =>
        [`${m}.stl`, ...(mesh ? [] : [`${m}.step`]), ...(inCar ? [`${m}-in-a40.step`] : [])])
      const sizes = Object.fromEntries(files.map((f) => [f, fs.statSync(path.join(filesDir, f)).size]))
      const pictures = Object.fromEntries(models.map(({ id: m }) => {
        const src = `/garage/${path.posix.relative('public', filesDir)}/${m}.webp`
        if (!publicFile(src)) this.error(`no picture for the model ${m}`)
        return [m, versioned(src)]
      }))
      return `export const sizes = ${JSON.stringify(sizes)}\nexport const pictures = ${JSON.stringify(pictures)}`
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
        const config = JSON.parse(fs.readFileSync(path.join(dir, 'car.json'), 'utf8')) as { roadmap?: boolean; threeD?: boolean }
        urls.push({ path: `/garage/${car}` })
        if (config.roadmap) urls.push({ path: `/garage/${car}/roadmap` })
        if (config.threeD) urls.push({ path: `/garage/${car}/3d` })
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
