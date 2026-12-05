import { FILTER_MAP, type FilterId } from '../data/filters';
import type { StudioBackdropId } from '../components/CameraOverlayHud';

export interface CompositeCaptureOptions {
  video: HTMLVideoElement | null;
  webglCanvas: HTMLCanvasElement;
  viewportEl: HTMLElement;
  filterId: FilterId;
  mirrored: boolean;
  studioMode: boolean;
  studioBackdrop: StudioBackdropId;
  polaroidFrame: boolean;
}

const STUDIO_GRADIENTS: Record<StudioBackdropId, [string, string, string]> = {
  daylight: ['#bae6fd', '#fef9c3', '#bef264'],
  cafe: ['#fed7aa', '#fde68a', '#d6a374'],
  night: ['#1e1b4b', '#312e81', '#1e293b']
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

export async function captureCompositePng(opts: CompositeCaptureOptions): Promise<string> {
  const rect = opts.viewportEl.getBoundingClientRect();
  const dpr = 2;
  const cw = Math.max(320, Math.round(rect.width * dpr));
  const ch = Math.max(480, Math.round(rect.height * dpr));

  const pad = opts.polaroidFrame ? Math.round(cw * 0.055) : 0;
  const bottomPad = opts.polaroidFrame ? Math.round(ch * 0.13) : 0;

  const out = document.createElement('canvas');
  out.width = cw + pad * 2;
  out.height = ch + pad + bottomPad;
  const ctx = out.getContext('2d');
  if (!ctx) throw new Error('Could not create 2D capture context');

  if (opts.polaroidFrame) {
    ctx.fillStyle = '#fffdf9';
    ctx.fillRect(0, 0, out.width, out.height);
  }

  ctx.save();
  ctx.translate(pad, pad);
  ctx.beginPath();
  ctx.rect(0, 0, cw, ch);
  ctx.clip();

  const flt = FILTER_MAP[opts.filterId];
  const hasVideo =
    !opts.studioMode &&
    opts.video &&
    opts.video.readyState >= 2 &&
    opts.video.videoWidth > 0;

  if (hasVideo && opts.video) {
    drawVideoCover(ctx, opts.video, cw, ch, opts.mirrored, flt.cssFilter);
  } else {
    const [top, mid, bot] = STUDIO_GRADIENTS[opts.studioBackdrop];
    const grad = ctx.createLinearGradient(0, 0, 0, ch);
    grad.addColorStop(0, top);
    grad.addColorStop(0.48, mid);
    grad.addColorStop(1, bot);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, cw, ch);
  }

  // Draw transparent Three.js WebGL layer cleanly on top
  ctx.drawImage(opts.webglCanvas, 0, 0, cw, ch);
  ctx.restore();

  if (opts.polaroidFrame) {
    ctx.fillStyle = '#3b2314';
    ctx.font = `700 ${Math.round(cw * 0.044)}px Fredoka, Nunito, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText("Cole's PetPeeve \u2665", out.width / 2, ch + pad + bottomPad * 0.52);

    ctx.fillStyle = '#78716c';
    ctx.font = `600 ${Math.round(cw * 0.026)}px Nunito, sans-serif`;
    const dateStr = new Date().toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
    ctx.fillText(dateStr, out.width / 2, ch + pad + bottomPad * 0.8);
  }

  return out.toDataURL('image/png');
}

export async function saveOrShareDataUrl(dataUrl: string, filename: string): Promise<void> {
  const isCoarsePointer =
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(pointer: coarse)').matches;

  if (isCoarsePointer && navigator.share && navigator.canShare) {
    try {
      const res = await fetch(dataUrl);
      const blob = await res.blob();
      const file = new File([blob], filename, { type: 'image/png' });
      if (navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: "Cole's PetPeeve"
        });
        return;
      }
    } catch {
      // Fall back to direct anchor download if share sheet cancelled
    }
  }

  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}
