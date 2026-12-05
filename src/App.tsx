import React, { useEffect, useRef, useState, useCallback } from 'react';
import type { SquadMode } from './data/dogs';
import { FILTER_MAP, type FilterId } from './data/filters';
import type { AccessoryId } from './three/accessories';
import { PetSceneManager, type ScreenFxEvent } from './three/petScene';
import {
  startCameraStream,
  stopCameraStream,
  type CameraFacing
} from './services/cameraService';
import { captureCompositePng, drawVideoCover, saveOrShareDataUrl } from './services/captureComposite';
import { loadSnaps, saveSnap, deleteSnap, type SavedSnap } from './services/galleryStore';
import { soundEngine } from './services/soundEngine';
import {
  CameraTopBar,
  ScreenFxLayer,
  type StudioBackdropId
} from './components/CameraOverlayHud';
import { ControlTray, type TrayTab } from './components/ControlTray';
import { GalleryModal } from './components/GalleryModal';
import { WelcomeModal } from './components/WelcomeModal';

const STUDIO_CLASSES: Record<StudioBackdropId, string> = {
  daylight: 'bg-gradient-to-b from-sky-200 via-amber-100 to-lime-300',
  cafe: 'bg-gradient-to-b from-orange-200 via-amber-200 to-amber-700',
  night: 'bg-gradient-to-b from-indigo-950 via-indigo-900 to-slate-800'
};

export default function App() {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const threeMountRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const sceneRef = useRef<PetSceneManager | null>(null);
  const recorderRef = useRef<{
    mediaRecorder: MediaRecorder;
    rafId: number;
    chunks: BlobPart[];
  } | null>(null);
  const pinchStartRef = useRef<{ dist: number; scale: number } | null>(null);
  const justPinchedRef = useRef(false);
  const fxIdRef = useRef(0);

  const [showWelcome, setShowWelcome] = useState<boolean>(() => {
    try {
      return !localStorage.getItem('coles_petpeeve_seen_welcome');
    } catch {
      return true;
    }
  });
  const [squad, setSquad] = useState<SquadMode>('sunny');
  const [accessory, setAccessory] = useState<AccessoryId>('beret');
  const [filterId, setFilterId] = useState<FilterId>('ghibli');
  const [dogScale, setDogScale] = useState<number>(1.0);
  const [floorOffset, setFloorOffset] = useState<number>(0);
  const [facingMode, setFacingMode] = useState<CameraFacing>('environment');
  const [cameraActive, setCameraActive] = useState<boolean>(false);
  const [studioMode, setStudioMode] = useState<boolean>(false);
  const [studioBackdrop, setStudioBackdrop] = useState<StudioBackdropId>('daylight');
  const [muted, setMuted] = useState<boolean>(false);
  const [openTab, setOpenTab] = useState<TrayTab>(null);
  const [polaroidFrame, setPolaroidFrame] = useState<boolean>(true);
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [flashActive, setFlashActive] = useState<boolean>(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [lovePoints, setLovePoints] = useState<number>(0);
  const [snaps, setSnaps] = useState<SavedSnap[]>(() => loadSnaps());
  const [galleryOpen, setGalleryOpen] = useState<boolean>(false);
  const [fxItems, setFxItems] = useState<(ScreenFxEvent & { id: number })[]>([]);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 2200);
  }, []);

  const pushFx = useCallback((fx: ScreenFxEvent) => {
    const id = ++fxIdRef.current;
    setFxItems((prev) => [...prev.slice(-16), { ...fx, id }]);
    window.setTimeout(() => {
      setFxItems((prev) => prev.filter((item) => item.id !== id));
    }, 1150);
  }, []);

  // Initialize Three.js PetSceneManager
  useEffect(() => {
    const mount = threeMountRef.current;
    if (!mount) return;

    const manager = new PetSceneManager(mount, {
      onFx: pushFx,
      onPet: () => {
        setLovePoints((p) => p + 1);
        soundEngine.playPetChime();
      },
      onToyCatch: () => {
        setLovePoints((p) => p + 2);
        soundEngine.playToyCatch();
      },
      onReady: (loadedBreeds) => {
        (window as unknown as {
          __PETPEEVE_READY__?: string[];
          __PETPEEVE_DEBUG__?: () => unknown;
        }).__PETPEEVE_READY__ = loadedBreeds;
        (window as unknown as {
          __PETPEEVE_DEBUG__?: () => unknown;
        }).__PETPEEVE_DEBUG__ = () => manager.getDebugState();
      }
    });
    sceneRef.current = manager;

    const onResize = () => manager.resize();
    window.addEventListener('resize', onResize);
    const ro = new ResizeObserver(onResize);
    ro.observe(mount);

    return () => {
      window.removeEventListener('resize', onResize);
      ro.disconnect();
      manager.dispose();
      sceneRef.current = null;
    };
  }, [pushFx]);

  // Sync reactive state into Three.js scene
  useEffect(() => {
    sceneRef.current?.setSquad(squad);
  }, [squad]);

  useEffect(() => {
    sceneRef.current?.setAccessory(accessory);
  }, [accessory]);

  useEffect(() => {
    sceneRef.current?.setFilter(filterId);
  }, [filterId]);

  useEffect(() => {
    sceneRef.current?.setDogScale(dogScale);
  }, [dogScale]);

  useEffect(() => {
    sceneRef.current?.setFloorOffset(floorOffset);
  }, [floorOffset]);

  // Manage live camera stream
  useEffect(() => {
    let cancelled = false;

    async function initCam() {
      stopCameraStream(streamRef.current);
      streamRef.current = null;

      if (studioMode) {
        setCameraActive(false);
        return;
      }

      const res = await startCameraStream(facingMode);
      if (cancelled) {
        stopCameraStream(res.stream);
        return;
      }

      if (res.stream && videoRef.current) {
        streamRef.current = res.stream;
        videoRef.current.srcObject = res.stream;
        try {
          await videoRef.current.play();
        } catch {
          // Ignore autoplay interruption
        }
        setCameraActive(true);
      } else {
        setCameraActive(false);
        setStudioMode(true);
      }
    }

    void initCam();

    return () => {
      cancelled = true;
      stopCameraStream(streamRef.current);
      streamRef.current = null;
    };
  }, [facingMode, studioMode]);

  // Clean up any active recorder on unmount
  useEffect(() => {
    return () => {
      if (recorderRef.current) {
        cancelAnimationFrame(recorderRef.current.rafId);
        if (recorderRef.current.mediaRecorder.state !== 'inactive') {
          recorderRef.current.mediaRecorder.stop();
        }
        recorderRef.current = null;
      }
    };
  }, []);

  const handleToggleTab = (tab: Exclude<TrayTab, null>) => {
    setOpenTab((prev) => (prev === tab ? null : tab));
  };

  const handleSnapPhoto = async () => {
    const viewportEl = viewportRef.current;
    const webglCanvas = sceneRef.current?.getCanvas();
    if (!viewportEl || !webglCanvas) return;

    soundEngine.playShutter();
    setFlashActive(true);
    window.setTimeout(() => setFlashActive(false), 140);

    try {
      const dataUrl = await captureCompositePng({
        video: videoRef.current,
        webglCanvas,
        viewportEl,
        filterId,
        mirrored: facingMode === 'user',
        studioMode,
        studioBackdrop,
        polaroidFrame
      });
      const updated = saveSnap(dataUrl);
      setSnaps(updated);
      await saveOrShareDataUrl(dataUrl, `coles-petpeeve-${Date.now()}.png`);
      showToast('Snap saved!');
    } catch {
      showToast('Could not capture photo');
    }
  };

  const handleToggleRecord = () => {
    if (isRecording && recorderRef.current) {
      cancelAnimationFrame(recorderRef.current.rafId);
      recorderRef.current.mediaRecorder.stop();
      setIsRecording(false);
      return;
    }

    const viewportEl = viewportRef.current;
    const webglCanvas = sceneRef.current?.getCanvas();
    if (!viewportEl || !webglCanvas || typeof MediaRecorder === 'undefined') {
      showToast('Video recording unsupported on this browser');
      return;
    }

    const rect = viewportEl.getBoundingClientRect();
    const recCanvas = document.createElement('canvas');
    recCanvas.width = Math.max(320, Math.round(rect.width));
    recCanvas.height = Math.max(480, Math.round(rect.height));
    const ctx = recCanvas.getContext('2d');
    if (!ctx) return;

    const flt = FILTER_MAP[filterId];
    const chunks: BlobPart[] = [];
    const stream = recCanvas.captureStream(30);
    const preferredMimes = ['video/webm;codecs=vp9', 'video/webm', 'video/mp4'];
    const supportedMime = preferredMimes.find((m) => MediaRecorder.isTypeSupported(m));
    const mediaRecorder = supportedMime
      ? new MediaRecorder(stream, { mimeType: supportedMime })
      : new MediaRecorder(stream);

    mediaRecorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunks.push(e.data);
    };
    mediaRecorder.onstop = () => {
      const mimeType = mediaRecorder.mimeType || supportedMime || 'video/webm';
      const ext = mimeType.includes('mp4') ? 'mp4' : 'webm';
      const blob = new Blob(chunks, { type: mimeType });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `coles-petpeeve-${Date.now()}.${ext}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      recorderRef.current = null;
      showToast('Video clip saved!');
    };

    const drawFrame = () => {
      const w = recCanvas.width;
      const h = recCanvas.height;
      const hasVideo =
        !studioMode &&
        videoRef.current &&
        videoRef.current.readyState >= 2 &&
        videoRef.current.videoWidth > 0;

      if (hasVideo && videoRef.current) {
        drawVideoCover(ctx, videoRef.current, w, h, facingMode === 'user', flt.cssFilter);
      } else {
        ctx.fillStyle = studioBackdrop === 'night' ? '#1e1b4b' : '#fef9c3';
        ctx.fillRect(0, 0, w, h);
      }
      ctx.drawImage(webglCanvas, 0, 0, w, h);

      if (recorderRef.current) {
        recorderRef.current.rafId = requestAnimationFrame(drawFrame);
      }
    };

    mediaRecorder.start(200);
    setIsRecording(true);
    const rafId = requestAnimationFrame(drawFrame);
    recorderRef.current = { mediaRecorder, rafId, chunks };
  };

  const handleStageClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (justPinchedRef.current) return;
    sceneRef.current?.handleTap(e.clientX, e.clientY);
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      pinchStartRef.current = { dist: Math.hypot(dx, dy), scale: dogScale };
      justPinchedRef.current = true;
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2 && pinchStartRef.current) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const dist = Math.hypot(dx, dy);
      const ratio = dist / Math.max(20, pinchStartRef.current.dist);
      const next = Math.min(1.8, Math.max(0.4, pinchStartRef.current.scale * ratio));
      setDogScale(Number(next.toFixed(2)));
    }
  };

  const handleTouchEnd = () => {
    if (pinchStartRef.current) {
      pinchStartRef.current = null;
      window.setTimeout(() => {
        justPinchedRef.current = false;
      }, 250);
    }
  };

  const activeFilter = FILTER_MAP[filterId];

  return (
    <main className="relative w-full h-dvh bg-stone-950 flex items-center justify-center overflow-hidden">
      <div
        ref={viewportRef}
        className={`relative w-full h-full max-w-[460px] overflow-hidden flex flex-col justify-between ${
          studioMode ? STUDIO_CLASSES[studioBackdrop] : 'bg-stone-950'
        }`}
      >
        {/* Live Camera Video Feed (hidden in Studio Mode) */}
        <video
          ref={videoRef}
          playsInline
          muted
          autoPlay
          style={{
            filter: activeFilter.cssFilter,
            transform: facingMode === 'user' ? 'scaleX(-1)' : undefined
          }}
          className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-200 ${
            studioMode || !cameraActive ? 'opacity-0 pointer-events-none' : 'opacity-100'
          }`}
        />

        {/* Transparent Three.js WebGL Stage (only dogs, toys & soft shadow) */}
        <div
          ref={threeMountRef}
          onClick={handleStageClick}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          className="absolute inset-0 z-10 cursor-pointer"
        />

        {/* Floating Screen-Space Hearts, Sparkles & Tap Ripples */}
        <ScreenFxLayer items={fxItems} />

        {/* Camera Shutter Flash */}
        {flashActive && (
          <div className="pointer-events-none absolute inset-0 z-30 bg-white/85 transition-opacity" />
        )}

        {/* Toast Notification */}
        {toastMsg && (
          <div className="pointer-events-none absolute top-20 left-1/2 -translate-x-1/2 z-30 rounded-full bg-stone-950/80 text-white text-xs font-bold px-3.5 py-1.5 border border-white/15 shadow-lg">
            {toastMsg}
          </div>
        )}

        {/* Top HUD Bar */}
        <CameraTopBar
          squad={squad}
          onSelectSquad={setSquad}
          studioMode={studioMode}
          onToggleStudio={() => setStudioMode((v) => !v)}
          studioBackdrop={studioBackdrop}
          onCycleStudioBackdrop={() =>
            setStudioBackdrop((b) =>
              b === 'daylight' ? 'cafe' : b === 'cafe' ? 'night' : 'daylight'
            )
          }
          onFlipCamera={() =>
            setFacingMode((m) => (m === 'environment' ? 'user' : 'environment'))
          }
          muted={muted}
          onToggleMute={() => {
            const next = !muted;
            setMuted(next);
            soundEngine.setMuted(next);
          }}
          lovePoints={lovePoints}
          cameraActive={cameraActive}
        />

        {/* Bottom Controls & Shutter */}
        <ControlTray
          openTab={openTab}
          onToggleTab={handleToggleTab}
          onTossBall={() => {
            sceneRef.current?.tossToy('ball');
            soundEngine.playWhistle();
          }}
          onTossTreat={() => {
            sceneRef.current?.tossToy('treat');
            soundEngine.playWhistle();
          }}
          onWhistlePose={() => {
            sceneRef.current?.whistlePose();
            soundEngine.playWhistle();
          }}
          accessory={accessory}
          onSelectAccessory={setAccessory}
          filterId={filterId}
          onSelectFilter={setFilterId}
          dogScale={dogScale}
          onChangeDogScale={setDogScale}
          floorOffset={floorOffset}
          onChangeFloorOffset={setFloorOffset}
          polaroidFrame={polaroidFrame}
          onTogglePolaroid={() => setPolaroidFrame((v) => !v)}
          onSnapPhoto={() => void handleSnapPhoto()}
          isRecording={isRecording}
          onToggleRecord={handleToggleRecord}
          snapCount={snaps.length}
          latestSnapThumb={snaps[0]?.dataUrl || null}
          onOpenGallery={() => setGalleryOpen(true)}
        />
      </div>

      {galleryOpen && (
        <GalleryModal
          snaps={snaps}
          onClose={() => setGalleryOpen(false)}
          onDownload={(snap) => void saveOrShareDataUrl(snap.dataUrl, `${snap.id}.png`)}
          onDelete={(id) => setSnaps(deleteSnap(id))}
        />
      )}

      {showWelcome && (
        <WelcomeModal
          onStart={() => {
            try {
              localStorage.setItem('coles_petpeeve_seen_welcome', '1');
            } catch {
              // Ignore storage errors
            }
            setShowWelcome(false);
            soundEngine.playPetChime();
          }}
        />
      )}
    </main>
  );
}
