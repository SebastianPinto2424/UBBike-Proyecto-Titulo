import type { Request, Response } from 'express';
import { enviarPagina } from '../../comun/vistas/respuesta-pagina';
import { paginaSoporte } from './soporte.vistas';

export const mostrarSoporte = (_req: Request, res: Response) =>
  enviarPagina(res, 200, paginaSoporte());
