import Joi from 'joi';
import {
  accesos,
  conLimite,
  formatos,
  tipos,
  type DocumentacionModulo
} from '../../comun/documentacion/documentacion-modulo';
import { accionesEnlace, resultadosEnlace } from './enlace.servicio';

const token = Joi.string().required();
const parametroAccion = Joi.object({ accion: Joi.string().valid(...accionesEnlace) });
const parametroResultado = Joi.object({ resultado: Joi.string().valid(...resultadosEnlace) });
const consultaToken = Joi.object({ token });
const formularioReenvio = Joi.object({ token });
const formularioEnlace = Joi.object({
  token,
  nombre: Joi.string(),
  contrasena: Joi.string(),
  confirmacion: Joi.string()
});

const pagina = (descripcion: string, codigo = 200) => ({
  codigo,
  descripcion,
  contenido: tipos.texto,
  formato: formatos.pagina
});

const errores = {
  400: 'Página de error: el enlace no es válido o expiró',
  ...conLimite('Demasiados intentos con el enlace')
};

export const documentacionEnlaces: DocumentacionModulo = {
  etiqueta: 'Enlaces de correo',
  descripcion: 'Páginas que abren los enlaces enviados por correo',
  base: '/enlaces',
  operaciones: [
    {
      metodo: 'get',
      ruta: '/resultado/:resultado',
      resumen: 'Mostrar el resultado de la operación',
      acceso: accesos.publico,
      parametros: parametroResultado,
      exito: pagina('Página de resultado'),
      errores: { 404: 'Página no encontrada' }
    },
    {
      metodo: 'get',
      ruta: '/:accion',
      resumen: 'Mostrar la página del enlace recibido por correo',
      acceso: accesos.publico,
      parametros: parametroAccion,
      consulta: consultaToken,
      exito: pagina('Formulario de la acción'),
      errores: { 400: errores[400], 404: 'Página no encontrada' }
    },
    {
      metodo: 'post',
      ruta: '/reenviar-verificacion',
      resumen: 'Solicitar otro enlace cuando el recibido expiró',
      acceso: accesos.publico,
      cuerpo: formularioReenvio,
      formatoCuerpo: formatos.formulario,
      exito: pagina('Redirección a la página de resultado', 303),
      errores
    },
    {
      metodo: 'post',
      ruta: '/:accion',
      resumen: 'Procesar el formulario del enlace',
      acceso: accesos.publico,
      parametros: parametroAccion,
      cuerpo: formularioEnlace,
      formatoCuerpo: formatos.formulario,
      exito: pagina('Redirección a la página de resultado', 303),
      errores: { ...errores, 404: 'Página no encontrada' }
    }
  ]
};
