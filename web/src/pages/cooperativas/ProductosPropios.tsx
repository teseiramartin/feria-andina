import { useRef, useState, type FormEvent } from 'react';
import {
  Alert, Box, Button, Chip, Container, Dialog, DialogActions, DialogContent, DialogTitle, Paper, Stack, TextField, Typography,
} from '@mui/material';
import { EstadoConsulta } from '../../components/common/EstadoConsulta';
import { formatearPrecio } from '../../components/common/formatoPrecio';
import { codigoApi, mensajeApi } from '../../services/erroresApi';
import {
  useCrearProductoMutation, useEditarProductoMutation, useEliminarProductoMutation, useProductosPropiosQuery,
} from '../../services/feriaApi';
import type { ProductoPropio } from '../../types/producto';
import estilos from '../../App.module.css';

type Edicion = { tipo: 'alta' } | { tipo: 'editar'; producto: ProductoPropio };

export function ProductosPropios() {
  const consulta = useProductosPropiosQuery();
  const [edicion, setEdicion] = useState<Edicion>();
  const [baja, setBaja] = useState<ProductoPropio>();
  const [mensaje, setMensaje] = useState('');
  const [error, setError] = useState('');
  const [eliminar, eliminacion] = useEliminarProductoMutation();
  const dandoDeBaja = useRef(false);
  const productos = consulta.data ?? [];

  function abrirBaja(producto: ProductoPropio) {
    setBaja(producto);
    setError('');
  }

  async function darDeBaja() {
    if (!baja || dandoDeBaja.current) return;
    dandoDeBaja.current = true;
    setError('');
    try {
      await eliminar(baja.id).unwrap();
      setBaja(undefined);
      setMensaje('Producto dado de baja.');
    } catch (causa) {
      setError(mensajeApi(causa, 'No se pudo dar de baja el producto.'));
      void consulta.refetch();
    } finally {
      dandoDeBaja.current = false;
    }
  }

  return (
    <Container className={estilos.contenido}>
      <Stack spacing={2}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}
          sx={{ justifyContent: 'space-between', alignItems: { xs: 'stretch', sm: 'center' } }}>
          <Typography component="h1" variant="h2">Mis productos</Typography>
          <Button variant="contained" onClick={() => setEdicion({ tipo: 'alta' })}>Crear producto</Button>
        </Stack>
        {mensaje && <Alert severity="success" role="status" onClose={() => setMensaje('')}>{mensaje}</Alert>}
        <EstadoConsulta cargando={consulta.isLoading || consulta.isFetching} error={consulta.error}
          reintentar={consulta.refetch} mensaje="No se pudieron cargar tus productos."
          vacio={productos.length === 0 ? 'Todavía no hay productos. Creá uno para publicarlo en el catálogo.' : undefined}>
          {productos.length > 0 && <Paper variant="outlined" component="ul" sx={{ m: 0, p: 0, listStyle: 'none' }}>
            {productos.map((producto) => (
              <Box component="li" key={producto.id} sx={{
                p: 2, borderBottom: 1, borderColor: 'divider', display: 'grid', alignItems: 'center',
                gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'minmax(0, 1fr) auto' }, gap: 1.25,
                '&:last-child': { borderBottom: 0 },
              }}>
                <Box sx={{ overflowWrap: 'anywhere' }}>
                  <Typography component="h2" variant="h3">{producto.nombre}</Typography>
                  <Typography color="text.secondary">
                    {formatearPrecio(producto.precio)} · Stock {producto.stock}
                  </Typography>
                </Box>
                {producto.activo ? <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 1 }}>
                  <Button variant="outlined" aria-label={`Editar ${producto.nombre}`}
                    onClick={() => setEdicion({ tipo: 'editar', producto })}>Editar</Button>
                  <Button color="error" aria-label={`Dar de baja ${producto.nombre}`}
                    onClick={() => abrirBaja(producto)}>Dar de baja</Button>
                </Stack> : <Chip label="Dado de baja" sx={{ justifySelf: 'start' }} />}
              </Box>
            ))}
          </Paper>}
        </EstadoConsulta>
      </Stack>
      {edicion && <FormularioProducto edicion={edicion}
        actualizado={edicion.tipo === 'editar' ? productos.find((producto) => producto.id === edicion.producto.id) : undefined}
        actualizando={consulta.isFetching} refrescar={consulta.refetch} cerrar={() => setEdicion(undefined)}
        guardado={(texto) => { setMensaje(texto); setEdicion(undefined); }} />}
      {baja && <Dialog open onClose={() => { if (!dandoDeBaja.current) setBaja(undefined); }}
        aria-labelledby="titulo-baja">
        <DialogTitle id="titulo-baja">Dar de baja {baja.nombre}</DialogTitle>
        <DialogContent>
          <Typography>El producto dejará de aparecer en el catálogo público.</Typography>
          {error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setBaja(undefined)} disabled={eliminacion.isLoading}>Cancelar</Button>
          <Button variant="contained" color="error" onClick={() => void darDeBaja()} disabled={eliminacion.isLoading}>
            {eliminacion.isLoading ? 'Dando de baja…' : 'Confirmar baja'}
          </Button>
        </DialogActions>
      </Dialog>}
    </Container>
  );
}

function FormularioProducto({ edicion, actualizado, actualizando, refrescar, cerrar, guardado }: {
  edicion: Edicion;
  actualizado: ProductoPropio | undefined;
  actualizando: boolean;
  refrescar: () => unknown;
  cerrar: () => void;
  guardado: (texto: string) => void;
}) {
  const anterior = edicion.tipo === 'editar' ? edicion.producto : undefined;
  const [nombre, setNombre] = useState(anterior?.nombre ?? '');
  const [precio, setPrecio] = useState(anterior ? String(anterior.precio).replace('.', ',') : '');
  const [stock, setStock] = useState(anterior ? String(anterior.stock) : '0');
  const [stockEsperado, setStockEsperado] = useState(anterior?.stock ?? 0);
  const [error, setError] = useState('');
  const [conflicto, setConflicto] = useState(false);
  const enviando = useRef(false);
  const [crear, alta] = useCrearProductoMutation();
  const [editar, cambio] = useEditarProductoMutation();
  const cargando = alta.isLoading || cambio.isLoading;

  async function guardar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (enviando.current || conflicto) return;
    const nombreValido = nombre.trim();
    const precioNumerico = Number(precio.replace(',', '.'));
    const stockNumerico = Number(stock);
    if (!nombreValido || nombreValido.length > 120 || !/^\d{1,10}([.,]\d{1,2})?$/.test(precio)
      || precioNumerico > 9999999999.99 || !/^\d+$/.test(stock) || stockNumerico > 2147483647) {
      setError('Ingresá un nombre, un precio de hasta dos decimales y un stock entero válido.');
      return;
    }
    enviando.current = true;
    setError('');
    const datos = { nombre: nombreValido, precio: precioNumerico, stock: stockNumerico };
    try {
      if (anterior) await editar({ id: anterior.id, datos: { ...datos, stockEsperado } }).unwrap();
      else await crear(datos).unwrap();
      guardado(anterior ? 'Cambios guardados.' : 'Producto publicado.');
    } catch (causa) {
      if (codigoApi(causa) === 'STOCK_MODIFICADO') {
        setConflicto(true);
        void refrescar();
      }
      setError(mensajeApi(causa, 'No se pudo guardar el producto. Intentá de nuevo.'));
    } finally {
      enviando.current = false;
    }
  }

  return (
    <Dialog open fullWidth maxWidth="sm" onClose={() => { if (!enviando.current) cerrar(); }}
      aria-labelledby="titulo-formulario-producto">
      <DialogTitle id="titulo-formulario-producto">{anterior ? 'Editar producto' : 'Crear producto'}</DialogTitle>
      <Box component="form" onSubmit={guardar} aria-busy={cargando}>
        <DialogContent dividers>
          <Stack spacing={2}>
            {error && <Alert severity="error">{error}</Alert>}
            {conflicto && actualizando && <Typography role="status">Consultando el stock actual…</Typography>}
            {conflicto && !actualizando && actualizado?.activo && <Button
              onClick={() => {
                setStockEsperado(actualizado.stock);
                setStock(String(actualizado.stock));
                setConflicto(false);
                setError('');
              }}>Usar stock actual ({actualizado.stock})</Button>}
            <TextField required label="Nombre" value={nombre} onChange={(evento) => setNombre(evento.target.value)}
              slotProps={{ htmlInput: { maxLength: 120 } }} disabled={cargando} />
            <TextField required label="Precio en pesos" value={precio} onChange={(evento) => setPrecio(evento.target.value)}
              slotProps={{ htmlInput: { inputMode: 'decimal' } }} disabled={cargando} />
            <TextField required label="Stock" value={stock} onChange={(evento) => setStock(evento.target.value)}
              slotProps={{ htmlInput: { inputMode: 'numeric' } }} disabled={cargando} />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={cerrar} disabled={cargando}>Cancelar</Button>
          <Button type="submit" variant="contained" disabled={cargando || conflicto}>
            {cargando ? 'Guardando…' : anterior ? 'Guardar cambios' : 'Publicar producto'}
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
}
