import React from 'react';
import {
  Bone,
  Sparkles,
  SlidersHorizontal,
  Palette,
  Image as ImageIcon,
  Camera,
  Video,
  Square,
  Frame,
  Heart,
  Smile,
  Gift,
  PartyPopper,
  CloudSun,
  Wand2,
  X,
} from 'lucide-react';
import { ACCESSORIES, type AccessoryId } from '../three/accessories';
import { CAMERA_FILTERS, type FilterId } from '../data/filters';
import {
  NAILONG_EXPRESSIONS,
  type CoupleSkitId,
  type NailongExpression,
  type PropItemId,
  type WeatherEffectId,
} from '../data/dogs';
import type { VirtualTiltDeg } from '../three/petScene';

export type TrayTab =
  | 'toys'
  | 'skits'
  | 'moods'
  | 'props'
  | 'party'
  | 'hats'
  | 'fx'
  | 'filters'
  | 'size';

interface ControlTrayProps {
  isLandscape: boolean;
  virtualTilt: VirtualTiltDeg;
  hudHidden: boolean;
  menuOpen: boolean;
  onToggleMenu: () => void;
  openTab: TrayTab;
  onSelectTab: (tab: TrayTab) => void;
  onTossBall: () => void;
  onTossTreat: () => void;
  onWhistlePose: () => void;
  laserActive: boolean;
  onToggleLaser: () => void;
  onBlowBubbles: () => void;
  onTriggerCoupleSkit: (skit: CoupleSkitId) => void;
  nailongExpr: NailongExpression;
  onSelectNailongExpr: (expr: NailongExpression) => void;
  onNailongAction: (action: 'squish' | 'wiggle' | 'sneeze') => void;
  activeProp: PropItemId | null;
  onSelectProp: (prop: PropItemId | null) => void;
  onStartFourCut: () => void;
  fourCutActive: boolean;
  onSpotlightSpin: () => void;
  onMatchFaceChallenge: () => void;
  onToggleBubblesText: () => void;
  bubblesTextActive: boolean;
  weatherFx: WeatherEffectId;
  onSelectWeatherFx: (fx: WeatherEffectId) => void;
  accessory: AccessoryId;
  onSelectAccessory: (id: AccessoryId) => void;
  filterId: FilterId;
  onSelectFilter: (id: FilterId) => void;
  dogScale: number;
  onChangeDogScale: (scale: number) => void;
  floorOffset: number;
  onChangeFloorOffset: (offset: number) => void;
  onResetWorld: () => void;
  polaroidFrame: boolean;
  onTogglePolaroid: () => void;
  onSnapPhoto: () => void;
  isRecording: boolean;
  onToggleRecord: () => void;
  snapCount: number;
  latestSnapThumb: string | null;
  onOpenGallery: () => void;
}

const SKITS: { id: CoupleSkitId; label: string; emoji: string }[] = [
  { id: 'hold_hands', label: 'Hold Hands', emoji: '🤝' },
  { id: 'hug', label: 'Cozy Hug', emoji: '🫂' },
  { id: 'tease', label: 'Tease', emoji: '😜' },
  { id: 'kiss', label: 'Send Heart', emoji: '💕' },
  { id: 'jump_wave', label: 'Jump Wave', emoji: '🙌' },
];

const WEATHER_OPTIONS: { id: WeatherEffectId; label: string; emoji: string }[] = [
  { id: 'none', label: 'Clear', emoji: '☀️' },
  { id: 'hearts', label: 'Hearts', emoji: '💖' },
  { id: 'petals', label: 'Petals', emoji: '🌸' },
  { id: 'sparkles', label: 'Sparkles', emoji: '✨' },
  { id: 'confetti', label: 'Confetti', emoji: '🎉' },
];

export const ControlTray: React.FC<ControlTrayProps> = (props) => {
  const {
    isLandscape,
    virtualTilt,
    hudHidden,
    menuOpen,
    onToggleMenu,
    openTab,
    onSelectTab,
    onTossBall,
    onTossTreat,
    onWhistlePose,
    laserActive,
    onToggleLaser,
    onBlowBubbles,
    onTriggerCoupleSkit,
    nailongExpr,
    onSelectNailongExpr,
    onNailongAction,
    activeProp,
    onSelectProp,
    onStartFourCut,
    fourCutActive,
    onSpotlightSpin,
    onMatchFaceChallenge,
    onToggleBubblesText,
    bubblesTextActive,
    weatherFx,
    onSelectWeatherFx,
    accessory,
    onSelectAccessory,
    filterId,
    onSelectFilter,
    dogScale,
    onChangeDogScale,
    floorOffset,
    onChangeFloorOffset,
    onResetWorld,
    polaroidFrame,
    onTogglePolaroid,
    onSnapPhoto,
    isRecording,
    onToggleRecord,
    snapCount,
    latestSnapThumb,
    onOpenGallery,
  } = props;

  if (hudHidden) return null;

  const iconRotStyle: React.CSSProperties =
    virtualTilt !== 0
      ? { transform: `rotate(${virtualTilt}deg)`, transition: 'transform 220ms ease' }
      : { transition: 'transform 220ms ease' };

  const tabItems: { id: TrayTab; label: string; icon: React.ReactNode }[] = [
    { id: 'toys', label: 'Toys', icon: <Bone className="w-3.5 h-3.5" /> },
    { id: 'skits', label: 'Couple', icon: <Heart className="w-3.5 h-3.5" /> },
    { id: 'moods', label: 'Moods', icon: <Smile className="w-3.5 h-3.5" /> },
    { id: 'props', label: 'Props', icon: <Gift className="w-3.5 h-3.5" /> },
    { id: 'party', label: 'Party', icon: <PartyPopper className="w-3.5 h-3.5" /> },
    { id: 'hats', label: 'Hats', icon: <Sparkles className="w-3.5 h-3.5" /> },
    { id: 'fx', label: 'FX', icon: <CloudSun className="w-3.5 h-3.5" /> },
    { id: 'filters', label: 'Filters', icon: <Palette className="w-3.5 h-3.5" /> },
    { id: 'size', label: 'Size', icon: <SlidersHorizontal className="w-3.5 h-3.5" /> },
  ];

  const drawerContent = menuOpen && (
    <div
      data-testid="controls-drawer"
      className="rounded-2xl bg-stone-950/82 backdrop-blur-md border border-white/15 p-2.5 text-white shadow-2xl space-y-2"
    >
      <div className="flex items-center justify-between gap-1.5">
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
          {tabItems.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => onSelectTab(t.id)}
              className={`shrink-0 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
                openTab === t.id ? 'bg-amber-400 text-stone-950' : 'bg-white/10 text-white/85 hover:bg-white/20'
              }`}
            >
              {t.icon}
              {t.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={onToggleMenu}
          aria-label="Close controls"
          className="shrink-0 rounded-full bg-white/10 p-1 text-stone-300 hover:bg-white/20"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {openTab === 'toys' && (
        <div className="flex flex-wrap items-center justify-center gap-1.5">
          <button
            type="button"
            onClick={onTossBall}
            className="rounded-full bg-rose-500 text-white px-3 py-1 text-xs font-bold shadow hover:bg-rose-400"
          >
            ⚽ Ball
          </button>
          <button
            type="button"
            onClick={onTossTreat}
            className="rounded-full bg-amber-400 text-stone-950 px-3 py-1 text-xs font-bold shadow hover:bg-amber-300"
          >
            🦴 Treat
          </button>
          <button
            type="button"
            onClick={onToggleLaser}
            className={`rounded-full px-3 py-1 text-xs font-bold border ${
              laserActive
                ? 'bg-rose-500 text-white border-rose-300'
                : 'bg-white/10 text-white border-white/15'
            }`}
          >
            🔴 Laser
          </button>
          <button
            type="button"
            onClick={onBlowBubbles}
            className="rounded-full bg-sky-500 text-white px-3 py-1 text-xs font-bold shadow hover:bg-sky-400"
          >
            🫧 Bubbles
          </button>
          <button
            type="button"
            onClick={onWhistlePose}
            className="rounded-full bg-white/15 text-white px-3 py-1 text-xs font-bold hover:bg-white/25"
          >
            📸 Recall
          </button>
        </div>
      )}

      {openTab === 'skits' && (
        <div className="flex flex-wrap items-center justify-center gap-1.5">
          {SKITS.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => onTriggerCoupleSkit(s.id)}
              className="rounded-full bg-rose-500/85 hover:bg-rose-400 text-white px-3 py-1 text-xs font-bold"
            >
              {s.emoji} {s.label}
            </button>
          ))}
        </div>
      )}

      {openTab === 'moods' && (
        <div className="space-y-1.5">
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
            <button
              type="button"
              onClick={() => onSelectNailongExpr('auto')}
              className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold border ${
                nailongExpr === 'auto'
                  ? 'bg-amber-400 text-stone-950 border-amber-300'
                  : 'bg-white/10 text-white border-white/15'
              }`}
            >
              🙂 Normal
            </button>
            {NAILONG_EXPRESSIONS.map((e) => (
              <button
                key={e.id}
                type="button"
                onClick={() => onSelectNailongExpr(e.id)}
                className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold border ${
                  nailongExpr === e.id
                    ? 'bg-amber-400 text-stone-950 border-amber-300'
                    : 'bg-white/10 text-white border-white/15'
                }`}
              >
                {e.emoji} {e.label}
              </button>
            ))}
          </div>
          <div className="flex items-center justify-center gap-1.5">
            <button
              type="button"
              onClick={() => onNailongAction('squish')}
              className="rounded-full bg-yellow-400 text-stone-950 px-3 py-1 text-xs font-bold"
            >
              💛 Squish
            </button>
            <button
              type="button"
              onClick={() => onNailongAction('wiggle')}
              className="rounded-full bg-orange-400 text-stone-950 px-3 py-1 text-xs font-bold"
            >
              💃 Wiggle
            </button>
            <button
              type="button"
              onClick={() => onNailongAction('sneeze')}
              className="rounded-full bg-rose-500 text-white px-3 py-1 text-xs font-bold"
            >
              🔥 Sneeze
            </button>
          </div>
        </div>
      )}

      {openTab === 'props' && (
        <div className="flex flex-wrap items-center justify-center gap-1.5">
          <button
            type="button"
            onClick={() => onSelectProp(activeProp === 'boombox' ? null : 'boombox')}
            className={`rounded-full px-3 py-1 text-xs font-bold border ${
              activeProp === 'boombox'
                ? 'bg-amber-400 text-stone-950 border-amber-300'
                : 'bg-white/10 text-white border-white/15'
            }`}
          >
            📻 Boombox
          </button>
          <button
            type="button"
            onClick={() => onSelectProp(activeProp === 'boba' ? null : 'boba')}
            className={`rounded-full px-3 py-1 text-xs font-bold border ${
              activeProp === 'boba'
                ? 'bg-amber-400 text-stone-950 border-amber-300'
                : 'bg-white/10 text-white border-white/15'
            }`}
          >
            🧋 Boba Tea
          </button>
          <button
            type="button"
            onClick={() => onSelectProp(activeProp === 'cake' ? null : 'cake')}
            className={`rounded-full px-3 py-1 text-xs font-bold border ${
              activeProp === 'cake'
                ? 'bg-amber-400 text-stone-950 border-amber-300'
                : 'bg-white/10 text-white border-white/15'
            }`}
          >
            🎂 Cake
          </button>
          {activeProp && (
            <button
              type="button"
              onClick={() => onSelectProp(null)}
              className="rounded-full bg-white/15 text-white px-2.5 py-1 text-xs font-bold"
            >
              Clear
            </button>
          )}
        </div>
      )}

      {openTab === 'party' && (
        <div className="flex flex-wrap items-center justify-center gap-1.5">
          <button
            type="button"
            disabled={fourCutActive}
            onClick={onStartFourCut}
            className="rounded-full bg-rose-500 text-white px-3 py-1 text-xs font-bold disabled:opacity-50"
          >
            🎞️ 4-Cut Strip
          </button>
          <button
            type="button"
            onClick={onSpotlightSpin}
            className="rounded-full bg-amber-400 text-stone-950 px-3 py-1 text-xs font-bold"
          >
            🎡 Spotlight Spin
          </button>
          <button
            type="button"
            onClick={onMatchFaceChallenge}
            className="rounded-full bg-sky-500 text-white px-3 py-1 text-xs font-bold"
          >
            😜 Match Face
          </button>
          <button
            type="button"
            onClick={onToggleBubblesText}
            className={`rounded-full px-3 py-1 text-xs font-bold border ${
              bubblesTextActive
                ? 'bg-white text-stone-950 border-white'
                : 'bg-white/10 text-white border-white/15'
            }`}
          >
            💬 Bubbles
          </button>
        </div>
      )}

      {openTab === 'hats' && (
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {ACCESSORIES.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectAccessory(item.id)}
              className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold transition ${
                accessory === item.id
                  ? 'bg-amber-400 text-stone-950'
                  : 'bg-white/10 text-white/90 hover:bg-white/20'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}

      {openTab === 'fx' && (
        <div className="flex flex-wrap items-center justify-center gap-1.5">
          {WEATHER_OPTIONS.map((w) => (
            <button
              key={w.id}
              type="button"
              onClick={() => onSelectWeatherFx(w.id)}
              className={`rounded-full px-3 py-1 text-xs font-bold border ${
                weatherFx === w.id
                  ? 'bg-amber-400 text-stone-950 border-amber-300'
                  : 'bg-white/10 text-white border-white/15'
              }`}
            >
              {w.emoji} {w.label}
            </button>
          ))}
        </div>
      )}

      {openTab === 'filters' && (
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {CAMERA_FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => onSelectFilter(f.id)}
              className={`shrink-0 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold transition ${
                filterId === f.id
                  ? 'bg-white text-stone-950'
                  : 'bg-white/10 text-white/90 hover:bg-white/20'
              }`}
            >
              <span
                className="w-2.5 h-2.5 rounded-full border border-white/40"
                style={{ backgroundColor: f.swatch }}
              />
              {f.label}
            </button>
          ))}
        </div>
      )}

      {openTab === 'size' && (
        <div className="flex flex-col gap-2 text-xs">
          <div className="flex items-center gap-2.5">
            <span className="w-12 font-bold text-stone-300">Size</span>
            <input
              type="range"
              aria-label="Character size"
              min={0.6}
              max={1.7}
              step={0.05}
              value={dogScale}
              onChange={(e) => onChangeDogScale(parseFloat(e.target.value))}
              className="flex-1 accent-amber-400"
            />
            <span className="w-10 text-right font-mono">{dogScale.toFixed(2)}x</span>
          </div>
          <div className="flex items-center gap-2.5">
            <span className="w-12 font-bold text-stone-300">Height</span>
            <input
              type="range"
              aria-label="Floor height"
              min={-25}
              max={30}
              step={1}
              value={floorOffset}
              onChange={(e) => onChangeFloorOffset(parseInt(e.target.value, 10))}
              className="flex-1 accent-amber-400"
            />
            <button
              type="button"
              onClick={onResetWorld}
              className="rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-bold hover:bg-white/25"
            >
              Reset
            </button>
          </div>
        </div>
      )}
    </div>
  );

  if (isLandscape) {
    return (
      <>
        {drawerContent && (
          <div className="pointer-events-auto relative z-20 pl-3 pb-2.5 pr-24 max-w-[72vw]">
            {drawerContent}
          </div>
        )}

        <aside
          data-testid="landscape-shutter-rail"
          className="pointer-events-auto fixed right-2.5 top-1/2 -translate-y-1/2 z-30 flex flex-col items-center gap-2.5 rounded-3xl bg-stone-950/60 backdrop-blur-md px-2 py-3 border border-white/15"
        >
          <button
            type="button"
            onClick={onOpenGallery}
            aria-label="Open Snap Gallery"
            className="relative w-10 h-10 rounded-xl bg-stone-900 border border-white/25 overflow-hidden flex items-center justify-center text-white"
          >
            {latestSnapThumb ? (
              <img src={latestSnapThumb} alt="Latest snap" className="w-full h-full object-cover" />
            ) : (
              <ImageIcon className="w-4 h-4 text-stone-300" />
            )}
            {snapCount > 0 && (
              <span className="absolute -top-1 -right-1 rounded-full bg-rose-500 text-[9px] font-bold px-1 text-white">
                {snapCount}
              </span>
            )}
          </button>

          <button
            type="button"
            data-testid="controls-toggle-btn"
            onClick={onToggleMenu}
            aria-label="Open controls menu"
            className={`w-10 h-10 rounded-full flex items-center justify-center border transition ${
              menuOpen
                ? 'bg-amber-400 text-stone-950 border-amber-300'
                : 'bg-stone-900 text-white border-white/20'
            }`}
          >
            <Wand2 className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onSnapPhoto}
            aria-label="Take photo"
            className="w-14 h-14 rounded-full bg-white p-1 shadow-xl active:scale-90 transition flex items-center justify-center ring-4 ring-white/30"
          >
            <div className="w-full h-full rounded-full bg-rose-500 flex items-center justify-center text-white">
              <Camera className="w-6 h-6" />
            </div>
          </button>

          <button
            type="button"
            onClick={onToggleRecord}
            aria-label={isRecording ? 'Stop recording' : 'Record video'}
            className={`w-10 h-10 rounded-full flex items-center justify-center border transition ${
              isRecording
                ? 'bg-rose-600 text-white border-rose-300 animate-pulse'
                : 'bg-stone-900 text-white border-white/20'
            }`}
          >
            {isRecording ? <Square className="w-4 h-4 fill-white" /> : <Video className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={onTogglePolaroid}
            aria-label="Toggle Polaroid frame"
            className={`w-10 h-10 rounded-xl flex items-center justify-center border transition ${
              polaroidFrame
                ? 'bg-amber-400 text-stone-950 border-amber-300'
                : 'bg-stone-900 text-white/80 border-white/15'
            }`}
          >
            <Frame className="w-4 h-4" />
          </button>
        </aside>
      </>
    );
  }

  // Portrait: ultra-clean single shutter bar; controls pop up only when toggled
  return (
    <footer className="pointer-events-auto relative z-20 flex flex-col gap-2 px-3 pb-3">
      {drawerContent}

      <div className="flex items-center justify-between px-2">
        <button
          type="button"
          onClick={onOpenGallery}
          aria-label="Open Snap Gallery"
          style={iconRotStyle}
          className="relative w-11 h-11 rounded-2xl bg-stone-950/65 backdrop-blur-md border border-white/25 overflow-hidden flex items-center justify-center text-white hover:scale-105 transition"
        >
          {latestSnapThumb ? (
            <img src={latestSnapThumb} alt="Latest snap" className="w-full h-full object-cover" />
          ) : (
            <ImageIcon className="w-5 h-5 text-stone-300" />
          )}
          {snapCount > 0 && (
            <span className="absolute -top-1 -right-1 rounded-full bg-rose-500 text-[10px] font-bold px-1.5 py-0.5 text-white shadow">
              {snapCount}
            </span>
          )}
        </button>

        <button
          type="button"
          data-testid="controls-toggle-btn"
          onClick={onToggleMenu}
          aria-label="Open controls menu"
          style={iconRotStyle}
          className={`w-11 h-11 rounded-full flex items-center justify-center border backdrop-blur-md transition ${
            menuOpen
              ? 'bg-amber-400 text-stone-950 border-amber-300'
              : 'bg-stone-950/65 text-white border-white/20 hover:bg-stone-900'
          }`}
        >
          <Wand2 className="w-5 h-5" />
        </button>

        <button
          type="button"
          onClick={onSnapPhoto}
          aria-label="Take photo"
          style={iconRotStyle}
          className="w-16 h-16 rounded-full bg-white p-1 shadow-xl active:scale-90 transition flex items-center justify-center ring-4 ring-white/30"
        >
          <div className="w-full h-full rounded-full bg-rose-500 flex items-center justify-center text-white">
            <Camera className="w-6 h-6" />
          </div>
        </button>

        <button
          type="button"
          onClick={onToggleRecord}
          aria-label={isRecording ? 'Stop recording' : 'Record video'}
          style={iconRotStyle}
          className={`w-11 h-11 rounded-full flex items-center justify-center border backdrop-blur-md transition ${
            isRecording
              ? 'bg-rose-600 text-white border-rose-300 animate-pulse'
              : 'bg-stone-950/65 text-white border-white/20 hover:bg-stone-900'
          }`}
        >
          {isRecording ? <Square className="w-4 h-4 fill-white" /> : <Video className="w-4 h-4" />}
        </button>

        <button
          type="button"
          onClick={onTogglePolaroid}
          aria-label="Toggle Polaroid frame"
          style={iconRotStyle}
          className={`w-11 h-11 rounded-2xl flex flex-col items-center justify-center gap-0.5 border backdrop-blur-md transition ${
            polaroidFrame
              ? 'bg-amber-400 text-stone-950 border-amber-300'
              : 'bg-stone-950/65 text-white/80 border-white/15'
          }`}
        >
          <Frame className="w-4 h-4" />
        </button>
      </div>
    </footer>
  );
};
