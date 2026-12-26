import { Router, type Request } from 'express';
import { middlewareAutenticacion } from '../../comun/middlewares/autenticacion.middleware';
import {
  ajustarMaximo,
  limitarIntentos,
  porCampoDelCuerpo,
  quinceMinutos
} from '../../comun/middlewares/limitador-intentos.middleware';
import {
  leerFormulario,
  limitarRedFormulario,
  prepararPagina
} from '../../comun/middlewares/pagina.middleware';
import { validarCuerpo } from '../../comun/middlewares/validacion.middleware';
import { responderBloqueo } from '../../comun/vistas/respuesta-pagina';
import {
  eliminarCuentaPropia,
  mostrarEliminacion,
  mostrarPolitica,
  mostrarTerminos,
  solicitarEliminacion
} from './privacidad.controlador';
import { esquemaEliminarCuenta } from './privacidad.validacion';

const rutasPrivacidad = Router();

rutasPrivacidad.delete(
  '/cuenta',
  middlewareAutenticacion,
  limitarIntentos({
    ventanaMs: quinceMinutos,
    maximo: ajustarMaximo(5),
    mensaje: 'Demasiados intentos de eliminar la cuenta. Intenta más tarde.',
    contarSoloFallos: true,
    clave: (req: Request) => `eliminacion:${req.usuario!.usuarioId}`
  }),
  validarCuerpo(esquemaEliminarCuenta),
  eliminarCuentaPropia
);

rutasPrivacidad.use(prepararPagina);
rutasPrivacidad.get('/', mostrarPolitica);
rutasPrivacidad.get('/terminos', mostrarTerminos);
rutasPrivacidad.get('/eliminar-cuenta', mostrarEliminacion);
rutasPrivacidad.post(
  '/eliminar-cuenta',
  leerFormulario,
  limitarRedFormulario,
  limitarIntentos({
    ventanaMs: quinceMinutos,
    maximo: ajustarMaximo(5),
    mensaje: 'Hiciste demasiadas solicitudes con este correo. Espera unos minutos.',
    alBloquear: responderBloqueo,
    clave: porCampoDelCuerpo('eliminacion', 'correo')
  }),
  solicitarEliminacion
);

export { rutasPrivacidad };
