import { randomBytes } from 'node:crypto';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { obtenerConfiguracionJwt } from '../src/config/autenticacion.js';

afterEach(() => vi.unstubAllEnvs());
describe('configuración JWT sin secretos predeterminados', () => {
  it('acepta una clave aleatoria de 32 bytes en base64 canónico', () => {
    const clave = randomBytes(32);
    vi.stubEnv('JWT_CLAVE_BASE64', clave.toString('base64'));
    vi.stubEnv('JWT_EMISOR', 'emisor-test');
    vi.stubEnv('JWT_AUDIENCIA', 'audiencia-test');
    expect(obtenerConfiguracionJwt().clave).toEqual(clave);
  });
  it.each([undefined, '', Buffer.alloc(16).toString('base64'), 'base64-invalido'])('rechaza clave inválida %#', (clave) => {
    vi.stubEnv('JWT_CLAVE_BASE64', clave);
    vi.stubEnv('JWT_EMISOR', 'emisor-test');
    vi.stubEnv('JWT_AUDIENCIA', 'audiencia-test');
    expect(obtenerConfiguracionJwt).toThrow();
  });
  it.each(['JWT_EMISOR', 'JWT_AUDIENCIA'])('exige %s explícito', (variable) => {
    vi.stubEnv('JWT_CLAVE_BASE64', randomBytes(32).toString('base64'));
    vi.stubEnv('JWT_EMISOR', 'emisor-test');
    vi.stubEnv('JWT_AUDIENCIA', 'audiencia-test');
    vi.stubEnv(variable, ' ');
    expect(obtenerConfiguracionJwt).toThrow();
  });
});
