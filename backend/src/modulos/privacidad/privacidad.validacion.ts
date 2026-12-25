import Joi from 'joi';
import { mensajesCampo, type ReglaCampo } from '../../comun/utilidades/regla-campo';
import { reglasContrasena } from '../autenticacion/autenticacion.validacion';

export const reglaCorreo: ReglaCampo = {
  maximo: 160,
  patron: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  normalizar: true,
  ayuda: 'El correo con el que ingresas a UBBike',
  mensajes: {
    obligatorio: 'El correo es obligatorio.',
    maximo: 'Máximo 160 caracteres.',
    formato: 'Ingresa un correo válido.'
  }
};

export const esquemaSolicitudEliminacion = Joi.object({
  correo: Joi.string()
    .trim()
    .lowercase()
    .email()
    .max(reglaCorreo.maximo)
    .required()
    .messages({ ...mensajesCampo(reglaCorreo), 'string.email': reglaCorreo.mensajes.formato })
});

export const esquemaEliminarCuenta = Joi.object({
  contrasena: Joi.string().max(reglasContrasena.maximo).required().messages({
    'string.empty': 'Escribe tu contraseña',
    'any.required': 'Escribe tu contraseña',
    'string.max': 'La contraseña no puede superar 72 caracteres'
  })
});
