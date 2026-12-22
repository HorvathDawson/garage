import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { GARAGE_PATH, car3dPath, carPath, cars, roadmapPath, type Car } from '../cars';
import { MODELS_PATH } from '../modelPaths';
import { PostSearch } from '../PostSearch';

/**
 * Top line of every car page: where you are (site / garage / car) on the
 * left, the car's other pages on the right, and search, which opens a row
 * underneath. Plain text links; on phones only the car name and the links
 * stay. "/" opens the search from anywhere on the page.
 */
export const LogTop: React.FC<{ car: Car; here: 'home' | 'post' | 'roadmap' | '3d' }> = ({ car, here }) => {
  const [searching, setSearching] = useState(false);
  const searchBtn = useRef<HTMLButtonElement>(null);

  // The search box handles "/" itself while it is open (PostSearch).
  useEffect(() => {
    if (searching) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return;
      if ((e.target as HTMLElement).closest('input, textarea, select, [contenteditable="true"], [role="dialog"]')) return;
      e.preventDefault();
      setSearching(true);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [searching]);

  const closeSearch = () => {
    setSearching(false);
    searchBtn.current?.focus({ preventScroll: true });
  };
  const other = cars.filter((c) => c.id !== car.id);
  return (
    <header className="log-top">
      <div className="log-top-row">
        <nav className="log-crumbs" aria-label="Breadcrumb">
          <a className="log-crumb-far" href="/">dawsonhorvath.com</a>
          <span className="log-crumb-far" aria-hidden="true">/</span>
          <Link className="log-crumb-far" to={GARAGE_PATH}>garage</Link>
          <span className="log-crumb-far" aria-hidden="true">/</span>
          {here === 'home' ? <span aria-current="page">{car.name.toLowerCase()}</span> : <Link to={carPath(car.id)}>{car.name.toLowerCase()}</Link>}
        </nav>
        <nav className="log-links" aria-label={car.name}>
          {here !== 'home' && <Link to={carPath(car.id)}>posts</Link>}
          {car.roadmap && (here === 'roadmap' ? <span aria-current="page">roadmap</span> : <Link to={roadmapPath(car.id)}>roadmap</Link>)}
          {car.threeD && (here === '3d' ? <span aria-current="page">3d</span> : <Link to={car3dPath(car.id)}>3d</Link>)}
          <Link to={MODELS_PATH}>models</Link>
          {car.links?.map((l) => <a key={l.href} href={l.href}>{l.label}</a>)}
          {other.map((c) => <Link key={c.id} className="log-link-other" to={carPath(c.id)}>{c.name.toLowerCase()}</Link>)}
          <button type="button" ref={searchBtn} className="log-search-btn" aria-expanded={searching} onClick={() => setSearching((s) => !s)}>
            {searching ? 'close' : 'search'}
          </button>
        </nav>
      </div>
      {searching && (
        <div className="log-search">
          <PostSearch car={car.id} autoFocus onPicked={closeSearch} />
        </div>
      )}
    </header>
  );
};
