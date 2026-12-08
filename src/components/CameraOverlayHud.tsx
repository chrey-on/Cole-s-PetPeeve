import React from 'react';
import { RefreshCw, Volume2, VolumeX, Sparkles, Camera, Heart, UserPlus } from 'lucide-react';
import { CHARACTER_LIST, type CharacterId } from '../data/dogs';
import type { BestieConfig } from '../data/besties';
import type { ScreenFxEvent } from '../three/petScene';

export type StudioBackdropId = 'daylight' | 'cafe' | 'night';

interface TopBarProps {
  activeSquad: CharacterId[];
  besties: BestieConfig[];
  onToggleCharacter: (id: CharacterId) => void;
  onSelectAll: () => void;
  onOpenBestieCreator: () => void;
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
  onToggleCharacter,
  onSelectAll,
  onOpenBestieCreator,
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

  return (
    <header
      className={`pointer-events-auto relative z-20 flex flex-col gap-1.5 px-2.5 pt-2 ${
        isLandscape ? 'pr-24' : ''
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 rounded-full bg-stone-950/55 backdrop-blur-md px-2.5 py-1 border border-white/15">
          <span className="h-2 w-2 rounded-full bg-rose-400 animate-pulse" />
          <span className="font-display text-xs font-semibold text-white tracking-tight">
            Cole&apos;s PetPeeve
          </span>
          <span className="inline-flex items-center gap-0.5 text-[11px] font-bold text-rose-300 pl-1 border-l border-white/15">
            <Heart className="w-3 h-3 fill-rose-400 text-rose-400" />
            {lovePoints}
          </span>
        </div>

        <div className="flex items-center gap-1">
          {studioMode && (
            <button
              type="button"
              onClick={onCycleStudioBackdrop}
              aria-label="Change studio backdrop"
              className="rounded-full bg-stone-950/55 backdrop-blur-md px-2.5 py-1 text-[11px] font-semibold text-amber-200 border border-white/15 hover:bg-stone-900/75"
            >
              {studioBackdrop === 'daylight'
                ? '☀️ Daylight'
                : studioBackdrop === 'cafe'
                  ? '☕ Cafe'
                  : '🌙 Night'}
            </button>
          )}
          <button
            type="button"
            onClick={onToggleStudio}
            aria-label={studioMode ? 'Switch to live camera' : 'Switch to studio backdrop'}
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold backdrop-blur-md border transition ${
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
              className="rounded-full bg-stone-950/55 backdrop-blur-md p-1.5 text-white border border-white/15 hover:bg-stone-900/75"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute sounds' : 'Mute sounds'}
            className="rounded-full bg-stone-950/55 backdrop-blur-md p-1.5 text-white border border-white/15 hover:bg-stone-900/75"
          >
            {muted ? <VolumeX className="w-3.5 h-3.5 text-rose-300" /> : <Volume2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Mix-and-match squad selector + Bestie creator */}
      <div className="flex items-center gap-1 overflow-x-auto no-scrollbar pb-0.5">
        <button
          type="button"
          onClick={onSelectAll}
          className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold transition border ${
            allCoreSelected
              ? 'bg-amber-400 text-stone-950 border-amber-300 shadow-sm'
              : 'bg-stone-950/55 text-white/90 border-white/15 hover:bg-stone-900/75'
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
              className={`shrink-0 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold transition border ${
                active
                  ? 'bg-white text-stone-950 border-white shadow-sm'
                  : 'bg-stone-950/55 text-white/80 border-white/15 hover:bg-stone-900/75'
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
              className={`shrink-0 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold transition border ${
                active
                  ? 'bg-rose-400 text-stone-950 border-rose-300 shadow-sm'
                  : 'bg-stone-950/55 text-white/85 border-white/15 hover:bg-stone-900/75'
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
          className="shrink-0 inline-flex items-center gap-1 rounded-full bg-rose-500/90 text-white border border-rose-300/60 px-2.5 py-1 text-[11px] font-bold hover:bg-rose-400"
        >
          <UserPlus className="w-3 h-3" />
          Bestie
        </button>
      </div>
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
            className="absolute -translate-x-1/2 -translate-y-1/2 w-12 h-12 rounded-full border-2 border-amber-300/90 animate-ping"
          />
        ) : (
          <span
            key={ev.id}
            style={{ left: ev.x, top: ev.y }}
            className="pet-heart-float absolute -translate-x-1/2 -translate-y-1/2 text-xl drop-shadow"
          >
            {ev.char || '💖'}
          </span>
        )
      )}
    </div>
  );
};
