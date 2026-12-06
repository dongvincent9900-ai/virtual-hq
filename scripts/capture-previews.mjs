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
page.on('pageerror', (e) => console.error('PAGEERROR', e.message));
page.on('console', (m) => {
  if (m.type() === 'error') console.error('CONSOLE', m.text());
});

await page.goto(url, { waitUntil: 'networkidle0', timeout: 60000 });
await page.waitForFunction(() => window.__virtualHQ && window.__virtualHQ.renderer, { timeout: 30000 });
await new Promise((r) => setTimeout(r, 2500));

await page.screenshot({ path: path.join(outDir, 'building-exterior.png'), type: 'png' });
console.log('wrote building-exterior.png');

await page.evaluate(() => {
  window.__virtualHQ.enterFloor('creative');
});
await new Promise((r) => setTimeout(r, 1800));
await page.screenshot({ path: path.join(outDir, 'floor-interior.png'), type: 'png' });
console.log('wrote floor-interior.png');

await browser.close();
