import bcrypt from 'bcrypt';
import { ErrorHttp } from '../../comun/errores/error-http';
import type { ClientePrisma } from '../../configuracion/prisma';
import type { Usuario } from '../../generated/prisma/client';
import { EventosTiempoReal, emitirTiempoReal, salaRol } from '../../tiempo-real/tiempo-real';
import { liberarBicicleteroGuardia } from '../acceso/asignaciones/asignacion-guardia.servicio';
import { EstadoSolicitudGuardia } from '../acceso/solicitudes/estado-solicitud-guardia';
import { registrarAuditoria } from '../auditoria/auditoria.servicio';
import {
  crearTokenSeguro,
  revocarTodosLosTokensRenovacion
} from '../autenticacion/autenticacion.tokens';
import { enviarCorreo } from '../correos/correo.servicio';
import { crearCorreoCuentaEliminada } from '../correos/eliminacion.plantillas';
import {
  crearNotificacion,
  ejecutarEfectosDiferidos,
  type EfectosDiferidos
} from '../notificaciones/notificacion.servicio';
import { TipoNotificacion } from '../notificaciones/tipo-notificacion';
import { RolUsuario } from '../usuarios/rol-usuario';
import { cerrarSesionesUsuario, emitirCambioUsuarios } from '../usuarios/usuario.eventos';
import { archivarCorreoEliminado } from '../usuarios/usuario.reglas';
import { esUltimoAdministrador } from '../usuarios/usuario.servicio';
import {
  diasConservacionIdentidad,
  esCuentaEliminadaPorTitular
} from './eliminacion-cuenta.reglas';
import * as eliminacionRepositorio from './eliminacion-cuenta.repositorio';

export type CanalEliminacion = 'APP' | 'WEB';

const mensajeCuentaInexistente = 'Esta cuenta ya no existe';

const bloquearCuentaVigente = async (usuarioId: string, db: ClientePrisma) => {
  const cuenta = await eliminacionRepositorio.bloquearCuenta(usuarioId, db);
  if (!cuenta || esCuentaEliminadaPorTitular(cuenta.correo)) {
    throw new ErrorHttp(404, mensajeCuentaInexistente);
  }
  return cuenta;
};

const asegurarSinBicicletasDentro = async (usuarioId: string, db: ClientePrisma) => {
  const bicicletas = await eliminacionRepositorio.bloquearBicicletas(usuarioId, db);
  if (bicicletas.some((bicicleta) => bicicleta.dentro)) {
    throw new ErrorHttp(
      409,
      'Tienes una bicicleta dentro de un bicicletero. Registra su retiro antes de eliminar tu cuenta.'
    );
  }
};

const asegurarOtroAdministrador = async (cuenta: Usuario, db: ClientePrisma) => {
  const administraUBBike = cuenta.rol === RolUsuario.ADMINISTRADOR && cuenta.cuentaActiva;
  if (administraUBBike && (await esUltimoAdministrador(cuenta.id, db))) {
    throw new ErrorHttp(
      409,
      'Eres el único administrador activo. Crea otro administrador antes de eliminar tu cuenta.'
    );
  }
};

const buscarCuentasDelTitular = async (cuenta: Usuario, db: ClientePrisma) => {
  const archivadas = await eliminacionRepositorio.buscarCuentasArchivadas(cuenta.correo, db);
  return [
    cuenta,
    ...archivadas.filter(
      (archivada) => archivada.correo === archivarCorreoEliminado(cuenta.correo, archivada.id)
    )
  ];
};

const cerrarSolicitudes = async (
  usuarioIds: string[],
  titularId: string,
  db: ClientePrisma,
  efectos: EfectosDiferidos
) => {
  const abiertas = await eliminacionRepositorio.listarSolicitudesAbiertas(usuarioIds, db);
  await eliminacionRepositorio.cancelarSolicitudesAbiertas(usuarioIds, titularId, db);

  for (const { id, guardiaAsignadoId, bicicletero } of abiertas) {
    if (!guardiaAsignadoId || usuarioIds.includes(guardiaAsignadoId)) continue;
    await crearNotificacion(
      {
        usuarioId: guardiaAsignadoId,
        titulo: 'Solicitud cancelada',
        mensaje: `Se canceló una solicitud en ${bicicletero.nombre} porque la persona eliminó su cuenta. Ya no es necesario ir.`,
        tipo: TipoNotificacion.SOLICITUD_GUARDIA,
        datos: {
          solicitudId: id,
          bicicleteroId: bicicletero.id,
          estado: EstadoSolicitudGuardia.CANCELADA
        }
      },
      db,
      efectos
    );
  }

  return abiertas.length;
};

const cerrarCuentas = async (
  cuentas: Usuario[],
  contrasenaInutilizable: string,
  db: ClientePrisma
) => {
  const usuarioIds = cuentas.map((cuenta) => cuenta.id);
  const correos = cuentas.map((cuenta) => cuenta.correo);

  await eliminacionRepositorio.borrarNotificacionesPropias(usuarioIds, db);
  await eliminacionRepositorio.borrarDispositivos(usuarioIds, db);
  await eliminacionRepositorio.darDeBajaBicicletas(usuarioIds, db);
  await eliminacionRepositorio.borrarCorreosDeAuditoria(correos, db);

  for (const cuenta of cuentas) {
    if (cuenta.rut) await eliminacionRepositorio.liberarRutArchivado(cuenta.rut, db);
    await eliminacionRepositorio.cerrarCuenta(cuenta, contrasenaInutilizable, db);
  }
};

const intentar = async (tarea: string, accion: () => Promise<unknown>) => {
  try {
    await accion();
  } catch (error) {
    console.error(`[privacidad] No se pudo ${tarea}`, error);
  }
};

const avisarAlPersonal = (solicitudesCerradas: number, incidenciasCerradas: number) => {
  const personal = [
    salaRol(RolUsuario.GUARDIA),
    salaRol(RolUsuario.ADMIN_CENTRAL),
    salaRol(RolUsuario.ADMINISTRADOR)
  ];
  if (solicitudesCerradas) emitirTiempoReal(personal, EventosTiempoReal.SOLICITUD);
  if (incidenciasCerradas) emitirTiempoReal(personal, EventosTiempoReal.INCIDENCIA);
  emitirCambioUsuarios();
};

export const eliminarCuenta = async (usuarioId: string, canal: CanalEliminacion) => {
  const contrasenaInutilizable = await bcrypt.hash(crearTokenSeguro(), 12);
  const efectos: EfectosDiferidos = [];
  const resultado = await eliminacionRepositorio.ejecutarEnTransaccion(async (db) => {
    const cuenta = await bloquearCuentaVigente(usuarioId, db);
    const cuentas = await buscarCuentasDelTitular(cuenta, db);
    const usuarioIds = cuentas.map(({ id }) => id);

    await eliminacionRepositorio.borrarCodigosQr(usuarioIds, db);
    await asegurarSinBicicletasDentro(usuarioId, db);
    await asegurarOtroAdministrador(cuenta, db);

    const solicitudesCerradas = await cerrarSolicitudes(usuarioIds, usuarioId, db, efectos);
    const { count: incidenciasCerradas } =
      await eliminacionRepositorio.descartarIncidenciasAbiertas(usuarioIds, db);
    await cerrarCuentas(cuentas, contrasenaInutilizable, db);

    await enviarCorreo(
      {
        para: cuenta.correo,
        ...crearCorreoCuentaEliminada(
          cuenta.registroParcial ? undefined : cuenta.nombre,
          diasConservacionIdentidad
        )
      },
      db
    );
    await registrarAuditoria(
      {
        actorUsuarioId: usuarioId,
        accion: 'CUENTA_ELIMINADA_POR_TITULAR',
        entidad: 'usuarios',
        entidadId: usuarioId,
        datos: { canal, solicitudesCerradas, incidenciasCerradas }
      },
      db
    );

    return { rol: cuenta.rol, solicitudesCerradas, incidenciasCerradas };
  });

  cerrarSesionesUsuario(usuarioId, 'CUENTA_ELIMINADA_POR_TITULAR');
  ejecutarEfectosDiferidos(efectos);
  avisarAlPersonal(resultado.solicitudesCerradas, resultado.incidenciasCerradas);

  await intentar('revocar las sesiones de una cuenta eliminada', () =>
    revocarTodosLosTokensRenovacion(usuarioId)
  );
  if (resultado.rol === RolUsuario.GUARDIA) {
    await intentar('liberar el bicicletero de una cuenta eliminada', () =>
      liberarBicicleteroGuardia(usuarioId)
    );
  }

  return { message: 'Tu cuenta se eliminó' };
};

export const eliminarCuentaConContrasena = async (usuarioId: string, contrasena: string) => {
  const cuenta = await eliminacionRepositorio.buscarCuenta(usuarioId);
  if (!cuenta) {
    throw new ErrorHttp(404, mensajeCuentaInexistente);
  }
  if (!(await bcrypt.compare(contrasena, cuenta.contrasenaHash))) {
    throw new ErrorHttp(400, 'La contraseña no es correcta', 'CONTRASENA_INCORRECTA');
  }
  return eliminarCuenta(usuarioId, 'APP');
};
