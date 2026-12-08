export interface SavedSnap {
  id: string;
  dataUrl: string;
  createdAt: number;
}

const STORAGE_KEY = 'coles_petpeeve_snaps_v1';
const MAX_SNAPS = 18;

export function loadSnaps(): SavedSnap[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveSnap(dataUrl: string): SavedSnap[] {
  const current = loadSnaps();
  const next: SavedSnap[] = [
    { id: `snap_${Date.now()}`, dataUrl, createdAt: Date.now() },
    ...current
  ].slice(0, MAX_SNAPS);

  // Evict oldest items if localStorage quota is exceeded
  for (let limit = next.length; limit >= 1; limit--) {
    try {
      const slice = next.slice(0, limit);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(slice));
      return slice;
    } catch {
      // Try smaller slice
    }
  }
  return current;
}

export function updateSnap(id: string, dataUrl: string): SavedSnap[] {
  const next = loadSnaps().map((s) => (s.id === id ? { ...s, dataUrl } : s));
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage error
  }
  return next;
}

export function deleteSnap(id: string): SavedSnap[] {
  const next = loadSnaps().filter((s) => s.id !== id);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage error on delete
  }
  return next;
}
