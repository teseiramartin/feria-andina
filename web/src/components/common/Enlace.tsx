import { forwardRef, type ComponentPropsWithoutRef } from 'react';
import { navegar } from '../../hooks/useRuta';

export const Enlace = forwardRef<HTMLAnchorElement, ComponentPropsWithoutRef<'a'>>(function Enlace(
  { href, onClick, ...resto }, ref,
) {
  return (
    <a {...resto} href={href} ref={ref} onClick={(evento) => {
      onClick?.(evento);
      if (!evento.defaultPrevented && href?.startsWith('/') && !href.startsWith('//') && !resto.target
        && evento.button === 0 && !evento.ctrlKey && !evento.metaKey && !evento.shiftKey && !evento.altKey) {
        evento.preventDefault();
        navegar(href);
      }
    }} />
  );
});
