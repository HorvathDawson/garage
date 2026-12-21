import { useEffect } from 'react';

/** The site icon from index.html, kept the first time a car page swaps it. */
let siteIcon: string | null = null;

/** Tab icon = the car's own art (made by scripts/car-favicons.cjs); back to the site icon on leaving. */
export function useCarFavicon(carId: string | undefined) {
  useEffect(() => {
    const link = document.head.querySelector<HTMLLinkElement>('link[rel="icon"]');
    if (!link || !carId) return;
    siteIcon ??= link.getAttribute('href');
    link.href = `/garage/assets/garage/favicons/${carId}.png`;
    return () => { if (siteIcon) link.setAttribute('href', siteIcon); };
  }, [carId]);
}
