export interface Producto {
  id: number;
  nombre: string;
  precio: number;
  stock: number;
}

export interface ProductoPropio extends Producto {
  activo: boolean;
}

export interface DatosProducto {
  nombre: string;
  precio: string;
  stock: number;
}

export interface ConsultaCatalogo {
  cooperativaId: number;
  pagina: number;
}

export interface RespuestaError {
  error: string;
}

export const PRODUCTOS_POR_PAGINA = 20;
