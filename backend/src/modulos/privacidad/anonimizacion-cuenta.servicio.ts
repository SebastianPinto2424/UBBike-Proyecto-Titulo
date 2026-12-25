import type { Usuario } from '../../generated/prisma/client';
import { registrarAuditoria } from '../auditoria/auditoria.servicio';
import { eliminarArchivoFotoBicicleta } from '../bicicletas/foto-bicicleta.servicio';
import { eliminarArchivosFotosIncidencia } from '../incidencias/foto-incidencia.servicio';
import { limiteConservacionIdentidad, nombresIdentificables } from './eliminacion-cuenta.reglas';
import * as eliminacionRepositorio from './eliminacion-cuenta.repositorio';

const borrarFotos = async (usuarioId: string) => {
  for (const archivo of await eliminacionRepositorio.listarFotosBicicletas(usuarioId)) {
    await eliminarArchivoFotoBicicleta(archivo);
  }
  await eliminarArchivosFotosIncidencia(
    await eliminacionRepositorio.listarFotosIncidencias(usuarioId)
  );
};

const anonimizarCuenta = async (cuenta: Usuario) => {
  await borrarFotos(cuenta.id);
  await eliminacionRepositorio.ejecutarEnTransaccion(async (db) => {
    await eliminacionRepositorio.borrarNotificacionesRelacionadas(
      cuenta.id,
      nombresIdentificables([cuenta]),
      db
    );
    await eliminacionRepositorio.anonimizarSolicitudes(cuenta.id, db);
    await eliminacionRepositorio.anonimizarIncidencias(cuenta.id, db);
    await eliminacionRepositorio.anonimizarMovimientos(cuenta.id, db);
    await eliminacionRepositorio.anonimizarBicicletas(cuenta.id, db);
    await eliminacionRepositorio.anonimizarAuditoria(cuenta.id, db);
    await eliminacionRepositorio.anonimizarCuenta(cuenta.id, db);
    await registrarAuditoria(
      { accion: 'CUENTA_ANONIMIZADA', entidad: 'usuarios', entidadId: cuenta.id },
      db
    );
  });
};

export const anonimizarCuentasVencidas = async (ahora = new Date()) => {
  const cuentas = await eliminacionRepositorio.listarCuentasPorAnonimizar(
    limiteConservacionIdentidad(ahora)
  );

  for (const cuenta of cuentas) {
    try {
      await anonimizarCuenta(cuenta);
    } catch (error) {
      console.error('[privacidad] No se pudo anonimizar una cuenta eliminada', error);
    }
  }
};
