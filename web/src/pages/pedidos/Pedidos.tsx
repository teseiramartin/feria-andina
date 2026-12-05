import { useRef, useState } from 'react';
import {
  Alert, Box, Button, Chip, Container, Dialog, DialogActions, DialogContent, DialogTitle, Paper, Stack, Typography,
} from '@mui/material';
import { EstadoConsulta } from '../../components/common/EstadoConsulta';
import { formatearPrecio } from '../../components/common/formatoPrecio';
import { useAppDispatch } from '../../hooks/useAppDispatch';
import { useAppSelector } from '../../hooks/useAppSelector';
import { useConfirmarPedido } from '../../hooks/useConfirmarPedido';
import {
  feriaApi, useActualizarEstadoPedidoMutation, useDetallePedidoQuery, usePedidosQuery, useProductosPropiosQuery,
} from '../../services/feriaApi';
import { estadoApi, mensajeApi } from '../../services/erroresApi';
import type { EstadoPedido } from '../../types/pedido';
import estilos from '../../App.module.css';

const etiquetasEstado: Record<EstadoPedido, string> = {
  pendiente: 'Pendiente', recibido: 'Recibido', preparado: 'Preparado', entregado: 'Entregado', cancelado: 'Cancelado',
};
const fechas = new Intl.DateTimeFormat('es-AR', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'America/Argentina/Jujuy' });

function Estado({ estado }: { estado: EstadoPedido }) {
  return <Chip size="small" label={etiquetasEstado[estado]} variant="outlined"
    color={estado === 'entregado' ? 'success' : estado === 'recibido' || estado === 'preparado' ? 'primary' : 'default'} />;
}

export function Pedidos({ gestionar = false }: { gestionar?: boolean }) {
  const [seleccion, setSeleccion] = useState<number>();
  const consulta = usePedidosQuery();
  const pedidos = consulta.data ?? [];

  return (
    <Container className={estilos.contenido}>
      <Typography component="h1" variant="h2" sx={{ mb: 2.5 }}>
        {gestionar ? 'Pedidos de la cooperativa' : 'Mis pedidos'}
      </Typography>
      <EstadoConsulta cargando={consulta.isLoading || consulta.isFetching} error={consulta.error}
        reintentar={consulta.refetch} mensaje="No se pudieron cargar los pedidos."
        vacio={pedidos.length === 0 ? (gestionar
          ? 'Los pedidos aparecerán acá cuando el comprador los confirme.'
          : 'Tus pedidos aparecerán acá cuando los armes en el catálogo.') : undefined}>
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
      {seleccion !== undefined && <DialogPedido id={seleccion} gestionar={gestionar} cerrar={() => setSeleccion(undefined)} />}
    </Container>
  );
}

function DialogPedido({ id, gestionar, cerrar }: { id: number; gestionar: boolean; cerrar: () => void }) {
  const despachar = useAppDispatch();
  const detalle = useDetallePedidoQuery(id);
  const productosPropios = useProductosPropiosQuery(undefined, { skip: !gestionar });
  const productosPublicos = useAppSelector((estado) => estado.catalogo.productos);
  const productos = gestionar ? productosPropios.data ?? [] : productosPublicos;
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
    if (enCurso.current || (!accionGestion && !accionComprador)) return;
    enCurso.current = true;
    setGuardando(true);
    setError('');
    try {
      const actualizado = gestionar && proximo !== null
        ? await actualizar({ id, estado: proximo }).unwrap()
        : await confirmar(id);
      despachar(feriaApi.util.updateQueryData('detallePedido', id, () => actualizado));
      void despachar(feriaApi.util.invalidateTags([{ type: 'Pedidos', id: 'LISTA' }]));
    } catch (causa) {
      setError(mensajeApi(causa, 'No se pudo actualizar el pedido. Intentá de nuevo.'));
      if (estadoApi(causa) === 409) void detalle.refetch();
    } finally {
      enCurso.current = false;
      setGuardando(false);
    }
  }

  return (
    <Dialog open fullWidth maxWidth="sm" onClose={() => { if (!enCurso.current) cerrar(); }}
      aria-labelledby="titulo-pedido-detalle">
      <DialogTitle id="titulo-pedido-detalle">Pedido #{id}</DialogTitle>
      <DialogContent dividers>
        <EstadoConsulta cargando={detalle.isFetching} error={detalle.error} reintentar={detalle.refetch}
          mensaje="No se pudo cargar el detalle.">
          {pedido && <Stack spacing={2}>
            <Stack direction="row" useFlexGap spacing={1} sx={{
              flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center',
            }}>
              <Estado estado={pedido.estado} />
              <Typography color="text.secondary" variant="body2">{fechas.format(new Date(pedido.fecha_creacion))}</Typography>
            </Stack>
            <Stack component="ul" spacing={1.5} divider={<Box sx={{ borderTop: 1, borderColor: 'divider' }} />}
              sx={{ listStyle: 'none', p: 0, m: 0, overflowWrap: 'anywhere' }}>
              {pedido.items.map((item) => (
                <Box component="li" key={item.id}>
                  <Typography sx={{ fontWeight: 700 }}>
                    {productos.find((producto) => producto.id === item.producto_id)?.nombre ?? `Producto #${item.producto_id}`}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Cantidad {item.cantidad} · {formatearPrecio(item.precio_unitario)} por unidad
                  </Typography>
                </Box>
              ))}
            </Stack>
            <Typography sx={{ fontWeight: 700 }}>Total {formatearPrecio(pedido.total)}</Typography>
            {pedido.fecha_entrega && <Typography color="text.secondary" variant="body2">
              Entregado el {fechas.format(new Date(pedido.fecha_entrega))}
            </Typography>}
          </Stack>}
          {error && <Alert severity="error">{error}</Alert>}
        </EstadoConsulta>
      </DialogContent>
      <DialogActions sx={{ flexWrap: 'wrap' }}>
        <Button onClick={cerrar} disabled={guardando}>Cerrar</Button>
        {(accionGestion || accionComprador) && <Button variant="contained" onClick={() => void avanzar()}
          disabled={guardando || detalle.isFetching}>
          {guardando ? 'Guardando…' : accionComprador ? 'Confirmar pedido'
            : proximo === 'preparado' ? 'Marcar preparado' : 'Marcar entregado'}
        </Button>}
      </DialogActions>
    </Dialog>
  );
}
