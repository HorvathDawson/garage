import React from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { NotFound } from '../components/NotFound';
import { roadmapCar, roadmapPath } from './cars';
import { getTask } from './roadmapData';
import { RoadmapMap } from './A40Roadmap';
import { RoadmapPage } from './RoadmapPage';
import { LogTop } from './components/LogTop';
import { usePageMeta } from '../utils/usePageMeta';
import './styles/garage.css';
import './styles/roadmap.css';
import './styles/log.css';

/* ============================================================
   /garage/<car>/roadmap
     default:   the plain page (RoadmapPage)
     ?view=map: the full dependency map, &task=<id> isolates a job
   ============================================================ */

/** ?view=map: the full dependency map (every job and edge), with a way back. */
export const A40Roadmap: React.FC = () => {
  usePageMeta({ title: `Roadmap map · ${roadmapCar.logTitle}`, description: roadmapCar.description, path: roadmapPath(roadmapCar.id) });
  const [params] = useSearchParams();
  const rawTask = params.get('task');
  const taskId = rawTask && getTask(rawTask) ? rawTask : null;
  const back = (
    <nav className="rv-switch" aria-label="Roadmap view">
      <Link to={roadmapPath(roadmapCar.id)} className="rv-switch-btn">Back to the roadmap</Link>
    </nav>
  );
  return <RoadmapMap key={taskId ?? ''} toolbar={back} />;
};

/** The plain roadmap page, in the same look as the posts. */
const PlainRoadmap: React.FC = () => {
  usePageMeta({ title: `Roadmap · ${roadmapCar.logTitle}`, description: roadmapCar.description, path: roadmapPath(roadmapCar.id) });
  return (
    <div className="log" style={{ '--car-accent': roadmapCar.accent } as React.CSSProperties}>
      <a className="skip-link" href="#main">Skip to content</a>
      <LogTop car={roadmapCar} here="roadmap" />
      <main id="main" tabIndex={-1}>
        <RoadmapPage car={roadmapCar} mapHref="?view=map" />
      </main>
    </div>
  );
};

/** /garage/:car/roadmap: the roadmap belongs to the car with `roadmap: true`.
 *  The plain page by default; ?view=map keeps the full dependency map. */
export const CarRoadmap: React.FC = () => {
  const { car } = useParams<{ car: string }>();
  const [params] = useSearchParams();
  if (car !== roadmapCar.id) return <NotFound />;
  return params.get('view') === 'map' ? <A40Roadmap /> : <PlainRoadmap />;
};
