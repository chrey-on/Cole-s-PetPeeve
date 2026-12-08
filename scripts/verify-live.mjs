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
    viewport: { width: 390, height: 844 },
    permissions: ['camera'],
  });
  const page = await context.newPage();
  page.on('pageerror', (err) => errors.push(`PAGEERROR: ${err.message}`));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(`CONSOLE_ERR: ${msg.text()}`);
  });

  await page.goto('http://127.0.0.1:4194/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(600);

  // Dismiss welcome modal
  const startBtn = page.getByRole('button', { name: /Open Camera/i });
  await startBtn.click();
  await page.waitForTimeout(700);

  // Switch to Studio Mode for crisp, reliable visual inspection
  await page.getByRole('button', { name: /Switch to studio backdrop/i }).click();
  await page.waitForTimeout(400);

  // 1. All 6 characters in Portrait
  await page.getByRole('button', { name: /✨ All/i }).click();
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${SCREENSHOT_DIR}/v2-01-all6-portrait.png` });

  // 2. Couple Cozy Hug Skit + Hearts Weather FX
  await page.getByRole('button', { name: /^Couple$/i }).click();
  await page.getByRole('button', { name: /Cozy Hug/i }).click();
  await page.waitForTimeout(900);
  await page.screenshot({ path: `${SCREENSHOT_DIR}/v2-02-couple-hug.png` });

  // 3. Nailong Boba Milk Tea (Heart-Eyes) — isolate Nailong+You+Cole so Nailong is front & center
  await page.getByRole('button', { name: /Sunny/i }).click();
  await page.getByRole('button', { name: /Mochi/i }).click();
  await page.getByRole('button', { name: /Bruno/i }).click();
  await page.getByRole('button', { name: /^Props$/i }).click();
  await page.getByRole('button', { name: /Boba Milk Tea/i }).click();
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${SCREENSHOT_DIR}/v2-03-nailong-boba.png` });
  await page.getByRole('button', { name: /✨ All/i }).click();
  await page.waitForTimeout(400);

  // Clear prop & test Moods
  await page.getByRole('button', { name: /^Clear$/i }).click();
  await page.getByRole('button', { name: /^Moods$/i }).click();
  await page.getByRole('button', { name: /Fire Sneeze/i }).click();
  await page.waitForTimeout(400);

  // 4. Bestie Creator + Save
  await page.getByRole('button', { name: /Bestie/i }).click();
  await page.getByRole('button', { name: /Spawn Bestie into Squad/i }).click();
  await page.waitForTimeout(500);

  // 5. Party Games: Speech Bubbles + 4-Cut Photobooth + Doodle Save
  await page.getByRole('button', { name: /^Party$/i }).click();
  await page.getByRole('button', { name: /Speech Bubbles/i }).click();
  await page.waitForTimeout(500);
  await page.getByRole('button', { name: /4-Cut Strip/i }).click();
  await page.getByRole('button', { name: /^Save$/i }).waitFor({ timeout: 15000 });
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${SCREENSHOT_DIR}/v2-04-4cut-doodle.png` });
  await page.getByRole('button', { name: /^Save$/i }).click();
  await page.waitForTimeout(400);

  // 6. Landscape Widescreen Mode (844x390) + Right-side Shutter Rail
  await page.setViewportSize({ width: 844, height: 390 });
  await page.waitForTimeout(800);
  const railVisible = await page.getByTestId('landscape-shutter-rail').isVisible();
  if (!railVisible) {
    throw new Error('Expected landscape-shutter-rail to be visible in 844x390 landscape viewport');
  }
  await page.screenshot({ path: `${SCREENSHOT_DIR}/v2-05-landscape-all6.png` });

  if (errors.length > 0) {
    throw new Error(`Console/Page errors detected:\n${errors.join('\n')}`);
  }

  console.log('VERIFICATION PASSED: Portrait + Landscape + All 6 + Skits + Nailong + Bestie + 4-Cut!');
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
