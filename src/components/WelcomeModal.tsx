import React from 'react';
import { Heart } from 'lucide-react';

interface WelcomeModalProps {
  onStart: () => void;
}

export const WelcomeModal: React.FC<WelcomeModalProps> = ({ onStart }) => {
  return (
    <div className="fixed inset-0 z-50 bg-stone-950/75 backdrop-blur-md flex items-center justify-center p-4">
      <div className="w-full max-w-[300px] rounded-3xl bg-amber-50 text-stone-900 p-5 border-2 border-amber-200 shadow-2xl text-center space-y-3">
        <div className="mx-auto w-12 h-12 rounded-2xl bg-rose-100 flex items-center justify-center">
          <Heart className="w-6 h-6 text-rose-500 fill-rose-500" />
        </div>
        <h1 className="font-display text-xl font-bold tracking-tight">Cole&apos;s PetPeeve</h1>
        <p className="text-xs text-stone-600 leading-relaxed">
          Sunny, Mochi, Bruno, Nailong, Ian &amp; Cole — plus your Barkada! Tap to walk or pet,
          tilt for landscape, play Couple Skits &amp; 4-Cut photobooths right inside your camera.
        </p>
        <button
          type="button"
          onClick={onStart}
          className="w-full rounded-2xl bg-stone-900 text-amber-50 font-bold text-sm py-2.5 active:scale-95 transition cursor-pointer"
        >
          Open Camera
        </button>
      </div>
    </div>
  );
};
