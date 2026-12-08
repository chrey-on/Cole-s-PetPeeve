export type BestieHairStyle = 'bob' | 'long' | 'fluffy' | 'bun';
export type BestieOutfitStyle = 'track' | 'hoodie' | 'tee' | 'dress';

export interface BestieConfig {
  id: `bestie_${string}`;
  name: string;
  skinTone: string;
  hairStyle: BestieHairStyle;
  hairColor: string;
  hasGlasses: boolean;
  glassesColor: string;
  outfitStyle: BestieOutfitStyle;
  outfitColor: string;
  accentColor: string;
}

const STORAGE_KEY = 'coles_petpeeve_besties_v1';

export const BESTIE_SKIN_TONES = [
  { label: 'Fair', hex: '#fde2c4' },
  { label: 'Warm', hex: '#f3c69f' },
  { label: 'Honey', hex: '#e0a97c' },
  { label: 'Caramel', hex: '#b67852' },
];

export const BESTIE_HAIR_COLORS = [
  { label: 'Ink', hex: '#26242b' },
  { label: 'Chestnut', hex: '#855236' },
  { label: 'Honey', hex: '#d97706' },
  { label: 'Rose', hex: '#f43f5e' },
  { label: 'Lavender', hex: '#8b5cf6' },
];

export const BESTIE_OUTFIT_COLORS = [
  { label: 'Rose', hex: '#fb7185' },
  { label: 'Sky', hex: '#38bdf8' },
  { label: 'Mint', hex: '#34d399' },
  { label: 'Lilac', hex: '#a78bfa' },
  { label: 'Butter', hex: '#facc15' },
  { label: 'Charcoal', hex: '#27272a' },
];

function sanitizeHex(val: unknown, fallback: string): string {
  return typeof val === 'string' && /^#[0-9a-fA-F]{6}$/.test(val) ? val : fallback;
}

function sanitizeBestie(raw: unknown): BestieConfig | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const name = typeof obj.name === 'string' ? obj.name.trim().slice(0, 14) : '';
  if (!name) return null;

  const hairStyles: BestieHairStyle[] = ['bob', 'long', 'fluffy', 'bun'];
  const outfitStyles: BestieOutfitStyle[] = ['track', 'hoodie', 'tee', 'dress'];
  const hairStyle = hairStyles.includes(obj.hairStyle as BestieHairStyle)
    ? (obj.hairStyle as BestieHairStyle)
    : 'bob';
  const outfitStyle = outfitStyles.includes(obj.outfitStyle as BestieOutfitStyle)
    ? (obj.outfitStyle as BestieOutfitStyle)
    : 'hoodie';

  const rawId = typeof obj.id === 'string' && obj.id.startsWith('bestie_') ? obj.id : `bestie_${Date.now().toString(36)}`;
  const outfitColor = sanitizeHex(obj.outfitColor, '#38bdf8');

  return {
    id: rawId as `bestie_${string}`,
    name,
    skinTone: sanitizeHex(obj.skinTone, '#fde2c4'),
    hairStyle,
    hairColor: sanitizeHex(obj.hairColor, '#26242b'),
    hasGlasses: Boolean(obj.hasGlasses),
    glassesColor: sanitizeHex(obj.glassesColor, '#27272a'),
    outfitStyle,
    outfitColor,
    accentColor: sanitizeHex(obj.accentColor, outfitColor),
  };
}

export function loadBesties(): BestieConfig[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.map(sanitizeBestie).filter((b): b is BestieConfig => b !== null);
  } catch {
    return [];
  }
}

export function saveBesties(besties: BestieConfig[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(besties.slice(0, 10)));
  } catch {
    // Ignore storage quota issues
  }
}

export function encodeBestieShareParam(bestie: BestieConfig): string {
  const payload = {
    n: bestie.name,
    s: bestie.skinTone,
    hs: bestie.hairStyle,
    hc: bestie.hairColor,
    g: bestie.hasGlasses ? 1 : 0,
    gc: bestie.glassesColor,
    os: bestie.outfitStyle,
    oc: bestie.outfitColor,
  };
  const json = JSON.stringify(payload);
  const bytes = new TextEncoder().encode(json);
  let bin = '';
  bytes.forEach((b) => {
    bin += String.fromCharCode(b);
  });
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function decodeBestieShareParam(encoded: string): BestieConfig | null {
  try {
    const norm = encoded.replace(/-/g, '+').replace(/_/g, '/');
    const pad = norm + '='.repeat((4 - (norm.length % 4)) % 4);
    const bin = atob(pad);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) {
      bytes[i] = bin.charCodeAt(i);
    }
    const json = new TextDecoder().decode(bytes);
    const p = JSON.parse(json) as Record<string, unknown>;
    return sanitizeBestie({
      id: `bestie_${Date.now().toString(36)}`,
      name: p.n,
      skinTone: p.s,
      hairStyle: p.hs,
      hairColor: p.hc,
      hasGlasses: Boolean(p.g),
      glassesColor: p.gc,
      outfitStyle: p.os,
      outfitColor: p.oc,
      accentColor: p.oc,
    });
  } catch {
    return null;
  }
}

export function getBestieShareUrl(bestie: BestieConfig): string {
  const url = new URL(window.location.href);
  url.searchParams.set('bestie', encodeBestieShareParam(bestie));
  return url.toString();
}
