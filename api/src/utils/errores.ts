export class ErrorHttp extends Error {
  constructor(public readonly estado: number, mensaje: string) {
    super(mensaje);
    this.name = 'ErrorHttp';
  }
}

export class ErrorPedido extends ErrorHttp {
  constructor(estado: number, public readonly codigo: string, mensaje: string) {
    super(estado, mensaje);
    this.name = 'ErrorPedido';
  }
}
