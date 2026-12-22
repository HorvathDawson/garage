import React from 'react';
import { Link } from 'react-router-dom';
import { BayHero } from '../GarageScene';
import { car3dPath, carPath, cars, postPath, roadmapPath, type Car } from '../cars';
import { formatDate } from '../format';
import { latestPosts, logSections } from '../postIndex';
import type { PostMeta } from '../frontmatter';

const month = (d: string) => (d ? new Date(d + 'T00:00').toLocaleDateString('en-US', { month: 'short', year: 'numeric' }) : '');

const PostRow: React.FC<{ car: Car; post: PostMeta; long?: boolean }> = ({ car, post, long }) => (
  <li>
    <Link className="log-row" to={postPath(car.id, post.slug)}>
      <span className="log-row-t">{post.title}</span>
      <time className="log-row-d" dateTime={post.updated ?? post.date}>
        {long ? formatDate(post.updated ?? post.date) : month(post.date)}
        {post.status === 'complete' && !long ? ' · done' : ''}
      </time>
    </Link>
  </li>
);

/**
 * /garage/:car — the car's own page: the lit bay, a paragraph about the car
 * and a few facts, the latest posts, then every post in reading order,
 * grouped (car.json `sections`).
 */
export const LogHome: React.FC<{ car: Car }> = ({ car }) => {
  const bay = String(cars.indexOf(car) + 1).padStart(2, '0');
  const sections = logSections(car.id);
  const latest = latestPosts(car.id, 3);
  const other = cars.filter((c) => c.id !== car.id);
  return (
    <div className="log-home">
      <section className="log-hero">
        <BayHero car={car} sign={`Bay ${bay}`} />
        <div>
          <h1>{car.name}</h1>
          <p>{car.intro ?? car.description}</p>
          {car.facts && (
            <dl className="log-facts">
              {car.facts.map(([k, v]) => <div key={k}><dt>{k}</dt> <dd>{v}</dd></div>)}
            </dl>
          )}
          {car.threeD && <p className="log-3d"><Link to={car3dPath(car.id)}>Take it apart in 3D</Link></p>}
        </div>
      </section>

      {latest.length > 1 && (
        <section className="log-list" aria-labelledby="latest-h">
          <h2 id="latest-h">Latest</h2>
          <ul className="log-rows log-rows--ruled">{latest.map((p) => <PostRow key={p.slug} car={car} post={p} long />)}</ul>
        </section>
      )}

      <section className="log-list" aria-labelledby="all-h">
        <h2 id="all-h">Everything</h2>
        <p className="log-note">
          Roughly in the order I'd read them.
          {car.roadmap && <> <Link to={roadmapPath(car.id)}>The roadmap</Link> has what's left to do.</>}
        </p>
        {sections.map((s) => (
          <div className="log-sys" key={s.title}>
            <h3>{s.title}</h3>
            <ul className="log-rows">{s.posts.map((p) => <PostRow key={p.slug} car={car} post={p} />)}</ul>
          </div>
        ))}
      </section>

      {other.length > 0 && (
        <footer className="log-foot">
          Also in the garage: {other.map((c, i) => <React.Fragment key={c.id}>{i > 0 && ', '}<Link to={carPath(c.id)}>{c.name}</Link></React.Fragment>)}
        </footer>
      )}
    </div>
  );
};
