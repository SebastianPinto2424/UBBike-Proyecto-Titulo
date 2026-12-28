import Joi from 'joi';
import {
  accesos,
  conLimite,
  mensaje,
  objeto,
  referencia,
  tipos,
  type DocumentacionModulo
} from '../../comun/documentacion/documentacion-modulo';
import {
  esquemaCambioContrasena,
  esquemaCompletarRegistro,
  esquemaInicioSesion,
  esquemaReenviarVerificacion,
  esquemaRegistro,
  esquemaSolicitudCambioContrasena,
  esquemaTokenRenovacion,
  esquemaVerificarCorreo
} from './autenticacion.validacion';

const cuentaConMensaje = objeto({ message: tipos.texto, usuario: referencia('Usuario') });

export const documentacionAutenticacion: DocumentacionModulo = {
  etiqueta: 'Autenticación',
  descripcion: 'Registro, inicio de sesión y recuperación de la cuenta',
  base: '/autenticacion',
  operaciones: [
    {
      metodo: 'post',
      ruta: '/registro',
      resumen: 'Registrar una cuenta con correo institucional',
      acceso: accesos.publico,
      cuerpo: esquemaRegistro,
      exito: {
        codigo: 201,
        descripcion: 'Cuenta creada, pendiente de verificar el correo',
        contenido: cuentaConMensaje
      },
      errores: {
        409: 'El correo o el RUT ya está registrado',
        ...conLimite('Demasiados intentos de registro')
      }
    },
    {
      metodo: 'post',
      ruta: '/login',
      resumen: 'Iniciar sesión',
      acceso: accesos.publico,
      cuerpo: esquemaInicioSesion,
      exito: {
        descripcion: 'Sesión iniciada, con el JWT y el token de refresco',
        contenido: objeto({
          usuario: referencia('Usuario'),
          token: tipos.texto,
          refreshToken: tipos.texto
        })
      },
      errores: {
        401: 'Credenciales inválidas',
        403: 'Cuenta desactivada, sin verificar o con el registro incompleto',
        ...conLimite('Demasiados intentos fallidos')
      }
    },
    {
      metodo: 'get',
      ruta: '/perfil',
      resumen: 'Obtener los datos de la persona autenticada',
      acceso: accesos.autenticado,
      exito: {
        descripcion: 'Datos de la cuenta',
        contenido: objeto({ usuario: referencia('Usuario') })
      },
      errores: { 404: 'Usuario no encontrado' }
    },
    {
      metodo: 'get',
      ruta: '/verificar-correo',
      resumen: 'Verificar el correo con el token de la dirección',
      acceso: accesos.publico,
      consulta: esquemaVerificarCorreo,
      exito: { descripcion: 'Correo verificado', contenido: cuentaConMensaje },
      errores: {
        400: 'El enlace no es válido o expiró',
        409: 'Falta completar el registro parcial'
      }
    },
    {
      metodo: 'post',
      ruta: '/verificar-correo',
      resumen: 'Verificar el correo con el token del cuerpo',
      acceso: accesos.publico,
      cuerpo: esquemaVerificarCorreo,
      exito: { descripcion: 'Correo verificado', contenido: cuentaConMensaje },
      errores: {
        400: 'El enlace no es válido o expiró',
        409: 'Falta completar el registro parcial'
      }
    },
    {
      metodo: 'post',
      ruta: '/reenviar-verificacion',
      resumen: 'Solicitar otro enlace de verificación o de activación',
      acceso: accesos.publico,
      cuerpo: esquemaReenviarVerificacion,
      exito: { descripcion: 'Misma respuesta exista o no la cuenta', contenido: mensaje },
      errores: { ...conLimite('Demasiadas solicitudes de reenvío') }
    },
    {
      metodo: 'post',
      ruta: '/completar-registro',
      resumen: 'Completar un registro parcial creado en la gestión manual',
      acceso: accesos.publico,
      cuerpo: esquemaCompletarRegistro,
      exito: { descripcion: 'Registro completado', contenido: cuentaConMensaje },
      errores: { 400: 'Datos inválidos, o el enlace no es válido o expiró' }
    },
    {
      metodo: 'post',
      ruta: '/solicitar-cambio-contrasena',
      resumen: 'Solicitar el enlace para recuperar la contraseña',
      acceso: accesos.publico,
      cuerpo: esquemaSolicitudCambioContrasena,
      exito: { descripcion: 'Misma respuesta exista o no la cuenta', contenido: mensaje },
      errores: { ...conLimite('Demasiadas solicitudes de cambio de contraseña') }
    },
    {
      metodo: 'post',
      ruta: '/cambiar-contrasena',
      resumen: 'Cambiar la contraseña con el token recibido por correo',
      acceso: accesos.publico,
      cuerpo: esquemaCambioContrasena,
      exito: {
        descripcion: 'Contraseña actualizada',
        contenido: objeto({ message: tipos.texto, activacion: tipos.logico })
      },
      errores: {
        400: 'Datos inválidos, o el enlace no es válido o expiró',
        ...conLimite('Demasiados intentos de cambio de contraseña')
      }
    },
    {
      metodo: 'post',
      ruta: '/refresh',
      resumen: 'Renovar el JWT con el token de refresco',
      acceso: accesos.publico,
      cuerpo: esquemaTokenRenovacion,
      exito: {
        descripcion: 'Tokens renovados',
        contenido: objeto({ token: tipos.texto, refreshToken: tipos.texto })
      },
      errores: {
        401: 'Token de renovación inválido o expirado',
        ...conLimite('Demasiadas solicitudes de renovación')
      }
    },
    {
      metodo: 'post',
      ruta: '/logout',
      resumen: 'Cerrar la sesión e invalidar el token de refresco',
      acceso: accesos.autenticado,
      cuerpo: Joi.object({ refreshToken: Joi.string() }),
      cuerpoOpcional: true,
      exito: { descripcion: 'Sesión cerrada', contenido: mensaje }
    }
  ]
};
