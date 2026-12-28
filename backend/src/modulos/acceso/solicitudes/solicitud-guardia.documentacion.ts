import {
  accesos,
  listaDe,
  objeto,
  opcionesDe,
  referencia,
  tipos,
  type DocumentacionModulo
} from '../../../comun/documentacion/documentacion-modulo';
import { esquemaParametroId } from '../../../comun/utilidades/esquemas-comunes';
import { EstadoSolicitudGuardia } from './estado-solicitud-guardia';
import {
  esquemaActualizarEstadoSolicitudGuardia,
  esquemaCancelarSolicitudGuardia,
  esquemaConsultaSolicitudesGuardia,
  esquemaCrearSolicitudGuardia,
  esquemaNotificarGuardiaSolicitud
} from './solicitud-guardia.validacion';

const unaSolicitud = objeto({ solicitud: referencia('SolicitudGuardia') });
const noEncontrada = { 404: 'Solicitud no encontrada' };

export const documentacionSolicitudes: DocumentacionModulo = {
  etiqueta: 'Solicitudes de asistencia',
  descripcion: 'Solicitudes de atención al guardia',
  base: '/solicitudes-guardia',
  esquemas: {
    SolicitudGuardia: objeto({
      id: tipos.id,
      estado: opcionesDe(EstadoSolicitudGuardia),
      mensaje: tipos.textoOpcional,
      creadaEn: tipos.fecha,
      notificadaGuardiaEn: tipos.fechaOpcional,
      ultimaNotificacionUsuarioEn: tipos.fechaOpcional,
      notificacionesGuardia: tipos.entero,
      respondidaPorGuardiaEn: tipos.fechaOpcional,
      enCaminoEn: tipos.fechaOpcional,
      resueltaEn: tipos.fechaOpcional,
      motivoCierre: tipos.textoOpcional,
      cerradaPor: tipos.textoOpcional,
      puedeNotificarGuardia: tipos.logico,
      segundosParaNotificarGuardia: tipos.entero,
      bicicletero: referencia('BicicleteroUbicado'),
      solicitante: referencia('PersonaResumida'),
      guardiaAsignado: referencia('PersonaResumida'),
      guardiasAsignados: listaDe(referencia('PersonaResumida'))
    })
  },
  operaciones: [
    {
      metodo: 'get',
      ruta: '/',
      resumen: 'Listar las solicitudes según el perfil',
      acceso: accesos.autenticado,
      consulta: esquemaConsultaSolicitudesGuardia,
      exito: {
        descripcion: 'Solicitudes visibles para el perfil',
        contenido: objeto({ solicitudes: listaDe(referencia('SolicitudGuardia')) })
      }
    },
    {
      metodo: 'post',
      ruta: '/',
      resumen: 'Crear una solicitud de asistencia al guardia',
      acceso: accesos.autenticado,
      cuerpo: esquemaCrearSolicitudGuardia,
      exito: { codigo: 201, descripcion: 'Solicitud creada', contenido: unaSolicitud },
      errores: {
        403: 'El guardia no puede pedir atención en el bicicletero que gestiona',
        404: 'Bicicletero no encontrado',
        409: 'El bicicletero está inactivo'
      }
    },
    {
      metodo: 'post',
      ruta: '/:id/notificar-guardia',
      resumen: 'Reiterar una solicitud abierta y volver a avisar al guardia',
      acceso: 'Solicitante, administrador central y administrador',
      parametros: esquemaParametroId,
      cuerpo: esquemaNotificarGuardiaSolicitud,
      cuerpoOpcional: true,
      exito: { descripcion: 'Aviso enviado', contenido: unaSolicitud },
      errores: {
        ...noEncontrada,
        409: 'Solicitud cerrada o ya respondida, sin guardia asignado o aviso muy reciente'
      }
    },
    {
      metodo: 'patch',
      ruta: '/:id/estado',
      resumen: 'Actualizar el estado de la solicitud',
      acceso: 'Guardia, administrador central y administrador',
      parametros: esquemaParametroId,
      cuerpo: esquemaActualizarEstadoSolicitudGuardia,
      exito: { descripcion: 'Solicitud actualizada', contenido: unaSolicitud },
      errores: { ...noEncontrada, 409: 'La solicitud ya está cerrada' }
    },
    {
      metodo: 'post',
      ruta: '/:id/cancelar',
      resumen: 'Cancelar una solicitud propia indicando el motivo',
      acceso: 'Solicitante',
      parametros: esquemaParametroId,
      cuerpo: esquemaCancelarSolicitudGuardia,
      exito: { descripcion: 'Solicitud cancelada', contenido: unaSolicitud },
      errores: { ...noEncontrada, 409: 'La solicitud ya está cerrada' }
    }
  ]
};
