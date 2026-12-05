import { feriaApi, useConfirmarPedidoMutation, useLazyDetallePedidoQuery } from '../services/feriaApi';
import { codigoApi, estadoApi } from '../services/erroresApi';
import { cargarProductos } from '../store/slices/catalogoSlice';
import { vaciarCarrito } from '../store/slices/carritoSlice';
import { useAppSelector } from './useAppSelector';
import { useAppDispatch } from './useAppDispatch';
import type { PedidoConsultado } from '../types/pedido';

export function useConfirmarPedido() {
  const despachar = useAppDispatch();
  const consultaCatalogo = useAppSelector((estado) => estado.catalogo.consulta);
  const borrador = useAppSelector((estado) => estado.carrito.borrador);
  const usuarioId = useAppSelector((estado) => estado.sesion.actual?.usuario.id);
  const [confirmar] = useConfirmarPedidoMutation();
  const [consultar] = useLazyDetallePedidoQuery();

  function actualizarCatalogo() {
    if (consultaCatalogo) void despachar(cargarProductos(consultaCatalogo));
  }

  function pedidoConfirmado(pedido: PedidoConsultado) {
    actualizarCatalogo();
    if (borrador?.id === pedido.id && borrador.usuarioId === usuarioId) despachar(vaciarCarrito());
    return pedido;
  }

  return async function confirmarConVerificacion(id: number): Promise<PedidoConsultado> {
    try {
      return pedidoConfirmado(await confirmar(id).unwrap());
    } catch (error) {
      const estado = estadoApi(error);
      if (estado === 409) actualizarCatalogo();
      if (codigoApi(error) === 'TRANSICION_INVALIDA' || typeof estado === 'string' || estado === 500) {
        // Si se perdió la respuesta, leer el pedido antes de ofrecer otro intento.
        const pedido = await consultar(id).unwrap().catch(() => undefined);
        if (pedido && (pedido.estado === 'recibido' || pedido.estado === 'preparado' || pedido.estado === 'entregado')) {
          despachar(feriaApi.util.invalidateTags([{ type: 'Pedidos', id: 'LISTA' }]));
          return pedidoConfirmado(pedido);
        }
      }
      throw error;
    }
  };
}
