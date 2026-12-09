import { useEffect, useState } from 'react';
import { Alert, Box, Button, Container, Stack, TextField, Typography } from '@mui/material';
import { DetallePedido } from '../../components/common/DetallePedido';
import { EstadoConsulta } from '../../components/common/EstadoConsulta';
import { useAppDispatch } from '../../hooks/useAppDispatch';
import { useAppSelector } from '../../hooks/useAppSelector';
import { useCooperativasQuery } from '../../services/feriaApi';
import { agregarProducto, sincronizarStock } from '../../store/slices/carritoSlice';
import { MAXIMO_PRODUCTOS_PEDIDO } from '../../types/pedido';
import type { Producto } from '../../types/producto';
import { Catalogo } from './Catalogo';
import portada from '../../components/common/portada-feria.jpg';
import estilos from '../../App.module.css';

export function Mercado() {
  const consulta = useCooperativasQuery();
  const despachar = useAppDispatch();
  const carrito = useAppSelector((estado) => estado.carrito);
  const catalogo = useAppSelector((estado) => estado.catalogo);
  const rol = useAppSelector((estado) => estado.sesion.actual?.usuario.rol);
  const [seleccion, setSeleccion] = useState<number | null>(() => carrito.cooperativa?.id ?? null);
  const [detalleAbierto, setDetalleAbierto] = useState(() => carrito.lineas.length > 0
    && new URLSearchParams(window.location.search).has('pedido'));
  const cooperativas = consulta.data ?? [];
  const cooperativa = cooperativas.find(({ id }) => id === seleccion) ?? cooperativas[0];
  const otroPedido = Boolean(carrito.cooperativa && carrito.cooperativa.id !== cooperativa?.id);
  const cantidadEnPedido = carrito.lineas.reduce((suma, linea) => suma + linea.cantidad, 0);

  useEffect(() => {
    if (catalogo.estado === 'listo' && catalogo.consulta) {
      despachar(sincronizarStock({ cooperativaId: catalogo.consulta.cooperativaId, productos: catalogo.productos }));
    }
  }, [despachar, catalogo.estado, catalogo.consulta, catalogo.productos]);

  function accionProducto(producto: Producto) {
    if (!cooperativa || rol === 'cooperativa') return null;
    const linea = carrito.lineas.find((item) => item.producto.id === producto.id);
    const limite = linea ? linea.cantidad >= producto.stock : carrito.lineas.length >= MAXIMO_PRODUCTOS_PEDIDO;
    return (
      <Button fullWidth size="small" variant="contained" color="secondary"
        sx={{ mt: 1.5, '&.Mui-disabled': { color: 'text.secondary' } }}
        disabled={producto.stock === 0 || limite || otroPedido}
        aria-label={`Agregar ${producto.nombre} al pedido`} onClick={() => despachar(agregarProducto({ cooperativa, producto }))}>
        Agregar al pedido
      </Button>
    );
  }

  return (
    <Container>
      <Box component="section" aria-labelledby="titulo-feria" className={estilos.portada}>
        <div className={estilos.portadaTexto}>
          <Typography component="h1" variant="h1" id="titulo-feria">La feria de las cooperativas</Typography>
          <Typography sx={{ maxWidth: '34ch', my: 2 }}>
            Elegí una cooperativa y hacé tu pedido directo a quienes producen.
          </Typography>
          <Button href="#catalogo" color="inherit" variant="outlined">Ver productos</Button>
        </div>
        <div className={estilos.portadaFoto}>
          <img src={portada} alt="Textiles, cerámica y maíz morado de la feria andina" fetchPriority="high" />
        </div>
      </Box>

      <Box component="section" id="catalogo" className={estilos.contenido} aria-labelledby="titulo-catalogo">
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}
          sx={{ mb: 2.5, justifyContent: 'space-between', alignItems: { xs: 'stretch', sm: 'center' } }}>
          <Typography id="titulo-catalogo" component="h2" variant="h2" tabIndex={-1}>Productos de la feria</Typography>
          {cooperativa && <TextField select id="cooperativa" label="Cooperativa" size="small" value={cooperativa.id}
            onChange={(evento) => setSeleccion(Number(evento.target.value))}
            slotProps={{ select: { native: true }, inputLabel: { shrink: true } }}
            sx={{ width: { xs: '100%', sm: 'min(100%, 21rem)' } }}>
            {cooperativas.map(({ id, nombre }) => <option key={id} value={id}>{nombre}</option>)}
          </TextField>}
        </Stack>
        <span role="status" className={estilos.soloLectores}>
          {cantidadEnPedido === 0 ? '' : `Unidades en tu pedido: ${cantidadEnPedido}`}
        </span>
        {cantidadEnPedido > 0 && rol !== 'cooperativa' && (
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}
            sx={{ mb: 2, justifyContent: 'space-between', alignItems: { xs: 'stretch', sm: 'center' } }}>
            {otroPedido && <Alert severity="info">
              Tu pedido es de {carrito.cooperativa?.nombre}. Terminalo o quitá sus productos para comprar en otra cooperativa.
            </Alert>}
            <Button variant="contained" onClick={() => setDetalleAbierto(true)} sx={{ ml: { sm: 'auto' } }}>
              Ver pedido ({cantidadEnPedido})
            </Button>
          </Stack>
        )}
        <EstadoConsulta cargando={consulta.isLoading} error={consulta.error} reintentar={consulta.refetch}
          mensaje="No se pudieron cargar las cooperativas." vacio={!cooperativa ? 'Por el momento no hay cooperativas activas.' : undefined}>
          {cooperativa && <Catalogo key={cooperativa.id} cooperativaId={cooperativa.id} accionProducto={accionProducto} />}
        </EstadoConsulta>
      </Box>
      {detalleAbierto && rol !== 'cooperativa' && <DetallePedido cerrar={() => setDetalleAbierto(false)} />}
    </Container>
  );
}
