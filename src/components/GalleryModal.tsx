import React from 'react';
import { X, Download, Trash2, Pencil } from 'lucide-react';
import type { SavedSnap } from '../services/galleryStore';

interface GalleryModalProps {
  snaps: SavedSnap[];
  onClose: () => void;
  onDownload: (snap: SavedSnap) => void;
  onDelete: (id: string) => void;
  onDoodle?: (snap: SavedSnap) => void;
}

export const GalleryModal: React.FC<GalleryModalProps> = ({
  snaps,
  onClose,
  onDownload,
  onDelete,
  onDoodle,
}) => {
  return (
    <div className="fixed inset-0 z-40 bg-stone-950/80 backdrop-blur-md flex items-center justify-center p-3">
      <div className="w-full max-w-sm max-h-[85vh] rounded-2xl bg-stone-900 border border-white/15 flex flex-col overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
          <h2 className="font-display text-base font-bold text-white">
            Keepsake Snaps ({snaps.length})
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Gallery"
            className="rounded-full p-1 text-stone-300 hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3">
          {snaps.length === 0 ? (
            <p className="text-center text-xs text-stone-400 py-10">
              No snaps yet. Tap the shutter button to capture Sunny, Mochi, Bruno, Nailong, Ian &amp; Cole!
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-2.5">
              {snaps.map((snap) => (
                <div
                  key={snap.id}
                  className="relative rounded-xl overflow-hidden border border-white/10 bg-stone-950"
                >
                  <img
                    src={snap.dataUrl}
                    alt="Cole's PetPeeve snap"
                    className="w-full h-36 object-cover"
                  />
                  <div className="absolute bottom-1.5 right-1.5 flex items-center gap-1">
                    {onDoodle && (
                      <button
                        type="button"
                        onClick={() => onDoodle(snap)}
                        aria-label="Doodle Snap"
                        className="rounded-full bg-stone-950/75 p-1.5 text-amber-300 hover:bg-amber-400 hover:text-stone-950 cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onDownload(snap)}
                      aria-label="Save Snap"
                      className="rounded-full bg-stone-950/75 p-1.5 text-white hover:bg-amber-400 hover:text-stone-950 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(snap.id)}
                      aria-label="Delete Snap"
                      className="rounded-full bg-stone-950/75 p-1.5 text-rose-300 hover:bg-rose-500 hover:text-white cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
