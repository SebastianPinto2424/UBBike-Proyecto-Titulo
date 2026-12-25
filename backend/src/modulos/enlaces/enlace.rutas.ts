import express, { Router } from 'express';
import {
  ajustarMaximo,
  limitarIntentos,
  porHuellaDelCampo,
  quinceMinutos
} from '../../comun/middlewares/limitador-intentos.middleware';
import {
  leerFormulario,
  limitarRedFormulario,
  prepararPagina
} from '../../comun/middlewares/pagina.middleware';
import { carpetaRecursos } from '../../comun/vistas/recursos';
import { responderBloqueo } from '../../comun/vistas/respuesta-pagina';
import {
  mostrarFormulario,
  mostrarResultado,
  procesarFormulario,
  reenviarEnlace
} from './enlace.controlador';

const rutasEnlaces = Router();

rutasEnlaces.use(
  '/recursos',
  express.static(carpetaRecursos, {
    index: false,
    fallthrough: false,
    maxAge: '7d'
  })
);
rutasEnlaces.use(prepararPagina);
rutasEnlaces.get('/resultado/:resultado', mostrarResultado);
rutasEnlaces.get('/:accion', mostrarFormulario);

const limitarFormulario = limitarIntentos({
  ventanaMs: quinceMinutos,
  maximo: ajustarMaximo(10),
  mensaje:
    'Hiciste demasiados intentos con este enlace. Espera unos minutos y vuelve a intentarlo.',
  alBloquear: responderBloqueo,
  clave: porHuellaDelCampo('enlace', 'token')
});

rutasEnlaces.post(
  '/reenviar-verificacion',
  leerFormulario,
  limitarRedFormulario,
  limitarFormulario,
  reenviarEnlace
);
rutasEnlaces.post(
  '/:accion',
  leerFormulario,
  limitarRedFormulario,
  limitarFormulario,
  procesarFormulario
);

export { rutasEnlaces };
