import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { NotFound } from '../components/NotFound';
import { getCar, roadmapPath } from './cars';
import { useCarFavicon } from './useCarFavicon';
import { getTask, roadmapCar, setActiveRoadmap, type TaskId } from './roadmapData';
import { readyTasks } from './roadmapPlan';
import { RoadmapMap, TaskDrawer } from './RoadmapMap';
import { RoadmapPage } from './RoadmapPage';
import { LogTop } from './components/LogTop';
import { TreeView } from './RoadmapTree';
import { useBreakpoint } from '../utils/useBreakpoint';
import { usePageMeta } from '../utils/usePageMeta';
import './styles/garage.css';
import './styles/roadmap.css';
import './styles/log.css';
import './styles/roadmap-log.css';

/* ============================================================
   /garage/<car>/roadmap
     default:    the plain page (RoadmapPage)
     ?view=tree: one job with what it needs and what it opens, &task=<id>
     ?view=map:  every job and edge, &task=<id> isolates a job
   ============================================================ */

type View = 'list' | 'tree' | 'map';
const VIEWS: { id: View; label: string }[] = [
  { id: 'list', label: 'List' },
  { id: 'tree', label: 'Tree' },
  { id: 'map', label: 'Map' },
];

function parseView(v: string | null): View {
  return v === 'map' ? 'map' : 'tree';
}

function hrefFor(view: View, task: TaskId | null): string {
  if (view === 'list') return '?';
  const p = new URLSearchParams();
  p.set('view', view);
  if (task) p.set('task', task);
  return `?${p.toString()}`;
}

const ViewSwitcher: React.FC<{ view: View; task: TaskId | null }> = ({ view, task }) => (
  <nav className="rv-switch" aria-label="Roadmap view">
    {VIEWS.map((v) => (
      <Link
        key={v.id}
        to={hrefFor(v.id, task)}
        className={`rv-switch-btn${v.id === view ? ' rv-switch-btn--on' : ''}`}
        aria-current={v.id === view ? 'page' : undefined}
      >
        {v.label}
      </Link>
    ))}
  </nav>
);

const DependencyViews: React.FC = () => {
  usePageMeta({ title: `Roadmap · ${roadmapCar.logTitle}`, description: roadmapCar.description, path: roadmapPath(roadmapCar.id) });
  const bp = useBreakpoint();
  const isMobile = bp === 'mobile' || bp === 'tablet';
  const [params, setParams] = useSearchParams();
  const view = parseView(params.get('view'));
  const rawTask = params.get('task');
  const taskId = rawTask && getTask(rawTask) ? rawTask : null;
  // Tree drawer is separate from the focus so it can be opened on any node.
  const drawerParam = params.get('info');
  const drawerId = drawerParam && getTask(drawerParam) ? drawerParam : null;

  const topReady = useMemo(() => readyTasks()[0]?.id ?? null, []);
  const treeFocus = taskId ?? topReady;

  const go = useCallback(
    (next: { view?: View; task?: TaskId | null; info?: TaskId | null }, replace = false) => {
      setParams((prev) => {
        const p = new URLSearchParams(prev);
        if (next.view) p.set('view', next.view);
        if (next.task !== undefined) {
          if (next.task) p.set('task', next.task);
          else p.delete('task');
        }
        if (next.info !== undefined) {
          if (next.info) p.set('info', next.info);
          else p.delete('info');
        }
        return p;
      }, { replace });
    },
    [setParams],
  );

  // The card that opened the drawer gets focus back when it closes.
  const opener = useRef<HTMLElement | null>(null);
  const openInfo = useCallback((id: TaskId) => {
    opener.current = document.activeElement as HTMLElement | null;
    go({ info: id });
  }, [go]);
  const closeInfo = useCallback(() => {
    go({ info: null }, true);
    const el = opener.current;
    opener.current = null;
    requestAnimationFrame(() => el?.isConnected && el.focus());
  }, [go]);
  const showTree = useCallback((id: TaskId) => go({ view: 'tree', task: id, info: null }), [go]);

  // Lock html scroll like the map does; re-apply after the map unmounts
  // (its own cleanup clears the lock).
  useEffect(() => {
    document.documentElement.style.overflowY = 'hidden';
    return () => { document.documentElement.style.overflowY = ''; };
  }, [view]);

  // Escape closes the drawer.
  useEffect(() => {
    if (!drawerId || view === 'map') return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') closeInfo(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [drawerId, view, closeInfo]);

  const switcher = <ViewSwitcher view={view} task={view === 'tree' ? treeFocus : taskId} />;

  if (view === 'map') return <RoadmapMap key={taskId ?? ''} toolbar={switcher} />;

  const drawerTask = drawerId ? getTask(drawerId) ?? null : null;

  return (
    <div
      className={[
        'garage',
        'log',
        'rv-log',
        'rm-page',
        'rv-root',
        isMobile ? 'rm-page--mobile' : '',
        drawerTask && !isMobile ? 'rm-page--drawer-open' : '',
      ].join(' ').trim()}
    >
      <LogTop car={roadmapCar} here="roadmap" />
      <header className="rm-topbar">
        <h1 className="rm-topbar-title">Roadmap</h1>
        {switcher}
      </header>

      {view === 'tree' && treeFocus && (
        <TreeView
          focusId={treeFocus}
          onFocus={(id) => go({ task: id })}
          onInfo={openInfo}
          activeId={drawerId}
          isMobile={isMobile}
        />
      )}

      {drawerTask && (
        <>
          {isMobile && <div className="rm-drawer-backdrop" onClick={closeInfo} />}
          <TaskDrawer
            task={drawerTask}
            onClose={closeInfo}
            onSelectTask={(id) => (view === 'tree' ? go({ task: id, info: id }) : openInfo(id))}
            isMobile={isMobile}
            isolated={view === 'tree' && treeFocus === drawerTask.id}
            onToggleIsolate={() => showTree(drawerTask.id)}
            isolateLabel="⌖ Show dependency tree"
          />
        </>
      )}
    </div>
  );
};

/** The plain roadmap page, in the same look as the posts. */
const PlainRoadmap: React.FC = () => {
  usePageMeta({ title: `Roadmap · ${roadmapCar.logTitle}`, description: roadmapCar.description, path: roadmapPath(roadmapCar.id) });
  return (
    <div className="log" style={{ '--car-accent': roadmapCar.accent } as React.CSSProperties}>
      <a className="skip-link" href="#main">Skip to content</a>
      <LogTop car={roadmapCar} here="roadmap" />
      <main id="main" tabIndex={-1}>
        <RoadmapPage car={roadmapCar} />
      </main>
    </div>
  );
};

/** /garage/:car/roadmap: any car with a content/<car>/roadmap.yaml. */
export const CarRoadmap: React.FC = () => {
  const { car } = useParams<{ car: string }>();
  const [params] = useSearchParams();
  useCarFavicon(getCar(car) ? car : undefined);
  // Points the views (and their live imports) at this car's roadmap.
  if (!car || !setActiveRoadmap(car)) return <NotFound />;
  const v = params.get('view');
  return v === 'tree' || v === 'map' ? <DependencyViews key={car} /> : <PlainRoadmap key={car} />;
};
