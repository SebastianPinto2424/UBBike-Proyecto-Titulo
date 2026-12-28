import Joi from 'joi';
import { MENSAJE_NOMBRE_COMPLETO } from '../../comun/utilidades/nombre';
import { mensajesCampo, type ReglaCampo } from '../../comun/utilidades/regla-campo';
import {
  esquemaContrasena,
  esquemaNombre,
  reglasContrasena,
  reglasNombre
} from '../autenticacion/autenticacion.validacion';

export const reglasFormulario = {
  nombre: {
    maximo: reglasNombre.maximo,
    patron: reglasNombre.patron,
    normalizar: true,
    ayuda: 'Formato: Nombre Nombre Apellido Apellido',
    mensajes: {
      obligatorio: 'El nombre es obligatorio.',
      maximo: `Máximo ${reglasNombre.maximo} caracteres.`,
      formato: `${MENSAJE_NOMBRE_COMPLETO}.`
    }
  },
  contrasena: {
    minimo: reglasContrasena.minimo,
    maximo: reglasContrasena.maximo,
    patron: reglasContrasena.patron,
    normalizar: false,
    ayuda: `Mínimo ${reglasContrasena.minimo} caracteres con mayúscula, minúscula, número y símbolo`,
    mensajes: {
      obligatorio: 'La contraseña es obligatoria.',
      maximo: `Máximo ${reglasContrasena.maximo} caracteres.`,
      formato: `Mínimo ${reglasContrasena.minimo} caracteres con mayúscula, minúscula, número y símbolo.`
    }
  }
} satisfies Record<string, ReglaCampo>;

export const reglaConfirmacion = {
  ayuda: 'Escribe la misma contraseña otra vez',
  mensaje: 'Las contraseñas no coinciden.'
};

const campoContrasena = esquemaContrasena.messages(mensajesCampo(reglasFormulario.contrasena));

const campoConfirmacion = Joi.string().valid(Joi.ref('contrasena')).required().messages({
  'any.only': reglaConfirmacion.mensaje,
  'any.required': reglaConfirmacion.mensaje,
  'string.empty': reglaConfirmacion.mensaje,
  'string.base': reglaConfirmacion.mensaje
});

export const esquemaFormularioContrasena = Joi.object({
  contrasena: campoContrasena,
  confirmacion: campoConfirmacion
});

export const esquemaFormularioRegistro = Joi.object({
  nombre: esquemaNombre.required().messages(mensajesCampo(reglasFormulario.nombre)),
  contrasena: campoContrasena,
  confirmacion: campoConfirmacion
});
