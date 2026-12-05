import { spawn, execSync } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { chromium } from 'playwright-core';

const SCREENSHOT_DIR =
  'C:/Users/Admin/.gemini/antigravity/brain/c1c823d5-3758-418a-9f2e-ed9f56bcdd41/screenshots';
fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

function waitForPort(port, timeoutMs = 15000) {
  const start = Date.now();
  return new Promise((resolve, reject) => {
    const attempt = () => {
      const sock = net.createConnection(port, '127.0.0.1');
      sock.on('connect', () => {
        sock.destroy();
        resolve();
      });
      sock.on('error', () => {
        sock.destroy();
        if (Date.now() - start > timeoutMs) {
          reject(new Error(`Timeout waiting for port ${port}`));
        } else {
          setTimeout(attempt, 200);
        }
      });
    };
    attempt();
  });
}

const server = spawn(
  process.execPath,
  ['node_modules/vite/bin/vite.js', 'preview', '--host', '127.0.0.1', '--port', '4194', '--strictPort'],
  {
    cwd: 'D:\\Coles-PetPeeve',
    stdio: ['ignore', 'pipe', 'pipe']
  }
);
server.stderr.on('data', (d) => console.error('PREVIEW ERR:', d.toString()));

let browser;
try {
  await waitForPort(4194);
  browser = await chromium.launch({
    channel: 'msedge',
    headless: true,
    args: [
      '--use-fake-device-for-media-stream',
      '--use-fake-ui-for-media-stream',
      '--use-gl=angle',
      '--use-angle=swiftshader',
      '--enable-webgl',
      '--ignore-gpu-blocklist'
    ]
  });

  const context = await browser.newContext({
    viewport: { width: 320, height: 550 },
    deviceScaleFactor: 2,
    acceptDownloads: true
  });
  await context.grantPermissions(['camera']);

  const page = await context.newPage();
  const consoleErrors = [];
  const pageErrors = [];
  const failedRequests = [];

  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', (err) => pageErrors.push(err.message));
  page.on('response', (res) => {
    if (res.status() >= 400 && !res.url().endsWith('favicon.ico')) {
      failedRequests.push(`${res.status()} ${res.url()}`);
    }
  });

  await page.goto('http://127.0.0.1:4194/', { waitUntil: 'networkidle' });
  await page.waitForFunction(
    () => Array.isArray(window.__PETPEEVE_READY__) && window.__PETPEEVE_READY__.length === 3,
    { timeout: 25000 }
  );

  const loadedBreeds = await page.evaluate(() => window.__PETPEEVE_READY__);
  console.log('Loaded breeds:', loadedBreeds);

  // 1. Welcome modal screenshot
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'petpeeve-01-welcome.png') });
  await page.getByRole('button', { name: 'Open Camera' }).click();
  await page.waitForTimeout(450);

  // Verify live camera stream + zero horizontal overflow
  const liveCamStats = await page.evaluate(() => {
    const v = document.querySelector('video');
    return {
      videoWidth: v ? v.videoWidth : 0,
      videoHeight: v ? v.videoHeight : 0,
      overflow: document.documentElement.scrollWidth > window.innerWidth
    };
  });
  console.log('Live cam stats:', liveCamStats);
  if (liveCamStats.videoWidth <= 0) throw new Error('Live camera video stream has 0 width');
  if (liveCamStats.overflow) throw new Error('Horizontal overflow at 320x550');

  // Test tap-to-pet directly on Sunny in the center of the viewport -> love counter >= 1
  await page.mouse.click(160, 290);
  await page.waitForTimeout(300);
  const loveAfterPet = await page.evaluate(() => {
    const header = document.querySelector('header');
    return header ? header.textContent : '';
  });
  console.log('Header after pet:', loveAfterPet);
  if (!loveAfterPet || !/[1-9]/.test(loveAfterPet)) {
    throw new Error(`Expected love points >= 1 after tapping dog, got: ${loveAfterPet}`);
  }

  // Test full-screen top, bottom, and edge taps + strict in-screen clamping
  await page.mouse.click(160, 125);
  await page.waitForFunction(() => window.__PETPEEVE_DEBUG__().dogs.sunny.z <= -1.1, {
    timeout: 6000
  });
  const topWalk = await page.evaluate(() => window.__PETPEEVE_DEBUG__().dogs.sunny);
  console.log('Sunny top-tap pos:', topWalk);
  if (Math.abs(topWalk.ndcX) > 0.88) {
    throw new Error(`Sunny went off-screen on top tap: ndcX=${topWalk.ndcX}`);
  }

  await page.mouse.click(160, 415);
  await page.waitForFunction(() => window.__PETPEEVE_DEBUG__().dogs.sunny.z >= 0.4, {
    timeout: 6000
  });
  const bottomWalk = await page.evaluate(() => window.__PETPEEVE_DEBUG__().dogs.sunny);
  console.log('Sunny bottom-tap pos:', bottomWalk);
  if (Math.abs(bottomWalk.ndcX) > 0.88) {
    throw new Error(`Sunny went off-screen on bottom tap: ndcX=${bottomWalk.ndcX}`);
  }

  await page.mouse.click(10, 300);
  await page.waitForTimeout(900);
  const leftEdge = await page.evaluate(() => window.__PETPEEVE_DEBUG__().dogs.sunny);
  console.log('Sunny left-edge clamped pos:', leftEdge);
  if (Math.abs(leftEdge.ndcX) > 0.9) {
    throw new Error(`Sunny clipped past left edge: ndcX=${leftEdge.ndcX}`);
  }

  await page.mouse.click(310, 300);
  await page.waitForTimeout(1100);
  const rightEdge = await page.evaluate(() => window.__PETPEEVE_DEBUG__().dogs.sunny);
  console.log('Sunny right-edge clamped pos:', rightEdge);
  if (Math.abs(rightEdge.ndcX) > 0.9) {
    throw new Error(`Sunny clipped past right edge: ndcX=${rightEdge.ndcX}`);
  }

  // 2. Sunny on Live Camera
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'petpeeve-02-livecam-sunny.png') });

  // Test Flip Camera mirror transform and flip back
  await page.getByRole('button', { name: 'Flip Camera' }).click();
  await page.waitForTimeout(300);
  const mirroredTransform = await page.evaluate(() => document.querySelector('video')?.style.transform || '');
  console.log('Mirrored transform:', mirroredTransform);
  if (!mirroredTransform.includes('scaleX(-1)')) {
    throw new Error('Flip Camera did not mirror user video');
  }
  await page.getByRole('button', { name: 'Flip Camera' }).click();
  await page.waitForTimeout(300);

  // 3. Switch to Mochi, open Hats -> Daisy, Filters -> Cozy Cafe
  await page.getByRole('button', { name: 'Mochi' }).click();
  await page.getByRole('button', { name: 'Hats' }).click();
  await page.getByRole('button', { name: 'Daisy' }).click();
  await page.getByRole('button', { name: 'Filters' }).click();
  await page.getByRole('button', { name: 'Cozy Cafe' }).click();
  await page.waitForTimeout(450);
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'petpeeve-03-mochi-daisy.png') });

  // 4. Switch to Bruno, Shades, Night Glow
  await page.getByRole('button', { name: 'Bruno' }).click();
  await page.getByRole('button', { name: 'Hats' }).click();
  await page.getByRole('button', { name: 'Shades' }).click();
  await page.getByRole('button', { name: 'Filters' }).click();
  await page.getByRole('button', { name: 'Night Glow' }).click();
  await page.waitForTimeout(450);
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'petpeeve-04-bruno-shades.png') });

  // Test Size & Floor sliders
  await page.getByRole('button', { name: 'Size' }).click();
  await page.getByLabel('Dog Size').fill('1.3');
  await page.getByLabel('Floor Height').fill('-0.1');
  await page.waitForTimeout(200);
  const sizeText = await page.evaluate(() => document.body.innerText);
  if (!sizeText.includes('Size 1.3x')) {
    throw new Error('Size slider did not update to 1.3x');
  }
  await page.getByLabel('Dog Size').fill('1');
  await page.getByLabel('Floor Height').fill('0');

  // 5. All 3 Squad + Crown + Ghibli Day + Whistle Pose + Toss Treat + Toss Ball
  await page.getByRole('button', { name: 'All 3' }).click();
  await page.getByRole('button', { name: 'Hats' }).click();
  await page.getByRole('button', { name: 'Crown' }).click();
  await page.getByRole('button', { name: 'Filters' }).click();
  await page.getByRole('button', { name: 'Ghibli Day' }).click();
  await page.getByRole('button', { name: 'Toys' }).click();
  await page.getByRole('button', { name: 'Whistle Pose' }).click();
  await page.waitForTimeout(750);
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'petpeeve-05-all3-squad.png') });

  await page.getByRole('button', { name: 'Toss Treat' }).click();
  await page.waitForFunction(() => window.__PETPEEVE_DEBUG__().munchingCount >= 1, { timeout: 6000 });
  await page.waitForTimeout(200);
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'petpeeve-12-treat-munching.png') });
  console.log('Treat munching verified:', await page.evaluate(() => window.__PETPEEVE_DEBUG__()));

  await page.getByRole('button', { name: 'Toss Ball' }).click();
  await page.waitForFunction(() => window.__PETPEEVE_DEBUG__().ballPhase === 'carried', { timeout: 7000 });
  await page.waitForTimeout(250);
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'petpeeve-11-ball-in-mouth.png') });
  console.log('Ball carried in mouth verified:', await page.evaluate(() => window.__PETPEEVE_DEBUG__()));

  await page.waitForFunction(
    () => ['dropped', null].includes(window.__PETPEEVE_DEBUG__().ballPhase),
    { timeout: 7000 }
  );
  console.log('Ball returned and dropped verified!');

  // Close drawer & Snap Polaroid Photo
  await page.getByRole('button', { name: 'Toys' }).click();
  await page.waitForTimeout(250);

  const [download] = await Promise.all([
    page.waitForEvent('download', { timeout: 10000 }),
    page.getByRole('button', { name: 'Snap Photo' }).click()
  ]);
  const exportedPolaroidPath = path.join(SCREENSHOT_DIR, 'petpeeve-08-exported-polaroid.png');
  await download.saveAs(exportedPolaroidPath);
  const dlSize = fs.statSync(exportedPolaroidPath).size;
  console.log('Downloaded PNG size:', dlSize);
  if (dlSize < 5000) throw new Error('Captured PNG unexpectedly small');

  // 6. Open Keepsake Gallery
  await page.getByRole('button', { name: 'Open Keepsake Gallery' }).click();
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'petpeeve-06-snap-gallery.png') });
  await page.getByRole('button', { name: 'Close Gallery' }).click();

  // Check Service Worker registration
  const swReady = await page.evaluate(async () => {
    if (!('serviceWorker' in navigator)) return false;
    const reg = await navigator.serviceWorker.getRegistration();
    return Boolean(reg);
  });
  console.log('Service Worker registered:', swReady);

  // 7. Desktop 1280x800 + Studio Mode check
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.getByRole('button', { name: 'Switch to Studio Mode' }).click();
  await page.waitForTimeout(450);
  const desktopOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth
  );
  if (desktopOverflow) throw new Error('Horizontal overflow at 1280x800');
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'petpeeve-07-desktop.png') });

  if (consoleErrors.length || pageErrors.length || failedRequests.length) {
    throw new Error(
      `Runtime errors detected: console=${JSON.stringify(consoleErrors)} page=${JSON.stringify(
        pageErrors
      )} net=${JSON.stringify(failedRequests)}`
    );
  }

  console.log('ALL_CHECKS_PASSED');
} finally {
  if (browser) await browser.close();
  if (server.pid) {
    try {
      execSync(`taskkill /F /T /PID ${server.pid}`, { stdio: 'ignore' });
    } catch {}
  }
}
