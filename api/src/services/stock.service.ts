import { MAXIMO_ENTERO } from '../types/pedido.js';
import { ErrorPedido } from '../utils/errores.js';

export function validarCantidad(cantidad: unknown): number {
  if (typeof cantidad !== 'number' || !Number.isInteger(cantidad)
    || cantidad < 1 || cantidad > MAXIMO_ENTERO) {
    throw new ErrorPedido(400, 'VALIDACION_ENTRADA', 'cantidad debe ser un entero positivo válido');
  }
  return cantidad;
}

export function validarDisponibilidad(stock: number, cantidad: number): void {
  validarCantidad(cantidad);
  if (!Number.isInteger(stock) || stock < 0 || stock > MAXIMO_ENTERO) {
    throw new Error('Stock inválido en la base de datos');
  }
  if (cantidad > stock) {
    throw new ErrorPedido(409, 'STOCK_INSUFICIENTE', 'Sin stock suficiente');
  }
}
