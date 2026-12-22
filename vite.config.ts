import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { garageMeta, garageMetaTags, garageModelSizes, garageSearch, sitemap } from './vite.plugins'

// The garage is served at dawsonhorvath.com/garage/, so everything it builds
// (bundles and public/ files) lives under /garage/. The build is nested in
// dist/garage/ because the Worker serves dist/ by path (see wrangler.jsonc).
export default defineConfig({
  base: '/garage/',
  plugins: [react(), garageMetaTags(), garageMeta(), garageSearch('content'), garageModelSizes('content', 'public/assets/garage/models'), sitemap('content')],
  assetsInclude: ['**/*.md'],
  build: {
    outDir: 'dist/garage',
    emptyOutDir: true,
  },
})
