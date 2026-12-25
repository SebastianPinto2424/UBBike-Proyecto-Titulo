import { prisma, type ClientePrisma } from '../../configuracion/prisma';
import { EstadoSolicitudGuardia } from '../acceso/solicitudes/estado-solicitud-guardia';
import { estadosCerrados } from '../acceso/solicitudes/solicitud-guardia.reglas';
import { EstadoIncidencia } from '../incidencias/estado-incidencia';
import { estadosCerradosIncidencia } from '../incidencias/incidencia.reglas';
import {
  archivarRutEliminado,
  correoCuentaEliminada,
  dominioCuentaEliminada
} from './eliminacion-cuenta.reglas';
import {
  contenidoEliminado,
  descripcionBicicletaEliminada,
  nombreCuentaEliminada
} from './eliminacion-cuenta.textos';

const clavesPersonalesAuditoria = [
  'correo',
  'motivo',
  'motivoCierre',
  'comentarioGuardia',
  'respuesta'
];

export const ejecutarEnTransaccion = <T>(callback: (client: ClientePrisma) => Promise<T>) =>
  prisma.$transaction(callback);

export const buscarCuenta = (usuarioId: string, client: ClientePrisma = prisma) =>
  client.usuario.findUnique({ where: { id: usuarioId } });

export const buscarCuentaPorCorreo = (correo: string, client: ClientePrisma = prisma) =>
  client.usuario.findUnique({ where: { correo } });

export const bloquearCuenta = async (usuarioId: string, client: ClientePrisma) => {
  await client.$queryRaw`SELECT id::text FROM usuarios WHERE id = ${usuarioId}::uuid FOR NO KEY UPDATE`;
  return buscarCuenta(usuarioId, client);
};

export const buscarCuentasArchivadas = (correo: string, client: ClientePrisma) =>
  client.usuario.findMany({
    where: { correo: { startsWith: `${correo}.eliminado.` }, eliminadoEn: { not: null } }
  });

export const listarCuentasPorAnonimizar = (limite: Date, client: ClientePrisma = prisma) =>
  client.usuario.findMany({
    where: {
      correo: { endsWith: dominioCuentaEliminada },
      nombre: { not: nombreCuentaEliminada },
      eliminadoEn: { lte: limite }
    },
    orderBy: { eliminadoEn: 'asc' }
  });

export const bloquearBicicletas = (usuarioId: string, client: ClientePrisma) =>
  client.$queryRaw<Array<{ dentro: boolean }>>`
    SELECT dentro_bicicletero AS dentro
    FROM bicicletas
    WHERE usuario_id = ${usuarioId}::uuid AND eliminado_en IS NULL
    ORDER BY id
    FOR UPDATE`;

export const borrarCodigosQr = (usuarioIds: string[], client: ClientePrisma) =>
  client.codigoQrTemporal.deleteMany({ where: { usuarioId: { in: usuarioIds } } });

export const borrarDispositivos = (usuarioIds: string[], client: ClientePrisma) =>
  client.dispositivoToken.deleteMany({ where: { usuarioId: { in: usuarioIds } } });

export const borrarNotificacionesPropias = (usuarioIds: string[], client: ClientePrisma) =>
  client.notificacion.deleteMany({ where: { usuarioId: { in: usuarioIds } } });

export const listarSolicitudesAbiertas = (usuarioIds: string[], client: ClientePrisma) =>
  client.solicitudGuardia.findMany({
    where: {
      solicitadaPorUsuarioId: { in: usuarioIds },
      estado: { notIn: estadosCerrados }
    },
    select: {
      id: true,
      guardiaAsignadoId: true,
      bicicletero: { select: { id: true, nombre: true } }
    }
  });

export const cancelarSolicitudesAbiertas = (
  usuarioIds: string[],
  cerradaPorUsuarioId: string,
  client: ClientePrisma
) =>
  client.solicitudGuardia.updateMany({
    where: {
      solicitadaPorUsuarioId: { in: usuarioIds },
      estado: { notIn: estadosCerrados }
    },
    data: {
      estado: EstadoSolicitudGuardia.CANCELADA,
      resueltaEn: new Date(),
      cerradaPorUsuarioId
    }
  });

export const descartarIncidenciasAbiertas = (usuarioIds: string[], client: ClientePrisma) =>
  client.incidencia.updateMany({
    where: {
      reportadaPorUsuarioId: { in: usuarioIds },
      estado: { notIn: estadosCerradosIncidencia }
    },
    data: { estado: EstadoIncidencia.DESCARTADA, resueltaEn: new Date() }
  });

export const darDeBajaBicicletas = (usuarioIds: string[], client: ClientePrisma) =>
  client.bicicleta.updateMany({
    where: { usuarioId: { in: usuarioIds }, eliminadoEn: null },
    data: { activa: false, eliminadoEn: new Date() }
  });

export const borrarCorreosDeAuditoria = (correos: string[], client: ClientePrisma) =>
  client.$executeRaw`
    UPDATE auditoria_eventos
    SET datos = datos - 'correo'
    WHERE datos->>'correo' = ANY(${correos}::text[])`;

export const cerrarCuenta = (
  cuenta: { id: string; rut: string | null },
  contrasenaHash: string,
  client: ClientePrisma
) =>
  client.usuario.update({
    where: { id: cuenta.id },
    data: {
      correo: correoCuentaEliminada(cuenta.id),
      rut: cuenta.rut && archivarRutEliminado(cuenta.rut),
      contrasenaHash,
      correoVerificado: false,
      debeCambiarContrasena: false,
      cuentaActiva: false,
      eliminadoEn: new Date(),
      tokenVerificacionCorreo: null,
      tokenVerificacionCorreoExpiraEn: null,
      tokenCambioContrasena: null,
      tokenCambioContrasenaExpiraEn: null,
      versionSesion: { increment: 1 }
    }
  });

export const liberarRutArchivado = (rut: string, client: ClientePrisma) =>
  client.usuario.updateMany({
    where: { rut: archivarRutEliminado(rut) },
    data: { rut: null }
  });

export const listarFotosBicicletas = async (usuarioId: string, client: ClientePrisma = prisma) => {
  const bicicletas = await client.bicicleta.findMany({
    where: { usuarioId, fotoNombreArchivo: { not: null } },
    select: { fotoNombreArchivo: true }
  });
  return bicicletas.map((bicicleta) => bicicleta.fotoNombreArchivo!);
};

export const listarFotosIncidencias = async (usuarioId: string, client: ClientePrisma = prisma) => {
  const fotos = await client.incidenciaFoto.findMany({
    where: { incidencia: { reportadaPorUsuarioId: usuarioId } },
    select: { nombreArchivo: true }
  });
  return fotos.map((foto) => foto.nombreArchivo);
};

export const borrarNotificacionesRelacionadas = (
  usuarioId: string,
  nombres: string[],
  client: ClientePrisma
) =>
  client.$executeRaw`
    DELETE FROM notificaciones
    WHERE usuario_id = ${usuarioId}::uuid
      OR datos->>'usuarioId' = ${usuarioId}
      OR datos->>'solicitanteId' = ${usuarioId}
      OR datos->>'solicitudId' IN (
        SELECT id::text FROM solicitudes_guardia
        WHERE solicitada_por_usuario_id = ${usuarioId}::uuid
      )
      OR datos->>'incidenciaId' IN (
        SELECT id::text FROM incidencias
        WHERE reportada_por_usuario_id = ${usuarioId}::uuid
      )
      OR EXISTS (
        SELECT 1 FROM unnest(${nombres}::text[]) AS nombre
        WHERE strpos(mensaje, nombre) > 0
      )`;

export const anonimizarSolicitudes = (usuarioId: string, client: ClientePrisma) =>
  client.solicitudGuardia.updateMany({
    where: { solicitadaPorUsuarioId: usuarioId },
    data: { mensaje: null, motivoCierre: null }
  });

export const anonimizarIncidencias = async (usuarioId: string, client: ClientePrisma) => {
  await client.incidenciaFoto.deleteMany({
    where: { incidencia: { reportadaPorUsuarioId: usuarioId } }
  });
  return client.incidencia.updateMany({
    where: { reportadaPorUsuarioId: usuarioId },
    data: { descripcion: contenidoEliminado, respuesta: null }
  });
};

export const anonimizarMovimientos = (usuarioId: string, client: ClientePrisma) =>
  client.movimiento.updateMany({
    where: { usuarioId },
    data: { motivoDenegacion: null, comentarioGuardia: null }
  });

export const anonimizarBicicletas = (usuarioId: string, client: ClientePrisma) =>
  client.bicicleta.updateMany({
    where: { usuarioId },
    data: {
      descripcion: descripcionBicicletaEliminada,
      marca: null,
      modelo: null,
      color: null,
      aro: null,
      numeroSerie: null,
      fotoUrl: null,
      fotoNombreArchivo: null,
      fotoMimeType: null,
      fotoTamanoBytes: null,
      fotoActualizadaEn: null,
      dentroBicicletero: false,
      bicicleteroActualId: null
    }
  });

export const anonimizarAuditoria = (usuarioId: string, client: ClientePrisma) =>
  client.$executeRaw`
    UPDATE auditoria_eventos
    SET datos = datos - ${clavesPersonalesAuditoria}::text[],
        ip = CASE WHEN actor_usuario_id = ${usuarioId}::uuid THEN NULL ELSE ip END,
        user_agent = CASE WHEN actor_usuario_id = ${usuarioId}::uuid THEN NULL ELSE user_agent END
    WHERE actor_usuario_id = ${usuarioId}::uuid
      OR (entidad = 'usuarios' AND entidad_id = ${usuarioId})
      OR datos->>'usuarioId' = ${usuarioId}
      OR (entidad = 'solicitudes_guardia' AND entidad_id IN (
        SELECT id::text FROM solicitudes_guardia
        WHERE solicitada_por_usuario_id = ${usuarioId}::uuid
      ))
      OR (entidad = 'incidencias' AND entidad_id IN (
        SELECT id::text FROM incidencias
        WHERE reportada_por_usuario_id = ${usuarioId}::uuid
      ))`;

export const anonimizarCuenta = (usuarioId: string, client: ClientePrisma) =>
  client.usuario.update({
    where: { id: usuarioId },
    data: { nombre: nombreCuentaEliminada, rut: null, registroParcial: false }
  });
