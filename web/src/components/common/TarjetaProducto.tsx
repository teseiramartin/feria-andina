import { Card, CardContent, Typography } from '@mui/material';
import type { Producto } from '../../types/producto';
import estilos from './TarjetaProducto.module.css';

const pesos = new Intl.NumberFormat('es-AR', {
  style: 'currency', currency: 'ARS', minimumFractionDigits: 2, maximumFractionDigits: 2,
});

/**
 * Muestra nombre, precio ARS y disponibilidad. Conserva el precio con stock cero.
 * @example <TarjetaProducto producto={{ id: 1, nombre: 'Poncho', precio: 1500, stock: 0 }} />
 */
export function TarjetaProducto({ producto }: { producto: Producto }) {
  return (
    <Card component="article" variant="outlined" className={estilos.tarjeta}>
      <CardContent>
        <Typography component="h2" variant="h6">{producto.nombre}</Typography>
        <Typography component="p" className={estilos.precio}>{pesos.format(producto.precio)}</Typography>
        <Typography component="p">
          {producto.stock === 0 ? 'Sin stock' : `Stock disponible: ${producto.stock}`}
        </Typography>
      </CardContent>
    </Card>
  );
}
