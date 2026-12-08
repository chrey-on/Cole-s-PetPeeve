export interface PwaUpdateState {
  updateReady: boolean;
  justUpdated: boolean;
  cacheName: string | null;
}

type Listener = (state: PwaUpdateState) => void;

let state: PwaUpdateState = {
  updateReady: false,
  justUpdated: false,
  cacheName: null,
};

let waitingWorker: ServiceWorker | null = null;
let initialized = false;
const listeners = new Set<Listener>();

function emit(): void {
  const snapshot = { ...state };
  listeners.forEach((fn) => fn(snapshot));
}

export function subscribePwaUpdate(listener: Listener): () => void {
  listeners.add(listener);
  listener({ ...state });
  return () => {
    listeners.delete(listener);
  };
}

export function dismissPwaBanner(): void {
  state = { ...state, updateReady: false, justUpdated: false };
  emit();
}

export function applyPwaUpdate(): void {
  if (waitingWorker) {
    waitingWorker.postMessage({ type: 'SKIP_WAITING' });
    return;
  }
  window.location.reload();
}

export function initPwaUpdater(): void {
  if (initialized) return;
  initialized = true;
  if (!('serviceWorker' in navigator) || !import.meta.env.PROD) return;

  let refreshing = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!navigator.serviceWorker.controller || refreshing) return;
    refreshing = true;
    window.location.reload();
  });

  navigator.serviceWorker.addEventListener('message', (event) => {
    const data = event.data as { type?: string; cacheName?: string } | null;
    if (data?.type === 'SW_UPDATED') {
      state = {
        ...state,
        justUpdated: true,
        cacheName: data.cacheName ?? null,
      };
      emit();
    }
  });

  window.addEventListener('load', async () => {
    try {
      const reg = await navigator.serviceWorker.register('./sw.js');
      if (reg.waiting && navigator.serviceWorker.controller) {
        waitingWorker = reg.waiting;
        state = { ...state, updateReady: true };
        emit();
      }
      reg.addEventListener('updatefound', () => {
        const next = reg.installing;
        if (!next) return;
        next.addEventListener('statechange', () => {
          if (next.state === 'installed' && navigator.serviceWorker.controller) {
            waitingWorker = next;
            state = { ...state, updateReady: true };
            emit();
          }
        });
      });
    } catch {
      // Ignore SW registration errors in restricted contexts
    }
  });
}
