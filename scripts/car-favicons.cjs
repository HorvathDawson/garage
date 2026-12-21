/* Makes each car's favicon from its colored art (content/<car>/car.json
   art.colored): the car cropped tight, centred on a transparent square.
   Writes public/assets/garage/favicons/<car>.png (64 px). Run by hand after the art changes:
     node scripts/car-favicons.cjs
   Needs Playwright with a Chromium (not a project dependency). */
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const root = path.join(__dirname, '..');
const outDir = path.join(root, 'public/assets/garage/favicons');

(async () => {
  fs.mkdirSync(outDir, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage();
  for (const car of fs.readdirSync(path.join(root, 'content'))) {
    const jsonPath = path.join(root, 'content', car, 'car.json');
    if (!fs.existsSync(jsonPath)) continue;
    const art = JSON.parse(fs.readFileSync(jsonPath, 'utf8')).art?.colored;
    if (!art) continue;
    const svg = fs.readFileSync(path.join(root, 'public', art.replace(/^\/garage\//, '')), 'utf8');
    for (const size of [64]) {
      await page.setViewportSize({ width: size, height: size });
      await page.setContent('<body style="margin:0"><canvas></canvas></body>');
      const png = await page.evaluate(async ({ svg, size }) => {
        const img = new Image();
        img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
        await img.decode();
        // Draw big, find the drawn pixels, then fit them into the square.
        const big = document.createElement('canvas');
        big.width = 1024; big.height = Math.round(1024 * img.naturalHeight / img.naturalWidth);
        const bx = big.getContext('2d');
        bx.drawImage(img, 0, 0, big.width, big.height);
        const { data } = bx.getImageData(0, 0, big.width, big.height);
        let x0 = big.width, y0 = big.height, x1 = 0, y1 = 0;
        for (let y = 0; y < big.height; y++) for (let x = 0; x < big.width; x++) {
          if (data[(y * big.width + x) * 4 + 3] > 8) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
        }
        const w = x1 - x0 + 1, h = y1 - y0 + 1, pad = size * 0.02;
        const s = (size - 2 * pad) / Math.max(w, h);
        const c = document.createElement('canvas');
        c.width = c.height = size;
        const cx = c.getContext('2d');
        cx.imageSmoothingQuality = 'high';
        cx.drawImage(big, x0, y0, w, h, (size - w * s) / 2, (size - h * s) / 2, w * s, h * s);
        return c.toDataURL('image/png');
      }, { svg, size });
      const name = `${car}.png`;
      fs.writeFileSync(path.join(outDir, name), Buffer.from(png.split(',')[1], 'base64'));
      console.log('wrote', name);
    }
  }
  await browser.close();
})();
