import React from 'react';
import type { SpeechBubbleBake } from '../services/captureComposite';

interface SpeechBubbleOverlayProps {
  bubbles: SpeechBubbleBake[];
}

export const SpeechBubbleOverlay: React.FC<SpeechBubbleOverlayProps> = ({ bubbles }) => {
  if (bubbles.length === 0) return null;

  return (
    <div className="pointer-events-none absolute inset-0 z-15 overflow-hidden">
      {bubbles.map((b, i) => (
        <div
          key={`${b.text}-${i}`}
          style={{ left: `${b.x}px`, top: `${Math.max(54, b.y - 42)}px` }}
          className="absolute -translate-x-1/2 -translate-y-full rounded-2xl bg-amber-50/95 text-stone-900 border-2 border-stone-900 px-2.5 py-1 text-[11px] font-bold shadow-md whitespace-nowrap"
        >
          {b.text}
        </div>
      ))}
    </div>
  );
};
