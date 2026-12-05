export interface Cooperativa {
  id: number;
  nombre: string;
}

export interface VentaPorProductoMes {
  mes: string;
  producto_id: number;
  producto: string;
  unidades: string;
  importe: string;
}
