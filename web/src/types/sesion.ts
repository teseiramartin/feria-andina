export type Rol = 'consumidor' | 'cooperativa';

export interface Usuario {
  id: number;
  rol: Rol;
  cooperativa_id: number | null;
}

export interface Sesion {
  token: string;
  expires_in: number;
  usuario: Usuario;
}
