// Redraws poster.webp, the picture /garage/a40/3d shows until its model is drawn.
//   npm run dev, then: node scripts/car3d/poster.mjs [address of the page]
// Needs Playwright and sharp, which aren't dependencies of the site.
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const sharp = require('sharp');

const url = process.argv[2] ?? 'http://localhost:5173/garage/a40/3d';
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1200, height: 800 }, reducedMotion: 'reduce' });
await page.goto(url);
// Only the canvas, on nothing.
await page.addStyleTag({ content: `
  html, body, .log, .c3-view { background: none !important }
  .c3-view { position: fixed !important; inset: 0; height: auto !important; z-index: 99 }
  .log-top, .c3-side, .c3-status, .c3-reset, .model-caption { visibility: hidden !important }` });
await page.waitForSelector('.is-drawn', { timeout: 60_000 });
await page.waitForFunction(() => !document.querySelector('.c3-status')?.textContent, null, { timeout: 60_000 });
await page.waitForTimeout(1500);
const png = await page.screenshot({ omitBackground: true });
await browser.close();
const { size } = await sharp(png).webp({ quality: 80 }).toFile('public/assets/garage/a40-3d/poster.webp');
console.log(`poster.webp ${Math.round(size / 1000)} kB`);
