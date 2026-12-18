import { Badge, IconButton, SvgIcon } from '@mui/material';
import { useAppSelector } from '../../hooks/useAppSelector';
import { seleccionarUnidades } from '../../store/slices/carritoSlice';
import estilos from '../../App.module.css';

export function BotonCarrito({ abierto, alternar }: { abierto: boolean; alternar: (() => void) | undefined }) {
  const unidades = useAppSelector(seleccionarUnidades);
  const cantidad = unidades === 1 ? '1 unidad' : `${unidades} unidades`;
  return (
    <>
      <IconButton id="boton-carrito" color="primary" aria-label={`Carrito, ${cantidad}`}
        aria-disabled={!alternar} aria-expanded={abierto} aria-controls={abierto ? 'panel-pedido' : undefined}
        onClick={alternar}>
        <Badge badgeContent={unidades} max={999} color="secondary" aria-hidden="true">
          <SvgIcon viewBox="0 0 24 24">
            <path fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round"
              d="M2 3h3l3 13h11l3-10H6M10 20a1 1 0 1 1-2 0 1 1 0 0 1 2 0m10 0a1 1 0 1 1-2 0 1 1 0 0 1 2 0" />
          </SvgIcon>
        </Badge>
      </IconButton>
      <span className={estilos.soloLectores} aria-live="polite" aria-atomic="true">Tu pedido, {cantidad}</span>
    </>
  );
}
