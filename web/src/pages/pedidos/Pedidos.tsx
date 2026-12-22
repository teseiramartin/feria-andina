import { useEffect, useRef, useState } from 'react';
import {
  Alert, Button, Chip, Container, Paper, Stack, Typography,
} from '@mui/material';
import { EstadoConsulta } from '../../components/common/EstadoConsulta';
import { formatearPrecio } from '../../components/common/formatoPrecio';
import { useAppDispatch } from '../../hooks/useAppDispatch';
import { useAppSelector } from '../../hooks/useAppSelector';
import { useConfirmarPedido } from '../../hooks/useConfirmarPedido';
import {
  feriaApi, useActualizarEstadoPedidoMutation, useDetallePedidoQuery, useHistorialInfiniteQuery,
} from '../../services/feriaApi';
import { estadoApi, mensajeApi } from '../../services/erroresApi';
import { finalizarEnvio, iniciarEnvio, seleccionarEnviandoPedido } from '../../store/slices/carritoSlice';
import type { Compra, EstadoPedido } from '../../types/pedido';
import estilos from '../../App.module.css';
import historial from './Historial.module.css';

const etiquetasEstado: Record<EstadoPedido, string> = {
  pendiente: 'Pendiente', recibido: 'Recibido', preparado: 'Preparado', entregado: 'Entregado', cancelado: 'Cancelado',
};
const fechas = new Intl.DateTimeFormat('es-AR', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'America/Argentina/Jujuy' });

function Estado({ estado }: { estado: EstadoPedido }) {
  return <Chip size="small" label={etiquetasEstado[estado]} variant="outlined"
    color={estado === 'entregado' ? 'success' : estado === 'recibido' || estado === 'preparado' ? 'primary' : 'default'} />;
}

export function Pedidos({ gestionar = false }: { gestionar?: boolean }) {
  return (
    <Container className={estilos.contenido}>
      <Typography component="h1" variant="h2" sx={{ mb: 2.5 }}>
        {gestionar ? 'Pedidos de la cooperativa' : 'Mis pedidos'}
      </Typography>
      <Historial gestionar={gestionar} />
    </Container>
  );
}

function Historial({ gestionar }: { gestionar: boolean }) {
  const consulta = useHistorialInfiniteQuery(undefined);
  const mensajeVacio = gestionar ? 'Los pedidos aparecerán acá cuando el comprador los confirme.'
    : 'Tus pedidos aparecerán acá cuando los armes en el catálogo.';
  const lista = useRef<HTMLOListElement>(null);
  const verMas = useRef<HTMLButtonElement>(null);
  const primerNuevo = useRef<number | null>(null);
  const pedidos = Array.from(new Map(consulta.currentData?.pages.flatMap(
    (pagina) => pagina.pedidos.map((pedido) => [pedido.id, pedido] as const),
  )).values());

  useEffect(() => {
    if (consulta.isFetching || primerNuevo.current === null) return;
    // Seguir desde el primer pedido agregado. Si falló la carga, ofrecer el reintento.
    const nuevo = lista.current?.children.item(primerNuevo.current);
    if (nuevo instanceof HTMLElement) nuevo.focus();
    else verMas.current?.focus();
    primerNuevo.current = null;
  }, [consulta.isFetching, consulta.isFetchNextPageError, pedidos.length]);

  return (
    <EstadoConsulta cargando={consulta.isLoading} error={consulta.isFetchNextPageError ? undefined : consulta.error}
      reintentar={consulta.refetch} mensaje="No se pudieron cargar los pedidos."
      vacio={!pedidos.length ? mensajeVacio : undefined}>
      {pedidos.length > 0 && <ol className={historial.lista} ref={lista}>
        {pedidos.map((pedido) => <TarjetaPedido key={pedido.id} pedido={pedido} gestionar={gestionar} />)}
      </ol>}
      {consulta.isFetchNextPageError && <Alert severity="error">
        No se pudieron cargar más pedidos. Volvé a intentarlo.
      </Alert>}
      {consulta.hasNextPage && <Button ref={verMas} variant="outlined" sx={{ alignSelf: 'center' }}
        disabled={consulta.isFetching} onClick={() => {
          primerNuevo.current = pedidos.length;
          void consulta.fetchNextPage();
        }}>
        {consulta.isFetchingNextPage ? 'Cargando pedidos…' : 'Ver más pedidos'}
      </Button>}
    </EstadoConsulta>
  );
}

function TarjetaPedido({ pedido, gestionar }: { pedido: Compra; gestionar: boolean }) {
  const [abierto, setAbierto] = useState(false);
  const detalleId = `detalle-compra-${pedido.id}`;
  const accion = abierto ? 'Ocultar detalle' : 'Ver detalle';
  return (
    <Paper component="li" variant="outlined" tabIndex={-1} sx={{ borderColor: abierto ? 'secondary.main' : 'divider' }}>
      <div className={historial.resumen}>
        <div className={historial.origen}>
          <Typography component="h2" variant="h3">{pedido.cooperativa_nombre}</Typography>
          <Typography variant="body2" color="text.secondary">
            Pedido #{pedido.id} · <time dateTime={pedido.fecha_creacion}>{fechas.format(new Date(pedido.fecha_creacion))}</time>
          </Typography>
        </div>
        <Estado estado={pedido.estado} />
        <Typography className={historial.importe} sx={{ fontWeight: 700 }}>{formatearPrecio(pedido.total)}</Typography>
        <Button className={historial.accion} aria-controls={detalleId} aria-expanded={abierto}
          aria-label={`${accion} del pedido #${pedido.id}`} onClick={() => setAbierto(!abierto)}>
          {accion}
        </Button>
      </div>
      <div id={detalleId} hidden={!abierto}>
        {abierto && <Detalle id={pedido.id} gestionar={gestionar} />}
      </div>
    </Paper>
  );
}

function Detalle({ id, gestionar }: { id: number; gestionar: boolean }) {
  const despachar = useAppDispatch();
  const detalle = useDetallePedidoQuery(id);
  const enviandoPedido = useAppSelector(seleccionarEnviandoPedido);
  const [actualizar] = useActualizarEstadoPedidoMutation();
  const confirmar = useConfirmarPedido();
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);
  const enCurso = useRef(false);
  const pedido = detalle.currentData;
  const proximo = pedido?.estado === 'recibido' ? 'preparado' : pedido?.estado === 'preparado' ? 'entregado' : null;
  const accionGestion = gestionar && proximo !== null;
  const accionComprador = !gestionar && pedido?.estado === 'pendiente';

  async function avanzar() {
    if (enCurso.current || (!accionGestion && !accionComprador) || (accionComprador && enviandoPedido)) return;
    enCurso.current = true;
    if (accionComprador) despachar(iniciarEnvio());
    setGuardando(true);
    setError('');
    try {
      const actualizado = gestionar && proximo !== null
        ? await actualizar({ id, estado: proximo }).unwrap()
        : await confirmar(id);
      despachar(feriaApi.util.updateQueryData('detallePedido', id, () => actualizado));
    } catch (causa) {
      setError(mensajeApi(causa, 'No se pudo actualizar el pedido. Intentá de nuevo.'));
      if (estadoApi(causa) === 409) {
        despachar(feriaApi.util.invalidateTags([{ type: 'Pedidos', id }, { type: 'Pedidos', id: 'LISTA' }]));
      }
    } finally {
      if (accionComprador) despachar(finalizarEnvio());
      enCurso.current = false;
      setGuardando(false);
    }
  }

  const contenido = (
    <EstadoConsulta cargando={detalle.isFetching} error={detalle.error} reintentar={detalle.refetch}
      mensaje="No se pudo cargar el detalle.">
      {pedido && <Stack spacing={2}>
        <ul className={historial.productos}>
          {pedido.items.map((item) => (
            <li key={item.id}>
              <Typography sx={{ fontWeight: 700 }}>{item.producto_nombre}</Typography>
              <Typography variant="body2" color="text.secondary">
                Cantidad {item.cantidad} · {formatearPrecio(item.precio_unitario)} por unidad
              </Typography>
            </li>
          ))}
        </ul>
        {pedido.fecha_entrega && <Typography color="text.secondary" variant="body2">
          Entregado el {fechas.format(new Date(pedido.fecha_entrega))}
        </Typography>}
      </Stack>}
      {error && <Alert severity="error">{error}</Alert>}
    </EstadoConsulta>
  );

  const accion = (accionGestion || accionComprador) && (
    <Button variant="contained" onClick={() => void avanzar()}
      disabled={guardando || detalle.isFetching || (accionComprador && enviandoPedido)}>
      {guardando ? 'Guardando…' : accionComprador ? 'Confirmar pedido'
        : proximo === 'preparado' ? 'Marcar preparado' : 'Marcar entregado'}
    </Button>
  );

  return (
    <Stack spacing={2} className={historial.detalle}>
      {contenido}
      {accion}
    </Stack>
  );
}
