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
  const agotado = producto.stock === 0;

  return (
    <Card component="article" variant="outlined" className={estilos.tarjeta}>
      <CardContent className={estilos.contenido}>
        <Typography component="h2" variant="h6">{producto.nombre}</Typography>
        <Typography component="p" className={estilos.precio}>{formatearPrecio(producto.precio)}</Typography>
        <div className={estilos.disponibilidad}>
          <Typography component="p" variant="body2"
            className={`${estilos.indicadorStock} ${agotado ? estilos.agotado : estilos.disponible}`}>
            {agotado ? 'Sin stock' : `Stock disponible: ${producto.stock}`}
          </Typography>
          {accion}
        </div>
      </CardContent>
    </Card>
  );
}
