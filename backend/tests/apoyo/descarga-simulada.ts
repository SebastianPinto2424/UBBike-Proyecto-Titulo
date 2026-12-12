import type { RequestHandler } from 'express';

const crearRespuestaDescarga = () => {
  const cabeceras: Record<string, string> = {};
  let resolverTermino: () => void = () => undefined;
  const terminado = new Promise<void>((resolver) => {
    resolverTermino = resolver;
  });

  return {
    cabeceras,
    terminado,
    adjunto: undefined as string | undefined,
    enviado: undefined as Buffer | undefined,
    header(nombre: string, valor: string) {
      cabeceras[nombre] = valor;
      return this;
    },
    attachment(nombre: string) {
      this.adjunto = nombre;
      return this;
    },
    send(contenido: Buffer) {
      this.enviado = contenido;
      resolverTermino();
      return this;
    }
  };
};

export const ejecutarDescarga = async (
  controlador: RequestHandler,
  rol: string,
  query: Record<string, string> = {}
) => {
  const req = {
    usuario: { usuarioId: 'user-1', rol },
    query,
    ip: '10.0.0.5',
    get: () => 'agente-prueba'
  };
  const res = crearRespuestaDescarga();
  const fallo = new Promise<unknown>((resolver) => {
    controlador(req as never, res as never, resolver);
  });
  const error = await Promise.race([res.terminado.then(() => undefined), fallo]);

  return { res, error };
};
