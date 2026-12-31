import React, { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { NotFound } from '../components/NotFound';
import { usePageMeta } from '../utils/usePageMeta';
import { GARAGE_PATH } from './cars';
import { MODELS_PATH, modelPath } from './modelPaths';
import { getModel, modelDownloads, modelGroups, modelPicture, modelStl, type Model } from './models';
import { useScrollMemory } from './postDom';
import { retry } from './retryImport';
import './styles/garage.css';
import './styles/log.css';
import './styles/models.css';

/* ============================================================
   /garage/models and /garage/models/:id
   ------------------------------------------------------------
   The 3D models that are free to download: a page of pictures,
   and a page per model with the viewer, its key dimensions and
   the STEP and STL files. The list is content/models/models.json.
   ============================================================ */

const Frame: React.FC<{ model?: Model; children: React.ReactNode }> = ({ model, children }) => (
  <div className="log">
    <a className="skip-link" href="#main">Skip to content</a>
    <header className="log-top">
      <div className="log-top-row">
        <nav className="log-crumbs" aria-label="Breadcrumb">
          <a className="log-crumb-far" href="/">dawsonhorvath.com</a>
          <span className="log-crumb-far" aria-hidden="true">/</span>
          <Link to={GARAGE_PATH}>garage</Link>
          <span aria-hidden="true">/</span>
          {model ? <Link to={MODELS_PATH}>models</Link> : <span aria-current="page">models</span>}
        </nav>
      </div>
    </header>
    <main id="main" tabIndex={-1}>{children}</main>
  </div>
);

/** The file to import into CAD, straight from the card. */
const CardDownload: React.FC<{ model: Model }> = ({ model }) => {
  const [file] = modelDownloads(model);
  return (
    <a className="models-get" href={file.href} download aria-label={`Download ${file.label} of the ${model.name}, ${file.size}`}>
      {file.label} <small>{file.size}</small>
    </a>
  );
};

const groupId = (title: string) => title.toLowerCase().replace(/[^a-z0-9]+/g, '-');

export const ModelsPage: React.FC = () => {
  usePageMeta({
    title: 'Models · Garage',
    description: 'Free 3D models of car parts: view them here or download STEP and STL files.',
    path: MODELS_PATH,
  });
  useScrollMemory(true);
  return (
    <Frame>
      <div className="models">
        <h1>Models</h1>
        <p className="models-lede">
          Car parts I've modelled for my own builds. Look around them here, or download them for yours.
          They're good for checking fit. Measure the real part before you make anything from them.
        </p>
        <p className="models-lede">
          The A40's parts are placed in the car's origin, so they land where they belong when you import
          them together. For a part that also fits other cars, pick its STEP in A40 file.
        </p>
        <nav className="models-jump" aria-label="Groups">
          {modelGroups.map((g) => <a key={g.title} href={`#${groupId(g.title)}`}>{g.title}</a>)}
        </nav>
        {modelGroups.map((g) => (
          <section key={g.title} id={groupId(g.title)}>
            <h2>{g.title}</h2>
            {g.note && <p className="log-note">{g.note}</p>}
            <ul className="models-grid">
              {g.models.map((m) => (
                <li key={m.id}>
                  <Link to={modelPath(m.id)}>
                    <img src={modelPicture(m)} alt="" width={800} height={600} loading="lazy" />
                    <span>{m.short}</span>
                  </Link>
                  <CardDownload model={m} />
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </Frame>
  );
};

/** The model's STL in the shared viewer; its picture stands in until the model is drawn (some are 6 MB). */
const Viewer: React.FC<{ model: Model }> = ({ model }) => {
  const ref = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || failed) return;
    let cancelled = false;
    let cleanup: (() => void) | undefined;
    retry(() => import('./modelViewer')).then(
      ({ mountModel }) => { if (!cancelled) cleanup = mountModel(el, modelStl(model), true); },
      () => { if (!cancelled) setFailed(true); },
    );
    return () => { cancelled = true; cleanup?.(); };
  }, [model, failed]);
  return (
    <div className="fig-card fig-card--model models-stage">
      <div className="model-view" ref={ref} role="img" aria-label={`3D model of the ${model.name}`} />
      <img className="models-poster" src={modelPicture(model)} alt="" width={800} height={600} />
      {failed && (
        <p className="models-failed" role="alert">
          The 3D viewer didn't download. <button type="button" className="log-retry" onClick={() => setFailed(false)}>Try again</button>
        </p>
      )}
    </div>
  );
};

export const ModelPage: React.FC = () => {
  const model = getModel(useParams<{ id: string }>().id);
  return model ? <ModelSheet key={model.id} model={model} /> : <NotFound />;
};

const ModelSheet: React.FC<{ model: Model }> = ({ model }) => {
  usePageMeta({ title: `${model.name} · Models`, description: `${model.about} View it in 3D or download it.`, path: modelPath(model.id) });
  useScrollMemory(model.id);
  const group = modelGroups.find((g) => g.models.includes(model))!;
  const others = group.models.filter((m) => m !== model);
  return (
    <Frame model={model}>
      <div className="models">
        <h1>{model.name}</h1>
        <p className="models-lede">{model.about}{group.note && ` ${group.note}`}</p>
        <Viewer model={model} />
        <div className="models-cols">
          <section>
            <h2>Download</h2>
            <ul className="models-files">
              {modelDownloads(model).map((f) => <li key={f.href}><a href={f.href} download>{f.label}</a> <span>{f.what}, {f.size}</span></li>)}
            </ul>
            <p className="log-note">Millimetres. {model.caveat ?? 'Made for checking fit, so measure the real part before you make anything from it.'}</p>
          </section>
          <section>
            <h2>Key dimensions</h2>
            <table className="log-numbers">
              <tbody>{model.dims.map(([what, value]) => <tr key={what}><td>{what}</td><td>{value}</td></tr>)}</tbody>
            </table>
            <p className="log-note">Origin: {model.origin.charAt(0).toLowerCase() + model.origin.slice(1)}</p>
          </section>
        </div>
        {others.length > 0 && (
          <section>
            <h2>{group.title}</h2>
            <ul className="log-rows">
              {others.map((m) => <li key={m.id}><Link className="log-row" to={modelPath(m.id)}><span className="log-row-t">{m.short}</span></Link></li>)}
            </ul>
          </section>
        )}
      </div>
    </Frame>
  );
};
