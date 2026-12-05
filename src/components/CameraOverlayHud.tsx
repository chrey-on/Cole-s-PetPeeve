import React from 'react';
import { RefreshCw, Volume2, VolumeX, Sparkles, Camera, Heart } from 'lucide-react';
import { BREED_LIST, type SquadMode } from '../data/dogs';
import type { ScreenFxEvent } from '../three/petScene';

export type StudioBackdropId = 'daylight' | 'cafe' | 'night';

interface TopBarProps {
  squad: SquadMode;
  onSelectSquad: (squad: SquadMode) => void;
  studioMode: boolean;
  onToggleStudio: () => void;
  studioBackdrop: StudioBackdropId;
  onCycleStudioBackdrop: () => void;
  onFlipCamera: () => void;
  muted: boolean;
  onToggleMute: () => void;
  lovePoints: number;
  cameraActive: boolean;
}

export const CameraTopBar: React.FC<TopBarProps> = ({
  squad,
  onSelectSquad,
  studioMode,
  onToggleStudio,
  studioBackdrop,
  onCycleStudioBackdrop,
  onFlipCamera,
  muted,
  onToggleMute,
  lovePoints,
  cameraActive
}) => {
  return (
    <header className="pointer-events-auto relative z-20 flex flex-col gap-1.5 px-2.5 pt-2.5">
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
              className="rounded-full bg-stone-950/55 backdrop-blur-md px-2 py-1 text-[11px] font-semibold text-amber-200 border border-white/15 active:scale-95 transition cursor-pointer capitalize"
              title="Change Studio Backdrop"
            >
              {studioBackdrop}
            </button>
          )}
          <button
            type="button"
            onClick={onToggleStudio}
            aria-label={studioMode ? 'Switch to Live Camera' : 'Switch to Studio Mode'}
            className={`rounded-full backdrop-blur-md p-1.5 border border-white/15 active:scale-95 transition cursor-pointer ${
              studioMode
                ? 'bg-amber-400/90 text-stone-950'
                : 'bg-stone-950/55 text-white'
            }`}
            title={studioMode ? 'Studio Mode (Tap for Live Cam)' : 'Live Cam (Tap for Studio)'}
          >
            {studioMode ? <Sparkles className="w-4 h-4" /> : <Camera className="w-4 h-4" />}
          </button>

          {cameraActive && !studioMode && (
            <button
              type="button"
              onClick={onFlipCamera}
              aria-label="Flip Camera"
              className="rounded-full bg-stone-950/55 backdrop-blur-md p-1.5 text-white border border-white/15 active:scale-95 transition cursor-pointer"
              title="Flip Front/Back Camera"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          )}

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute Sound' : 'Mute Sound'}
            className="rounded-full bg-stone-950/55 backdrop-blur-md p-1.5 text-white border border-white/15 active:scale-95 transition cursor-pointer"
            title={muted ? 'Unmute SFX' : 'Mute SFX'}
          >
            {muted ? <VolumeX className="w-4 h-4 text-stone-400" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Breed Squad Strip */}
      <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
        {BREED_LIST.map((b) => {
          const active = squad === b.id;
          return (
            <button
              key={b.id}
              type="button"
              onClick={() => onSelectSquad(b.id)}
              className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold transition cursor-pointer border ${
                active
                  ? 'bg-amber-300 text-stone-950 border-amber-200 shadow-sm'
                  : 'bg-stone-950/50 text-white/90 border-white/15 backdrop-blur-md'
              }`}
            >
              {b.name}
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => onSelectSquad('all')}
          className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold transition cursor-pointer border ${
            squad === 'all'
              ? 'bg-rose-400 text-stone-950 border-rose-200 shadow-sm'
              : 'bg-stone-950/50 text-white/90 border-white/15 backdrop-blur-md'
          }`}
        >
          All 3
        </button>
      </div>
    </header>
  );
};

interface FxLayerProps {
  items: (ScreenFxEvent & { id: number })[];
}

export const ScreenFxLayer: React.FC<FxLayerProps> = ({ items }) => {
  return (
    <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
      {items.map((fx) =>
        fx.type === 'ripple' ? (
          <span
            key={fx.id}
            style={{ left: fx.x, top: fx.y }}
            className="fx-ripple absolute w-10 h-5 rounded-full border-2 border-white/85"
          />
        ) : (
          <span
            key={fx.id}
            style={{ left: fx.x, top: fx.y, color: fx.color || '#fb7185' }}
            className="fx-float absolute text-lg font-bold drop-shadow-[0_2px_4px_rgba(0,0,0,0.45)]"
          >
            {fx.char || '\u2665'}
          </span>
        )
      )}
    </div>
  );
};
