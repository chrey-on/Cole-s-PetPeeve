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
  Frame
} from 'lucide-react';
import { ACCESSORIES, type AccessoryId } from '../three/accessories';
import { CAMERA_FILTERS, type FilterId } from '../data/filters';

export type TrayTab = 'toys' | 'hats' | 'filters' | 'size' | null;

interface ControlTrayProps {
  openTab: TrayTab;
  onToggleTab: (tab: Exclude<TrayTab, null>) => void;
  onTossBall: () => void;
  onTossTreat: () => void;
  onWhistlePose: () => void;
  accessory: AccessoryId;
  onSelectAccessory: (id: AccessoryId) => void;
  filterId: FilterId;
  onSelectFilter: (id: FilterId) => void;
  dogScale: number;
  onChangeDogScale: (scale: number) => void;
  floorOffset: number;
  onChangeFloorOffset: (offset: number) => void;
  polaroidFrame: boolean;
  onTogglePolaroid: () => void;
  onSnapPhoto: () => void;
  isRecording: boolean;
  onToggleRecord: () => void;
  snapCount: number;
  latestSnapThumb: string | null;
  onOpenGallery: () => void;
}

export const ControlTray: React.FC<ControlTrayProps> = ({
  openTab,
  onToggleTab,
  onTossBall,
  onTossTreat,
  onWhistlePose,
  accessory,
  onSelectAccessory,
  filterId,
  onSelectFilter,
  dogScale,
  onChangeDogScale,
  floorOffset,
  onChangeFloorOffset,
  polaroidFrame,
  onTogglePolaroid,
  onSnapPhoto,
  isRecording,
  onToggleRecord,
  snapCount,
  latestSnapThumb,
  onOpenGallery
}) => {
  return (
    <footer className="pointer-events-auto relative z-20 flex flex-col gap-2 px-2.5 pb-3 pt-1">
      {/* Expandable Tool Drawer */}
      {openTab && (
        <div className="rounded-2xl bg-stone-950/75 backdrop-blur-lg border border-white/15 p-2.5 text-white shadow-xl">
          {openTab === 'toys' && (
            <div className="flex items-center justify-between gap-1.5">
              <button
                type="button"
                onClick={onTossBall}
                className="flex-1 rounded-xl bg-lime-300/95 text-stone-950 font-bold text-xs py-2 active:scale-95 transition cursor-pointer"
              >
                Toss Ball
              </button>
              <button
                type="button"
                onClick={onTossTreat}
                className="flex-1 rounded-xl bg-amber-300/95 text-stone-950 font-bold text-xs py-2 active:scale-95 transition cursor-pointer"
              >
                Toss Treat
              </button>
              <button
                type="button"
                onClick={onWhistlePose}
                className="flex-1 rounded-xl bg-rose-300/95 text-stone-950 font-bold text-xs py-2 active:scale-95 transition cursor-pointer"
              >
                Whistle Pose
              </button>
            </div>
          )}

          {openTab === 'hats' && (
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {ACCESSORIES.map((acc) => {
                const active = accessory === acc.id;
                return (
                  <button
                    key={acc.id}
                    type="button"
                    onClick={() => onSelectAccessory(acc.id)}
                    className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-bold border transition cursor-pointer ${
                      active
                        ? 'bg-rose-400 text-stone-950 border-rose-200'
                        : 'bg-white/10 text-white border-white/15'
                    }`}
                  >
                    {acc.label}
                  </button>
                );
              })}
            </div>
          )}

          {openTab === 'filters' && (
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {CAMERA_FILTERS.map((flt) => {
                const active = filterId === flt.id;
                return (
                  <button
                    key={flt.id}
                    type="button"
                    onClick={() => onSelectFilter(flt.id)}
                    className={`shrink-0 flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs font-bold border transition cursor-pointer ${
                      active
                        ? 'bg-amber-300 text-stone-950 border-amber-100'
                        : 'bg-white/10 text-white border-white/15'
                    }`}
                  >
                    <span
                      className="w-3 h-3 rounded-full border border-black/25"
                      style={{ backgroundColor: flt.swatch }}
                    />
                    {flt.label}
                  </button>
                );
              })}
            </div>
          )}

          {openTab === 'size' && (
            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between gap-3">
                <span className="font-semibold text-stone-200 w-20">
                  Size {dogScale.toFixed(1)}x
                </span>
                <input
                  type="range"
                  aria-label="Dog Size"
                  min={0.4}
                  max={1.8}
                  step={0.05}
                  value={dogScale}
                  onChange={(e) => onChangeDogScale(parseFloat(e.target.value))}
                  className="flex-1 accent-amber-300 cursor-pointer"
                />
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="font-semibold text-stone-200 w-20">
                  Floor {floorOffset >= 0 ? `+${floorOffset.toFixed(2)}` : floorOffset.toFixed(2)}
                </span>
                <input
                  type="range"
                  aria-label="Floor Height"
                  min={-0.55}
                  max={0.45}
                  step={0.05}
                  value={floorOffset}
                  onChange={(e) => onChangeFloorOffset(parseFloat(e.target.value))}
                  className="flex-1 accent-rose-300 cursor-pointer"
                />
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tool Selector Pills */}
      <div className="flex items-center justify-center gap-1.5">
        {(
          [
            { id: 'toys', label: 'Toys', icon: Bone },
            { id: 'hats', label: 'Hats', icon: Sparkles },
            { id: 'filters', label: 'Filters', icon: Palette },
            { id: 'size', label: 'Size', icon: SlidersHorizontal }
          ] as const
        ).map(({ id, label, icon: Icon }) => {
          const active = openTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onToggleTab(id)}
              className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold border transition cursor-pointer backdrop-blur-md ${
                active
                  ? 'bg-white text-stone-950 border-white'
                  : 'bg-stone-950/55 text-white border-white/15'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {label}
            </button>
          );
        })}
      </div>

      {/* Bottom Shutter Dock */}
      <div className="flex items-center justify-between px-2">
        {/* Gallery Button */}
        <button
          type="button"
          onClick={onOpenGallery}
          aria-label="Open Keepsake Gallery"
          className="relative w-11 h-11 rounded-xl bg-stone-950/65 backdrop-blur-md border border-white/25 overflow-hidden flex items-center justify-center active:scale-95 transition cursor-pointer"
        >
          {latestSnapThumb ? (
            <img src={latestSnapThumb} alt="Latest snap" className="w-full h-full object-cover" />
          ) : (
            <ImageIcon className="w-5 h-5 text-white/80" />
          )}
          {snapCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 bg-rose-500 text-white text-[9px] font-bold px-1.5 rounded-full">
              {snapCount}
            </span>
          )}
        </button>

        {/* Center Photo + Record Buttons */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onSnapPhoto}
            aria-label="Snap Photo"
            className="w-14 h-14 rounded-full bg-white p-1 shadow-lg ring-4 ring-white/30 active:scale-90 transition cursor-pointer flex items-center justify-center"
          >
            <span className="w-full h-full rounded-full border-2 border-stone-900 flex items-center justify-center text-stone-900">
              <Camera className="w-6 h-6" />
            </span>
          </button>

          <button
            type="button"
            onClick={onToggleRecord}
            aria-label={isRecording ? 'Stop Recording' : 'Record Video Clip'}
            className={`w-10 h-10 rounded-full border border-white/25 flex items-center justify-center active:scale-90 transition cursor-pointer backdrop-blur-md ${
              isRecording ? 'bg-red-500 text-white animate-pulse' : 'bg-stone-950/65 text-white'
            }`}
            title={isRecording ? 'Stop Video' : 'Record Video Clip'}
          >
            {isRecording ? <Square className="w-4 h-4 fill-white" /> : <Video className="w-4 h-4" />}
          </button>
        </div>

        {/* Polaroid Frame Toggle */}
        <button
          type="button"
          onClick={onTogglePolaroid}
          aria-label="Toggle Polaroid Frame"
          className={`w-11 h-11 rounded-xl border flex flex-col items-center justify-center gap-0.5 active:scale-95 transition cursor-pointer backdrop-blur-md ${
            polaroidFrame
              ? 'bg-amber-300 text-stone-950 border-amber-100'
              : 'bg-stone-950/65 text-white border-white/20'
          }`}
          title="Polaroid Frame"
        >
          <Frame className="w-4 h-4" />
          <span className="text-[9px] font-bold">Frame</span>
        </button>
      </div>
    </footer>
  );
};
