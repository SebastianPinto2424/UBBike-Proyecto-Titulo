import {
  accesos,
  listaDe,
  mensaje,
  objeto,
  opcionesDe,
  referencia,
  tipos,
  type DocumentacionModulo
} from '../../comun/documentacion/documentacion-modulo';
import { esquemaParametroId } from '../../comun/utilidades/esquemas-comunes';
import { RolUsuario } from './rol-usuario';
import {
  esquemaActualizarPermisosUsuario,
  esquemaConsultaUsuarios,
  esquemaCrearUsuario
} from './usuario.validacion';

export const documentacionUsuarios: DocumentacionModulo = {
  etiqueta: 'Usuarios',
  descripcion: 'Administración de las cuentas',
  base: '/usuarios',
  esquemas: {
    Usuario: objeto({
      id: tipos.id,
      nombre: tipos.texto,
      correo: tipos.correo,
      rut: tipos.textoOpcional,
      rol: opcionesDe(RolUsuario),
      correoVerificado: tipos.logico,
      registroParcial: tipos.logico,
      debeCambiarContrasena: tipos.logico,
      cuentaActiva: tipos.logico,
      eliminadoEn: tipos.fechaOpcional,
      creadoEn: tipos.fecha,
      actualizadoEn: tipos.fecha
    }),
    PersonaResumida: {
      type: 'object',
      nullable: true,
      properties: {
        id: tipos.id,
        nombre: tipos.texto,
        correo: tipos.textoOpcional,
        rut: tipos.textoOpcional,
        rol: opcionesDe(RolUsuario)
      }
    }
  },
  operaciones: [
    {
      metodo: 'get',
      ruta: '/',
      resumen: 'Listar las cuentas del sistema con filtros',
      acceso: accesos.administrador,
      consulta: esquemaConsultaUsuarios,
      exito: {
        descripcion: 'Cuentas que cumplen los filtros',
        contenido: objeto({ usuarios: listaDe(referencia('Usuario')) })
      }
    },
    {
      metodo: 'post',
      ruta: '/',
      resumen: 'Crear una cuenta y enviar el enlace para definir la contraseña',
      acceso: accesos.administrador,
      cuerpo: esquemaCrearUsuario,
      exito: {
        codigo: 201,
        descripcion: 'Cuenta creada',
        contenido: objeto({ usuario: referencia('Usuario') })
      },
      errores: { 409: 'El correo o el RUT ya está registrado' }
    },
    {
      metodo: 'patch',
      ruta: '/:id/permisos',
      resumen: 'Editar los datos, el rol y el estado de una cuenta',
      acceso: accesos.administrador,
      parametros: esquemaParametroId,
      cuerpo: esquemaActualizarPermisosUsuario,
      exito: {
        descripcion: 'Cuenta actualizada',
        contenido: objeto({ usuario: referencia('Usuario') })
      },
      errores: {
        404: 'Usuario no encontrado',
        409: 'Cuenta eliminada, o correo o RUT ya registrado'
      }
    },
    {
      metodo: 'post',
      ruta: '/:id/reenviar-acceso',
      resumen: 'Reenviar el enlace para crear la contraseña o activar un registro parcial',
      acceso: accesos.administrador,
      parametros: esquemaParametroId,
      exito: { descripcion: 'Correo reenviado', contenido: mensaje },
      errores: {
        404: 'Usuario no encontrado',
        409: 'La cuenta está eliminada, desactivada o ya tiene su contraseña'
      }
    },
    {
      metodo: 'post',
      ruta: '/:id/reenviar-verificacion',
      resumen: 'Reenviar la verificación del correo o la activación de un registro parcial',
      acceso: accesos.administrador,
      parametros: esquemaParametroId,
      exito: { descripcion: 'Correo reenviado', contenido: mensaje },
      errores: {
        404: 'Usuario no encontrado',
        409: 'La cuenta está eliminada, desactivada o ya verificó su correo'
      }
    },
    {
      metodo: 'delete',
      ruta: '/:id',
      resumen: 'Eliminar una cuenta y conservar su historial',
      acceso: accesos.administrador,
      parametros: esquemaParametroId,
      exito: { descripcion: 'Cuenta eliminada y sesiones cerradas', contenido: mensaje },
      errores: {
        400: 'Es la propia cuenta o el último administrador activo',
        404: 'Usuario no encontrado',
        409: 'La cuenta ya fue eliminada o tiene una bicicleta dentro de un bicicletero'
      }
    }
  ]
};
