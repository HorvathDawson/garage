import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { SlimeLoader } from '../components/SlimeLoader';
import { NotFound } from '../components/NotFound';
import { usePageMeta } from '../utils/usePageMeta';
import { SITE_NAME, SITE_URL, absoluteUrl } from '../data/site';
import { loadPost, readyPost, type BlogPost } from './blogData';
import { carPath, getCar, postPath, type Car } from './cars';
import { formatDate } from './format';
import { a40Constants, hardpointCommit } from './a40Constants';
import { rememberSheet } from './lastRead';
import { useCarFavicon } from './useCarFavicon';
import { decoratePost, useFlushCalcs, useModelViewers, useOverflowHints, useScrollMemory } from './postDom';
import { readingOrder, sheetFor, type Sheet } from './postIndex';
import { Lightbox, type LightboxImage } from './components/Lightbox';
import { LogHome } from './components/LogHome';
import { LogTop } from './components/LogTop';
import './styles/garage.css';
import './styles/log.css';
import 'katex/dist/katex.min.css';

/* ============================================================
   /garage/:car and /garage/:car/:slug
   ------------------------------------------------------------
   A plain top line (LogTop), then either the car's page
   (LogHome) or a post: title and date, the body, a side panel
   (numbers from the post's `numbers:`, the post's sections,
   the other posts in its group) and previous / next links in
   reading order (car.json `sections`). On phones the side
   panel follows the post.
   ============================================================ */


/** The rendered post for `car/slug`, loaded lazily (undefined while loading), and `retry` once loading has failed. */
function useLoadedPost(car: string, slug: string | undefined): { post?: BlogPost; retry?: () => void } {
  const [loaded, setLoaded] = useState<{ key: string; post?: BlogPost; failed?: boolean }>();
  const [attempt, setAttempt] = useState(0);
  const key = slug ? `${car}/${slug}` : '';
  useEffect(() => {
    if (!slug) return;
    let live = true;
    const settle = (result: { post?: BlogPost; failed?: boolean }) => { if (live) setLoaded({ key: `${car}/${slug}`, ...result }); };
    loadPost(car, slug).then((post) => settle({ post }), () => settle({ failed: true }));
    return () => { live = false; };
  }, [car, slug, attempt]);
  if (!slug) return {};
  if (loaded?.key !== key) return { post: readyPost(car, slug) };
  return {
    post: loaded.post,
    retry: loaded.failed ? () => { setLoaded(undefined); setAttempt((n) => n + 1); } : undefined,
  };
}

export const GarageBlog: React.FC = () => {
  const { car: carId } = useParams<{ car: string }>();
  const car = getCar(carId);
  return car ? <CarLog key={car.id} car={car} /> : <NotFound />;
};

const CarLog: React.FC<{ car: Car }> = ({ car }) => {
  const { slug } = useParams<{ slug: string }>();
  const sheet = slug ? sheetFor(car.id, slug) : undefined;
  const missing = Boolean(slug) && !sheet;
  const { post, retry } = useLoadedPost(car.id, sheet?.post.slug);

  const path = sheet ? postPath(car.id, sheet.post.slug) : carPath(car.id);
  useCarFavicon(car.id);
  usePageMeta(sheet ? {
    title: `${sheet.post.title} · ${car.logTitle}`,
    description: (post?.slug === sheet.post.slug && post.excerpt) || car.description,
    path,
    type: 'article',
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'BlogPosting',
      headline: sheet.post.title,
      datePublished: sheet.post.date,
      ...(sheet.post.updated ? { dateModified: sheet.post.updated } : {}),
      url: absoluteUrl(path),
      mainEntityOfPage: absoluteUrl(path),
      isPartOf: { '@type': 'Blog', name: car.logTitle, url: absoluteUrl(carPath(car.id)) },
      author: { '@type': 'Person', '@id': `${SITE_URL}/#person`, name: SITE_NAME, url: `${SITE_URL}/` },
    },
  } : {
    title: missing ? `Post not found · ${car.logTitle}` : car.logTitle,
    description: car.description,
    path,
    noindex: missing,
  });

  // Scroll to top / #hash / remembered offset once the page content is in.
  useScrollMemory(sheet ? post : car.id);

  return (
    <div className="log" style={{ '--car-accent': car.accent } as React.CSSProperties}>
      <a className="skip-link" href="#main">Skip to content</a>
      <LogTop car={car} here={sheet ? 'post' : 'home'} />
      <main id="main" tabIndex={-1}>
        {missing && slug ? <PostNotFound car={car} slug={slug} />
          : sheet ? <PostSheet car={car} sheet={sheet} post={post} retry={retry} />
            : <LogHome car={car} />}
      </main>
    </div>
  );
};

/* ── A post as a drafting sheet ────────────────────── */


const PostSheet: React.FC<{ car: Car; sheet: Sheet; post?: BlogPost; retry?: () => void }> = ({ car, sheet, post, retry }) => {
  const bodyRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const { search } = useLocation();
  const meta = sheet.post;
  const shown = post?.slug === meta.slug ? post : undefined;
  const path = postPath(car.id, meta.slug);
  const decorated = useMemo(() => (shown ? decoratePost(shown.html, path) : undefined), [shown, path]);
  // One object per post: React rewrites the body whenever this object changes, which would
  // wipe the calculators and 3D viewers mounted in it.
  const body = useMemo(() => (decorated ? { __html: decorated.html } : undefined), [decorated]);
  const toc = decorated && decorated.toc.filter((t) => t.level === 2).length >= 3 ? decorated.toc : [];
  const [notice, setNotice] = useState<string>();
  const [zoom, setZoom] = useState<LightboxImage | null>(null);

  const order = readingOrder(car.id);
  const at = order.findIndex((o) => o.post.slug === meta.slug);
  const prev = order[at - 1]?.post;
  const next = order[at + 1]?.post;
  const section = order[at]?.section;

  useOverflowHints(bodyRef, decorated?.html);
  useModelViewers(bodyRef, decorated?.html);
  useFlushCalcs(bodyRef, decorated?.html);
  useEffect(() => { rememberSheet(car.id, meta.slug); }, [car.id, meta.slug]);
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(undefined), 1800);
    return () => clearTimeout(t);
  }, [notice]);

  // Delegated clicks in the post body: in-app links, heading anchors (copy
  // link), code copy buttons and figure zoom.
  const onBodyClick = (e: React.MouseEvent) => {
    const target = e.target as HTMLElement;
    const copy = target.closest<HTMLButtonElement>('[data-copy-code]');
    if (copy) {
      const code = copy.closest('.code-block')?.querySelector('code')?.textContent ?? '';
      navigator.clipboard?.writeText(code).then(() => setNotice('Code copied'), () => setNotice('Copy failed'));
      return;
    }
    const fig = target.closest('figure');
    if (fig && (target.closest('[data-zoom]') || target.tagName === 'IMG')) {
      // Pair figures hold two cards: zoom the one that was clicked.
      const img = target.closest('.fig-card')?.querySelector('img') ?? fig.querySelector('img');
      if (img) {
        const caption = fig.querySelector('figcaption')?.textContent?.trim() ?? '';
        setZoom({ src: img.currentSrc || img.src, alt: img.alt, caption });
        return;
      }
    }
    const a = target.closest('a');
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target) return;
    const url = new URL(a.href, window.location.href);
    // other apps on the same site (Hardpoint's theory links: /hardpoint/#theory=...) load normally
    if (url.origin !== window.location.origin || !url.pathname.startsWith(import.meta.env.BASE_URL)) return;
    e.preventDefault();
    if (a.classList.contains('heading-anchor')) {
      navigate({ search, hash: url.hash }, { replace: true });
      navigator.clipboard?.writeText(url.href).then(() => setNotice('Link copied'), () => undefined);
      return;
    }
    navigate(url.pathname === window.location.pathname ? { search, hash: url.hash } : url.pathname + url.search + url.hash);
  };

  const when = meta.updated ?? meta.date;
  return (
    <>
      <div className="log-wrap">
        <article className="log-post">
          <h1>{meta.title}</h1>
          {when && <p className="log-date"><time dateTime={when}>{formatDate(when)}</time></p>}
          {decorated ? (
            <div className="prose" ref={bodyRef} onClick={onBodyClick} dangerouslySetInnerHTML={body} />
          ) : retry ? (
            <p role="alert">This post didn't download. <button type="button" className="log-retry" onClick={retry}>Try again</button></p>
          ) : (
            <SlimeLoader size={72} label="Loading post…" className="sheet-loading" />
          )}
        </article>
        {/* Everything after the body waits for it, so nothing is pushed down the page. */}
        {decorated && <aside className="log-aside" aria-label="About this post">
          <Numbers names={meta.numbers} />
          {toc.length > 0 && (
            <>
              <p className="log-aside-h">On this page</p>
              <ul>{toc.filter((t) => t.level === 2).map((t) => <li key={t.id}><Link to={{ search, hash: t.id }}>{t.text}</Link></li>)}</ul>
            </>
          )}
          {section && section.posts.length > 1 && (
            <>
              <p className="log-aside-h">{section.title}</p>
              <ul>
                {section.posts.map((p) => (
                  <li key={p.slug}>
                    {p.slug === meta.slug ? <span aria-current="page">{p.title}</span> : <Link to={postPath(car.id, p.slug)}>{p.title}</Link>}
                  </li>
                ))}
              </ul>
            </>
          )}
        </aside>}
      </div>
      {(decorated || retry) && <nav className="log-pn" aria-label="More posts">
        {prev ? <Link to={postPath(car.id, prev.slug)} rel="prev">← {prev.title}</Link> : <span />}
        {next ? <Link to={postPath(car.id, next.slug)} rel="next">{next.title} →</Link> : <span />}
      </nav>}
      <Lightbox image={zoom} onClose={() => setZoom(null)} />
      <p className="toast" role="status" aria-live="polite">{notice ?? ''}</p>
    </>
  );
};

/** Side-panel table of constants named in the post's `numbers:` frontmatter, each linked to its theory page when it has one. */
const Numbers: React.FC<{ names: string[] }> = ({ names }) => {
  const rows = names.flatMap((n) => {
    const c = a40Constants[n];
    return c ? [{ n, c }] : [];
  });
  if (!rows.length) return null;
  const groups = new Map<string, typeof rows>();
  for (const r of rows) {
    const g = r.c.group ?? '';
    groups.set(g, [...(groups.get(g) ?? []), r]);
  }
  return (
    <>
      {[...groups].map(([g, rs]) => (
        <React.Fragment key={g}>
          {g && <p className="log-aside-h">{g}</p>}
          <table className="log-numbers">
            <tbody>
              {rs.map(({ n, c }) => (
                <tr key={n}>
                  <td>{c.theory ? <a href={`/hardpoint/#theory=${c.theory}`}>{c.short ?? c.label ?? n}</a> : (c.short ?? c.label ?? n)}</td>
                  <td>{c.text}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </React.Fragment>
      ))}
      {rows.some((r) => r.c.status === 'engine') && <p className="log-aside-note">Numbers from <a href="/hardpoint/">Hardpoint</a>{hardpointCommit ? ` ${hardpointCommit}` : ''}.</p>}
    </>
  );
};

/** In-layout message for /garage/<car>/<unknown-slug>. */
const PostNotFound: React.FC<{ car: Car; slug: string }> = ({ car, slug }) => (
  <div className="log-wrap">
    <article className="log-post">
      <h1>Post not found</h1>
      <div className="prose">
        <p>
          There is no post called <code>{slug}</code> in the {car.logTitle}. It may have been renamed.
          Try the search, or go to <Link to={carPath(car.id)}>the list of posts</Link>.
        </p>
      </div>
    </article>
  </div>
);
