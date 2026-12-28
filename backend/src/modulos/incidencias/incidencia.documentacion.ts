import {
  accesos,
  listaDe,
  objeto,
  opcionesDe,
  referencia,
  tipos,
  type DocumentacionModulo
} from '../../comun/documentacion/documentacion-modulo';
import { esquemaParametroId } from '../../comun/utilidades/esquemas-comunes';
import { EstadoIncidencia } from './estado-incidencia';
import {
  esquemaActualizarEstadoIncidencia,
  esquemaConsultaIncidencias,
  esquemaCrearIncidencia
} from './incidencia.validacion';
import { TipoIncidencia } from './tipo-incidencia';

const unaIncidencia = objeto({ incidencia: referencia('Incidencia') });
const noEncontrada = { 404: 'Incidencia no encontrada' };

export const documentacionIncidencias: DocumentacionModulo = {
  etiqueta: 'Incidencias',
  descripcion: 'Reporte y gestión de incidencias',
  base: '/incidencias',
  esquemas: {
    Incidencia: objeto({
      id: tipos.id,
      tipo: opcionesDe(TipoIncidencia),
      descripcion: tipos.texto,
      estado: opcionesDe(EstadoIncidencia),
      respuesta: tipos.textoOpcional,
      creadaEn: tipos.fecha,
      actualizadaEn: tipos.fecha,
      resueltaEn: tipos.fechaOpcional,
      ultimoRecordatorioEn: tipos.fechaOpcional,
      recordatorios: tipos.entero,
      puedeRecordar: tipos.logico,
      segundosParaRecordar: { type: 'integer', nullable: true },
      reportadaPorUsuario: referencia('PersonaResumida'),
      gestionadaPorUsuario: referencia('PersonaResumida'),
      fotos: listaDe(
        objeto({
          id: tipos.id,
          url: tipos.texto,
          mimeType: tipos.texto,
          tamanoBytes: tipos.entero
        })
      ),
      bicicletero: referencia('BicicleteroUbicado'),
      bicicleta: { nullable: true, allOf: [referencia('BicicletaResumida')] }
    })
  },
  operaciones: [
    {
      metodo: 'get',
      ruta: '/',
      resumen: 'Listar las incidencias según el perfil',
      acceso: accesos.autenticado,
      consulta: esquemaConsultaIncidencias,
      exito: {
        descripcion: 'Página de incidencias',
        contenido: objeto({
          incidencias: listaDe(referencia('Incidencia')),
          nextCursor: referencia('Cursor')
        })
      }
    },
    {
      metodo: 'post',
      ruta: '/',
      resumen: 'Reportar una incidencia con hasta tres fotografías',
      acceso: accesos.autenticado,
      cuerpo: esquemaCrearIncidencia,
      exito: { codigo: 201, descripcion: 'Incidencia reportada', contenido: unaIncidencia },
      errores: {
        403: 'La bicicleta es de otra persona y no está en el bicicletero asignado',
        404: 'Bicicletero o bicicleta no encontrada'
      }
    },
    {
      metodo: 'post',
      ruta: '/:id/recordar',
      resumen: 'Recordar una incidencia abierta, cada cinco minutos',
      acceso: 'Persona que la reportó',
      parametros: esquemaParametroId,
      exito: { descripcion: 'Recordatorio enviado', contenido: unaIncidencia },
      errores: { ...noEncontrada, 409: 'Incidencia cerrada o recordatorio muy reciente' }
    },
    {
      metodo: 'patch',
      ruta: '/:id/estado',
      resumen: 'Gestionar el estado, con una respuesta para resolver o descartar',
      acceso: accesos.administracion,
      parametros: esquemaParametroId,
      cuerpo: esquemaActualizarEstadoIncidencia,
      exito: { descripcion: 'Incidencia actualizada', contenido: unaIncidencia },
      errores: {
        ...noEncontrada,
        403: 'Perfil sin permiso o incidencia reportada por la misma persona',
        409: 'La incidencia ya está cerrada'
      }
    }
  ]
};
