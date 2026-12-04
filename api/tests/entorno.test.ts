import { afterEach, describe, expect, it, vi } from 'vitest';
import { obtenerPuerto, validarBaseDatos } from '../src/config/entorno.js';

afterEach(() => vi.unstubAllEnvs());

describe('configuración del proceso', () => {
  it('usa el puerto predeterminado cuando PORT no está definido', () => {
    vi.stubEnv('PORT', undefined);
    expect(obtenerPuerto('PORT', 3001)).toBe(3001);
  });

  it('lee un puerto válido', () => {
    vi.stubEnv('PORT', '3002');
    expect(obtenerPuerto('PORT', 3001)).toBe(3002);
  });

  it.each(['', '0', '-1', '65536', '3001.5', 'abc'])('rechaza puerto inválido: %s', (valor) => {
    vi.stubEnv('PORT', valor);
    expect(() => obtenerPuerto('PORT', 3001)).toThrow('Configuración inválida: PORT');
  });

  it('exige una base explícita antes del arranque', () => {
    vi.stubEnv('PGDATABASE', undefined);
    expect(validarBaseDatos).toThrow('Configurá PGDATABASE explícitamente');
  });
});
