import { ErrorHttp } from '../../../comun/errores/error-http';
import { EstadoMovimiento } from '../../historial/estado-movimiento';
import { TipoMovimiento } from '../../historial/tipo-movimiento';
import { mapearMovimiento } from './acceso.mapeador';
import * as accesoRepositorio from './acceso.repositorio';
import {
  impedirAutovalidacion,
  validarBicicleteroDelRetiro,
  validarReglaMovimiento
} from './acceso.reglas';
import {
  notificarMovimiento,
  obtenerBicicleteroOperacion,
  registrarMovimiento
} from './registro-movimiento.servicio';

type DatosMovimientoPropio = {
  guardiaId: string;
  rol: string;
  bicicletaId: string;
};

export const registrarMovimientoPropio = async (datos: DatosMovimientoPropio) => {
  impedirAutovalidacion(datos.guardiaId, datos.guardiaId, datos.rol);

  const movimientoCompleto = await accesoRepositorio.ejecutarEnTransaccion(async (db) => {
    const usuario = await accesoRepositorio.buscarUsuarioPorCriterios(
      [{ id: datos.guardiaId }],
      db
    );

    if (!usuario) {
      throw new ErrorHttp(404, 'Usuario no encontrado');
    }

    const bicicleta = await accesoRepositorio.buscarBicicletaParaGestionManual(
      { id: datos.bicicletaId, usuarioId: datos.guardiaId, eliminadoEn: null },
      db
    );

    if (!bicicleta) {
      throw new ErrorHttp(404, 'La bicicleta indicada no está registrada a tu nombre');
    }

    const asignacion = await accesoRepositorio.buscarAsignacionActivaConBicicletero(
      datos.guardiaId,
      db
    );

    if (!asignacion) {
      throw new ErrorHttp(
        409,
        'Inicia tu turno seleccionando un bicicletero para registrar tu bicicleta'
      );
    }

    const tipo = bicicleta.dentroBicicletero ? TipoMovimiento.RETIRO : TipoMovimiento.INGRESO;

    if (
      tipo === TipoMovimiento.RETIRO &&
      bicicleta.bicicleteroActualId !== asignacion.bicicleteroId
    ) {
      throw new ErrorHttp(
        409,
        `Tu bicicleta está en ${bicicleta.bicicleteroActual?.nombre ?? 'otro bicicletero'}. El retiro debe registrarse en ese bicicletero.`
      );
    }

    const bicicletero = await obtenerBicicleteroOperacion(
      datos.guardiaId,
      datos.rol,
      asignacion.bicicleteroId,
      null,
      db
    );

    validarReglaMovimiento(bicicleta, tipo);
    validarBicicleteroDelRetiro(bicicleta, tipo, bicicletero.id);

    return registrarMovimiento({
      usuario,
      bicicleta,
      bicicletero,
      guardiaId: datos.guardiaId,
      rol: datos.rol,
      tipo,
      estado: EstadoMovimiento.CONFIRMADO,
      origen: 'MANUAL',
      db
    });
  });

  void notificarMovimiento(movimientoCompleto);
  return mapearMovimiento(movimientoCompleto);
};
