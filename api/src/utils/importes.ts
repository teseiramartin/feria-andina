import { MAXIMO_TOTAL_CENTAVOS } from '../types/pedido.js';
import { ErrorPedido } from './errores.js';

export function aCentavos(importe: string): bigint {
  if (!/^\d+(\.\d{1,2})?$/.test(importe)) throw new Error('Importe inválido en la base de datos');
  const [entero = '0', decimal = ''] = importe.split('.');
  return BigInt(entero) * 100n + BigInt(decimal.padEnd(2, '0'));
}

export function aDecimal(centavos: bigint): string {
  return `${centavos / 100n}.${(centavos % 100n).toString().padStart(2, '0')}`;
}

export function validarTotal(centavos: bigint): void {
  if (centavos < 0n || centavos > MAXIMO_TOTAL_CENTAVOS) {
    throw new ErrorPedido(409, 'LIMITE_MONETARIO', 'El total supera el límite monetario del pedido');
  }
}

export function aNumero(importe: string): number {
  const centavos = aCentavos(importe);
  validarTotal(centavos);
  return Number(centavos) / 100;
}
