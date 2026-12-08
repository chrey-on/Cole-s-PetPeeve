import React, { useState } from 'react';
import { Check, Share2, Trash2, UserPlus, X } from 'lucide-react';
import {
  BESTIE_HAIR_COLORS,
  BESTIE_OUTFIT_COLORS,
  BESTIE_SKIN_TONES,
  getBestieShareUrl,
  type BestieConfig,
  type BestieHairStyle,
  type BestieOutfitStyle,
} from '../data/besties';

interface BestieCreatorModalProps {
  open: boolean;
  besties: BestieConfig[];
  onClose: () => void;
  onAddBestie: (bestie: BestieConfig) => void;
  onDeleteBestie: (id: `bestie_${string}`) => void;
}

const HAIR_STYLES: { id: BestieHairStyle; label: string }[] = [
  { id: 'bob', label: 'Bob' },
  { id: 'long', label: 'Long' },
  { id: 'fluffy', label: 'Fluffy' },
  { id: 'bun', label: 'Bun' },
];

const OUTFIT_STYLES: { id: BestieOutfitStyle; label: string }[] = [
  { id: 'track', label: 'Track' },
  { id: 'hoodie', label: 'Hoodie' },
  { id: 'tee', label: 'Tee' },
  { id: 'dress', label: 'Dress' },
];

export const BestieCreatorModal: React.FC<BestieCreatorModalProps> = ({
  open,
  besties,
  onClose,
  onAddBestie,
  onDeleteBestie,
}) => {
  const [name, setName] = useState('Bea');
  const [skinTone, setSkinTone] = useState(BESTIE_SKIN_TONES[1].hex);
  const [hairStyle, setHairStyle] = useState<BestieHairStyle>('bob');
  const [hairColor, setHairColor] = useState(BESTIE_HAIR_COLORS[0].hex);
  const [hasGlasses, setHasGlasses] = useState(false);
  const [outfitStyle, setOutfitStyle] = useState<BestieOutfitStyle>('hoodie');
  const [outfitColor, setOutfitColor] = useState(BESTIE_OUTFIT_COLORS[1].hex);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  if (!open) return null;

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = name.trim().slice(0, 14) || 'Bestie';
    const created: BestieConfig = {
      id: `bestie_${Date.now().toString(36)}`,
      name: clean,
      skinTone,
      hairStyle,
      hairColor,
      hasGlasses,
      glassesColor: '#27272a',
      outfitStyle,
      outfitColor,
      accentColor: outfitColor,
    };
    onAddBestie(created);
    onClose();
  };

  const handleCopyShare = async (bestie: BestieConfig) => {
    const url = getBestieShareUrl(bestie);
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(bestie.id);
      window.setTimeout(() => setCopiedId(null), 1800);
      return;
    } catch {
      // Fall back to Web Share API on mobile webviews without clipboard access
    }
    try {
      const nav = navigator as Navigator & { share?: (data: ShareData) => Promise<void> };
      if (nav.share) {
        await nav.share({
          title: `${bestie.name} on Cole's PetPeeve`,
          url,
        });
      }
    } catch {
      // Ignore share cancellation
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/75 backdrop-blur-sm p-3">
      <div className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-3xl bg-amber-50 text-stone-900 border-2 border-stone-900 shadow-2xl p-4">
        <div className="flex items-center justify-between pb-3 border-b border-stone-200">
          <div className="flex items-center gap-2">
            <UserPlus className="w-5 h-5 text-rose-500" />
            <h2 className="font-display text-lg font-bold">Add a Bestie</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Bestie Creator"
            className="rounded-full p-1.5 bg-stone-200 hover:bg-stone-300"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleCreate} className="mt-3 space-y-3">
          <div>
            <label className="block text-xs font-bold text-stone-600 mb-1">Nickname</label>
            <input
              type="text"
              maxLength={14}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Bea, Gab, Sam..."
              className="w-full rounded-xl border-2 border-stone-900 bg-white px-3 py-2 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-rose-400"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <span className="block text-xs font-bold text-stone-600 mb-1">Skin Tone</span>
              <div className="flex gap-1.5">
                {BESTIE_SKIN_TONES.map((s) => (
                  <button
                    key={s.hex}
                    type="button"
                    onClick={() => setSkinTone(s.hex)}
                    title={s.label}
                    className={`w-7 h-7 rounded-full border-2 ${
                      skinTone === s.hex ? 'border-stone-900 scale-110' : 'border-stone-300'
                    }`}
                    style={{ backgroundColor: s.hex }}
                  />
                ))}
              </div>
            </div>

            <div>
              <span className="block text-xs font-bold text-stone-600 mb-1">Glasses</span>
              <button
                type="button"
                onClick={() => setHasGlasses((v) => !v)}
                className={`w-full rounded-xl border-2 px-3 py-1.5 text-xs font-bold ${
                  hasGlasses
                    ? 'bg-stone-900 text-white border-stone-900'
                    : 'bg-white text-stone-700 border-stone-300'
                }`}
              >
                {hasGlasses ? '🕶️ Glasses On' : 'No Glasses'}
              </button>
            </div>
          </div>

          <div>
            <span className="block text-xs font-bold text-stone-600 mb-1">Hair Style & Color</span>
            <div className="flex flex-wrap gap-1.5 mb-2">
              {HAIR_STYLES.map((h) => (
                <button
                  key={h.id}
                  type="button"
                  onClick={() => setHairStyle(h.id)}
                  className={`px-3 py-1 rounded-full text-xs font-bold border ${
                    hairStyle === h.id
                      ? 'bg-stone-900 text-white border-stone-900'
                      : 'bg-white text-stone-700 border-stone-300'
                  }`}
                >
                  {h.label}
                </button>
              ))}
            </div>
            <div className="flex gap-1.5">
              {BESTIE_HAIR_COLORS.map((c) => (
                <button
                  key={c.hex}
                  type="button"
                  onClick={() => setHairColor(c.hex)}
                  title={c.label}
                  className={`w-7 h-7 rounded-full border-2 ${
                    hairColor === c.hex ? 'border-stone-900 scale-110' : 'border-stone-300'
                  }`}
                  style={{ backgroundColor: c.hex }}
                />
              ))}
            </div>
          </div>

          <div>
            <span className="block text-xs font-bold text-stone-600 mb-1">Outfit & Color</span>
            <div className="flex flex-wrap gap-1.5 mb-2">
              {OUTFIT_STYLES.map((o) => (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => setOutfitStyle(o.id)}
                  className={`px-3 py-1 rounded-full text-xs font-bold border ${
                    outfitStyle === o.id
                      ? 'bg-rose-500 text-white border-stone-900'
                      : 'bg-white text-stone-700 border-stone-300'
                  }`}
                >
                  {o.label}
                </button>
              ))}
            </div>
            <div className="flex gap-1.5">
              {BESTIE_OUTFIT_COLORS.map((c) => (
                <button
                  key={c.hex}
                  type="button"
                  onClick={() => setOutfitColor(c.hex)}
                  title={c.label}
                  className={`w-7 h-7 rounded-full border-2 ${
                    outfitColor === c.hex ? 'border-stone-900 scale-110' : 'border-stone-300'
                  }`}
                  style={{ backgroundColor: c.hex }}
                />
              ))}
            </div>
          </div>

          <button
            type="submit"
            className="w-full rounded-2xl bg-rose-500 text-white font-display font-bold py-2.5 border-2 border-stone-900 shadow-md hover:bg-rose-400 active:scale-[0.99]"
          >
            ✨ Spawn Bestie into Squad
          </button>
        </form>

        {besties.length > 0 && (
          <div className="mt-4 pt-3 border-t border-stone-200">
            <h3 className="text-xs font-bold text-stone-600 mb-2">Saved Besties ({besties.length})</h3>
            <div className="space-y-1.5">
              {besties.map((b) => (
                <div
                  key={b.id}
                  className="flex items-center justify-between rounded-xl bg-white border border-stone-200 px-3 py-1.5"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="w-3.5 h-3.5 rounded-full border border-stone-900"
                      style={{ backgroundColor: b.outfitColor }}
                    />
                    <span className="text-xs font-bold">{b.name}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => void handleCopyShare(b)}
                      className="inline-flex items-center gap-1 rounded-full bg-amber-100 hover:bg-amber-200 px-2 py-0.5 text-[11px] font-bold text-stone-800"
                    >
                      {copiedId === b.id ? <Check className="w-3 h-3 text-emerald-600" /> : <Share2 className="w-3 h-3" />}
                      {copiedId === b.id ? 'Copied!' : 'Share Link'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteBestie(b.id)}
                      aria-label={`Delete ${b.name}`}
                      className="p-1 text-stone-400 hover:text-rose-500"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
