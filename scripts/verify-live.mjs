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

  await page.goto('http://127.0.0.1:4194/?add=Bea&s=102113', { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: /Open Camera/i }).waitFor({ timeout: 5000 });

  // Verify short share-link import + clean URL + decoded traits
  const shareCheck = await page.evaluate(() => ({
    href: window.location.href,
    besties: JSON.parse(localStorage.getItem('coles_petpeeve_besties_v1') || '[]'),
  }));
  if (shareCheck.href.includes('add=') || shareCheck.besties.length === 0 || shareCheck.besties[0].name !== 'Bea') {
    throw new Error(`Short share-link import failed: ${JSON.stringify(shareCheck)}`);
  }

  // Verify "You" -> "Ian" rename on Welcome modal
  const welcomeText = await page.locator('body').innerText();
  if (!welcomeText.includes('Ian & Cole') || welcomeText.includes('You & Cole')) {
    throw new Error(`Expected "Ian & Cole" on Welcome modal, got: ${welcomeText}`);
  }

  await page.getByRole('button', { name: /Open Camera/i }).click();
  await page.waitForTimeout(800);

  // 1. Live Camera Mode Top Bar & Footer Bounds Check (must NEVER overflow 360px)
  const uiOverflow = await page.evaluate(() => {
    const out = [];
    document.querySelectorAll('header button, footer button').forEach((btn) => {
      const r = btn.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) return;
      if (r.left < -1 || r.right > window.innerWidth + 1 || r.top < -1 || r.bottom > window.innerHeight + 1) {
        out.push({ label: btn.getAttribute('aria-label') || btn.textContent, left: r.left, right: r.right });
      }
    });
    return out;
  });
  if (uiOverflow.length > 0) {
    throw new Error(`UI overflowed 360x800 viewport: ${JSON.stringify(uiOverflow)}`);
  }
  await page.screenshot({ path: `${SCREENSHOT_DIR}/v22-01-livecam-topbar.png` });

  // 2. Camera Background/Foreground Recovery Test
  const camRecovered = await page.evaluate(async () => {
    const video = document.querySelector('video');
    if (!video || !video.srcObject) return { ok: false, reason: 'no initial srcObject' };
    const stream = video.srcObject;
    stream.getTracks().forEach((t) => t.stop());

    let visState = 'hidden';
    Object.defineProperty(document, 'visibilityState', {
      configurable: true,
      get: () => visState,
    });
    document.dispatchEvent(new Event('visibilitychange'));
    await new Promise((r) => setTimeout(r, 150));

    visState = 'visible';
    document.dispatchEvent(new Event('visibilitychange'));
    window.dispatchEvent(new Event('focus'));
    await new Promise((r) => setTimeout(r, 1000));

    const newStream = video.srcObject;
    const newTrack = newStream && 'getVideoTracks' in newStream ? newStream.getVideoTracks()[0] : null;
    return {
      ok: Boolean(newTrack && newTrack.readyState === 'live' && !video.paused),
      readyState: newTrack?.readyState || 'none',
      paused: video.paused,
    };
  });
  if (!camRecovered.ok) {
    throw new Error(`Camera failed to auto-recover after backgrounding: ${JSON.stringify(camRecovered)}`);
  }

  // Remove imported Bestie before the 4-character Boba/Cake assertions
  await page.getByTestId('squad-toggle-btn').click();
  await page.getByTestId('squad-popover').getByRole('button', { name: /Bea/i }).click();
  await page.getByTestId('squad-toggle-btn').click();

  // Switch to Studio Mode for crisp visual inspection of 3D characters
  await page.getByRole('button', { name: /Switch to studio backdrop/i }).click();
  await page.waitForTimeout(500);

  // 3. Verify Minimal HUD on launch & Default Normal Smile
  if (await page.getByTestId('controls-drawer').isVisible()) {
    throw new Error('Controls drawer should be closed by default!');
  }
  if (await page.getByTestId('squad-popover').isVisible()) {
    throw new Error('Squad popover should be closed by default!');
  }
  await page.screenshot({ path: `${SCREENSHOT_DIR}/v22-02-nailong-normal.png` });

  // 4. Verify Smug is removed + Moods apply to ALL characters
  await page.getByTestId('controls-toggle-btn').click();
  await page.getByRole('button', { name: /^Moods$/i }).click();
  if ((await page.getByRole('button', { name: /Smug/i }).count()) > 0) {
    throw new Error('Smug expression button should have been removed!');
  }
  await page.getByRole('button', { name: /Happy/i }).click();
  await page.waitForTimeout(450);
  const dbgHappy = await page.evaluate(() => window.__PETPEEVE_DEBUG__());
  if (dbgHappy.activeExpression !== 'happy') {
    throw new Error(`Expected activeExpression=happy, got ${dbgHappy.activeExpression}`);
  }
  await page.screenshot({ path: `${SCREENSHOT_DIR}/v22-03-all-happy.png` });

  // Cycle remaining moods quickly to guarantee zero shader/geometry errors
  for (const label of [/Pout/i, /Love/i, /Starry/i, /Baby Cry/i, /Sleepy/i, /Normal/i]) {
    await page.getByRole('button', { name: label }).click();
    await page.waitForTimeout(180);
  }

  // 5. Held Boba Tea & Cake (NO ground prop, NO toast, every active character holds one)
  await page.getByRole('button', { name: /^Props$/i }).click();
  await page.getByRole('button', { name: /Boba Tea/i }).click();
  await page.waitForTimeout(450);
  const dbgBoba = await page.evaluate(() => window.__PETPEEVE_DEBUG__());
  if (dbgBoba.hasGroundProp || dbgBoba.heldPropCount !== dbgBoba.characters.length || dbgBoba.heldPropCount < 4) {
    throw new Error(`Expected every active character to hold Boba and no ground prop, got ${JSON.stringify(dbgBoba)}`);
  }
  await page.screenshot({ path: `${SCREENSHOT_DIR}/v22-04-held-boba.png` });

  await page.getByRole('button', { name: /Cake/i }).click();
  await page.waitForTimeout(450);
  const dbgCake = await page.evaluate(() => window.__PETPEEVE_DEBUG__());
  if (dbgCake.hasGroundProp || dbgCake.heldPropCount !== dbgCake.characters.length || dbgCake.heldPropCount < 4) {
    throw new Error(`Expected every active character to hold Cake and no ground prop, got ${JSON.stringify(dbgCake)}`);
  }
  await page.screenshot({ path: `${SCREENSHOT_DIR}/v22-05-held-cake.png` });
  await page.getByRole('button', { name: /^Clear$/i }).click();
  await page.waitForTimeout(200);

  // 5b. Couple Skits: Hold Hands (hands clasp) & Cozy Hug (close embrace)
  await page.getByRole('button', { name: /^Couple$/i }).click();
  await page.getByRole('button', { name: /Hold Hands/i }).click();
  await page.waitForTimeout(1500);
  const dbgHold = await page.evaluate(() => window.__PETPEEVE_DEBUG__());
  if (
    dbgHold.coupleHandDist === null ||
    dbgHold.coupleHandDist >= 0.14 ||
    dbgHold.coupleBodyDist === null ||
    dbgHold.coupleBodyDist >= 0.64
  ) {
    throw new Error(
      `Hold Hands did not clasp hands cleanly: handDist=${dbgHold.coupleHandDist}, bodyDist=${dbgHold.coupleBodyDist}`
    );
  }
  await page.screenshot({ path: `${SCREENSHOT_DIR}/v24-01-hold-hands.png` });

  await page.getByRole('button', { name: /Cozy Hug/i }).click();
  await page.waitForTimeout(1500);
  const dbgHug = await page.evaluate(() => window.__PETPEEVE_DEBUG__());
  if (dbgHug.coupleBodyDist === null || dbgHug.coupleBodyDist >= 0.46) {
    throw new Error(`Cozy Hug did not embrace closely: bodyDist=${dbgHug.coupleBodyDist}`);
  }
  await page.screenshot({ path: `${SCREENSHOT_DIR}/v24-02-cozy-hug.png` });

  // 6. Spam Tap & Recall Anti-Float Check + Attached Dog Legs Check
  await page.getByRole('button', { name: /^Toys$/i }).click();
  let maxRootY = 0;
  for (let i = 0; i < 6; i++) {
    await page.getByRole('button', { name: /Recall/i }).click();
    await page.waitForTimeout(90);
    const dbg = await page.evaluate(() => window.__PETPEEVE_DEBUG__());
    for (const c of dbg.characters) {
      if (c.y > maxRootY) maxRootY = c.y;
      if (c.kind === 'puppy' && Math.abs(c.legDeltaY - 0.06) > 0.08) {
        throw new Error(`Puppy ${c.id} leg detached! legDeltaY=${c.legDeltaY}`);
      }
    }
  }
  if (maxRootY > 0.5) {
    throw new Error(`Spam Recall caused character to float too high: maxRootY=${maxRootY}`);
  }

  // 7. Ball Fetch & Return Check
  await page.getByRole('button', { name: /Ball/i }).click();
  let sawThrown = false;
  let sawCarried = false;
  for (let i = 0; i < 35; i++) {
    await page.waitForTimeout(180);
    const dbg = await page.evaluate(() => window.__PETPEEVE_DEBUG__());
    if (dbg.ballPhase === 'thrown') sawThrown = true;
    if (dbg.ballPhase === 'carried') sawCarried = true;
    if (sawCarried && (dbg.ballPhase === 'dropped' || dbg.ballPhase === null)) break;
  }
  if (!sawThrown || !sawCarried) {
    throw new Error(`Ball fetch sequence failed: sawThrown=${sawThrown}, sawCarried=${sawCarried}`);
  }

  // 8. Select All 6 + Verify "Ian" in Squad + No-Drag Check + Movement Smoothness & Laser Stress
  await page.getByTestId('controls-toggle-btn').click(); // close drawer
  await page.getByTestId('squad-toggle-btn').click();
  if ((await page.getByTestId('squad-popover').getByRole('button', { name: /Ian/i }).count()) === 0) {
    throw new Error('Expected "Ian" button in Squad popover!');
  }
  if ((await page.getByTestId('squad-popover').getByRole('button', { name: /^.*You$/i }).count()) > 0) {
    throw new Error('"You" button should have been renamed to "Ian"!');
  }
  await page.getByRole('button', { name: /✨ All/i }).click();
  await page.getByTestId('squad-toggle-btn').click();
  await page.waitForTimeout(500);

  // Try swiping horizontally across stage -> worldPos MUST stay {x: 0, y: 0}
  await page.mouse.move(180, 420);
  await page.mouse.down();
  await page.mouse.move(320, 420, { steps: 8 });
  await page.mouse.up();
  await page.waitForTimeout(200);
  const dbgNoDrag = await page.evaluate(() => window.__PETPEEVE_DEBUG__());
  if (dbgNoDrag.worldPos.x !== 0 || dbgNoDrag.worldPos.y !== 0) {
    throw new Error(`Drag should be disabled! worldPos=${JSON.stringify(dbgNoDrag.worldPos)}`);
  }

  // Movement smoothness stress: floor tap + treat + laser sweep sampled over 15 frames
  await page.mouse.click(260, 470);
  await page.getByTestId('controls-toggle-btn').click();
  await page.getByRole('button', { name: /Treat/i }).click();
  await page.getByRole('button', { name: /Laser/i }).click();
  await page.getByTestId('controls-toggle-btn').click();
  await page.mouse.move(120, 440);
  await page.mouse.down();
  await page.mouse.move(250, 455, { steps: 5 });
  await page.mouse.up();

  let prevChars = null;
  let maxYawDelta = 0;
  let maxPosStep = 0;
  let minDistStress = Infinity;
  const wrapAngle = (d) => {
    const TAU = Math.PI * 2;
    return ((((d + Math.PI) % TAU) + TAU) % TAU) - Math.PI;
  };
  for (let f = 0; f < 15; f++) {
    await page.waitForTimeout(90);
    const dbg = await page.evaluate(() => window.__PETPEEVE_DEBUG__());
    if (dbg.minPairwiseDist < minDistStress) minDistStress = dbg.minPairwiseDist;
    for (const c of dbg.characters) {
      if (Math.abs(c.ndcX) > 1.0) {
        throw new Error(`Character ${c.id} crossed screen edge during movement stress: ndcX=${c.ndcX}`);
      }
      if (prevChars) {
        const prev = prevChars.find((p) => p.id === c.id);
        if (prev) {
          const yd = Math.abs(wrapAngle(c.yaw - prev.yaw));
          const pd = Math.hypot(c.x - prev.x, c.z - prev.z);
          if (yd > maxYawDelta) maxYawDelta = yd;
          if (pd > maxPosStep) maxPosStep = pd;
        }
      }
    }
    prevChars = dbg.characters;
  }
  if (minDistStress < 0.32) {
    throw new Error(`Characters compacted too closely in movement stress: minDist=${minDistStress}`);
  }
  if (maxYawDelta >= 0.85 || maxPosStep >= 0.25) {
    throw new Error(`Movement jitter/teleport detected: maxYawDelta=${maxYawDelta}, maxPosStep=${maxPosStep}`);
  }
  const dbgLaser = await page.evaluate(() => window.__PETPEEVE_DEBUG__());
  await page.screenshot({ path: `${SCREENSHOT_DIR}/v22-06-all6-laser.png` });

  // Turn off laser
  await page.getByTestId('controls-toggle-btn').click();
  await page.getByRole('button', { name: /Laser/i }).click();
  await page.getByTestId('controls-toggle-btn').click();

  // 9. Virtual Tilt 90° + Upright Landscape Polaroid + Native 844x390 Landscape
  await page.getByTestId('tilt-toggle-btn').click();
  await page.waitForTimeout(600);
  await page.getByRole('button', { name: /Take photo/i }).click();
  await page.getByTestId('snap-saved-toast').waitFor({ timeout: 5000 });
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
    throw new Error(`Expected landscape Polaroid (w > h), got ${JSON.stringify(snapDims)}`);
  }

  // Reset tilt back to Auto & test Native Landscape 844x390
  await page.getByTestId('tilt-toggle-btn').click();
  await page.getByTestId('tilt-toggle-btn').click();
  await page.getByTestId('tilt-toggle-btn').click();
  await page.setViewportSize({ width: 844, height: 390 });
  await page.waitForTimeout(700);
  if (!(await page.getByTestId('landscape-shutter-rail').isVisible())) {
    throw new Error('Expected landscape-shutter-rail in 844x390 landscape viewport');
  }
  await page.screenshot({ path: `${SCREENSHOT_DIR}/v22-07-native-landscape.png` });

  if (errors.length > 0) {
    throw new Error(`Console/Page errors detected:\n${errors.join('\n')}`);
  }

  console.log('V2.2 FULL VERIFICATION PASSED:', {
    camRecovered,
    holdHandsDist: dbgHold.coupleHandDist?.toFixed(3),
    hugBodyDist: dbgHug.coupleBodyDist?.toFixed(3),
    maxRootY: maxRootY.toFixed(3),
    sawThrown,
    sawCarried,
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
