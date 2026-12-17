import { useSyncExternalStore } from 'react';

function suscribir(escuchar: () => void) {
  window.addEventListener('popstate', escuchar);
  return () => window.removeEventListener('popstate', escuchar);
}

function rutaActual() {
  return window.location.pathname + window.location.search;
}

export function useRuta() {
  const destino = useSyncExternalStore(suscribir, rutaActual);
  return destino.split('?')[0]?.replace(/\/+$/, '') || '/';
}

export function navegar(destino: string, reemplazar = false) {
  const { pathname, search, hash } = window.location;
  if (pathname + search + hash === destino) return;
  if (reemplazar) window.history.replaceState(null, '', destino);
  else window.history.pushState(null, '', destino);
  window.dispatchEvent(new PopStateEvent('popstate'));
}
