import React from 'react';
import { useLocation } from 'react-router-dom';
import { HOME_URL } from '../data/site';
import { usePageMeta } from '../utils/usePageMeta';

/** Catch-all route. The host serves the app for every path, so mark these noindex. */
export const NotFound: React.FC = () => {
  const { pathname } = useLocation();
  usePageMeta({ title: 'Page not found', description: 'This page does not exist.', path: pathname, noindex: true });

  return (
    <main className="not-found">
      <h1>Page not found</h1>
      <a href={HOME_URL} className="project-cta-button button">&larr; Portfolio</a>
    </main>
  );
};
