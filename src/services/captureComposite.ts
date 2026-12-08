import { FILTER_MAP, type FilterId } from '../data/filters';
import type { StudioBackdropId } from '../components/CameraOverlayHud';
import type { VirtualTiltDeg } from '../three/petScene';

export interface SpeechBubbleBake {
  x: number;
  y: number;
  text: string;
}

export interface CompositeCaptureOptions {
  video: HTMLVideoElement | null;
  webglCanvas: HTMLCanvasElement;
  viewportEl: HTMLElement;
  filterId: FilterId;
  mirrored: boolean;
  studioMode: boolean;
  studioBackdrop: StudioBackdropId;
  polaroidFrame: boolean;
  speechBubbles?: SpeechBubbleBake[];
  virtualTilt?: VirtualTiltDeg;
}

const STUDIO_GRADIENTS: Record<StudioBackdropId, [string, string, string]> = {
  daylight: ['#bae6fd', '#fef9c3', '#bef264'],
  cafe: ['#fed7aa', '#fde68a', '#d6a374'],
  night: ['#1e1b4b', '#312e81', '#1e293b'],
};

export function drawVideoCover(
  ctx: CanvasRenderingContext2D,
  video: HTMLVideoElement,
  targetW: number,
  targetH: number,
  mirrored: boolean,
  cssFilter: string
): void {
  const vw = video.videoWidth || targetW;
  const vh = video.videoHeight || targetH;
  const videoRatio = vw / vh;
  const targetRatio = targetW / targetH;

  let sx = 0;
  let sy = 0;
  let sw = vw;
  let sh = vh;

  if (videoRatio > targetRatio) {
    sw = vh * targetRatio;
    sx = (vw - sw) / 2;
  } else {
    sh = vw / targetRatio;
    sy = (vh - sh) / 2;
  }

  ctx.save();
  ctx.filter = cssFilter === 'none' ? 'none' : cssFilter;
  if (mirrored) {
    ctx.translate(targetW, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(video, sx, sy, sw, sh, 0, 0, targetW, targetH);
  ctx.restore();
}

function drawSpeechBubbles(
  ctx: CanvasRenderingContext2D,
  bubbles: SpeechBubbleBake[],
  cw: number,
  ch: number,
  rectW: number,
  rectH: number
): void {
  if (bubbles.length === 0) return;
  const scaleX = cw / Math.max(1, rectW);
  const scaleY = ch / Math.max(1, rectH);
  ctx.save();
  ctx.font = 'bold 26px "Nunito", sans-serif';
  ctx.textBaseline = 'middle';

  for (const b of bubbles) {
    const px = b.x * scaleX;
    const py = b.y * scaleY;
    const metrics = ctx.measureText(b.text);
    const bw = Math.min(cw - 40, metrics.width + 36);
    const bh = 50;
    const bx = Math.max(12, Math.min(cw - bw - 12, px - bw / 2));
    const by = Math.max(12, py - bh - 12);

    ctx.fillStyle = '#fffdf7';
    ctx.strokeStyle = '#3f2618';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 22);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#3f2618';
    ctx.textAlign = 'center';
    ctx.fillText(b.text, bx + bw / 2, by + bh / 2);
  }
  ctx.restore();
}

export async function captureCompositePng(opts: CompositeCaptureOptions): Promise<string> {
  const rect = opts.viewportEl.getBoundingClientRect();
  const dpr = 2;
  const cw = Math.max(320, Math.round(rect.width * dpr));
  const ch = Math.max(240, Math.round(rect.height * dpr));

  // Render raw unframed viewport first
  const rawCanvas = document.createElement('canvas');
  rawCanvas.width = cw;
  rawCanvas.height = ch;
  const rawCtx = rawCanvas.getContext('2d');
  if (!rawCtx) return '';

  const filterPreset = FILTER_MAP[opts.filterId];
  const hasLiveVideo =
    !opts.studioMode &&
    opts.video &&
    opts.video.readyState >= 2 &&
    opts.video.videoWidth > 0;

  if (hasLiveVideo && opts.video) {
    drawVideoCover(rawCtx, opts.video, cw, ch, opts.mirrored, filterPreset.cssFilter);
  } else {
    const [topCol, midCol, botCol] = STUDIO_GRADIENTS[opts.studioBackdrop];
    const grad = rawCtx.createLinearGradient(0, 0, 0, ch);
    grad.addColorStop(0, topCol);
    grad.addColorStop(0.62, midCol);
    grad.addColorStop(1, botCol);
    rawCtx.fillStyle = grad;
    rawCtx.fillRect(0, 0, cw, ch);
  }

  rawCtx.drawImage(opts.webglCanvas, 0, 0, cw, ch);

  if (opts.speechBubbles && opts.speechBubbles.length > 0) {
    drawSpeechBubbles(rawCtx, opts.speechBubbles, cw, ch, rect.width, rect.height);
  }

  // Rotate upright if captured with gravity/virtual landscape tilt
  const tilt = opts.virtualTilt ?? 0;
  let sceneCanvas = rawCanvas;
  if (tilt !== 0) {
    const rotCanvas = document.createElement('canvas');
    rotCanvas.width = ch;
    rotCanvas.height = cw;
    const rotCtx = rotCanvas.getContext('2d');
    if (rotCtx) {
      rotCtx.translate(rotCanvas.width / 2, rotCanvas.height / 2);
      rotCtx.rotate((-tilt * Math.PI) / 180);
      rotCtx.drawImage(rawCanvas, -cw / 2, -ch / 2);
      sceneCanvas = rotCanvas;
    }
  }

  const finalW = sceneCanvas.width;
  const finalH = sceneCanvas.height;
  const pad = opts.polaroidFrame ? Math.round(Math.min(finalW, finalH) * 0.055) : 0;
  const bottomPad = opts.polaroidFrame ? Math.round(Math.min(finalW, finalH) * 0.14) : 0;

  const out = document.createElement('canvas');
  out.width = finalW + pad * 2;
  out.height = finalH + pad + bottomPad;
  const ctx = out.getContext('2d');
  if (!ctx) return '';

  if (opts.polaroidFrame) {
    ctx.fillStyle = '#fffdf7';
    ctx.fillRect(0, 0, out.width, out.height);
  }

  ctx.drawImage(sceneCanvas, pad, pad);

  if (opts.polaroidFrame) {
    ctx.strokeStyle = 'rgba(28, 25, 23, 0.12)';
    ctx.lineWidth = 2;
    ctx.strokeRect(pad, pad, finalW, finalH);

    ctx.fillStyle = '#44403c';
    ctx.font = `700 ${Math.round(Math.min(finalW, finalH) * 0.04)}px "Fredoka", "Nunito", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const captionY = pad + finalH + bottomPad * 0.52;
    ctx.fillText("Cole's PetPeeve ♥", out.width / 2, captionY);
  }

  return out.toDataURL('image/png');
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function drawImageCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number
): void {
  const ir = img.width / Math.max(1, img.height);
  const tr = dw / Math.max(1, dh);
  let sx = 0;
  let sy = 0;
  let sw = img.width;
  let sh = img.height;
  if (ir > tr) {
    sw = img.height * tr;
    sx = (img.width - sw) / 2;
  } else {
    sh = img.width / tr;
    sy = (img.height - sh) / 2;
  }
  ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
}

export async function composeFourCutStrip(
  frames: string[],
  isLandscape: boolean
): Promise<string> {
  const loaded = await Promise.all(frames.slice(0, 4).map(loadImage));
  const canvas = document.createElement('canvas');

  if (isLandscape) {
    const cellW = 540;
    const cellH = 300;
    const gap = 24;
    const pad = 36;
    const footer = 92;
    canvas.width = pad * 2 + cellW * 2 + gap;
    canvas.height = pad * 2 + cellH * 2 + gap + footer;
    const ctx = canvas.getContext('2d');
    if (!ctx) return '';

    ctx.fillStyle = '#fff1f2';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    loaded.forEach((img, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = pad + col * (cellW + gap);
      const y = pad + row * (cellH + gap);
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(x, y, cellW, cellH, 16);
      ctx.clip();
      drawImageCover(ctx, img, x, y, cellW, cellH);
      ctx.restore();
      ctx.strokeStyle = '#3f2618';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(x, y, cellW, cellH, 16);
      ctx.stroke();
    });

    ctx.fillStyle = '#3f2618';
    ctx.font = '700 32px "Fredoka", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText("Cole's PetPeeve • 4-Cut Barkada ♥", canvas.width / 2, canvas.height - 46);
  } else {
    const cellW = 460;
    const cellH = 420;
    const gap = 24;
    const pad = 38;
    const footer = 104;
    canvas.width = pad * 2 + cellW;
    canvas.height = pad * 2 + cellH * loaded.length + gap * (loaded.length - 1) + footer;
    const ctx = canvas.getContext('2d');
    if (!ctx) return '';

    ctx.fillStyle = '#fff1f2';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    loaded.forEach((img, idx) => {
      const x = pad;
      const y = pad + idx * (cellH + gap);
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(x, y, cellW, cellH, 18);
      ctx.clip();
      drawImageCover(ctx, img, x, y, cellW, cellH);
      ctx.restore();
      ctx.strokeStyle = '#3f2618';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(x, y, cellW, cellH, 18);
      ctx.stroke();
    });

    ctx.fillStyle = '#3f2618';
    ctx.font = '700 30px "Fredoka", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText("Cole's PetPeeve 4-Cut ♥", canvas.width / 2, canvas.height - 54);
  }

  return canvas.toDataURL('image/png');
}

export async function saveOrShareDataUrl(dataUrl: string, filename: string): Promise<void> {
  try {
    const res = await fetch(dataUrl);
    const blob = await res.blob();
    const file = new File([blob], filename, { type: blob.type || 'image/png' });
    const nav = navigator as Navigator & {
      canShare?: (data: ShareData) => boolean;
    };
    if (nav.share && nav.canShare && nav.canShare({ files: [file] })) {
      await nav.share({
        files: [file],
        title: "Cole's PetPeeve Snap",
      });
      return;
    }
  } catch {
    // Fallback to direct anchor download
  }

  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
