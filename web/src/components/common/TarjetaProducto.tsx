import { Card, CardContent, Typography } from '@mui/material';
import type { ReactNode } from 'react';
import type { Producto } from '../../types/producto';
import { formatearPrecio } from './formatoPrecio';
import estilos from './TarjetaProducto.module.css';

/**
 * Muestra nombre, precio ARS y disponibilidad. Conserva el precio con stock cero.
 * @example <TarjetaProducto producto={{ id: 1, nombre: 'Poncho', precio: 1500, stock: 0 }} />
 */
export function TarjetaProducto({ producto, accion }: { producto: Producto; accion?: ReactNode }) {
  return (
    <Card component="article" variant="outlined" className={estilos.tarjeta}>
      <CardContent>
        <Typography component="h2" variant="h6">{producto.nombre}</Typography>
        <Typography component="p" className={estilos.precio}>{formatearPrecio(producto.precio)}</Typography>
        <Typography component="p">
          {producto.stock === 0 ? 'Sin stock' : `Stock disponible: ${producto.stock}`}
        </Typography>
        {accion}
      </CardContent>
    </Card>
  );
}
