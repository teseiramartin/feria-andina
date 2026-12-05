import { useRef, useState, type FormEvent } from 'react';
import {
  Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Stack, Typography,
} from '@mui/material';
import { useAppSelector } from '../../hooks/useAppSelector';
import { useAppDispatch } from '../../hooks/useAppDispatch';
import { useConfirmarPedido } from '../../hooks/useConfirmarPedido';
import { useCrearPedidoMutation } from '../../services/feriaApi';
import { codigoApi, estadoApi, mensajeApi } from '../../services/erroresApi';
import { editarCantidad, guardarBorrador, vaciarCarrito } from '../../store/slices/carritoSlice';
import { cargarProductos } from '../../store/slices/catalogoSlice';
import type { PedidoConsultado } from '../../types/pedido';
import { Enlace } from './Enlace';
import { formatearPrecio } from './formatoPrecio';

export function DetallePedido({ cerrar }: { cerrar: () => void }) {
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState('');
  const [pedido, setPedido] = useState<PedidoConsultado>();
  const solicitudEnCurso = useRef(false);
  const { cooperativa, lineas, borrador } = useAppSelector((estado) => estado.carrito);
  const usuario = useAppSelector((estado) => estado.sesion.actual?.usuario);
  const consultaCatalogo = useAppSelector((estado) => estado.catalogo.consulta);
  const despachar = useAppDispatch();
  const [crearPedido] = useCrearPedidoMutation();
  const confirmarPedido = useConfirmarPedido();
  const excedeStock = lineas.some(({ cantidad, producto }) => cantidad > producto.stock);
  const totalEstimado = lineas.reduce((total, linea) => total + Math.round(linea.producto.precio * 100) * linea.cantidad, 0) / 100;

  async function confirmar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (solicitudEnCurso.current || !cooperativa || lineas.length === 0 || excedeStock || usuario?.rol !== 'consumidor') return;
    solicitudEnCurso.current = true;
    setEnviando(true);
    setError('');
    let id = borrador?.usuarioId === usuario.id ? borrador.id : undefined;
    try {
      if (id === undefined) {
        const nuevo = await crearPedido({
          cooperativa_id: cooperativa.id,
          items: lineas.map(({ producto, cantidad }) => ({ producto_id: producto.id, cantidad })),
        }).unwrap();
        id = nuevo.id;
        despachar(guardarBorrador({ id, usuarioId: usuario.id }));
      }
      const resultado = await confirmarPedido(id);
      setPedido(resultado);
      despachar(vaciarCarrito());
    } catch (causa: unknown) {
      if (codigoApi(causa) === 'STOCK_INSUFICIENTE') {
        if (id === undefined && consultaCatalogo) void despachar(cargarProductos(consultaCatalogo));
        setError('El stock cambió. Revisá las cantidades o quitá un producto antes de confirmar.');
      } else if (estadoApi(causa) === 401) {
        setError('Tu sesión venció. Ingresá de nuevo para continuar.');
      } else {
        const alternativa = id === undefined
          ? 'No pudimos verificar el registro. Revisá Mis pedidos antes de volver a enviar.'
          : 'No pudimos verificar la confirmación. Consultá Mis pedidos o volvé a intentarlo.';
        setError(mensajeApi(causa, alternativa));
      }
    } finally {
      solicitudEnCurso.current = false;
      setEnviando(false);
    }
  }

  return (
    <Dialog open onClose={() => { if (!solicitudEnCurso.current) cerrar(); }} fullWidth maxWidth="sm"
      aria-labelledby="titulo-detalle-pedido">
      <DialogTitle id="titulo-detalle-pedido">{pedido ? 'Pedido confirmado' : 'Tu pedido'}</DialogTitle>
      {pedido ? (
        <>
          <DialogContent>
            <Alert severity="success" role="status">
              La cooperativa recibió el pedido #{pedido.id}. Total {formatearPrecio(pedido.total)}.
            </Alert>
          </DialogContent>
          <DialogActions>
            <Button onClick={cerrar}>Volver al catálogo</Button>
            <Button component={Enlace} href="/mis-pedidos" variant="contained">Ver mis pedidos</Button>
          </DialogActions>
        </>
      ) : (
        <Box component="form" onSubmit={confirmar} aria-busy={enviando}>
          <DialogContent dividers>
            {cooperativa && <Typography color="text.secondary" sx={{ mb: 2 }}>{cooperativa.nombre}</Typography>}
            {lineas.length === 0 ? <Typography>Agregá un producto desde el catálogo.</Typography> : (
              <>
                <Stack component="ul" spacing={1.25} divider={<Box sx={{ borderTop: 1, borderColor: 'divider' }} />}
                  sx={{ p: 0, m: 0, listStyle: 'none' }}>
                  {lineas.map(({ producto, cantidad }) => (
                    <Box component="li" key={producto.id}>
                      <Typography sx={{ fontWeight: 700 }}>{producto.nombre}</Typography>
                      <Typography variant="body2" color="text.secondary">{formatearPrecio(producto.precio)} por unidad</Typography>
                      {cantidad > producto.stock && <Typography color="error.main" variant="body2">
                        Stock disponible: {producto.stock}
                      </Typography>}
                      <Stack direction="row" sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
                        <Button aria-label={`Reducir cantidad de ${producto.nombre}`}
                          disabled={enviando || cantidad <= 1 || producto.stock === 0}
                          onClick={() => despachar(editarCantidad({ productoId: producto.id, cantidad: Math.min(cantidad - 1, producto.stock) }))}>−</Button>
                        <Typography aria-live="polite" sx={{ minWidth: '2ch', textAlign: 'center' }}>{cantidad}</Typography>
                        <Button aria-label={`Aumentar cantidad de ${producto.nombre}`}
                          disabled={enviando || cantidad >= producto.stock}
                          onClick={() => despachar(editarCantidad({ productoId: producto.id, cantidad: cantidad + 1 }))}>+</Button>
                        <Button aria-label={`Quitar ${producto.nombre} del pedido`} disabled={enviando}
                          onClick={() => despachar(editarCantidad({ productoId: producto.id, cantidad: 0 }))}>Quitar</Button>
                      </Stack>
                    </Box>
                  ))}
                </Stack>
                <Typography sx={{ mt: 2, fontWeight: 700 }}>Total estimado {formatearPrecio(totalEstimado)}</Typography>
              </>
            )}
            {error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}
          </DialogContent>
          <DialogActions sx={{ flexWrap: 'wrap' }}>
            <Button onClick={cerrar} disabled={enviando}>Seguir explorando</Button>
            {!usuario && lineas.length > 0 && <Button component={Enlace} href="/ingresar?volver=pedido" variant="contained">
              Ingresar para confirmar
            </Button>}
            {usuario?.rol === 'consumidor' && <Button type="submit" variant="contained"
              disabled={enviando || excedeStock || lineas.length === 0}>
              {enviando ? 'Confirmando…' : 'Confirmar pedido'}
            </Button>}
          </DialogActions>
        </Box>
      )}
    </Dialog>
  );
}
