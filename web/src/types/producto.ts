export interface Producto {
  id: number;
  nombre: string;
  precio: number;
  stock: number;
}

export interface ConsultaCatalogo {
  cooperativaId: number;
  pagina: number;
}

export const PRODUCTOS_POR_PAGINA = 20;
