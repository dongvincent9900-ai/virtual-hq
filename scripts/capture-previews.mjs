import puppeteer from 'puppeteer-core';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.join(__dirname, '..', 'previews');
const url = process.env.HQ_URL || 'http://127.0.0.1:8766/';

const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: true,
  args: [
    '--no-sandbox',
    '--disable-setuid-sandbox',
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-webgl',
    '--ignore-gpu-blocklist',
    '--window-size=1440,900',
  ],
  defaultViewport: { width: 1440, height: 900, deviceScaleFactor: 1 },
});

const page = await browser.newPage();
const errors = [];
page.on('pageerror', (e) => {
  errors.push(e.message);
  console.error('PAGEERROR', e.message);
});
page.on('console', (m) => {
  if (m.type() === 'error') {
    errors.push(m.text());
    console.error('CONSOLE', m.text());
  }
});

await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
try {
  await page.waitForFunction(() => window.__virtualHQ && window.__virtualHQ.renderer, { timeout: 45000 });
} catch (e) {
  console.error('wait __virtualHQ failed', e.message);
  console.error('errors so far', errors);
  await page.screenshot({ path: path.join(outDir, 'building-exterior.png'), type: 'png' });
  await browser.close();
  process.exit(1);
}
await new Promise((r) => setTimeout(r, 3000));

await page.screenshot({ path: path.join(outDir, 'building-exterior.png'), type: 'png' });
console.log('wrote building-exterior.png');

await page.evaluate(() => {
  window.__virtualHQ.enterFloor('lobby');
});
await new Promise((r) => setTimeout(r, 2200));
await page.screenshot({ path: path.join(outDir, 'floor-lobby.png'), type: 'png' });
console.log('wrote floor-lobby.png');

await page.evaluate(() => {
  window.__virtualHQ.enterFloor('creative');
});
await new Promise((r) => setTimeout(r, 2200));
await page.screenshot({ path: path.join(outDir, 'floor-interior.png'), type: 'png' });
console.log('wrote floor-interior.png');

if (errors.length) {
  console.log('captured with errors:', errors.slice(0, 8));
} else {
  console.log('no page errors');
}

await browser.close();
