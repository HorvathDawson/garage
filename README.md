# The Garage

Build and maintenance logs for Dawson Horvath's cars, published at
**[dawsonhorvath.com/garage](https://dawsonhorvath.com/garage)**:

- **[Austin Miat-A40](https://dawsonhorvath.com/garage/a40)**: an ongoing restomod of a 1950
  Austin A40 Devon on a custom ladder frame with narrowed Miata suspension and an SR20DET. Design
  sheets, a build constants file shared by the posts, suspension plots from Hardpoint, and a roadmap.
- **[Autozam AZ-1](https://dawsonhorvath.com/garage/autozam)**: maintenance and mods log for a
  mid-engine kei car.

The garage used to live in the
[portfolio-website](https://github.com/HorvathDawson/portfolio-website) repo; its history came
along with it.

## How it's served

The garage is its own Cloudflare Worker, named `garage`. The portfolio site's Worker forwards
`/garage` and `/garage/*` to it over a service binding, the same way it forwards
`/resume-generator/*` and `/papr/*`. Old `/a40/*` links are redirected by the portfolio site.

- `vite.config.ts` builds everything under `/garage/` into `dist/garage/`, so bundles and
  `public/` files are served at `/garage/assets/…` and never clash with the portfolio's
  `/assets/`.
- Loading (`vite.plugins.ts`, `src/boot.js`, `src/blog/pages.ts`): posts are turned into HTML when
  the site is built; `index.html` starts everything the opened page needs at once; links fetch their
  page on hover or touch; files that fail to download are tried again. `dist/_headers` lets browsers
  keep hashed files for good and pictures for a week. Pictures get a `?v=` version from their
  contents, so a redrawn one shows straight away under the same name.
- `worker/index.js` serves the built files and answers every other `/garage/…` page with the
  app, whose router picks the car, post or roadmap.
- The build also writes `/garage/sitemap.xml`; the portfolio's `robots.txt` lists it.

## Running it locally

```sh
npm install
npm run dev      # dev server; open http://localhost:5173/garage/
npm run build    # checks constants and the roadmap, type-checks, builds to dist/garage/
npm run lint
npm run preview  # build, then serve through the Worker (wrangler dev)
```

The links back to the portfolio (`← Portfolio`) go to `/`, which only exists on
dawsonhorvath.com.

## Where things are

- `content/<car>/`: each car's `car.json` and its posts. See [content/README.md](content/README.md)
  for how to write a post.
- `content/a40/constants.yaml`: the A40's build numbers. `scripts/a40_constants.py` turns them
  into `src/blog/a40-constants.generated.json`; `npm run build` refuses to build if that file is
  stale or a post uses a constant that doesn't exist.
- `scripts/`: the A40 constants and dash scripts (Python), the Hardpoint plot generator
  (`scripts/hardpoint/`, run by `npm run build`; the engine is the `vendor/hardpoint` submodule) and the build checks.
- `content/models/models.json`: the models at `/garage/models`. Each `id` needs `<id>.step`, `<id>.stl` and `<id>.webp`
  in `public/assets/garage/models/` (the build fails if one is missing). `mesh: true` means STL only; `inCar: true` adds
  `<id>-in-a40.step`. Only our own models go here, and the A40's own cleaned body scans: no bought scan files, no
  downloaded CAD, also inside combined files.
- `content/<car>/car3d.json`: the 3D page at `/garage/<car>/3d`: the car's systems, their words, links and parts. It follows
  the car's current CAD, and each system's `note` says what isn't settled. The meshes are `public/assets/garage/a40-3d/*.bin`. To
  swap a part, put its new STL (in the car's origin) in the parts folder and run
  `node scripts/car3d/pack.mjs <parts folder> <file>`, e.g. `frame`. Same rules as the models above, except
  the BRZ steering column, a free download that is only on this page. The engine
  is only ever the plain shape in `engine-plain`, never a detailed model. `car3d-motion.json` is the solved wheel travel. After a visible change, redraw the loading picture with
  `node scripts/car3d/poster.mjs` while `npm run dev` runs.
- `content/a40/hardpoint/`: the A40 suspension design (hardpoints + setup), the source of truth for Hardpoint.
- `src/blog/`: the garage app (selector, logs, roadmap). `src/components/`, `src/utils/` and
  `src/data/site.ts` are small pieces copied from the portfolio site.
- `public/assets/`: car art, post images and plots, served at `/garage/assets/`.
- `tickets/`: Markdown work tickets (A40, GAR, FUT); see [tickets/README.md](tickets/README.md).

## Deploying

GitHub Actions builds every push and pull request (`.github/workflows/build.yml`), the same
way the [papr](https://github.com/HorvathDawson/papr) repo does, so later jobs (such as
building the A40 dash firmware) can sit beside the site build.

- **main** deploys the `garage` Worker. The name matters: the portfolio site's service
  binding refers to it.
- **Pull requests** upload a preview version and comment its URL
  (`https://pr-<number>-garage.<account>.workers.dev/garage/`).

Both need one repository secret, `CLOUDFLARE_API_TOKEN` (a token with Workers edit access);
the account id is in `wrangler.jsonc`. Until the secret exists the workflow only builds. The first deploy
from main creates the Worker; previews work after that.
