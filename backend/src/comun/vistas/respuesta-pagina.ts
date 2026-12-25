import type { Response } from 'express';
import { ErrorHttp } from '../errores/error-http';
import { paginaAviso } from './pagina';

export const enviarPagina = (res: Response, estado: number, html: string) =>
  res.status(estado).type('html').send(html);

export const responderBloqueo = (res: Response, mensaje: string) =>
  enviarPagina(res, 429, paginaAviso('Demasiados intentos', mensaje));

export const responderFallo = (res: Response, error: unknown) => {
  if (error instanceof ErrorHttp) {
    return enviarPagina(res, error.statusCode, paginaAviso('No se pudo completar', error.message));
  }

  console.error('[paginas] No se pudo atender la solicitud', error);
  return enviarPagina(
    res,
    500,
    paginaAviso(
      'No pudimos completar la solicitud',
      'Ocurrió un problema de nuestro lado. Intenta nuevamente en unos minutos.'
    )
  );
};
