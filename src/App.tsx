import { useCallback, useEffect, useRef, useState } from 'react';
import {
  type CharacterId,
  type CoupleSkitId,
  type NailongExpression,
  type PropItemId,
  type WeatherEffectId,
} from './data/dogs';
import {
  decodeBestieShareParam,
  loadBesties,
  saveBesties,
  type BestieConfig,
} from './data/besties';
import {
  MATCH_FACE_CHALLENGES,
  SPEECH_BUBBLES,
  SPOTLIGHT_PROMPTS,
  type MatchFaceChallenge,
  type SpotlightPrompt,
} from './data/prompts';
import { FILTER_MAP, type FilterId } from './data/filters';
import type { AccessoryId } from './three/accessories';
import { PetSceneManager, type ScreenFxEvent, type VirtualTiltDeg } from './three/petScene';
import {
  captureCompositePng,
  composeFourCutStrip,
  drawVideoCover,
  saveOrShareDataUrl,
  type SpeechBubbleBake,
} from './services/captureComposite';
import {
  deleteSnap,
  loadSnaps,
  saveSnap,
  updateSnap,
  type SavedSnap,
} from './services/galleryStore';
import { soundEngine } from './services/soundEngine';
import { subscribePwaUpdate, type PwaUpdateState } from './services/pwaUpdater';
import {
  CameraTopBar,
  ScreenFxLayer,
  type StudioBackdropId,
  type TiltMode,
} from './components/CameraOverlayHud';
import { ControlTray, type TrayTab } from './components/ControlTray';
import { GalleryModal } from './components/GalleryModal';
import { WelcomeModal } from './components/WelcomeModal';
import { BestieCreatorModal } from './components/BestieCreatorModal';
import { DoodleEditorModal } from './components/DoodleEditorModal';
import { SpeechBubbleOverlay } from './components/SpeechBubbleOverlay';
import { UpdateBanner } from './components/UpdateBanner';

const STUDIO_CSS: Record<StudioBackdropId, string> = {
  daylight: 'linear-gradient(180deg, #bae6fd 0%, #fef9c3 62%, #bef264 100%)',
  cafe: 'linear-gradient(180deg, #fed7aa 0%, #fde68a 62%, #d6a374 100%)',
  night: 'linear-gradient(180deg, #1e1b4b 0%, #312e81 62%, #1e293b 100%)',
};

export default function App() {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const cameraWantedRef = useRef(false);
  const cameraRestartingRef = useRef(false);
  const wasHiddenRef = useRef(false);
  const facingModeRef = useRef<'environment' | 'user'>('environment');
  const sceneRef = useRef<PetSceneManager | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const recordRafRef = useRef<number>(0);

  const [isLandscape, setIsLandscape] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth > window.innerHeight * 1.05 : false
  );
  const [tiltMode, setTiltMode] = useState<TiltMode>('auto');
  const [virtualTilt, setVirtualTilt] = useState<VirtualTiltDeg>(0);
  const [hudHidden, setHudHidden] = useState(false);

  const [pwaState, setPwaState] = useState<PwaUpdateState>({
    updateReady: false,
    justUpdated: false,
    cacheName: null,
  });

  const [besties, setBesties] = useState<BestieConfig[]>(() => loadBesties());
  const [activeSquad, setActiveSquad] = useState<CharacterId[]>(['sunny', 'nailong', 'you', 'cole']);
  const [squadOpen, setSquadOpen] = useState(false);
  const [bestieModalOpen, setBestieModalOpen] = useState(false);

  const [showWelcome, setShowWelcome] = useState(true);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [studioMode, setStudioMode] = useState(false);
  const [studioBackdrop, setStudioBackdrop] = useState<StudioBackdropId>('daylight');

  const [muted, setMuted] = useState(false);
  const [lovePoints, setLovePoints] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [openTab, setOpenTab] = useState<TrayTab>('toys');
  const [accessory, setAccessory] = useState<AccessoryId>('none');
  const [filterId, setFilterId] = useState<FilterId>('natural');
  const [dogScale, setDogScale] = useState(1.0);
  const [floorOffset, setFloorOffset] = useState(0);
  const [polaroidFrame, setPolaroidFrame] = useState(true);

  const [laserActive, setLaserActive] = useState(false);
  const [nailongExpr, setNailongExpr] = useState<NailongExpression>('auto');
  const [activeProp, setActiveProp] = useState<PropItemId | null>(null);
  const [weatherFx, setWeatherFx] = useState<WeatherEffectId>('none');
  const [bubblesTextActive, setBubblesTextActive] = useState(false);
  const [speechBubbles, setSpeechBubbles] = useState<SpeechBubbleBake[]>([]);

  const [fourCutStep, setFourCutStep] = useState<{ count: number; shot: number } | null>(null);
  const [spotlightResult, setSpotlightResult] = useState<{
    name: string;
    prompt: SpotlightPrompt;
  } | null>(null);
  const [matchChallenge, setMatchChallenge] = useState<MatchFaceChallenge | null>(null);

  const [doodleTarget, setDoodleTarget] = useState<{ id: string | null; src: string } | null>(null);
  const [recentSnapForDoodle, setRecentSnapForDoodle] = useState<SavedSnap | null>(null);

  const [snaps, setSnaps] = useState<SavedSnap[]>(() => loadSnaps());
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [flashVisible, setFlashVisible] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [fxEvents, setFxEvents] = useState<Array<ScreenFxEvent & { id: number }>>([]);
  const fxIdRef = useRef(0);
  const tapRef = useRef<{ startX: number; startY: number }>({
    startX: 0,
    startY: 0,
  });

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg((prev) => (prev === msg ? null : prev)), 2600);
  }, []);

  const pushFx = useCallback((ev: ScreenFxEvent) => {
    const id = ++fxIdRef.current;
    setFxEvents((prev) => [...prev.slice(-14), { ...ev, id }]);
    window.setTimeout(() => {
      setFxEvents((prev) => prev.filter((item) => item.id !== id));
    }, 950);
  }, []);

  useEffect(() => {
    return subscribePwaUpdate(setPwaState);
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const shared = params.get('bestie');
    if (!shared) return;
    const decoded = decodeBestieShareParam(shared);
    if (!decoded) return;
    setBesties((prev) => {
      const next = [decoded, ...prev.filter((b) => b.name !== decoded.name)].slice(0, 10);
      saveBesties(next);
      return next;
    });
    setActiveSquad((prev) => (prev.includes(decoded.id) ? prev : [...prev, decoded.id]));
    showToast(`Imported Bestie ${decoded.name}! 🌟`);
    params.delete('bestie');
    const cleanUrl = `${window.location.pathname}${params.toString() ? `?${params.toString()}` : ''}`;
    window.history.replaceState({}, '', cleanUrl);
  }, [showToast]);

  // Track native OS Landscape resize
  useEffect(() => {
    const handleResize = () => {
      const land = window.innerWidth > window.innerHeight * 1.05;
      setIsLandscape(land);
      if (land) {
        setVirtualTilt(0);
      }
      sceneRef.current?.resize();
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Dual Gravity Tilt detection for Portrait-locked phones
  useEffect(() => {
    if (tiltMode !== 'auto') {
      const fixed = parseInt(tiltMode, 10) as VirtualTiltDeg;
      setVirtualTilt(isLandscape ? 0 : fixed);
      return;
    }
    if (isLandscape) {
      setVirtualTilt(0);
      return;
    }

    let pendingTilt: VirtualTiltDeg = 0;
    let tiltSince = 0;

    const handleMotion = (e: DeviceMotionEvent) => {
      const acc = e.accelerationIncludingGravity;
      if (!acc || acc.x === null || acc.y === null) return;
      const gx = acc.x;
      const gy = acc.y;

      let detected: VirtualTiltDeg | null = null;
      if (Math.abs(gx) > 6.5 && Math.abs(gy) < 4.5) {
        detected = gx > 0 ? 90 : -90;
      } else if (Math.abs(gy) > 6.5 && Math.abs(gx) < 4.5) {
        detected = 0;
      }
      if (detected === null) return;

      const now = performance.now();
      if (detected !== pendingTilt) {
        pendingTilt = detected;
        tiltSince = now;
      } else if (now - tiltSince > 450) {
        setVirtualTilt((prev) => (prev === detected ? prev : detected));
      }
    };

    window.addEventListener('devicemotion', handleMotion);
    return () => window.removeEventListener('devicemotion', handleMotion);
  }, [tiltMode, isLandscape]);

  // Sync virtualTilt to Three.js scene
  useEffect(() => {
    sceneRef.current?.setVirtualTilt(virtualTilt);
  }, [virtualTilt]);

  // Initialize Three.js scene once
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    const manager = new PetSceneManager(el, {
      onFx: pushFx,
      onPet: () => setLovePoints((p) => p + 1),
      onToyCatch: () => setLovePoints((p) => p + 2),
      onBubblePop: () => setLovePoints((p) => p + 1),
      onReady: () => {},
    });
    sceneRef.current = manager;

    return () => {
      manager.dispose();
      sceneRef.current = null;
    };
  }, [pushFx]);

  useEffect(() => {
    sceneRef.current?.setSquad(activeSquad, besties);
  }, [activeSquad, besties]);

  useEffect(() => {
    if (!bubblesTextActive) {
      setSpeechBubbles([]);
      return;
    }
    const refresh = () => {
      const anchors = sceneRef.current?.getCharacterScreenPositions() ?? [];
      const mapped = anchors.slice(0, 4).map((a, idx) => {
        const lines = SPEECH_BUBBLES[a.id] ?? SPEECH_BUBBLES.default;
        const text = lines[(idx + Math.floor(Date.now() / 3500)) % lines.length];
        return { x: a.x, y: a.y, text };
      });
      setSpeechBubbles(mapped);
    };
    refresh();
    const id = window.setInterval(refresh, 450);
    return () => window.clearInterval(id);
  }, [bubblesTextActive, activeSquad]);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => {
        t.onended = null;
        t.stop();
      });
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  }, []);

  const startCamera = useCallback(
    async (mode: 'environment' | 'user') => {
      facingModeRef.current = mode;
      if (cameraRestartingRef.current) return;
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraError('Camera unavailable here — using Studio Backdrop.');
        setStudioMode(true);
        return;
      }
      cameraRestartingRef.current = true;
      stopCamera();
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: mode }, width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false,
        });
        if (!cameraWantedRef.current) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        const [videoTrack] = stream.getVideoTracks();
        if (videoTrack) {
          videoTrack.onended = () => {
            if (cameraWantedRef.current && document.visibilityState === 'visible') {
              void startCamera(facingModeRef.current);
            }
          };
        }
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
        setCameraError(null);
        setCameraActive(true);
        setStudioMode(false);
      } catch {
        setCameraError('Camera permission denied — switched to Studio Backdrop.');
        setStudioMode(true);
      } finally {
        cameraRestartingRef.current = false;
      }
    },
    [stopCamera]
  );

  // Resume WebGL clock + live camera stream automatically after app background/foreground switch
  useEffect(() => {
    const resumeApp = () => {
      if (document.visibilityState === 'hidden') {
        wasHiddenRef.current = true;
        return;
      }
      sceneRef.current?.handleVisibilityResume();
      if (!cameraWantedRef.current) {
        wasHiddenRef.current = false;
        return;
      }
      const stream = streamRef.current;
      const track = stream?.getVideoTracks()[0];
      const video = videoRef.current;
      const trackDead = !track || track.readyState !== 'live';
      const videoStalled = !video || video.paused || video.ended || !video.srcObject;
      if (wasHiddenRef.current || trackDead || videoStalled) {
        wasHiddenRef.current = false;
        void startCamera(facingModeRef.current);
      }
    };

    document.addEventListener('visibilitychange', resumeApp);
    window.addEventListener('pageshow', resumeApp);
    window.addEventListener('focus', resumeApp);
    return () => {
      document.removeEventListener('visibilitychange', resumeApp);
      window.removeEventListener('pageshow', resumeApp);
      window.removeEventListener('focus', resumeApp);
    };
  }, [startCamera]);

  useEffect(() => {
    return () => {
      cameraWantedRef.current = false;
      stopCamera();
      if (recordRafRef.current) cancelAnimationFrame(recordRafRef.current);
      if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        recorderRef.current.stop();
      }
    };
  }, [stopCamera]);

  const handleStartLiveCamera = () => {
    setShowWelcome(false);
    cameraWantedRef.current = true;
    // Request iOS Safari motion permission cleanly on user gesture if available
    const devMotion = DeviceMotionEvent as unknown as {
      requestPermission?: () => Promise<'granted' | 'denied'>;
    };
    if (typeof devMotion?.requestPermission === 'function') {
      void devMotion.requestPermission().catch(() => {});
    }
    void startCamera(facingMode);
  };

  const handleCycleTiltMode = () => {
    setTiltMode((prev) => {
      if (prev === 'auto') return '90';
      if (prev === '90') return '-90';
      if (prev === '-90') return '0';
      return 'auto';
    });
  };

  const handleToggleCharacter = (id: CharacterId) => {
    setActiveSquad((prev) => {
      if (prev.includes(id)) {
        if (prev.length === 1) return prev;
        return prev.filter((x) => x !== id);
      }
      return [...prev, id];
    });
  };

  const handleSelectAllCore = () => {
    const core: CharacterId[] = ['sunny', 'mochi', 'bruno', 'nailong', 'you', 'cole'];
    const bestieIds = besties.map((b) => b.id as CharacterId);
    setActiveSquad([...core, ...bestieIds]);
  };

  const handleAddBestie = (b: BestieConfig) => {
    const next = [b, ...besties].slice(0, 10);
    setBesties(next);
    saveBesties(next);
    setActiveSquad((prev) => [...prev, b.id]);
    showToast(`${b.name} joined the squad! 🌟`);
  };

  const handleDeleteBestie = (id: `bestie_${string}`) => {
    const next = besties.filter((b) => b.id !== id);
    setBesties(next);
    saveBesties(next);
    setActiveSquad((prev) => {
      const filtered = prev.filter((c) => c !== id);
      return filtered.length > 0 ? filtered : ['sunny'];
    });
  };

  const captureSingleFrame = useCallback(
    async (overridePolaroid?: boolean): Promise<string> => {
      if (!sceneRef.current || !viewportRef.current) return '';
      return captureCompositePng({
        video: videoRef.current,
        webglCanvas: sceneRef.current.getWebGLCanvas(),
        viewportEl: viewportRef.current,
        filterId,
        mirrored: facingMode === 'user',
        studioMode,
        studioBackdrop,
        polaroidFrame: overridePolaroid ?? polaroidFrame,
        speechBubbles,
        virtualTilt,
      });
    },
    [facingMode, filterId, polaroidFrame, speechBubbles, studioBackdrop, studioMode, virtualTilt]
  );

  const handleSnapPhoto = async () => {
    setMenuOpen(false);
    setSquadOpen(false);
    soundEngine.playShutter();
    setFlashVisible(true);
    window.setTimeout(() => setFlashVisible(false), 180);
    const dataUrl = await captureSingleFrame();
    if (dataUrl) {
      const updated = saveSnap(dataUrl);
      setSnaps(updated);
      const saved = updated[0] ?? null;
      setRecentSnapForDoodle(saved);
      window.setTimeout(() => {
        setRecentSnapForDoodle((prev) => (prev?.id === saved?.id ? null : prev));
      }, 4500);
    }
  };

  const handleStartFourCut = async () => {
    if (fourCutStep) return;
    setMenuOpen(false);
    setSquadOpen(false);
    const frames: string[] = [];
    for (let shot = 1; shot <= 4; shot++) {
      for (let count = 2; count >= 1; count--) {
        setFourCutStep({ count, shot });
        soundEngine.playCountdownBeep(false);
        await new Promise((r) => window.setTimeout(r, 420));
      }
      setFourCutStep(null);
      soundEngine.playShutter();
      setFlashVisible(true);
      window.setTimeout(() => setFlashVisible(false), 150);
      sceneRef.current?.triggerAllPose();
      const frame = await captureSingleFrame(false);
      if (frame) frames.push(frame);
      await new Promise((r) => window.setTimeout(r, 260));
    }

    if (frames.length > 0) {
      const strip = await composeFourCutStrip(frames, isLandscape || virtualTilt !== 0);
      if (strip) {
        const updated = saveSnap(strip);
        setSnaps(updated);
        const saved = updated[0] ?? null;
        setRecentSnapForDoodle(saved);
      }
    }
  };

  const handleToggleRecord = () => {
    if (isRecording) {
      if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        recorderRef.current.stop();
      }
      setIsRecording(false);
      return;
    }

    if (typeof MediaRecorder === 'undefined' || !viewportRef.current || !sceneRef.current) {
      showToast('Video recording not supported in this browser.');
      return;
    }

    const rect = viewportRef.current.getBoundingClientRect();
    const recCanvas = document.createElement('canvas');
    recCanvas.width = Math.max(360, Math.round(rect.width));
    recCanvas.height = Math.max(360, Math.round(rect.height));
    const recCtx = recCanvas.getContext('2d');
    if (!recCtx) return;

    const stream = recCanvas.captureStream(24);
    const chunks: BlobPart[] = [];
    const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
      ? 'video/webm;codecs=vp9'
      : 'video/webm';
    const recorder = new MediaRecorder(stream, { mimeType: mime });
    recorder.ondataavailable = (ev) => {
      if (ev.data.size > 0) chunks.push(ev.data);
    };
    recorder.onstop = () => {
      cancelAnimationFrame(recordRafRef.current);
      const blob = new Blob(chunks, { type: 'video/webm' });
      const reader = new FileReader();
      reader.onloadend = () => {
        if (typeof reader.result === 'string') {
          void saveOrShareDataUrl(reader.result, `coles-petpeeve-${Date.now()}.webm`);
          showToast('Video clip saved!');
        }
      };
      reader.readAsDataURL(blob);
    };

    const filterCss = FILTER_MAP[filterId].cssFilter;
    const drawFrame = () => {
      if (!sceneRef.current) return;
      if (!studioMode && videoRef.current && videoRef.current.readyState >= 2) {
        drawVideoCover(
          recCtx,
          videoRef.current,
          recCanvas.width,
          recCanvas.height,
          facingMode === 'user',
          filterCss
        );
      } else {
        recCtx.fillStyle = studioBackdrop === 'night' ? '#1e1b4b' : '#fef3c7';
        recCtx.fillRect(0, 0, recCanvas.width, recCanvas.height);
      }
      recCtx.drawImage(sceneRef.current.getWebGLCanvas(), 0, 0, recCanvas.width, recCanvas.height);
      recordRafRef.current = requestAnimationFrame(drawFrame);
    };

    recorderRef.current = recorder;
    recorder.start(200);
    setIsRecording(true);
    drawFrame();
  };

  const filterCss = FILTER_MAP[filterId].cssFilter;

  return (
    <div className="relative w-screen h-[100dvh] bg-stone-950 flex items-center justify-center overflow-hidden select-none">
      <div
        ref={viewportRef}
        className={`relative w-full h-full overflow-hidden shadow-2xl flex flex-col justify-between transition-all ${
          isLandscape ? 'max-w-none' : 'max-w-[460px]'
        }`}
        style={{ background: studioMode || !cameraActive ? STUDIO_CSS[studioBackdrop] : '#0c0a09' }}
      >
        <video
          ref={videoRef}
          playsInline
          muted
          autoPlay
          className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-300 ${
            !studioMode && cameraActive ? 'opacity-100' : 'opacity-0 pointer-events-none'
          }`}
          style={{
            transform: facingMode === 'user' ? 'scaleX(-1)' : 'none',
            filter: filterCss === 'none' ? undefined : filterCss,
          }}
        />

        <div
          ref={stageRef}
          onPointerDown={(e) => {
            if (menuOpen) setMenuOpen(false);
            if (squadOpen) setSquadOpen(false);
            if (laserActive) {
              sceneRef.current?.moveLaserPointer(e.clientX, e.clientY);
              return;
            }
            tapRef.current = { startX: e.clientX, startY: e.clientY };
          }}
          onPointerMove={(e) => {
            if (laserActive) {
              sceneRef.current?.moveLaserPointer(e.clientX, e.clientY);
            }
          }}
          onPointerUp={(e) => {
            if (laserActive) return;
            const dist = Math.hypot(e.clientX - tapRef.current.startX, e.clientY - tapRef.current.startY);
            if (dist <= 16) {
              sceneRef.current?.handleTap(e.clientX, e.clientY);
            }
          }}
          style={{ transform: `translateY(${floorOffset}px)` }}
          className="absolute inset-0 z-10 touch-none"
        />

        <SpeechBubbleOverlay bubbles={speechBubbles} />

        <CameraTopBar
          activeSquad={activeSquad}
          besties={besties}
          squadOpen={squadOpen}
          onToggleSquadOpen={() => {
            setSquadOpen((v) => !v);
            setMenuOpen(false);
          }}
          onToggleCharacter={handleToggleCharacter}
          onSelectAll={handleSelectAllCore}
          onOpenBestieCreator={() => {
            setSquadOpen(false);
            setBestieModalOpen(true);
          }}
          tiltMode={tiltMode}
          virtualTilt={virtualTilt}
          onCycleTiltMode={handleCycleTiltMode}
          hudHidden={hudHidden}
          onToggleHudHidden={() => {
            setHudHidden((v) => !v);
            setMenuOpen(false);
            setSquadOpen(false);
          }}
          studioMode={studioMode}
          onToggleStudio={() => {
            if (studioMode) {
              cameraWantedRef.current = true;
              void startCamera(facingMode);
            } else {
              cameraWantedRef.current = false;
              stopCamera();
              setStudioMode(true);
            }
          }}
          studioBackdrop={studioBackdrop}
          onCycleStudioBackdrop={() =>
            setStudioBackdrop((b) => (b === 'daylight' ? 'cafe' : b === 'cafe' ? 'night' : 'daylight'))
          }
          onFlipCamera={() => {
            const next = facingMode === 'environment' ? 'user' : 'environment';
            setFacingMode(next);
            void startCamera(next);
          }}
          muted={muted}
          onToggleMute={() => {
            const next = !muted;
            setMuted(next);
            soundEngine.setMuted(next);
          }}
          lovePoints={lovePoints}
          cameraActive={cameraActive}
          isLandscape={isLandscape}
        />

        <UpdateBanner pwaState={pwaState} />

        {spotlightResult && (
          <div className="pointer-events-auto absolute top-16 left-1/2 -translate-x-1/2 z-30 w-[86%] max-w-xs rounded-2xl bg-amber-300 text-stone-950 border-2 border-stone-900 p-3 shadow-2xl text-center">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-rose-600">
              🎡 Spotlight Pick: {spotlightResult.name}
            </p>
            <p className="font-display text-sm font-bold mt-0.5">{spotlightResult.prompt.title}</p>
            <p className="text-xs font-semibold text-stone-800 mt-0.5">{spotlightResult.prompt.dare}</p>
            <button
              type="button"
              onClick={() => setSpotlightResult(null)}
              className="mt-2 rounded-full bg-stone-900 text-white px-3 py-0.5 text-[11px] font-bold"
            >
              Done!
            </button>
          </div>
        )}

        {matchChallenge && (
          <div className="pointer-events-auto absolute top-16 left-1/2 -translate-x-1/2 z-30 w-[86%] max-w-xs rounded-2xl bg-sky-100 text-stone-950 border-2 border-stone-900 p-3 shadow-2xl text-center">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-sky-700">
              😜 Match the Face!
            </p>
            <p className="font-display text-base font-bold mt-0.5">
              {matchChallenge.emoji} {matchChallenge.label}
            </p>
            <p className="text-xs font-semibold text-stone-700">{matchChallenge.hint}</p>
            <div className="mt-2 flex justify-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setMatchChallenge(null);
                  void handleSnapPhoto();
                }}
                className="rounded-full bg-rose-500 text-white px-3 py-1 text-xs font-bold"
              >
                📸 Snap Together!
              </button>
              <button
                type="button"
                onClick={() => setMatchChallenge(null)}
                className="rounded-full bg-stone-200 text-stone-800 px-3 py-1 text-xs font-bold"
              >
                Close
              </button>
            </div>
          </div>
        )}

        {fourCutStep && (
          <div className="pointer-events-none absolute inset-0 z-40 flex flex-col items-center justify-center bg-stone-950/30">
            <div className="rounded-3xl bg-stone-950/80 px-6 py-4 text-center text-white border border-white/20">
              <p className="text-xs font-bold text-rose-300">Shot {fourCutStep.shot} of 4</p>
              <p className="font-display text-5xl font-bold">{fourCutStep.count}</p>
            </div>
          </div>
        )}

        {/* Instant Save Toast with Optional Doodle Button */}
        {recentSnapForDoodle && !toastMsg && (
          <div
            data-testid="snap-saved-toast"
            className="pointer-events-auto absolute top-14 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 rounded-full bg-stone-950/85 text-white px-3 py-1.5 text-xs font-bold border border-white/15 shadow-lg whitespace-nowrap"
          >
            <span>📸 Saved!</span>
            <button
              type="button"
              onClick={() => {
                setDoodleTarget({ id: recentSnapForDoodle.id, src: recentSnapForDoodle.dataUrl });
                setRecentSnapForDoodle(null);
              }}
              className="rounded-full bg-amber-400 text-stone-950 px-2.5 py-0.5 text-[11px] font-bold hover:bg-amber-300"
            >
              ✏️ Doodle
            </button>
          </div>
        )}

        {(toastMsg || cameraError) && (
          <div className="pointer-events-none absolute top-14 left-1/2 -translate-x-1/2 z-30 rounded-full bg-stone-950/80 text-amber-200 px-3.5 py-1.5 text-xs font-bold border border-white/15 whitespace-nowrap shadow-lg">
            {toastMsg || cameraError}
          </div>
        )}

        {flashVisible && <div className="pointer-events-none absolute inset-0 z-40 bg-white/85" />}

        <ControlTray
          isLandscape={isLandscape}
          virtualTilt={virtualTilt}
          hudHidden={hudHidden}
          menuOpen={menuOpen}
          onToggleMenu={() => {
            setMenuOpen((v) => !v);
            setSquadOpen(false);
          }}
          openTab={openTab}
          onSelectTab={setOpenTab}
          onTossBall={() => sceneRef.current?.throwBall()}
          onTossTreat={() => sceneRef.current?.tossTreat()}
          onWhistlePose={() => {
            sceneRef.current?.whistleRecall();
          }}
          laserActive={laserActive}
          onToggleLaser={() => {
            const next = !laserActive;
            setLaserActive(next);
            sceneRef.current?.setLaserActive(next);
          }}
          onBlowBubbles={() => sceneRef.current?.blowBubbles()}
          onTriggerCoupleSkit={(skit: CoupleSkitId) => {
            setActiveSquad((prev) => {
              const next = new Set(prev);
              next.add('you');
              next.add('cole');
              return [...next];
            });
            window.setTimeout(() => sceneRef.current?.triggerCoupleSkit(skit), 40);
          }}
          nailongExpr={nailongExpr}
          onSelectNailongExpr={(expr) => {
            setNailongExpr(expr);
            sceneRef.current?.setSquadExpression(expr);
          }}
          onNailongAction={(action) => {
            const ok = sceneRef.current?.triggerSquadAction(action);
            if (action === 'sneeze' && !ok) {
              showToast('Add Nailong to squad for Fire Sneeze! 🦖🔥');
            }
          }}
          activeProp={activeProp}
          onSelectProp={(prop) => {
            setActiveProp(prop);
            sceneRef.current?.spawnProp(prop);
          }}
          onStartFourCut={() => void handleStartFourCut()}
          fourCutActive={Boolean(fourCutStep)}
          onSpotlightSpin={() => {
            sceneRef.current?.runSpotlightSpin((_id, name) => {
              const prompt =
                SPOTLIGHT_PROMPTS[Math.floor(Math.random() * SPOTLIGHT_PROMPTS.length)];
              setSpotlightResult({ name, prompt });
            });
          }}
          onMatchFaceChallenge={() => {
            const pick =
              MATCH_FACE_CHALLENGES[Math.floor(Math.random() * MATCH_FACE_CHALLENGES.length)];
            setMatchChallenge(pick);
            setNailongExpr(pick.id);
            sceneRef.current?.setSquadExpression(pick.id);
          }}
          onToggleBubblesText={() => setBubblesTextActive((v) => !v)}
          bubblesTextActive={bubblesTextActive}
          weatherFx={weatherFx}
          onSelectWeatherFx={(fx) => {
            setWeatherFx(fx);
            sceneRef.current?.setWeatherEffect(fx);
          }}
          accessory={accessory}
          onSelectAccessory={(id) => {
            setAccessory(id);
            sceneRef.current?.setAccessory(id);
          }}
          filterId={filterId}
          onSelectFilter={(id) => {
            setFilterId(id);
            sceneRef.current?.setFilter(id);
          }}
          dogScale={dogScale}
          onChangeDogScale={(val) => {
            setDogScale(val);
            sceneRef.current?.setWorldScale(val);
          }}
          floorOffset={floorOffset}
          onChangeFloorOffset={setFloorOffset}
          onResetWorld={() => {
            setDogScale(1);
            setFloorOffset(0);
            sceneRef.current?.resetWorldTransform();
          }}
          polaroidFrame={polaroidFrame}
          onTogglePolaroid={() => setPolaroidFrame((v) => !v)}
          onSnapPhoto={() => void handleSnapPhoto()}
          isRecording={isRecording}
          onToggleRecord={handleToggleRecord}
          snapCount={snaps.length}
          latestSnapThumb={snaps[0]?.dataUrl ?? null}
          onOpenGallery={() => setGalleryOpen(true)}
        />
      </div>

      <ScreenFxLayer events={fxEvents} />

      {showWelcome && <WelcomeModal onStart={handleStartLiveCamera} />}

      <BestieCreatorModal
        open={bestieModalOpen}
        besties={besties}
        onClose={() => setBestieModalOpen(false)}
        onAddBestie={handleAddBestie}
        onDeleteBestie={handleDeleteBestie}
      />

      <DoodleEditorModal
        imageSrc={doodleTarget?.src ?? null}
        onCancel={() => setDoodleTarget(null)}
        onSave={(edited) => {
          if (doodleTarget?.id) {
            setSnaps(updateSnap(doodleTarget.id, edited));
          } else {
            setSnaps(saveSnap(edited));
          }
          setDoodleTarget(null);
          showToast('Saved doodle snap! ✏️💖');
        }}
      />

      {galleryOpen && (
        <GalleryModal
          snaps={snaps}
          onClose={() => setGalleryOpen(false)}
          onDelete={(id) => setSnaps(deleteSnap(id))}
          onDoodle={(snap) => {
            setGalleryOpen(false);
            setDoodleTarget({ id: snap.id, src: snap.dataUrl });
          }}
          onDownload={(snap) => void saveOrShareDataUrl(snap.dataUrl, `coles-petpeeve-${snap.id}.png`)}
        />
      )}
    </div>
  );
}
