export type FilterId =
  | 'natural'
  | 'ghibli'
  | 'cafe'
  | 'pastel'
  | 'film'
  | 'night';

export interface CameraFilterPreset {
  id: FilterId;
  label: string;
  cssFilter: string;
  hemiSky: string;
  hemiGround: string;
  keyColor: string;
  rimColor: string;
  rimIntensity: number;
  swatch: string;
}

export const CAMERA_FILTERS: CameraFilterPreset[] = [
  {
    id: 'natural',
    label: 'Natural',
    cssFilter: 'none',
    hemiSky: '#fffdf7',
    hemiGround: '#a8a29e',
    keyColor: '#fffaf0',
    rimColor: '#ffffff',
    rimIntensity: 0.55,
    swatch: '#f5f5f4'
  },
  {
    id: 'ghibli',
    label: 'Ghibli Day',
    cssFilter: 'saturate(1.18) brightness(1.04) contrast(1.03)',
    hemiSky: '#e0f2fe',
    hemiGround: '#bef264',
    keyColor: '#fef9c3',
    rimColor: '#fef08a',
    rimIntensity: 0.9,
    swatch: '#bae6fd'
  },
  {
    id: 'cafe',
    label: 'Cozy Cafe',
    cssFilter: 'sepia(0.18) saturate(1.15) brightness(1.02) contrast(1.04)',
    hemiSky: '#ffedd5',
    hemiGround: '#b45309',
    keyColor: '#fde68a',
    rimColor: '#fed7aa',
    rimIntensity: 0.95,
    swatch: '#fdba74'
  },
  {
    id: 'pastel',
    label: 'Soft Pastel',
    cssFilter: 'saturate(1.12) brightness(1.07) contrast(0.95) hue-rotate(-4deg)',
    hemiSky: '#fce7f3',
    hemiGround: '#ddd6fe',
    keyColor: '#fff1f2',
    rimColor: '#fbcfe8',
    rimIntensity: 0.85,
    swatch: '#fbcfe8'
  },
  {
    id: 'film',
    label: 'Kodak Film',
    cssFilter: 'sepia(0.12) contrast(1.1) saturate(1.08) brightness(0.99)',
    hemiSky: '#fef3c7',
    hemiGround: '#78716c',
    keyColor: '#fde68a',
    rimColor: '#fde047',
    rimIntensity: 0.72,
    swatch: '#fcd34d'
  },
  {
    id: 'night',
    label: 'Night Glow',
    cssFilter: 'brightness(0.92) contrast(1.08) saturate(1.14) hue-rotate(8deg)',
    hemiSky: '#c7d2fe',
    hemiGround: '#312e81',
    keyColor: '#e0e7ff',
    rimColor: '#a5f3fc',
    rimIntensity: 1.05,
    swatch: '#818cf8'
  }
];

export const FILTER_MAP: Record<FilterId, CameraFilterPreset> = Object.fromEntries(
  CAMERA_FILTERS.map((f) => [f.id, f])
) as Record<FilterId, CameraFilterPreset>;
