import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { NotFound } from '../components/NotFound';
import { usePageMeta } from '../utils/usePageMeta';
import { car3dPath, getCar, postPath, type Car } from './cars';
import { LOCK, TRAVEL, car3d, getSystem, type System } from './car3d';
import type { CarStage, Shown } from './carStage';
import { modelPath } from './modelPaths';
import { findPost } from './postIndex';
import { retry } from './retryImport';
import { useCarFavicon } from './useCarFavicon';
import { LogTop } from './components/LogTop';
import './styles/garage.css';
import './styles/log.css';
import './styles/car3d.css';

/* ============================================================
   /garage/:car/3d (?show=<system>)
   ------------------------------------------------------------
   The whole car in 3D: turn it, take it apart with the slider,
   and tap a system to see it alone with a few lines about it and
   links to its posts and models. The picture is carStage.ts; the
   words and parts are content/a40/car3d.json. Everything can be
   reached from the text too, without touching the picture.
   ============================================================ */

export const Car3dPage: React.FC = () => {
  const car = getCar(useParams<{ car: string }>().car);
  return car?.threeD ? <CarIn3d car={car} /> : <NotFound />;
};

const Slider: React.FC<{ label: string; ends: [string, string]; min: number; max: number; value: number; text?: string; onChange: (v: number) => void }> =
  ({ label, ends, min, max, value, text, onChange }) => (
    <label className="c3-slider">
      <span className="c3-slider-name">{label}</span>
      <span aria-hidden="true">{ends[0]}</span>
      <input type="range" min={min} max={max} value={value} aria-valuetext={text} onChange={(e) => onChange(Number(e.target.value))} />
      <span aria-hidden="true">{ends[1]}</span>
    </label>
  );

const CarIn3d: React.FC<{ car: Car }> = ({ car }) => {
  const [params, setParams] = useSearchParams();
  const system = getSystem(params.get('show'));
  const [part, setPart] = useState<string>();
  const [apart, setApart] = useState(0);
  const [travel, setTravel] = useState(0);
  const [steering, setSteering] = useState(0);
  const [view, setView] = useState<'loading' | 'ready' | 'failed' | 'unsupported'>('loading');
  const [files, setFiles] = useState({ left: 1, failed: false });
  const [attempt, setAttempt] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const stage = useRef<CarStage>(undefined);

  usePageMeta({
    title: `${system ? `${system.name} · ` : ''}${car.name} in 3D`,
    description: `The whole ${car.name} as a 3D model. ${car3d.about}`,
    path: car3dPath(car.id),
  });
  useCarFavicon(car.id);

  /** Shows a system (or the whole car), lit up at `lit` if a part was tapped. */
  const pick = useCallback((id: string | undefined, lit?: string) => {
    setPart(lit);
    setTravel(0);
    setSteering(0);
    setParams((p) => {
      if ((p.get('show') ?? undefined) === id) return p;
      const next = new URLSearchParams(p);
      if (id) next.set('show', id); else next.delete('show');
      return next;
    }, { preventScrollReset: true });
  }, [setParams]);

  const shown: Shown = {
    system: system?.id, part, apart: apart / 100,
    travel: system?.motion === 'travel' ? travel : 0,
    steering: system?.motion === 'steer' ? steering : 0,
  };
  const latest = useRef({ shown, pick });
  useEffect(() => {
    latest.current = { shown, pick };
    stage.current?.show(shown);
  });

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    let cancelled = false;
    retry(() => import('./carStage')).then(({ mountCar }) => {
      if (cancelled) return;
      try {
        stage.current = mountCar(el, car3d, {
          onReady: () => setView('ready'),
          onProgress: (left, failed) => setFiles({ left, failed }),
          onPick: (id, lit) => latest.current.pick(id, lit),
        });
        stage.current.show(latest.current.shown);
      } catch {
        el.replaceChildren();
        setView('unsupported');
      }
    }, () => { if (!cancelled) setView('failed'); });
    return () => {
      cancelled = true;
      stage.current?.dispose();
      stage.current = undefined;
    };
  }, [attempt]);

  const again = () => {
    if (stage.current) stage.current.retry();
    else { setView('loading'); setAttempt((n) => n + 1); }
  };
  const failed = view === 'failed' || (files.failed && files.left === 0);

  return (
    <div className="log c3">
      <a className="skip-link" href="#main">Skip to content</a>
      <LogTop car={car} here="3d" />
      <main id="main" tabIndex={-1} className="c3-main">
        <div className="c3-view">
          <div className="c3-stage" ref={box} role="img" aria-label={`3D model of the ${car.name}${system ? `, showing the ${system.name.toLowerCase()}` : ''}`} />
          {view !== 'ready' && <img className="c3-poster" src={car3d.poster} alt="" width={1200} height={800} fetchPriority="high" />}
          <p className="c3-status" role="status">
            {view === 'unsupported' ? "This browser can't show the 3D model. The posts and models are still linked here."
              : failed ? <>Part of the car didn't download. <button type="button" className="log-retry" onClick={again}>Try again</button></>
                : view === 'loading' ? 'Loading the car…' : files.left > 0 ? 'Loading the rest…' : ''}
          </p>
          {view === 'ready' && <button type="button" className="c3-reset" onClick={() => stage.current?.resetView()}>reset view</button>}
        </div>
        <div className="c3-side">
          <div className="c3-sliders">
            <Slider label="Take it apart" ends={['together', 'apart']} min={0} max={100} value={apart} text={`${apart}% apart`} onChange={setApart} />
            {system?.motion === 'travel' && (
              <Slider label="Wheels" ends={['down', 'up']} min={TRAVEL[0]} max={TRAVEL[1]} value={travel} text={`${Math.abs(travel)} mm ${travel < 0 ? 'down' : 'up'}`} onChange={setTravel} />
            )}
            {system?.motion === 'steer' && (
              <Slider label="Steer" ends={['left', 'right']} min={-LOCK} max={LOCK} value={-steering} text={`${Math.abs(steering)}° ${steering > 0 ? 'left' : 'right'}`} onChange={(v) => setSteering(-v)} />
            )}
          </div>
          <nav className="c3-systems" aria-label="Systems">
            <button type="button" aria-pressed={!system} onClick={() => pick(undefined)}>Whole car</button>
            {car3d.systems.map((s) => (
              <button key={s.id} type="button" aria-pressed={s === system} onClick={() => pick(s.id)}>{s.name}</button>
            ))}
          </nav>
          {system ? <About key={system.id} car={car} system={system} part={part} onPart={(id) => setPart((p) => (p === id ? undefined : id))} /> : (
            <section>
              <h1>{car.name} in 3D</h1>
              <p>{car3d.about}</p>
              <p className="log-note">{car3d.caveat}</p>
            </section>
          )}
        </div>
      </main>
    </div>
  );
};

/** What the picked system is, its parts, and where to read more. */
const About: React.FC<{ car: Car; system: System; part?: string; onPart: (id: string) => void }> = ({ car, system, part, onPart }) => (
  <section>
    <h1>{system.name}</h1>
    <p>{system.text}</p>
    {system.note && <p className="log-note">{system.note}</p>}
    <h2>Read more</h2>
    <ul className="log-rows">
      {system.posts.map((slug) => <li key={slug}><Link className="log-row" to={postPath(car.id, slug)}><span className="log-row-t">{findPost(car.id, slug)?.title ?? slug}</span></Link></li>)}
    </ul>
    <h2>Parts</h2>
    <ul className="c3-parts">
      {system.parts.map((p) => (
        <li key={p.id}>
          <button type="button" aria-pressed={p.id === part} onClick={() => onPart(p.id)}>{p.name}{p.info && <small> {p.info}</small>}</button>
        </li>
      ))}
    </ul>
    {system.models.length > 0 && (
      <>
        <h2>Models to download</h2>
        <ul className="log-rows">
          {system.models.map((m) => <li key={m.id}><Link className="log-row" to={modelPath(m.id)}><span className="log-row-t">{m.name}</span></Link></li>)}
        </ul>
      </>
    )}
  </section>
);
