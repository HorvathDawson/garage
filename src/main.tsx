import { StrictMode, Suspense, lazy } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import './index.css'
import { NotFound } from './components/NotFound.tsx'
import { RouteErrorBoundary } from './components/RouteErrorBoundary.tsx'
import { PageLoader } from './components/SlimeLoader.tsx'

// The garage pulls in marked, KaTeX and the roadmap data, so each page is
// split into its own chunk. Post bodies are split further, one chunk per
// post (see cars.ts).
const GarageSelector = lazy(() => import('./blog/GarageSelector.tsx').then((m) => ({ default: m.GarageSelector })))
const GarageBlog = lazy(() => import('./blog/GarageBlog.tsx').then((m) => ({ default: m.GarageBlog })))
const CarRoadmap = lazy(() => import('./blog/RoadmapViews.tsx').then((m) => ({ default: m.CarRoadmap })))
const ModelsPage = lazy(() => import('./blog/ModelsPage.tsx').then((m) => ({ default: m.ModelsPage })))
const ModelPage = lazy(() => import('./blog/ModelsPage.tsx').then((m) => ({ default: m.ModelPage })))
// Dev-only component and token reference; not routed (or bundled) in production.
const StyleGuide = import.meta.env.DEV
  ? lazy(() => import('./blog/StyleGuide.tsx').then((m) => ({ default: m.StyleGuide })))
  : null

// Every route sits under /garage: the app is served at dawsonhorvath.com/garage/
// by the portfolio site's Worker (see README).
createRoot(document.getElementById('root')!).render(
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
            <Route path="/garage/:car/:slug" element={<GarageBlog />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </RouteErrorBoundary>
    </BrowserRouter>
  </StrictMode>,
)
