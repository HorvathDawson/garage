// Render the Flying A turntable frames (needs `npm ci` for three, and Playwright).
//   python3 scripts/a40-boot-emblems/flying_a.py && node scripts/a40-boot-emblems/render.mjs flying-a 60
// Writes scripts/output/a40-dash/<model>/frames/frame-NNN.png (1920x720 x supersampling; package.py scales down).
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire(import.meta.url)('playwright');   // project or global install
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
// node render.mjs flying-a 120     -> one full turn (50 fps on the Pi) of the Flying A
// node render.mjs austin 1 200 0    -> a still of the classic emblem (after austin.py)
const model = process.argv[2] || 'flying-a';
const n = Number(process.argv[3] || 60);
const dist = Number(process.argv[4] || 330);
const sweep = Number(process.argv[5] || (n > 1 ? 360 : 0));   // degrees over the frames
const ss = Number(process.argv[6] || 3);                      // supersampling: frames are (1920x720)*ss
const out = path.join(root, `scripts/output/a40-dash/${model}/frames`);
fs.mkdirSync(out, { recursive: true });
const type = { '.html': 'text/html', '.js': 'text/javascript' };
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1920, height: 720 } });
await page.route('http://dash.local/**', (route) => {
  const f = path.join(root, decodeURIComponent(new URL(route.request().url()).pathname));
  if (!fs.existsSync(f)) return route.fulfill({ status: 404, body: '' });
  route.fulfill({ body: fs.readFileSync(f), contentType: type[path.extname(f)] || 'application/octet-stream' });
});
await page.goto(`http://dash.local/scripts/a40-boot-emblems/render.html?model=${model}&dist=${dist}&flip=${model === 'flying-a' ? 1 : 0}&ss=${ss}&finish=${process.env.FINISH || (model === 'flying-a' ? 'cast' : 'mirror')}`);
await page.waitForFunction('window.ready', null, { timeout: 120000 });
for (let i = 0; i < n; i++) {
  const url = await page.evaluate((d) => window.frame(d), n > 1 ? (sweep * i) / n : sweep);
  fs.writeFileSync(path.join(out, `frame-${String(i).padStart(3, '0')}.png`), Buffer.from(url.split(',')[1], 'base64'));
}
await browser.close();
console.log(`${n} frames -> ${out}`);
