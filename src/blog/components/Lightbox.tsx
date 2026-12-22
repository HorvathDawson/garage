import React, { useEffect, useRef, useState } from 'react';
import { Dialog } from './Dialog';
import { IconZoom } from './Icons';

export interface LightboxImage {
  src: string;
  alt: string;
  caption: string;
}

/**
 * Enlarged figure in a dialog. Click the image (or the button) to toggle
 * between fit-to-screen and full size; the full-size view scrolls. The
 * browser's Back button closes it rather than leaving the page.
 */
export const Lightbox: React.FC<{ image: LightboxImage | null; onClose: () => void }> = ({ image, onClose }) => {
  const [zoomed, setZoomed] = useState(false);
  const close = () => { setZoomed(false); onClose(); };
  const open = Boolean(image);
  const closeRef = useRef(close);
  useEffect(() => { closeRef.current = close; });

  // An open figure gets its own history entry (same page, same router state) for Back to
  // use up. Closing it any other way takes that entry off again.
  useEffect(() => {
    if (!open) return;
    let wentBack = false;
    const onPop = () => { wentBack = true; closeRef.current(); };
    window.history.pushState({ ...window.history.state, lightbox: true }, '');
    window.addEventListener('popstate', onPop);
    return () => {
      window.removeEventListener('popstate', onPop);
      if (!wentBack && window.history.state?.lightbox) window.history.back();
    };
  }, [open]);

  return (
    <Dialog open={open} onClose={close} label={image?.alt || 'Figure'} title="Figure" variant="lightbox">
      {image && (
        <>
          <div className={`lightbox-stage${zoomed ? ' is-zoomed' : ''}`}>
            <img src={image.src} alt={image.alt} onClick={() => setZoomed((z) => !z)} />
          </div>
          <div className="lightbox-foot">
            {image.caption && <p>{image.caption}</p>}
            <button type="button" className="btn btn--ghost" onClick={() => setZoomed((z) => !z)} aria-pressed={zoomed} data-autofocus>
              <IconZoom /> {zoomed ? 'Fit' : 'Full size'}
            </button>
          </div>
        </>
      )}
    </Dialog>
  );
};
