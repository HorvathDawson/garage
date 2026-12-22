import React, { useEffect, useState } from 'react';

interface SlimeLoaderProps {
  /** Rendered width and height in px. */
  size?: number;
  /** Read out to screen readers. */
  label?: string;
  className?: string;
}

/** Loading that finishes sooner than this shows no icon at all (a flash of it reads as flicker). */
const SHOW_AFTER_MS = 600;

/**
 * Loading icon: a slime-mould network growing over a sphere
 * (scripts/slime_loader.py). Reduced motion gets the grown network, still.
 * It appears, and downloads, only once loading has taken a moment.
 */
export const SlimeLoader: React.FC<SlimeLoaderProps> = ({ size = 96, label = 'Loading…', className }) => {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setShow(true), SHOW_AFTER_MS);
    return () => clearTimeout(t);
  }, []);
  return (
    <span className={['slime-loader', className].filter(Boolean).join(' ')} role="status" style={{ minHeight: size }}>
      {show && (
        <>
          <picture>
            <source srcSet="/garage/assets/loader/slime-static.svg" media="(prefers-reduced-motion: reduce)" />
            <img src="/garage/assets/loader/slime.svg" width={size} height={size} alt="" />
          </picture>
          <span className="sr-only">{label}</span>
        </>
      )}
    </span>
  );
};

/** Full-screen version for route chunks that are still loading. */
export const PageLoader: React.FC = () => (
  <div className="page-loader">
    <SlimeLoader size={120} />
  </div>
);
