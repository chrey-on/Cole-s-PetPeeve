import React from 'react';
import {
  RefreshCw,
  Volume2,
  VolumeX,
  Sparkles,
  Camera,
  Heart,
  UserPlus,
  Users,
  RotateCw,
  Eye,
  EyeOff,
} from 'lucide-react';
import { CHARACTER_LIST, type CharacterId } from '../data/dogs';
import type { BestieConfig } from '../data/besties';
import type { ScreenFxEvent, VirtualTiltDeg } from '../three/petScene';

export type StudioBackdropId = 'daylight' | 'cafe' | 'night';
export type TiltMode = 'auto' | '0' | '90' | '-90';

interface TopBarProps {
  activeSquad: CharacterId[];
  besties: BestieConfig[];
  squadOpen: boolean;
  onToggleSquadOpen: () => void;
  onToggleCharacter: (id: CharacterId) => void;
  onSelectAll: () => void;
  onOpenBestieCreator: () => void;
  tiltMode: TiltMode;
  virtualTilt: VirtualTiltDeg;
  onCycleTiltMode: () => void;
  hudHidden: boolean;
  onToggleHudHidden: () => void;
  studioMode: boolean;
  onToggleStudio: () => void;
  studioBackdrop: StudioBackdropId;
  onCycleStudioBackdrop: () => void;
  onFlipCamera: () => void;
  muted: boolean;
  onToggleMute: () => void;
  lovePoints: number;
  cameraActive: boolean;
  isLandscape?: boolean;
}

export const CameraTopBar: React.FC<TopBarProps> = ({
  activeSquad,
  besties,
  squadOpen,
  onToggleSquadOpen,
  onToggleCharacter,
  onSelectAll,
  onOpenBestieCreator,
  tiltMode,
  virtualTilt,
  onCycleTiltMode,
  hudHidden,
  onToggleHudHidden,
  studioMode,
  onToggleStudio,
  studioBackdrop,
  onCycleStudioBackdrop,
  onFlipCamera,
  muted,
  onToggleMute,
  lovePoints,
  cameraActive,
  isLandscape = false,
}) => {
  const allCoreSelected = CHARACTER_LIST.every((c) => activeSquad.includes(c.id));
  const iconRotStyle: React.CSSProperties =
    virtualTilt !== 0
      ? { transform: `rotate(${virtualTilt}deg)`, transition: 'transform 220ms ease' }
      : { transition: 'transform 220ms ease' };

  if (hudHidden) {
    return (
      <div className="pointer-events-auto fixed top-2.5 right-2.5 z-30">
        <button
          type="button"
          onClick={onToggleHudHidden}
          aria-label="Show camera controls"
          className="rounded-full bg-stone-950/60 backdrop-blur-md p-2 text-white border border-white/20 shadow-lg hover:bg-stone-900"
          style={iconRotStyle}
        >
          <Eye className="w-4 h-4" />
        </button>
      </div>
    );
  }

  return (
    <header
      className={`pointer-events-auto relative z-20 flex flex-col gap-1.5 px-2.5 pt-2 ${
        isLandscape ? 'pr-24' : ''
      }`}
    >
      {/* Single slim, non-cluttered top bar */}
      <div className="flex items-center justify-between gap-1">
        <div className="flex items-center gap-1 rounded-full bg-stone-950/55 backdrop-blur-md px-2 py-1 border border-white/15 shrink-0">
          <span className="h-2 w-2 rounded-full bg-rose-400 animate-pulse" />
          <span className="font-display text-[11px] font-semibold text-white tracking-tight">
            PetPeeve
          </span>
          <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-rose-300 pl-1 border-l border-white/15">
            <Heart className="w-2.5 h-2.5 fill-rose-400 text-rose-400" />
            {lovePoints}
          </span>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            data-testid="squad-toggle-btn"
            onClick={onToggleSquadOpen}
            aria-label="Choose Squad"
            className={`shrink-0 inline-flex items-center gap-1 rounded-full px-2 py-1 text-[10px] font-bold backdrop-blur-md border transition ${
              squadOpen
                ? 'bg-amber-400 text-stone-950 border-amber-300'
                : 'bg-stone-950/55 text-white border-white/15 hover:bg-stone-900/75'
            }`}
          >
            <Users className="w-3 h-3" />
            {activeSquad.length}
          </button>

          <button
            type="button"
            data-testid="tilt-toggle-btn"
            onClick={onCycleTiltMode}
            aria-label="Rotate landscape or portrait"
            title="Switch Portrait / Landscape tilt"
            className={`shrink-0 inline-flex items-center gap-0.5 rounded-full px-2 py-1 text-[10px] font-bold backdrop-blur-md border transition ${
              virtualTilt !== 0
                ? 'bg-sky-400 text-stone-950 border-sky-300'
                : 'bg-stone-950/55 text-white border-white/15 hover:bg-stone-900/75'
            }`}
          >
            <RotateCw className="w-3 h-3" />
            {tiltMode === 'auto' ? (virtualTilt !== 0 ? `${virtualTilt}°` : 'Auto') : `${tiltMode}°`}
          </button>

          {studioMode && (
            <button
              type="button"
              onClick={onCycleStudioBackdrop}
              aria-label="Change studio backdrop"
              className="shrink-0 rounded-full bg-stone-950/55 backdrop-blur-md px-1.5 py-1 text-[10px] font-semibold text-amber-200 border border-white/15 hover:bg-stone-900/75"
            >
              {studioBackdrop === 'daylight' ? '☀️' : studioBackdrop === 'cafe' ? '☕' : '🌙'}
            </button>
          )}

          <button
            type="button"
            onClick={onToggleStudio}
            aria-label={studioMode ? 'Switch to live camera' : 'Switch to studio backdrop'}
            className={`shrink-0 inline-flex items-center gap-0.5 rounded-full px-2 py-1 text-[10px] font-semibold backdrop-blur-md border transition ${
              studioMode
                ? 'bg-amber-400 text-stone-950 border-amber-300'
                : 'bg-stone-950/55 text-white border-white/15 hover:bg-stone-900/75'
            }`}
          >
            {studioMode ? <Camera className="w-3 h-3" /> : <Sparkles className="w-3 h-3" />}
            {studioMode ? 'Cam' : 'Studio'}
          </button>

          {!studioMode && cameraActive && (
            <button
              type="button"
              onClick={onFlipCamera}
              aria-label="Flip camera"
              style={iconRotStyle}
              className="shrink-0 rounded-full bg-stone-950/55 backdrop-blur-md p-1.5 text-white border border-white/15 hover:bg-stone-900/75"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          )}

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute sounds' : 'Mute sounds'}
            style={iconRotStyle}
            className="shrink-0 rounded-full bg-stone-950/55 backdrop-blur-md p-1.5 text-white border border-white/15 hover:bg-stone-900/75"
          >
            {muted ? <VolumeX className="w-3.5 h-3.5 text-rose-300" /> : <Volume2 className="w-3.5 h-3.5" />}
          </button>

          <button
            type="button"
            onClick={onToggleHudHidden}
            aria-label="Hide camera controls"
            title="Clean camera view"
            style={iconRotStyle}
            className="shrink-0 rounded-full bg-stone-950/55 backdrop-blur-md p-1.5 text-white border border-white/15 hover:bg-stone-900/75"
          >
            <EyeOff className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Collapsible Floating Squad Popover */}
      {squadOpen && (
        <div
          data-testid="squad-popover"
          className="rounded-2xl bg-stone-950/82 backdrop-blur-md border border-white/15 p-2 shadow-xl flex flex-wrap items-center gap-1"
        >
          <button
            type="button"
            onClick={onSelectAll}
            className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition border ${
              allCoreSelected
                ? 'bg-amber-400 text-stone-950 border-amber-300'
                : 'bg-white/10 text-white/90 border-white/15 hover:bg-white/20'
            }`}
          >
            ✨ All
          </button>

          {CHARACTER_LIST.map((c) => {
            const active = activeSquad.includes(c.id);
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => onToggleCharacter(c.id)}
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold transition border ${
                  active
                    ? 'bg-white text-stone-950 border-white shadow-sm'
                    : 'bg-white/10 text-white/80 border-white/15 hover:bg-white/20'
                }`}
              >
                <span>{c.emoji}</span>
                <span>{c.name}</span>
              </button>
            );
          })}

          {besties.map((b) => {
            const active = activeSquad.includes(b.id);
            return (
              <button
                key={b.id}
                type="button"
                onClick={() => onToggleCharacter(b.id)}
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold transition border ${
                  active
                    ? 'bg-rose-400 text-stone-950 border-rose-300 shadow-sm'
                    : 'bg-white/10 text-white/85 border-white/15 hover:bg-white/20'
                }`}
              >
                <span>🌟</span>
                <span>{b.name}</span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={onOpenBestieCreator}
            className="inline-flex items-center gap-1 rounded-full bg-rose-500 text-white border border-rose-300/60 px-2.5 py-1 text-[11px] font-bold hover:bg-rose-400"
          >
            <UserPlus className="w-3 h-3" />
            Bestie
          </button>
        </div>
      )}
    </header>
  );
};

interface FxLayerProps {
  events: Array<ScreenFxEvent & { id: number }>;
}

export const ScreenFxLayer: React.FC<FxLayerProps> = ({ events }) => {
  return (
    <div className="pointer-events-none fixed inset-0 z-30 overflow-hidden">
      {events.map((ev) =>
        ev.type === 'ripple' ? (
          <span
            key={ev.id}
            style={{ left: ev.x, top: ev.y }}
            className="fx-ripple absolute w-12 h-12 rounded-full border-2 border-amber-300/90"
          />
        ) : (
          <span
            key={ev.id}
            style={{ left: ev.x, top: ev.y }}
            className="fx-float absolute text-xl drop-shadow"
          >
            {ev.char || '💖'}
          </span>
        )
      )}
    </div>
  );
};
