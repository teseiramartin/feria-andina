import { describe, expect, it } from 'vitest';
import { validarEntradaPedido } from '../src/middlewares/validacionPedido.middleware.js';

const item = { producto_id: 7, cantidad: 1 };
describe('contrato de creación de pedido', () => {
  it('acepta una línea y cien líneas distintas', () => {
    expect(validarEntradaPedido({ cooperativa_id: 1, items: [item] }).items).toEqual([item]);
    const items = Array.from({ length: 100 }, (_, id) => ({ producto_id: id + 1, cantidad: 1 }));
    expect(validarEntradaPedido({ cooperativa_id: 1, items }).items).toHaveLength(100);
  });
  it.each([
    undefined, null, [], {}, { cooperativa_id: 1, items: [] },
    { cooperativa_id: 1, items: null },
    { cooperativa_id: 1, items: Array.from({ length: 101 }, (_, id) => ({ producto_id: id + 1, cantidad: 1 })) },
    { cooperativa_id: 1, items: [item, item] },
    { cooperativa_id: '1', items: [item] }, { cooperativa_id: 0, items: [item] },
    { cooperativa_id: 2147483648, items: [item] },
    { cooperativa_id: 1, items: [null] },
    { cooperativa_id: 1, items: [{ ...item, producto_id: 1.5 }] },
    { cooperativa_id: 1, items: [{ ...item, cantidad: 0 }] },
    { cooperativa_id: 1, items: [{ ...item, precio_unitario: 0 }] },
    { cooperativa_id: 1, items: [item], consumidor_id: 99 },
    { cooperativa_id: 1, items: [item], estado: 'confirmado' },
  ])('rechaza entrada inválida %# con 400', (entrada) => {
    expect(() => validarEntradaPedido(entrada)).toThrow(expect.objectContaining({ estado: 400 }));
  });
});
