import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { postPath, type Car } from './cars';
import { postsFor } from './postIndex';
import { roadmap, type RoadmapTask } from './roadmapData';
import { indexOf, isDone } from './roadmapPlan';
import { jobType, makePlan, plainTitle, type JobType, type Plan } from './roadmapStreams';

/**
 * /garage/<car>/roadmap: three jobs to do next, then one line per work
 * stream (what's next in it, what it waits on, how far along it is).
 * Tap a stream to see its jobs; tap a job for its note and posts.
 */

const TYPE_HINT: Record<JobType, string> = {
  buy: 'costs money',
  decide: 'a choice to make',
  design: 'CAD or sums',
  build: 'hands on the car',
};

const Type: React.FC<{ t: RoadmapTask }> = ({ t }) => {
  const y = jobType(t);
  return <span className={`rp-type rp-type--${y}`}>{y}</span>;
};

const Job: React.FC<{ car: Car; t: RoadmapTask; plan: Plan; dim?: boolean }> = ({ car, t, plan, dim }) => {
  const posts = useMemo(() => {
    const bySlug = new Map(postsFor(car.id).map((p) => [p.slug, p]));
    return (t.posts ?? []).map((s) => bySlug.get(s)).filter((p) => !!p);
  }, [car.id, t.posts]);
  const holds = plan.holds.get(t.id) ?? 0;
  const waits = plan.now.has(t.id) ? [] : plan.waitsOn(t.id);
  return (
    <details className={`rp-job${dim ? ' rp-job--later' : ''}`}>
      <summary>
        <Type t={t} />
        <span className="rp-job-t">
          {plainTitle(t.title)}
          {t.status === 'in-progress' && <span className="rp-on"> · on it</span>}
        </span>
      </summary>
      <div className="rp-job-more">
        {t.summary && <p>{t.summary}</p>}
        {waits.length > 0 && (
          <p className="rp-small">Waits on {waits.slice(0, 3).map((w) => plainTitle(w.title).toLowerCase()).join(', ')}{waits.length > 3 ? ` and ${waits.length - 3} more` : ''}.</p>
        )}
        {holds > 0 && <p className="rp-small">{holds} {holds === 1 ? 'job waits' : 'jobs wait'} on this.</p>}
        <p className="rp-small"><Link to={`?view=tree&task=${encodeURIComponent(t.id)}`}>Show it in the tree</Link></p>
        {posts.length > 0 && (
          <p className="rp-small">
            {posts.map((p, i) => (
              <React.Fragment key={p.slug}>
                {i > 0 && ', '}
                <Link to={postPath(car.id, p.slug)}>{p.title}</Link>
              </React.Fragment>
            ))}
          </p>
        )}
      </div>
    </details>
  );
};

const StreamRow: React.FC<{ car: Car; s: Plan['streams'][number]; plan: Plan }> = ({ car, s, plan }) => {
  const [all, setAll] = useState(false);
  const next = s.now[0];
  const pct = s.total ? (100 * s.done) / s.total : 0;
  return (
    <details className="rp-stream">
      <summary>
        <span className="rp-stream-name">{s.stream.name}</span>
        <span className="rp-stream-count">{s.done}/{s.total}</span>
        <span className="rp-stream-next">
          {next ? <><span className="rp-small">next</span> {plainTitle(next.title)}</> : <span className="rp-small">nothing ready, waiting on other streams</span>}
        </span>
        {s.waitsOnStreams.length > 0 && (
          <span className="rp-stream-waits">then waits on {s.waitsOnStreams[0].name.toLowerCase()}{s.waitsOnStreams.length > 1 ? ` +${s.waitsOnStreams.length - 1}` : ''}</span>
        )}
        <span className="rp-bar" aria-hidden="true"><i style={{ width: `${pct}%` }} /></span>
      </summary>
      <div className="rp-stream-in">
        {s.now.length > 0 && <p className="rp-sub">Can start now</p>}
        {s.now.map((t) => <Job key={t.id} car={car} t={t} plan={plan} />)}
        {s.later.length > 0 && (all ? (
          <>
            <p className="rp-sub">Later</p>
            {s.later.map((t) => <Job key={t.id} car={car} t={t} plan={plan} dim />)}
          </>
        ) : (
          <button type="button" className="rp-more" onClick={() => setAll(true)}>
            and {s.later.length} more after these
          </button>
        ))}
      </div>
    </details>
  );
};

/** The open buy jobs in the file's order. The first step starts open. */
const BuyList: React.FC<{ car: Car; plan: Plan }> = ({ car, plan }) => {
  const task = indexOf(roadmap).task;
  const groups = roadmap.buyOrder
    .map((g) => ({ ...g, open: g.jobs.map((id) => task.get(id)!).filter((t) => !isDone(t)) }))
    .filter((g) => g.open.length > 0);
  const before = (i: number) => groups.slice(0, i).reduce((n, g) => n + g.open.length, 0);
  if (!groups.length) return null;
  return (
    <>
      <h2 id="buy-list">Buy list</h2>
      <p className="rp-note">What to buy, most important for the build first.</p>
      {groups.map((g, i) => (
        <details key={g.title} className="rp-buy" open={i === 0}>
          <summary>
            {i + 1}. {g.title} <span className="rp-small">({g.open.length})</span>
          </summary>
          {g.why && <p className="rp-note">{g.why}</p>}
          <ol start={before(i) + 1}>
            {g.open.map((t) => <li key={t.id}><Job car={car} t={t} plan={plan} /></li>)}
          </ol>
        </details>
      ))}
    </>
  );
};

export const RoadmapPage: React.FC<{ car: Car }> = ({ car }) => {
  const plan = useMemo(() => makePlan(), []);
  return (
    <div className="rp">
      <h1>Roadmap</h1>
      <p className="rp-meta">{plan.done} of {plan.total} jobs done</p>

      <p className="rp-key">
        {(Object.keys(TYPE_HINT) as JobType[]).map((y) => (
          <span key={y}><span className={`rp-type--${y}`}>{y}</span> {TYPE_HINT[y]}</span>
        ))}
      </p>

      <h2>Next up</h2>
      <p className="rp-note">The jobs holding up the most other work.</p>
      <div className="rp-next">
        {plan.nextUp.map((t) => <Job key={t.id} car={car} t={t} plan={plan} />)}
      </div>

      <BuyList car={car} plan={plan} />

      <h2>Streams</h2>
      <p className="rp-note">Each stream can move on its own until it waits on another. Tap one to see its jobs.</p>
      <div className="rp-streams">
        {plan.streams.map((s) => <StreamRow key={s.stream.id} car={car} s={s} plan={plan} />)}
      </div>

      <p className="rp-foot">
        See how it all connects: <Link to="?view=tree">tree</Link> · <Link to="?view=map">full map</Link>
      </p>
    </div>
  );
};
