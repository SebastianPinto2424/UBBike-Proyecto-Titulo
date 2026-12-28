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
import {
  esquemaConsultaNotificaciones,
  esquemaEliminarDispositivo,
  esquemaRegistrarDispositivo
} from './dispositivo.validacion';
import { TipoNotificacion } from './tipo-notificacion';

export const documentacionNotificaciones: DocumentacionModulo = {
  etiqueta: 'Notificaciones',
  descripcion: 'Bandeja de avisos y dispositivos para notificaciones push',
  base: '/notificaciones',
  esquemas: {
    Notificacion: objeto({
      id: tipos.id,
      usuarioId: tipos.id,
      titulo: tipos.texto,
      mensaje: tipos.texto,
      tipo: opcionesDe(TipoNotificacion),
      leida: tipos.logico,
      datos: { type: 'object', nullable: true },
      creadaEn: tipos.fecha
    }),
    Cursor: {
      type: 'string',
      format: 'uuid',
      nullable: true,
      description: 'Identificador para pedir la página siguiente, o null si no hay más'
    }
  },
  operaciones: [
    {
      metodo: 'get',
      ruta: '/',
      resumen: 'Listar la bandeja de notificaciones',
      acceso: accesos.autenticado,
      consulta: esquemaConsultaNotificaciones,
      exito: {
        descripcion: 'Página de notificaciones y total sin leer',
        contenido: objeto({
          notificaciones: listaDe(referencia('Notificacion')),
          nextCursor: referencia('Cursor'),
          noLeidas: tipos.entero
        })
      }
    },
    {
      metodo: 'patch',
      ruta: '/:id/leida',
      resumen: 'Marcar una notificación como leída',
      acceso: accesos.autenticado,
      parametros: esquemaParametroId,
      exito: {
        descripcion: 'Notificación leída',
        contenido: objeto({ notificacion: referencia('Notificacion') })
      },
      errores: { 404: 'Notificación no encontrada' }
    },
    {
      metodo: 'post',
      ruta: '/dispositivos',
      resumen: 'Registrar el token del dispositivo para notificaciones push',
      acceso: accesos.autenticado,
      cuerpo: esquemaRegistrarDispositivo,
      exito: { codigo: 201, descripcion: 'Dispositivo registrado', contenido: mensaje }
    },
    {
      metodo: 'delete',
      ruta: '/dispositivos',
      resumen: 'Eliminar el token del dispositivo',
      acceso: accesos.autenticado,
      cuerpo: esquemaEliminarDispositivo,
      exito: { descripcion: 'Dispositivo eliminado', contenido: mensaje }
    }
  ]
};
