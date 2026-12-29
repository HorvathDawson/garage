// Serves the garage (dist/garage/) at /garage/. dawsonhorvath.com reaches it
// through the portfolio site's Worker, which forwards /garage and /garage/*
// here over a service binding.
//
// Built files are served as they are. Any other /garage/ address is a page
// of the app (a car, a post, the roadmap), so it gets index.html and the
// app's router takes over; unknown pages show the app's not-found page.
// On this Worker's own workers.dev address the bare root redirects to /garage.
const APP = '/garage/';
const INDEX = '/garage/index.html';
// Posts that were merged into another one.
const MOVED = { '/garage/a40/design-finalization': '/garage/a40/frame-design' };

// _headers goes by path, so a missing build file would be answered "keep this
// for a year"; browsers must ask again (its deploy may be on the way).
function missing(asset) {
  const res = new Response(asset.body, asset);
  res.headers.set('Cache-Control', 'no-store');
  return res;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/') return Response.redirect(new URL(APP, url), 302);
    const moved = MOVED[url.pathname.replace(/\/$/, '')];
    if (moved) return Response.redirect(new URL(moved, url), 301);
    // Answered here rather than with a redirect to /garage/, which would cost a round trip.
    if (url.pathname === '/garage' || url.pathname === APP) url.pathname = INDEX;

    const asset = await env.ASSETS.fetch(new Request(url, request));
    if (asset.status !== 404 || !url.pathname.startsWith(APP)) return asset;

    // A missing file (it has an extension) stays a 404; a page route gets the app.
    const last = url.pathname.slice(url.pathname.lastIndexOf('/') + 1);
    if (last.includes('.') || request.method !== 'GET' && request.method !== 'HEAD') return missing(asset);
    return env.ASSETS.fetch(new Request(new URL(INDEX, url), request));
  },
};
