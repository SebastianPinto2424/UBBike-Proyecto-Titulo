import type { Request, Response } from 'express';
import type { SolicitudAutenticada } from '../../comun/middlewares/autenticacion.middleware';
import { controladorAsync } from '../../comun/utilidades/controlador-async';
import { enviarPagina, responderFallo } from '../../comun/vistas/respuesta-pagina';
import { eliminarCuentaConContrasena } from './eliminacion-cuenta.servicio';
import { solicitarEnlaceEliminacion } from './enlace-eliminacion.servicio';
import { esquemaSolicitudEliminacion } from './privacidad.validacion';
import { paginaEliminacion, paginaPolitica } from './privacidad.vistas';
import { paginaTerminos } from './terminos.vistas';

export const mostrarPolitica = (_req: Request, res: Response) =>
  enviarPagina(res, 200, paginaPolitica());

export const mostrarTerminos = (_req: Request, res: Response) =>
  enviarPagina(res, 200, paginaTerminos());

export const mostrarEliminacion = (_req: Request, res: Response) =>
  enviarPagina(res, 200, paginaEliminacion());

export const solicitarEliminacion = async (req: Request, res: Response) => {
  const correo = typeof req.body?.correo === 'string' ? req.body.correo : '';
  const { error, value } = esquemaSolicitudEliminacion.validate({ correo });
  if (error) {
    return enviarPagina(res, 400, paginaEliminacion({ correo, error: error.message }));
  }

  try {
    await solicitarEnlaceEliminacion(value.correo);
    return res.redirect(303, '/enlaces/resultado/eliminacion-solicitada');
  } catch (fallo) {
    return responderFallo(res, fallo);
  }
};

export const eliminarCuentaPropia = controladorAsync<SolicitudAutenticada>(async (req, res) => {
  const resultado = await eliminarCuentaConContrasena(req.usuario!.usuarioId, req.body.contrasena);
  return res.status(200).json(resultado);
});
