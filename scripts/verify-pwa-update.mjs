import { spawn, execSync } from 'node:child_process';
import net from 'node:net';
import { chromium } from 'playwright-core';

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

  // 1. Seed simulated installed v1 state (old cache + existing snap in localStorage, no v6 SW yet)
  await page.goto('http://127.0.0.1:4194/', { waitUntil: 'networkidle' });
  await page.evaluate(async () => {
    const regs = await navigator.serviceWorker.getRegistrations();
    await Promise.all(regs.map((r) => r.unregister()));
    const keys = await caches.keys();
    await Promise.all(keys.map((k) => caches.delete(k)));
    const oldCache = await caches.open('coles-petpeeve-v5');
    await oldCache.put('./', new Response('old-v1-html'));
    localStorage.setItem(
      'coles_petpeeve_snaps_v1',
      JSON.stringify([{ id: 'seed-snap-1', createdAt: 1700000000000, dataUrl: 'data:image/png;base64,iVBORw0KGgo=' }])
    );
  });

  // 2. Reload so v2 SW installs, activates, purges v5, and claims clients
  await page.reload({ waitUntil: 'networkidle' });
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.waitForTimeout(800);

  const pwaCheck = await page.evaluate(async () => {
    const keys = await caches.keys();
    const reg = await navigator.serviceWorker.getRegistration();
    const snapsRaw = localStorage.getItem('coles_petpeeve_snaps_v1');
    const manifestResp = await fetch('./manifest.webmanifest');
    const manifest = await manifestResp.json();
    return {
      keys,
      hasController: Boolean(navigator.serviceWorker.controller),
      activeScript: reg?.active?.scriptURL || null,
      snapsRaw,
      orientation: manifest.orientation,
    };
  });

  if (pwaCheck.keys.includes('coles-petpeeve-v5')) {
    throw new Error(`Old v5 cache was NOT purged! Keys: ${pwaCheck.keys.join(', ')}`);
  }
  if (!pwaCheck.keys.includes('coles-petpeeve-v6')) {
    throw new Error(`New v6 cache missing! Keys: ${pwaCheck.keys.join(', ')}`);
  }
  if (!pwaCheck.snapsRaw || !pwaCheck.snapsRaw.includes('seed-snap-1')) {
    throw new Error('User snaps in localStorage were lost during PWA update!');
  }
  if (pwaCheck.orientation !== 'any') {
    throw new Error(`Expected manifest orientation "any", got "${pwaCheck.orientation}"`);
  }

  // 3. Test offline reload (installed app with no network)
  await context.setOffline(true);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1000);

  const offlineCanvasCount = await page.locator('canvas').count();
  if (offlineCanvasCount < 1) {
    throw new Error('App failed to render 3D canvas while offline!');
  }

  if (errors.length > 0) {
    throw new Error(`PWA Update/Offline errors detected:\n${errors.join('\n')}`);
  }

  console.log('PWA UPDATE VERIFICATION PASSED:', {
    caches: pwaCheck.keys,
    orientation: pwaCheck.orientation,
    snapsPreserved: true,
    offlineBootOk: true,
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
