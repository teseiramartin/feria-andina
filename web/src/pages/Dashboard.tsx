import { useState } from 'react';
import { Chip, Container, Paper, TextField, Typography, useMediaQuery } from '@mui/material';
import { EstadoConsulta } from '../components/common/EstadoConsulta';
import { formatearPrecio, formatearUnidades } from '../components/common/formatoPrecio';
import { usePedidosAdministracionQuery, useProductosAdministracionQuery, useResumenAdministracionQuery }
  from '../services/administracion';
import type { PedidoAdministracion, ProductoAdministracion, ResumenAdministracion } from '../types/administracion';
import type { EstadoPedido } from '../types/pedido';
import comun from '../App.module.css';
import estilos from './Dashboard.module.css';

const estados: Record<EstadoPedido, string> = {
  pendiente: 'Pendiente', recibido: 'Recibido', preparado: 'Preparado', entregado: 'Entregado', cancelado: 'Cancelado',
};
const fecha = new Intl.DateTimeFormat('es-AR', { dateStyle: 'medium', timeZone: 'America/Argentina/Jujuy' });
const cantidad = (valor: number) => formatearUnidades(String(valor));

function Resumen({ datos }: { datos: ResumenAdministracion }) {
  return (
    <Paper component="section" variant="outlined" className={estilos.resumen} aria-label="Resumen">
      <dl className={estilos.inventario}>
        <div>
          <dt>Productos disponibles</dt>
          <dd>{cantidad(datos.disponibles)}</dd>
        </div>
        <div>
          <dt>Productos agotados</dt>
          <dd>{cantidad(datos.agotados)}</dd>
        </div>
      </dl>
      <div className={estilos.estados}>
        <div className={estilos.tituloPedidos}>
          <Typography component="h2" variant="h3">Pedidos por estado</Typography>
          <a href="#pedidos-panel">Ver pedidos</a>
        </div>
        <dl>
          {(Object.keys(estados) as EstadoPedido[]).map((estado) => (
            <div key={estado}>
              <dt>{estados[estado]}s</dt>
              <dd>{cantidad(datos.pedidos[estado])}</dd>
            </div>
          ))}
        </dl>
      </div>
    </Paper>
  );
}

function Productos({ filas }: { filas: ProductoAdministracion[] }) {
  const compacto = useMediaQuery('(max-width: 680px)');
  return (
    <Paper variant="outlined">
      {compacto ? (
        <ul className={estilos.fichas} aria-labelledby="productos-panel">
          {filas.map((producto) => (
            <li key={producto.id}>
              <strong>{producto.nombre}</strong>
              <span className={producto.stock ? estilos.disponible : estilos.agotado}>Stock {cantidad(producto.stock)}</span>
              <span className={estilos.cooperativa}>{producto.cooperativa_nombre}</span>
            </li>
          ))}
        </ul>
      ) : (
        <table className={estilos.tabla} aria-labelledby="productos-panel">
          <thead>
            <tr><th scope="col">Producto</th><th scope="col">Cooperativa</th><th scope="col">Stock</th></tr>
          </thead>
          <tbody>
            {filas.map((producto) => (
              <tr key={producto.id}>
                <th scope="row">{producto.nombre}</th>
                <td>{producto.cooperativa_nombre}</td>
                <td><span className={producto.stock ? estilos.disponible : estilos.agotado}>{cantidad(producto.stock)}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Paper>
  );
}

function EtiquetaEstado({ estado }: { estado: EstadoPedido }) {
  return <Chip size="small" label={estados[estado]} variant="outlined"
    color={estado === 'entregado' ? 'success' : estado === 'recibido' || estado === 'preparado' ? 'primary' : 'default'} />;
}

function Pedidos({ filas }: { filas: PedidoAdministracion[] }) {
  const compacto = useMediaQuery('(max-width: 680px)');
  return (
    <Paper variant="outlined">
      {compacto ? (
        <ul className={estilos.fichas} aria-labelledby="pedidos-panel">
          {filas.map((pedido) => (
            <li key={pedido.id}>
              <strong>Pedido #{pedido.id}</strong>
              <EtiquetaEstado estado={pedido.estado} />
              <span className={estilos.cooperativa}>{pedido.cooperativa_nombre}</span>
              <time dateTime={pedido.fecha_creacion}>{fecha.format(new Date(pedido.fecha_creacion))}</time>
              <strong>{formatearPrecio(pedido.total)}</strong>
            </li>
          ))}
        </ul>
      ) : (
        <table className={estilos.tabla} aria-labelledby="pedidos-panel">
          <thead>
            <tr>
              <th scope="col">N.º</th><th scope="col">Cooperativa</th><th scope="col">Fecha</th>
              <th scope="col">Estado</th><th scope="col">Total</th>
            </tr>
          </thead>
          <tbody>
            {filas.map((pedido) => (
              <tr key={pedido.id}>
                <th scope="row">#{pedido.id}</th>
                <td>{pedido.cooperativa_nombre}</td>
                <td><time dateTime={pedido.fecha_creacion}>{fecha.format(new Date(pedido.fecha_creacion))}</time></td>
                <td><EtiquetaEstado estado={pedido.estado} /></td>
                <td>{formatearPrecio(pedido.total)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Paper>
  );
}

export function Dashboard() {
  const [cooperativaId, seleccionar] = useState<number | null>(null);
  const opciones = { refetchOnMountOrArgChange: true };
  const resumen = useResumenAdministracionQuery(cooperativaId, opciones);
  const productos = useProductosAdministracionQuery(cooperativaId, opciones);
  const pedidos = usePedidosAdministracionQuery(cooperativaId, opciones);
  // La lista de opciones es global. Las cifras y filas solo se leen de la consulta del filtro activo.
  const cooperativas = resumen.data?.cooperativas ?? [];

  return (
    <Container className={comun.contenido}>
      <div className={estilos.panel}>
        <div className={estilos.cabecera}>
          <Typography component="h1" variant="h2">Dashboard</Typography>
          <TextField select id="filtro-panel" label="Cooperativa" size="small" value={cooperativaId ?? ''}
            onChange={(evento) => seleccionar(evento.target.value ? Number(evento.target.value) : null)}
            slotProps={{
              select: { native: true },
              input: { sx: { bgcolor: 'background.paper' } },
              inputLabel: { shrink: true, sx: { bgcolor: 'background.paper' } },
            }}
            sx={{ width: { xs: '100%', sm: 'min(100%, 24rem)' } }}>
            <option value="">Todas las cooperativas</option>
            {cooperativas.map((c) => <option key={c.id} value={c.id}>{c.nombre}{!c.activa && ' (inactiva)'}</option>)}
          </TextField>
        </div>
        <EstadoConsulta cargando={resumen.isFetching} error={resumen.error}
          reintentar={resumen.refetch} mensaje="No se pudo cargar el resumen.">
          {!resumen.isError && resumen.currentData && <Resumen datos={resumen.currentData} />}
        </EstadoConsulta>
        <div className={estilos.listados}>
          <section aria-labelledby="productos-panel">
            <Typography component="h2" id="productos-panel" variant="h3" sx={{ mb: 1.5 }}>Productos</Typography>
            <EstadoConsulta cargando={productos.isFetching} error={productos.error}
              reintentar={productos.refetch} mensaje="No se pudieron cargar los productos."
              vacio={productos.currentData?.length === 0 ? 'No hay productos activos para esta selección.' : undefined}>
              {!productos.isError && !!productos.currentData?.length && <Productos filas={productos.currentData} />}
            </EstadoConsulta>
          </section>
          <section aria-labelledby="pedidos-panel">
            <Typography component="h2" id="pedidos-panel" tabIndex={-1} variant="h3" sx={{ mb: 1.5 }}>Pedidos</Typography>
            <EstadoConsulta cargando={pedidos.isFetching} error={pedidos.error}
              reintentar={pedidos.refetch} mensaje="No se pudieron cargar los pedidos."
              vacio={pedidos.currentData?.length === 0 ? 'No hay pedidos para esta selección.' : undefined}>
              {!pedidos.isError && !!pedidos.currentData?.length && <Pedidos filas={pedidos.currentData} />}
            </EstadoConsulta>
          </section>
        </div>
      </div>
    </Container>
  );
}
