import { describe, expect, it } from 'vitest';
import { aCentavos, aDecimal, aNumero, validarTotal } from '../src/utils/importes.js';
import { MAXIMO_TOTAL_CENTAVOS } from '../src/types/pedido.js';

describe('importes exactos antes de serializar JSON', () => {
  it('calcula 0.10 + 0.20 sin error de punto flotante', () => {
    expect(aDecimal(aCentavos('0.10') + aCentavos('0.20'))).toBe('0.30');
  });
  it.each(['0', '0.1', '1.05', '9999999999.99'])('conserva centavos de %s', (importe) => {
    expect(aCentavos(aDecimal(aCentavos(importe)))).toBe(aCentavos(importe));
  });
  it('admite el límite y rechaza un centavo por encima', () => {
    expect(() => validarTotal(MAXIMO_TOTAL_CENTAVOS)).not.toThrow();
    expect(aNumero('999999999999.99')).toBe(999999999999.99);
    expect(() => validarTotal(MAXIMO_TOTAL_CENTAVOS + 1n)).toThrow(expect.objectContaining({ estado: 409 }));
    expect(() => validarTotal(-1n)).toThrow(expect.objectContaining({ estado: 409 }));
  });
  it.each(['-1', 'NaN', 'Infinity', '1.001', '1e3', '', '.50'])(
    'detecta un precio inválido %s', (importe) => expect(() => aCentavos(importe)).toThrow(),
  );
});
