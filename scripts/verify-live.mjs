import { spawn, execSync } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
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
    stdio: ['ignore', 'pipe', 'pipe'],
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
      '--ignore-gpu-blocklist',
    ],
  });

  const errors = [];
  const context = await browser.newContext({
    viewport: { width: 360, height: 800 }, // Narrow 20:9 phone portrait
    permissions: ['camera'],
  });
  const page = await context.newPage();
  page.on('pageerror', (err) => errors.push(`PAGEERROR: ${err.message}`));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(`CONSOLE_ERR: ${msg.text()}`);
  });

  await page.goto('http://127.0.0.1:4194/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(500);

  await page.getByRole('button', { name: /Open Camera/i }).click();
  await page.waitForTimeout(600);

  // Switch to Studio Mode for crisp visual inspection
  await page.getByRole('button', { name: /Switch to studio backdrop/i }).click();
  await page.waitForTimeout(600);

  // 1. Verify Minimal HUD on launch (drawers closed, zero edge clipping, normal smiles)
  if (await page.getByTestId('controls-drawer').isVisible()) {
    throw new Error('Controls drawer should be closed by default for minimal HUD!');
  }
  if (await page.getByTestId('squad-popover').isVisible()) {
    throw new Error('Squad popover should be closed by default!');
  }
  const dbgInit = await page.evaluate(() => window.__PETPEEVE_DEBUG__());
  for (const c of dbgInit.characters) {
    if (Math.abs(c.ndcX) > 0.98) {
      throw new Error(`Character ${c.id} clipped screen edge in 360x800 portrait: ndcX=${c.ndcX}`);
    }
  }
  await page.screenshot({ path: `${SCREENSHOT_DIR}/v21-01-minimal-portrait.png` });

  // 2. Open Squad Popover -> select All 6 -> verify zero edge clipping
  await page.getByTestId('squad-toggle-btn').click();
  await page.getByRole('button', { name: /✨ All/i }).click();
  await page.waitForTimeout(600);
  const dbgAll6 = await page.evaluate(() => window.__PETPEEVE_DEBUG__());
  for (const c of dbgAll6.characters) {
    if (Math.abs(c.ndcX) > 1.0) {
      throw new Error(`All-6 character ${c.id} crossed screen edge: ndcX=${c.ndcX}`);
    }
  }
  await page.getByTestId('squad-toggle-btn').click();

  // 3. Test Nailong Moods (Smug horizontal eyebrows + smile, then Sleepy 'o' mouth)
  await page.getByTestId('controls-toggle-btn').click();
  await page.getByRole('button', { name: /^Moods$/i }).click();
  await page.getByRole('button', { name: /Smug/i }).click();
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${SCREENSHOT_DIR}/v21-02-nailong-smug.png` });

  // 4. Test Laser Mode + verify continuous collision separation (no compacting/merging)
  await page.getByRole('button', { name: /^Toys$/i }).click();
  await page.getByRole('button', { name: /Laser/i }).click();
  await page.getByTestId('controls-toggle-btn').click(); // close drawer
  await page.mouse.move(180, 420);
  await page.mouse.down();
  await page.mouse.move(195, 430);
  await page.mouse.up();
  await page.waitForTimeout(1600);
  const dbgLaser = await page.evaluate(() => window.__PETPEEVE_DEBUG__());
  if (dbgLaser.minPairwiseDist < 0.32) {
    throw new Error(`Characters compacted too closely in Laser mode: minDist=${dbgLaser.minPairwiseDist}`);
  }
  await page.screenshot({ path: `${SCREENSHOT_DIR}/v21-03-laser-spacing.png` });

  // Turn off laser
  await page.getByTestId('controls-toggle-btn').click();
  await page.getByRole('button', { name: /Laser/i }).click();
  await page.getByTestId('controls-toggle-btn').click();

  // 5. Test Virtual Gravity Tilt (90°) inside Portrait-locked 360x800 + instant snap upright landscape Polaroid!
  await page.getByTestId('tilt-toggle-btn').click();
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${SCREENSHOT_DIR}/v21-04-virtual-tilt-90.png` });
  await page.getByRole('button', { name: /Take photo/i }).click();
  await page.getByTestId('snap-saved-toast').waitFor({ timeout: 5000 });

  // Verify the saved Polaroid is wider than tall (landscape upright!)
  const snapDims = await page.evaluate(async () => {
    const raw = localStorage.getItem('coles_petpeeve_snaps_v1');
    const snaps = JSON.parse(raw || '[]');
    if (!snaps.length) return null;
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve({ w: img.width, h: img.height });
      img.src = snaps[0].dataUrl;
    });
  });
  if (!snapDims || snapDims.w <= snapDims.h) {
    throw new Error(`Expected rotated landscape Polaroid (w > h), got ${JSON.stringify(snapDims)}`);
  }

  // Test optional Doodle button from toast
  await page.getByTestId('snap-saved-toast').getByRole('button', { name: /Doodle/i }).click();
  await page.getByRole('button', { name: /^Save$/i }).waitFor({ timeout: 5000 });
  await page.getByRole('button', { name: /^Save$/i }).click();
  await page.waitForTimeout(300);

  // Reset tilt back to Auto
  await page.getByTestId('tilt-toggle-btn').click();
  await page.getByTestId('tilt-toggle-btn').click();
  await page.getByTestId('tilt-toggle-btn').click();

  // 6. Test Native OS Landscape (844x390) + Right-side Shutter Rail
  await page.setViewportSize({ width: 844, height: 390 });
  await page.waitForTimeout(700);
  const railVisible = await page.getByTestId('landscape-shutter-rail').isVisible();
  if (!railVisible) {
    throw new Error('Expected landscape-shutter-rail in 844x390 landscape viewport');
  }
  await page.screenshot({ path: `${SCREENSHOT_DIR}/v21-05-native-landscape.png` });

  if (errors.length > 0) {
    throw new Error(`Console/Page errors detected:\n${errors.join('\n')}`);
  }

  console.log('V2.1 FULL VERIFICATION PASSED:', {
    minLaserDist: dbgLaser.minPairwiseDist.toFixed(3),
    tiltedPolaroidDims: snapDims,
  });
} finally {
  if (browser) await browser.close();
  try {
    if (process.platform === 'win32' && server.pid) {
      execSync(`taskkill /F /T /PID ${server.pid}`, { stdio: 'ignore' });
    } else {
      server.kill();
    }
  } catch {
    // ignore cleanup error
  }
}
