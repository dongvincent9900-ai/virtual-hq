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
page.on('pageerror', (e) => { errors.push(e.message); console.error('PAGEERROR', e.message); });
page.on('console', (m) => { if (m.type() === 'error') { errors.push(m.text()); console.error('CONSOLE', m.text()); } });

await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
await page.waitForFunction(() => window.__virtualHQ?.tower?.agentMeshes?.length > 0, { timeout: 90000 });
await new Promise((r) => setTimeout(r, 2800));

await page.screenshot({ path: path.join(outDir, 'building-exterior.png'), type: 'png' });
console.log('wrote building-exterior.png');

await page.evaluate(() => {
  window.__virtualHQ.demo.setEnabled(false);
  window.__virtualHQ.enterFloor('lobby');
});
await new Promise((r) => setTimeout(r, 1100));
await page.evaluate(() => {
  const hq = window.__virtualHQ;
  hq.cancelCamAnim?.();
  hq.controls.enableDamping = false;
  const avatar = hq.tower.agentMeshes.find((a) => a.userData.agentId === 'guide');
  const home = avatar.userData.homePos;
  avatar.position.set(home.x, 0.22, home.z);
  avatar.rotation.y = 0;
  Object.values(avatar.userData.actions).forEach((a) => { a.stop(); a.setEffectiveWeight(0); });
  avatar.userData.playAnim('idle', 0);
  for (let i = 0; i < 30; i++) avatar.userData.mixer.update(0.05);
  hq.camera.position.set(avatar.position.x + 0.2, 1.45, avatar.position.z + 2.4);
  hq.controls.target.set(avatar.position.x, 1.1, avatar.position.z);
  hq.camera.lookAt(avatar.position.x, 1.1, avatar.position.z);
  hq.controls.update();
  hq.renderer.render(hq.scene, hq.camera);
});
await new Promise((r) => setTimeout(r, 200));
await page.screenshot({ path: path.join(outDir, 'floor-lobby.png'), type: 'png' });
console.log('wrote floor-lobby.png');

await page.evaluate(() => window.__virtualHQ.enterFloor('coord'));
await new Promise((r) => setTimeout(r, 1100));
await page.evaluate(() => {
  const hq = window.__virtualHQ;
  hq.cancelCamAnim?.();
  hq.controls.enableDamping = false;
  const avatar = hq.tower.agentMeshes.find((a) => a.userData.agentId === 'niujinjin');
  const home = avatar.userData.homePos;
  avatar.position.set(home.x, 0.22, home.z);
  avatar.rotation.y = avatar.userData.homeFacing ?? -0.4;
  Object.values(avatar.userData.actions).forEach((a) => { a.stop(); a.setEffectiveWeight(0); });
  avatar.userData.playAnim('idle', 0);
  for (let i = 0; i < 30; i++) avatar.userData.mixer.update(0.05);
  const facing = avatar.rotation.y;
  hq.camera.position.set(
    avatar.position.x + Math.sin(facing) * 2.2,
    1.5,
    avatar.position.z + Math.cos(facing) * 2.2
  );
  hq.controls.target.set(avatar.position.x, 1.15, avatar.position.z);
  hq.camera.lookAt(avatar.position.x, 1.15, avatar.position.z);
  hq.controls.update();
  hq.renderer.render(hq.scene, hq.camera);
});
await new Promise((r) => setTimeout(r, 200));
await page.screenshot({ path: path.join(outDir, 'floor-interior.png'), type: 'png' });
console.log('wrote floor-interior.png');

console.log(errors.length ? 'errors: ' + errors.slice(0, 5).join(' | ') : 'no page errors');
await browser.close();
