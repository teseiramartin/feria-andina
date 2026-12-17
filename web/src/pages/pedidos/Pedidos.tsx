import { useEffect, useRef, useState } from 'react';
import {
  Alert, Box, Button, Chip, Container, Dialog, DialogActions, DialogContent, DialogTitle, Paper, Stack, Typography,
} from '@mui/material';
import { EstadoConsulta } from '../../components/common/EstadoConsulta';
import { formatearPrecio } from '../../components/common/formatoPrecio';
import { useAppDispatch } from '../../hooks/useAppDispatch';
import { useAppSelector } from '../../hooks/useAppSelector';
import { useConfirmarPedido } from '../../hooks/useConfirmarPedido';
import {
  feriaApi, useActualizarEstadoPedidoMutation, useDetallePedidoQuery, useHistorialInfiniteQuery, usePedidosQuery,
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
      {gestionar ? <PedidosCooperativa /> : <Historial />}
    </Container>
  );
}

function Historial() {
  const consulta = useHistorialInfiniteQuery(undefined);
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
      vacio={!pedidos.length ? 'Tus pedidos aparecerán acá cuando los armes en el catálogo.' : undefined}>
      {pedidos.length > 0 && <ol className={historial.lista} ref={lista}>
        {pedidos.map((pedido) => <TarjetaCompra key={pedido.id} pedido={pedido} />)}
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

function TarjetaCompra({ pedido }: { pedido: Compra }) {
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
        {abierto && <Detalle id={pedido.id} />}
      </div>
    </Paper>
  );
}

function PedidosCooperativa() {
  const [seleccion, setSeleccion] = useState<number>();
  const consulta = usePedidosQuery();
  const pedidos = consulta.data ?? [];

  return (
    <>
      <EstadoConsulta cargando={consulta.isLoading || consulta.isFetching} error={consulta.error}
        reintentar={consulta.refetch} mensaje="No se pudieron cargar los pedidos."
        vacio={pedidos.length === 0 ? 'Los pedidos aparecerán acá cuando el comprador los confirme.' : undefined}>
        {pedidos.length > 0 && <Paper variant="outlined" component="ul" sx={{ m: 0, p: 0, listStyle: 'none' }}>
          {pedidos.map((pedido) => (
            <Box component="li" key={pedido.id} sx={{
              p: 2, display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center',
              gap: 1.5, borderBottom: 1, borderColor: 'divider', '&:last-child': { borderBottom: 0 },
            }}>
              <div>
                <Typography component="h2" variant="h3">Pedido #{pedido.id}</Typography>
                <Typography variant="body2" color="text.secondary">{fechas.format(new Date(pedido.fecha_creacion))}</Typography>
              </div>
              <Stack direction="row" useFlexGap spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
                <Estado estado={pedido.estado} />
                <Typography sx={{ fontWeight: 650 }}>{formatearPrecio(pedido.total)}</Typography>
                <Button aria-label={`Ver pedido #${pedido.id}`} onClick={() => setSeleccion(pedido.id)}>Ver detalle</Button>
              </Stack>
            </Box>
          ))}
        </Paper>}
      </EstadoConsulta>
      {seleccion !== undefined && <Detalle id={seleccion} cerrarDialogo={() => setSeleccion(undefined)} />}
    </>
  );
}

function Detalle({ id, cerrarDialogo }: { id: number; cerrarDialogo?: () => void }) {
  const gestionar = cerrarDialogo !== undefined;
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
        {gestionar && <Stack direction="row" useFlexGap spacing={1} sx={{
          flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center',
        }}>
          <Estado estado={pedido.estado} />
          <Typography color="text.secondary" variant="body2">{fechas.format(new Date(pedido.fecha_creacion))}</Typography>
        </Stack>}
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
        {gestionar && <Typography sx={{ fontWeight: 700 }}>Total {formatearPrecio(pedido.total)}</Typography>}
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

  if (!cerrarDialogo) return (
    <Stack spacing={2} className={historial.detalle}>
      {contenido}
      {accion}
    </Stack>
  );

  return (
    <Dialog open fullWidth maxWidth="sm" onClose={() => { if (!enCurso.current) cerrarDialogo(); }}
      aria-labelledby="titulo-pedido-detalle">
      <DialogTitle id="titulo-pedido-detalle">Pedido #{id}</DialogTitle>
      <DialogContent dividers>{contenido}</DialogContent>
      <DialogActions sx={{ flexWrap: 'wrap' }}>
        <Button onClick={cerrarDialogo} disabled={guardando}>Cerrar</Button>
        {accion}
      </DialogActions>
    </Dialog>
  );
}
