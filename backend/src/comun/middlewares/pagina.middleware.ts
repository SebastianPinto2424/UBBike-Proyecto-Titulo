import express, { type NextFunction, type Request, type Response } from 'express';
import { responderBloqueo } from '../vistas/respuesta-pagina';
import { ajustarMaximo, limitarIntentos, quinceMinutos } from './limitador-intentos.middleware';

const politicaContenido = [
  "default-src 'none'",
  "img-src 'self'",
  "script-src 'self'",
  "style-src 'unsafe-inline'",
  "form-action 'self'",
  "base-uri 'none'",
  "frame-ancestors 'none'"
].join('; ');

export const prepararPagina = (_req: Request, res: Response, next: NextFunction) => {
  res.set({ 'Cache-Control': 'no-store', 'Content-Security-Policy': politicaContenido });
  next();
};

export const leerFormulario = express.urlencoded({ extended: false, limit: '8kb' });

export const limitarRedFormulario = limitarIntentos({
  ventanaMs: quinceMinutos,
  maximo: ajustarMaximo(300),
  mensaje: 'Hay demasiados intentos desde esta red. Espera unos minutos y vuelve a intentarlo.',
  alBloquear: responderBloqueo
});
