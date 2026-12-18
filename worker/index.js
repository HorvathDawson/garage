// Serves the garage (dist/garage/) at /garage/. dawsonhorvath.com reaches it
// through the portfolio site's Worker, which forwards /garage and /garage/*
// here over a service binding.
//
// Built files are served as they are. Any other /garage/ address is a page
// of the app (a car, a post, the roadmap), so it gets index.html and the
// app's router takes over; unknown pages show the app's not-found page.
// On this Worker's own workers.dev address the bare root redirects to /garage.
const APP = '/garage/';

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/') return Response.redirect(new URL(APP, url), 302);
    if (url.pathname === '/garage') url.pathname = APP;

    const asset = await env.ASSETS.fetch(new Request(url, request));
    if (asset.status !== 404 || !url.pathname.startsWith(APP)) return asset;

    // A missing file (it has an extension) stays a 404; a page route gets the app.
    const last = url.pathname.slice(url.pathname.lastIndexOf('/') + 1);
    if (last.includes('.') || request.method !== 'GET' && request.method !== 'HEAD') return asset;
    return env.ASSETS.fetch(new Request(new URL(APP, url), request));
  },
};
