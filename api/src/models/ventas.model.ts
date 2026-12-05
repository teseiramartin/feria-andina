import { consultar } from '../config/basedatos.js';
import type { VentaPorProductoMes } from '../types/venta.js';

export function consultarVentasPorProductoMes(
  cooperativaId: number, inicioMes: string | null,
): Promise<VentaPorProductoMes[]> {
  return consultar<VentaPorProductoMes>(
    `SELECT to_char(pe.fecha_entrega AT TIME ZONE 'America/Argentina/Jujuy', 'YYYY-MM') AS mes,
       pr.id AS producto_id, pr.nombre AS producto, sum(d.cantidad)::text AS unidades,
       sum(d.cantidad * d.precio_unitario)::text AS importe
     FROM pedidos pe
     JOIN detalle_pedido d ON d.pedido_id = pe.id
     JOIN productos pr ON pr.id = d.producto_id AND pr.cooperativa_id = pe.cooperativa_id
     WHERE pe.cooperativa_id = $1 AND pe.estado = 'entregado' AND pe.fecha_entrega IS NOT NULL
       AND ($2::date IS NULL OR (
         pe.fecha_entrega >= ($2::date::timestamp AT TIME ZONE 'America/Argentina/Jujuy')
         AND pe.fecha_entrega < (($2::date + interval '1 month') AT TIME ZONE 'America/Argentina/Jujuy')
       ))
     GROUP BY mes, pr.id, pr.nombre
     ORDER BY mes DESC, pr.nombre, pr.id`,
    [cooperativaId, inicioMes],
  );
}
