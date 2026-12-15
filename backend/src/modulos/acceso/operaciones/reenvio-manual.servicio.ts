import { ErrorHttp } from '../../../comun/errores/error-http';
import { reenviarRegistroParcial } from '../../autenticacion/registro.servicio';
import { RolUsuario } from '../../usuarios/rol-usuario';
import {
  buscarAsignacionActivaConBicicletero,
  buscarBicicletaParaGestionManual
} from './acceso.repositorio';

export const reenviarEnlaceManual = async (usuarioId: string, actorId: string, rol: string) => {
  if (rol === RolUsuario.GUARDIA) {
    const turno = await buscarAsignacionActivaConBicicletero(actorId);
    if (!turno?.bicicletero.activo) {
      throw new ErrorHttp(403, 'Selecciona un bicicletero activo para reenviar el enlace');
    }
    const bicicleta = await buscarBicicletaParaGestionManual({
      usuarioId,
      eliminadoEn: null,
      dentroBicicletero: true,
      bicicleteroActualId: turno.bicicleteroId
    });
    if (!bicicleta) {
      throw new ErrorHttp(403, 'El usuario no tiene una bicicleta dentro de tu bicicletero');
    }
  } else if (rol !== RolUsuario.ADMINISTRADOR) {
    throw new ErrorHttp(403, 'No tienes permiso para reenviar el enlace');
  }

  return reenviarRegistroParcial(usuarioId, actorId);
};
