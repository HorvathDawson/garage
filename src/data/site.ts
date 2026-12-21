// Site identity used by the garage's <head> tags (usePageMeta, index.html) and sitemap.
// The garage is served at dawsonhorvath.com/garage/, behind the portfolio site's Worker.

export const SITE_URL = 'https://dawsonhorvath.com';

export const SITE_NAME = 'Dawson Horvath';

/** The portfolio home page, which the garage links back to. */
export const HOME_URL = '/';

export const GARAGE_TITLE = 'The Garage | Dawson Horvath';
export const GARAGE_DESCRIPTION = 'Build and maintenance logs for my cars: the Austin Miat-A40 (a 1950 A40 Devon restomod) and an Autozam AZ-1.';

export const absoluteUrl = (path: string) => new URL(path, SITE_URL).href;
