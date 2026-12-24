import { useSyncExternalStore } from 'react';

function subscribe(onChange: () => void) {
  window.addEventListener('hashchange', onChange);
  return () => window.removeEventListener('hashchange', onChange);
}

/** The part of the address after "#". */
export const useHash = () => useSyncExternalStore(subscribe, () => window.location.hash);
