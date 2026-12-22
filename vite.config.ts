import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { artVersions, bootScript, cacheHeaders, car3d, garageMeta, garageMetaTags, garageModelFiles, garagePosts, garageSearch, routePreload, sitemap } from './vite.plugins'

// The garage is served at dawsonhorvath.com/garage/, so everything it builds
// (bundles and public/ files) lives under /garage/. The build is nested in
// dist/garage/ because the Worker serves dist/ by path (see wrangler.jsonc).
export default defineConfig({
  base: '/garage/',
  plugins: [
    react(), bootScript(), garageMetaTags(), routePreload(), garageMeta(), garagePosts(), artVersions(), car3d(),
    garageSearch('content'), garageModelFiles('content', 'public/assets/garage/models'), sitemap('content'), cacheHeaders(),
  ],
  assetsInclude: ['**/*.md'],
  build: {
    outDir: 'dist/garage',
    // Hashed files get a folder of their own, so they can be cached for good (cacheHeaders).
    assetsDir: 'assets/build',
    emptyOutDir: true,
  },
})
