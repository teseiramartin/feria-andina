import { useCallback, useRef, useState, type FormEvent } from 'react';
import {
  Alert, Box, Button, Drawer, IconButton, Portal, Stack, SvgIcon, Typography, useMediaQuery,
} from '@mui/material';
import { useAppSelector } from '../../hooks/useAppSelector';
import { useAppDispatch } from '../../hooks/useAppDispatch';
import { useConfirmarPedido } from '../../hooks/useConfirmarPedido';
import { useCrearPedidoMutation } from '../../services/feriaApi';
import { codigoApi, estadoApi, mensajeApi } from '../../services/erroresApi';
import { editarCantidad, guardarBorrador, vaciarCarrito, iniciarEnvio, finalizarEnvio, seleccionarEnviandoPedido } from '../../store/slices/carritoSlice';
import { actualizarCatalogo } from '../../store/slices/catalogoSlice';
import type { PedidoConsultado } from '../../types/pedido';
import { navegar } from '../../hooks/useRuta';
import { Enlace } from './Enlace';
import { formatearPrecio } from './formatoPrecio';

export function DetallePedido({ integrado, enCatalogo, cerrar }: {
  integrado: boolean; enCatalogo: boolean; cerrar: () => void;
}) {
  const enviando = useAppSelector(seleccionarEnviandoPedido);
  const reducido = useMediaQuery('(prefers-reduced-motion: reduce)');
  const enfocarTitulo = useCallback((titulo: HTMLHeadingElement | null) => {
    // Al agregar desde una tarjeta, mantener el foco en el catálogo.
    if (integrado && document.activeElement?.id === 'boton-carrito') titulo?.focus({ preventScroll: true });
  }, [integrado]);
  const [error, setError] = useState('');
  const [pedido, setPedido] = useState<PedidoConsultado>();
  const solicitudEnCurso = useRef(false);
  const { cooperativa, lineas, borrador } = useAppSelector((estado) => estado.carrito);
  const usuario = useAppSelector((estado) => estado.sesion.actual?.usuario);
  const despachar = useAppDispatch();
  const [crearPedido] = useCrearPedidoMutation();
  const confirmarPedido = useConfirmarPedido();
  const excedeStock = lineas.some(({ cantidad, producto }) => cantidad > producto.stock);
  const totalEstimado = lineas.reduce((total, linea) => total + Math.round(linea.producto.precio * 100) * linea.cantidad, 0) / 100;

  if (pedido && lineas.length > 0) setPedido(undefined);

  async function confirmar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (enviando || solicitudEnCurso.current || !cooperativa || lineas.length === 0 || excedeStock || usuario?.rol !== 'consumidor') return;
    solicitudEnCurso.current = true;
    despachar(iniciarEnvio());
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
      despachar(vaciarCarrito());
      setPedido(resultado);
    } catch (causa: unknown) {
      if (codigoApi(causa) === 'STOCK_INSUFICIENTE') {
        if (id === undefined) despachar(actualizarCatalogo());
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
      despachar(finalizarEnvio());
    }
  }

  function salir() {
    if (enviando) return;
    cerrar();
    if (integrado) document.getElementById('boton-carrito')?.focus({ preventScroll: true });
  }

  function volver() {
    salir();
    if (!enCatalogo) navegar('/');
    else document.getElementById('titulo-catalogo')?.focus();
  }

  function quitar(productoId: number) {
    despachar(editarCantidad({ productoId, cantidad: 0 }));
    if (enCatalogo && lineas.length === 1) salir();
  }

  const contenido = (
    <Box id="panel-pedido" sx={{ p: 2, overflowWrap: 'anywhere' }}
      onKeyDown={(evento) => { if (integrado && evento.key === 'Escape') salir(); }}>
      <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
        <Typography component="h2" variant="h3" id="titulo-detalle-pedido" tabIndex={-1} ref={enfocarTitulo}>
          {pedido ? 'Pedido confirmado' : 'Tu pedido'}
        </Typography>
        <IconButton aria-label="Cerrar pedido" onClick={salir} disabled={enviando} sx={{ width: 44, height: 44 }}>
          <SvgIcon><path d="M5 5l14 14M5 19L19 5" stroke="currentColor" strokeWidth="2" /></SvgIcon>
        </IconButton>
      </Stack>
      {pedido ? (
        <>
          <Box>
            <Alert severity="success" role="status">
              La cooperativa recibió el pedido #{pedido.id}. Total {formatearPrecio(pedido.total)}.
            </Alert>
          </Box>
          <Stack spacing={1} sx={{ mt: 2 }}>
            <Button onClick={volver}>Volver al catálogo</Button>
            <Button component={Enlace} onClick={salir} href="/mis-pedidos" variant="contained">Ver mis pedidos</Button>
          </Stack>
        </>
      ) : (
        <Box component="form" onSubmit={confirmar} aria-busy={enviando}>
          <Box sx={{ borderTop: 1, borderColor: 'divider', pt: 2 }}>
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
                          onClick={() => quitar(producto.id)}>Quitar</Button>
                      </Stack>
                    </Box>
                  ))}
                </Stack>
                <Typography sx={{ mt: 2, fontWeight: 700 }}>Total estimado {formatearPrecio(totalEstimado)}</Typography>
              </>
            )}
            {error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}
          </Box>
          <Stack spacing={1} sx={{ mt: 2 }}>
            {lineas.length === 0 && <Button onClick={volver} variant="outlined">Volver al catálogo</Button>}
            {!usuario && lineas.length > 0 && <Button component={Enlace} onClick={salir} href="/ingresar?volver=pedido" variant="contained">
              Ingresar para confirmar
            </Button>}
            {usuario?.rol === 'consumidor' && lineas.length > 0 && <Button type="submit" variant="contained"
              disabled={enviando || excedeStock || lineas.length === 0}>
              {enviando ? 'Confirmando…' : 'Confirmar pedido'}
            </Button>}
          </Stack>
        </Box>
      )}
    </Box>
  );

  return integrado ? <Portal container={() => document.getElementById('espacio-pedido')!}>{contenido}</Portal> : (
    <Drawer open anchor="right" onClose={salir} transitionDuration={reducido ? 0 : undefined}
      slotProps={{ paper: { 'aria-labelledby': 'titulo-detalle-pedido', sx: { width: { xs: '100%', sm: '26rem' } } } }}>
      {contenido}
    </Drawer>
  );
}
