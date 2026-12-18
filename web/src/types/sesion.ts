export type Rol = 'consumidor' | 'cooperativa' | 'administrador';

export interface Usuario {
  id: number;
  nombre: string;
  rol: Rol;
  cooperativa_id: number | null;
}

export interface Sesion {
  expires_in: number;
  usuario: Usuario;
}
