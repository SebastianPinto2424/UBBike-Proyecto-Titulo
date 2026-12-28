import Joi from 'joi';
import {
  esquemaAlcanceConsulta,
  esquemaLimitePagina,
  esquemaTextoBusqueda
} from '../../../comun/utilidades/esquemas-comunes';
import { debeTenerLetra, sinPalabrasProhibidas } from '../../../comun/contenido/texto-permitido';
import { EstadoSolicitudGuardia } from './estado-solicitud-guardia';

const esquemaMensaje = Joi.string()
  .trim()
  .max(600)
  .custom(sinPalabrasProhibidas('el mensaje'))
  .allow('', null);

export const esquemaCrearSolicitudGuardia = Joi.object({
  bicicleteroId: Joi.string().uuid().required(),
  mensaje: esquemaMensaje
});

export const esquemaActualizarEstadoSolicitudGuardia = Joi.object({
  estado: Joi.string()
    .valid(...Object.values(EstadoSolicitudGuardia))
    .required(),
  nota: Joi.when('estado', {
    is: EstadoSolicitudGuardia.CANCELADA,
    then: Joi.string()
      .trim()
      .min(3)
      .max(600)
      .custom(debeTenerLetra)
      .custom(sinPalabrasProhibidas('el motivo del cierre'))
      .allow('', null)
      .messages({
        'string.min': 'El motivo del cierre debe tener al menos 3 caracteres',
        'any.invalid': 'El motivo del cierre debe incluir texto, no solo números o símbolos'
      }),
    otherwise: Joi.string().trim().max(600).custom(sinPalabrasProhibidas('la nota')).allow('', null)
  })
});

export const esquemaNotificarGuardiaSolicitud = Joi.object({
  mensaje: esquemaMensaje.optional()
}).default({});

export const esquemaCancelarSolicitudGuardia = Joi.object({
  motivo: Joi.string()
    .trim()
    .min(3)
    .max(200)
    .custom(debeTenerLetra)
    .custom(sinPalabrasProhibidas('el motivo'))
    .required()
    .messages({ 'any.invalid': 'El motivo debe incluir texto, no solo números o símbolos' })
}).required();

export const esquemaConsultaSolicitudesGuardia = Joi.object({
  estado: Joi.string().valid(...Object.values(EstadoSolicitudGuardia), 'TODOS'),
  q: esquemaTextoBusqueda,
  limite: esquemaLimitePagina,
  alcance: esquemaAlcanceConsulta
});
