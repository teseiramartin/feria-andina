import { useSyncExternalStore } from 'react';

function suscribir(escuchar: () => void) {
  window.addEventListener('popstate', escuchar);
  return () => window.removeEventListener('popstate', escuchar);
}

function rutaActual() {
  return window.location.pathname.replace(/\/+$/, '') || '/';
}

export function useRuta() {
  return useSyncExternalStore(suscribir, rutaActual);
}

export function navegar(destino: string, reemplazar = false) {
  const { pathname, search, hash } = window.location;
  if (pathname + search + hash === destino) return;
  if (reemplazar) window.history.replaceState(null, '', destino);
  else window.history.pushState(null, '', destino);
  window.dispatchEvent(new PopStateEvent('popstate'));
}
