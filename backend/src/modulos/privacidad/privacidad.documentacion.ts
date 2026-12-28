import {
  accesos,
  conLimite,
  formatos,
  mensaje,
  tipos,
  type DocumentacionModulo
} from '../../comun/documentacion/documentacion-modulo';
import { esquemaEliminarCuenta, esquemaSolicitudEliminacion } from './privacidad.validacion';

const pagina = (descripcion: string, codigo = 200) => ({
  codigo,
  descripcion,
  contenido: tipos.texto,
  formato: formatos.pagina
});

export const documentacionPrivacidad: DocumentacionModulo = {
  etiqueta: 'Privacidad',
  descripcion: 'Política de privacidad, términos de uso y eliminación de la cuenta',
  base: '/privacidad',
  operaciones: [
    {
      metodo: 'get',
      ruta: '/',
      resumen: 'Mostrar la política de privacidad',
      acceso: accesos.publico,
      exito: pagina('Política de privacidad')
    },
    {
      metodo: 'get',
      ruta: '/terminos',
      resumen: 'Mostrar los términos de uso',
      acceso: accesos.publico,
      exito: pagina('Términos de uso')
    },
    {
      metodo: 'get',
      ruta: '/eliminar-cuenta',
      resumen: 'Mostrar la página para solicitar la eliminación de la cuenta sin la aplicación',
      acceso: accesos.publico,
      exito: pagina('Formulario de solicitud')
    },
    {
      metodo: 'post',
      ruta: '/eliminar-cuenta',
      resumen: 'Enviar al correo el enlace de un solo uso para eliminar la cuenta',
      acceso: accesos.publico,
      cuerpo: esquemaSolicitudEliminacion,
      formatoCuerpo: formatos.formulario,
      exito: pagina('Redirección a la página de resultado, exista o no la cuenta', 303),
      errores: {
        400: 'Formulario con el correo por corregir',
        ...conLimite('Demasiadas solicitudes')
      }
    },
    {
      metodo: 'delete',
      ruta: '/cuenta',
      resumen: 'Eliminar la cuenta propia',
      acceso: accesos.autenticado,
      cuerpo: esquemaEliminarCuenta,
      exito: {
        descripcion: 'Cuenta y sesiones cerradas. Los datos personales se borran a los 90 días',
        contenido: mensaje
      },
      errores: {
        400: 'Contraseña ausente o incorrecta',
        404: 'La cuenta no existe',
        409: 'Bicicleta dentro de un bicicletero o único administrador activo',
        ...conLimite('Demasiados intentos fallidos')
      }
    }
  ]
};
