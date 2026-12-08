import React, { useEffect, useRef, useState } from 'react';
import { Check, RotateCcw, X } from 'lucide-react';

interface DoodleEditorModalProps {
  imageSrc: string | null;
  onCancel: () => void;
  onSave: (editedDataUrl: string) => void;
}

const PEN_COLORS = ['#fb7185', '#facc15', '#38bdf8', '#ffffff', '#3f2618'];
const STICKERS = ['❤️', '⭐', '🐾', '🧋', '🔥'];

export const DoodleEditorModal: React.FC<DoodleEditorModalProps> = ({
  imageSrc,
  onCancel,
  onSave,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const historyRef = useRef<ImageData[]>([]);
  const drawingRef = useRef(false);
  const [penColor, setPenColor] = useState(PEN_COLORS[0]);
  const [activeSticker, setActiveSticker] = useState<string | null>(null);

  useEffect(() => {
    if (!imageSrc) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const img = new Image();
    img.onload = () => {
      canvas.width = img.width;
      canvas.height = img.height;
      ctx.drawImage(img, 0, 0);
      historyRef.current = [ctx.getImageData(0, 0, canvas.width, canvas.height)];
    };
    img.src = imageSrc;
  }, [imageSrc]);

  if (!imageSrc) return null;

  const getCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const { x, y } = getCoords(e);
    if (activeSticker) {
      ctx.font = `${Math.round(canvas.width * 0.09)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(activeSticker, x, y);
      historyRef.current.push(ctx.getImageData(0, 0, canvas.width, canvas.height));
      return;
    }

    drawingRef.current = true;
    ctx.strokeStyle = penColor;
    ctx.lineWidth = Math.max(6, canvas.width * 0.01);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || activeSticker) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const { x, y } = getCoords(e);
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const handlePointerUp = () => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (canvas && ctx) {
      historyRef.current.push(ctx.getImageData(0, 0, canvas.width, canvas.height));
    }
  };

  const handleUndo = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx || historyRef.current.length <= 1) return;
    historyRef.current.pop();
    const prev = historyRef.current[historyRef.current.length - 1];
    ctx.putImageData(prev, 0, 0);
  };

  const handleSave = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    onSave(canvas.toDataURL('image/png'));
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-stone-950/90 backdrop-blur-sm p-3">
      <div className="flex items-center justify-between w-full max-w-lg mb-2 text-white">
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex items-center gap-1 rounded-full bg-stone-800 px-3 py-1.5 text-xs font-bold"
        >
          <X className="w-4 h-4" /> Skip
        </button>
        <span className="font-display text-sm font-bold">✏️ Doodle &amp; Stickers</span>
        <button
          type="button"
          onClick={handleSave}
          className="inline-flex items-center gap-1 rounded-full bg-rose-500 px-3.5 py-1.5 text-xs font-bold"
        >
          <Check className="w-4 h-4" /> Save
        </button>
      </div>

      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="max-h-[68vh] max-w-full rounded-2xl border-2 border-white/20 shadow-2xl touch-none bg-stone-900"
      />

      <div className="mt-3 flex flex-wrap items-center justify-center gap-2 rounded-full bg-stone-900/90 px-3 py-2 border border-white/15">
        {PEN_COLORS.map((col) => (
          <button
            key={col}
            type="button"
            onClick={() => {
              setActiveSticker(null);
              setPenColor(col);
            }}
            className={`w-6 h-6 rounded-full border-2 ${
              !activeSticker && penColor === col ? 'border-white scale-115' : 'border-stone-600'
            }`}
            style={{ backgroundColor: col }}
          />
        ))}
        <span className="h-4 w-px bg-white/20 mx-0.5" />
        {STICKERS.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setActiveSticker((prev) => (prev === s ? null : s))}
            className={`text-base px-1.5 py-0.5 rounded-full ${
              activeSticker === s ? 'bg-amber-400/30 ring-2 ring-amber-400' : 'hover:bg-white/10'
            }`}
          >
            {s}
          </button>
        ))}
        <button
          type="button"
          onClick={handleUndo}
          aria-label="Undo stroke"
          className="ml-1 rounded-full bg-stone-800 p-1.5 text-white hover:bg-stone-700"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
