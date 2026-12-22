import { StrictMode, Suspense, lazy } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import './index.css'
import { NotFound } from './components/NotFound.tsx'
import { RouteErrorBoundary } from './components/RouteErrorBoundary.tsx'
import { PageLoader } from './components/SlimeLoader.tsx'
import { car3dPage, logPage, modelPage, modelsPage, prefetchOnIntent, prefetchPath, roadmapPage, selectorPage } from './blog/pages.ts'

// Each page is split into its own chunk, and post bodies further, one chunk
// per post (see cars.ts). index.html starts the first page's chunks right
// away (routePreload in vite.plugins.ts); links start theirs on hover or touch.
const GarageSelector = selectorPage.Component
const GarageBlog = logPage.Component
const CarRoadmap = roadmapPage.Component
const Car3d = car3dPage.Component
const ModelsPage = modelsPage.Component
const ModelPage = modelPage.Component
// Dev-only component and token reference; not routed (or bundled) in production.
const StyleGuide = import.meta.env.DEV
  ? lazy(() => import('./blog/StyleGuide.tsx').then((m) => ({ default: m.StyleGuide })))
  : null

// Every route sits under /garage: the app is served at dawsonhorvath.com/garage/
// by the portfolio site's Worker (see README).
prefetchOnIntent()

const root = document.getElementById('root')!
root.dataset.ready = 'true' // the app's script arrived (see boot.js)

// Draw the first page in one go once its files are here; after half a second
// without them, start anyway and show the loading icon. (Not a top-level
// await: the page chunks import this file, so they would wait for each other.)
const firstPage = Promise.race([prefetchPath(window.location.pathname), new Promise((resolve) => setTimeout(resolve, 500))])

void firstPage.then(() => createRoot(root).render(
  <StrictMode>
    <BrowserRouter>
      <RouteErrorBoundary>
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/garage" element={<GarageSelector />} />
            {StyleGuide && <Route path="/garage/_styleguide" element={<StyleGuide />} />}
            <Route path="/garage/models" element={<ModelsPage />} />
            <Route path="/garage/models/:id" element={<ModelPage />} />
            <Route path="/garage/:car" element={<GarageBlog />} />
            <Route path="/garage/:car/roadmap" element={<CarRoadmap />} />
            <Route path="/garage/:car/3d" element={<Car3d />} />
            <Route path="/garage/:car/:slug" element={<GarageBlog />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </RouteErrorBoundary>
    </BrowserRouter>
  </StrictMode>,
))
