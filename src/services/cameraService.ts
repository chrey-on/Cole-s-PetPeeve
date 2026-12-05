export type CameraFacing = 'environment' | 'user';

export interface CameraStreamResult {
  stream: MediaStream | null;
  error: string | null;
}

export async function startCameraStream(
  facingMode: CameraFacing
): Promise<CameraStreamResult> {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    return {
      stream: null,
      error: 'Camera API unavailable (using Studio Mode).'
    };
  }

  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: {
        facingMode: { ideal: facingMode },
        width: { ideal: 1280 },
        height: { ideal: 720 }
      }
    });
    return { stream, error: null };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Camera permission declined';
    return { stream: null, error: msg };
  }
}

export function stopCameraStream(stream: MediaStream | null): void {
  if (!stream) return;
  for (const track of stream.getTracks()) {
    track.stop();
  }
}
