import { ErrorHttp } from '../../comun/errores/error-http';
import { obtenerClienteRedis } from '../../configuracion/redis';
import { registrarAuditoria } from '../auditoria/auditoria.servicio';
import { crearTokenSeguro, hashearToken } from '../autenticacion/autenticacion.tokens';
import type { RevisionEnlaceCuenta } from '../autenticacion/enlace-cuenta.servicio';
import { enviarCorreo } from '../correos/correo.servicio';
import { crearCorreoEliminarCuenta } from '../correos/eliminacion.plantillas';
import { crearEnlaceCorreo } from '../enlaces/enlace.servicio';
import * as eliminacionRepositorio from './eliminacion-cuenta.repositorio';
import { eliminarCuenta } from './eliminacion-cuenta.servicio';

const minutosVigencia = 30;

const mensajeEnlaceUsado =
  'Este enlace ya se usó o venció. Vuelve a la página para eliminar tu cuenta y pide uno nuevo.';

const claveEnlace = (token: string) => `eliminacion:${hashearToken(token)}`;

const conectarAlmacen = async () => {
  const almacen = await obtenerClienteRedis().catch(() => null);
  if (!almacen) {
    throw new ErrorHttp(
      503,
      'No podemos atender la solicitud en este momento. Intenta nuevamente en unos minutos.'
    );
  }
  return almacen;
};

export const solicitarEnlaceEliminacion = async (correo: string): Promise<void> => {
  const almacen = await conectarAlmacen();
  const cuenta = await eliminacionRepositorio.buscarCuentaPorCorreo(correo);
  if (!cuenta) return;

  const token = crearTokenSeguro();
  await almacen.set(claveEnlace(token), cuenta.id, { EX: minutosVigencia * 60 });
  await enviarCorreo({
    para: cuenta.correo,
    ...crearCorreoEliminarCuenta(
      cuenta.registroParcial ? undefined : cuenta.nombre,
      crearEnlaceCorreo('eliminar-cuenta', token),
      minutosVigencia
    )
  });
  await registrarAuditoria({
    actorUsuarioId: cuenta.id,
    accion: 'ELIMINACION_CUENTA_SOLICITADA',
    entidad: 'usuarios',
    entidadId: cuenta.id
  });
};

export const revisarEnlaceEliminacion = async (token: string): Promise<RevisionEnlaceCuenta> => {
  const almacen = await conectarAlmacen();
  const usuarioId = await almacen.get(claveEnlace(token));
  const cuenta = usuarioId ? await eliminacionRepositorio.buscarCuenta(usuarioId) : null;

  return cuenta
    ? { valido: true, correo: cuenta.correo, activacion: false }
    : { valido: false, titulo: 'Enlace no válido', mensaje: mensajeEnlaceUsado };
};

export const eliminarCuentaConEnlace = async (token: string): Promise<void> => {
  const almacen = await conectarAlmacen();
  const usuarioId = await almacen.get(claveEnlace(token));
  if (!usuarioId) {
    throw new ErrorHttp(400, mensajeEnlaceUsado);
  }

  await eliminarCuenta(usuarioId, 'WEB');
  await almacen.del(claveEnlace(token)).catch(() => undefined);
};
