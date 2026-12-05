import { useEffect, useState, type ReactNode } from 'react';
import { Alert, Button, Typography } from '@mui/material';
import { TarjetaProducto } from '../../components/common/TarjetaProducto';
import { useAppDispatch } from '../../hooks/useAppDispatch';
import { useAppSelector } from '../../hooks/useAppSelector';
import { cargarProductos } from '../../store/slices/catalogoSlice';
import { PRODUCTOS_POR_PAGINA, type Producto } from '../../types/producto';
import estilos from './Catalogo.module.css';

/** Catálogo paginado de una cooperativa; la página es estado local de esta pantalla. */
export function Catalogo({ cooperativaId, accionProducto }: {
  cooperativaId: number;
  accionProducto?: (producto: Producto) => ReactNode;
}) {
  const dispatch = useAppDispatch();
  const catalogo = useAppSelector((state) => state.catalogo);
  const [paginacion, setPaginacion] = useState({ cooperativaId, pagina: 1 });
  // Cambiar de cooperativa siempre empieza en página 1, sin un efecto extra de reseteo.
  const pagina = paginacion.cooperativaId === cooperativaId ? paginacion.pagina : 1;

  useEffect(() => {
    const solicitud = dispatch(cargarProductos({ cooperativaId, pagina }));
    return () => solicitud.abort();
  }, [dispatch, cooperativaId, pagina]);

  const consultaActual = catalogo.consulta?.cooperativaId === cooperativaId
    && catalogo.consulta.pagina === pagina;
  const cargando = !consultaActual || catalogo.estado === 'inicial' || catalogo.estado === 'cargando';
  const listo = consultaActual && catalogo.estado === 'listo';
  const puedeAvanzar = listo && catalogo.productos.length === PRODUCTOS_POR_PAGINA;

  return (
    <section aria-label="Catálogo de productos">
      {cargando && <Typography role="status">Cargando productos…</Typography>}
      {!cargando && catalogo.estado === 'error' && (
        <Alert severity="error" role="alert" action={<Button color="inherit"
          onClick={() => void dispatch(cargarProductos({ cooperativaId, pagina }))}>Reintentar</Button>}>
          {catalogo.error}
        </Alert>
      )}
      {listo && catalogo.productos.length === 0 && (
        <Typography role="status">
          {pagina === 1 ? 'Esta cooperativa no tiene productos.' : 'No hay más productos. Volvé a la página anterior.'}
        </Typography>
      )}
      {listo && catalogo.productos.length > 0 && (
        <ul className={estilos.grilla}>
          {catalogo.productos.map((producto) => (
            <li key={producto.id}><TarjetaProducto producto={producto} accion={accionProducto?.(producto)} /></li>
          ))}
        </ul>
      )}
      <nav aria-label="Paginación del catálogo" className={estilos.paginacion}>
        <Button variant="outlined" disabled={cargando || pagina === 1}
          onClick={() => setPaginacion({ cooperativaId, pagina: pagina - 1 })}>
          Anterior
        </Button>
        <Typography component="span" aria-live="polite">Página {pagina}</Typography>
        <Button variant="outlined" disabled={cargando || !puedeAvanzar}
          onClick={() => setPaginacion({ cooperativaId, pagina: pagina + 1 })}>
          Siguiente
        </Button>
      </nav>
    </section>
  );
}
