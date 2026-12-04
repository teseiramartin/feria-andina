import { describe, expect, it } from 'vitest';
import { validarCantidad, validarDisponibilidad } from '../src/services/stock.service.js';

describe('disponibilidad inicial; no reserva stock', () => {
  it.each([[1, 1], [5, 5], [2147483647, 2147483647]])(
    'acepta stock %s y cantidad %s, incluidos los límites', (stock, cantidad) => {
      expect(() => validarDisponibilidad(stock, cantidad)).not.toThrow();
    },
  );
  it.each([[0, 1], [5, 6]])('rechaza stock %s y cantidad %s con 409', (stock, cantidad) => {
    expect(() => validarDisponibilidad(stock, cantidad)).toThrow(expect.objectContaining({ estado: 409 }));
  });
  it.each([0, -1, 1.5, 2147483648, NaN, Infinity, null, undefined, '1'])(
    'rechaza cantidad inválida %s con 400', (cantidad) => {
      expect(() => validarCantidad(cantidad)).toThrow(expect.objectContaining({ estado: 400 }));
    },
  );
  it.each([-1, 1.5, NaN, Infinity, 2147483648])('detecta stock corrupto %s', (stock) => {
    expect(() => validarDisponibilidad(stock, 1)).toThrow('Stock inválido en la base de datos');
  });
});
