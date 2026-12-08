import React from 'react';
import { RefreshCw, Sparkles, X } from 'lucide-react';
import { applyPwaUpdate, dismissPwaBanner, type PwaUpdateState } from '../services/pwaUpdater';

interface UpdateBannerProps {
  pwaState: PwaUpdateState;
}

export const UpdateBanner: React.FC<UpdateBannerProps> = ({ pwaState }) => {
  if (!pwaState.updateReady && !pwaState.justUpdated) return null;

  return (
    <div
      data-testid="pwa-update-banner"
      className="pointer-events-auto absolute top-14 left-1/2 -translate-x-1/2 z-40 flex items-center gap-2 rounded-full bg-stone-950/90 text-white px-3.5 py-2 shadow-xl border border-amber-400/50 backdrop-blur-md whitespace-nowrap"
    >
      <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
      <span className="text-xs font-semibold">
        {pwaState.updateReady ? 'New v2 update ready!' : 'Updated to latest v2!'}
      </span>
      {pwaState.updateReady && (
        <button
          type="button"
          onClick={applyPwaUpdate}
          className="inline-flex items-center gap-1 rounded-full bg-amber-400 text-stone-950 px-2.5 py-0.5 text-[11px] font-bold hover:bg-amber-300"
        >
          <RefreshCw className="w-3 h-3" />
          Update
        </button>
      )}
      <button
        type="button"
        onClick={dismissPwaBanner}
        aria-label="Dismiss update notice"
        className="text-stone-400 hover:text-white p-0.5"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};
