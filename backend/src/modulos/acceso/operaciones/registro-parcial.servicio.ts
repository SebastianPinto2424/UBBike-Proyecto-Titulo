import bcrypt from 'bcrypt';
import { ErrorHttp } from '../../../comun/errores/error-http';
import type { ClientePrisma } from '../../../configuracion/prisma';
import { registrarAuditoria } from '../../auditoria/auditoria.servicio';
import {
  crearTokenSeguro,
  hashearToken,
  horasExpiracionVerificacionCorreo,
  resolverRolRegistrable
} from '../../autenticacion/autenticacion.tokens';
import { esquemaIdentidad } from '../../autenticacion/autenticacion.validacion';
import { liberarIdentificadores } from '../../autenticacion/registro.servicio';
import * as accesoRepositorio from './acceso.repositorio';

type DatosPersona = { nombre?: string; correo?: string; rut?: string };

type DatosRegistroParcial = {
  persona: DatosPersona;
  cuentasEliminadas: Array<{ id: string; correo: string }>;
  guardiaId: string;
  conEnlace: boolean;
};

const validarPersona = ({ nombre, correo, rut }: DatosPersona): Required<DatosPersona> => {
  if (!nombre?.trim() || !correo?.trim() || !rut?.trim()) {
    throw new ErrorHttp(
      400,
      'Para registrar a una persona nueva debes indicar su nombre completo, correo institucional y RUT'
    );
  }

  const { error, value } = esquemaIdentidad.validate({ nombre, correo, rut });
  if (error) {
    throw new ErrorHttp(400, error.details[0].message);
  }

  return value;
};

export const crearRegistroParcial = async (
  { persona, cuentasEliminadas, guardiaId, conEnlace }: DatosRegistroParcial,
  db: ClientePrisma
) => {
  const { nombre, correo, rut } = validarPersona(persona);
  const token = conEnlace ? crearTokenSeguro() : null;

  await liberarIdentificadores(cuentasEliminadas, db);

  const usuario = await accesoRepositorio.crearUsuario(
    {
      nombre,
      correo,
      rut,
      rol: resolverRolRegistrable(correo),
      contrasenaHash: await bcrypt.hash(crearTokenSeguro(), 12),
      cuentaActiva: true,
      correoVerificado: false,
      registroParcial: true,
      tokenVerificacionCorreo: token ? hashearToken(token) : null,
      tokenVerificacionCorreoExpiraEn: token
        ? new Date(Date.now() + 1000 * 60 * 60 * horasExpiracionVerificacionCorreo)
        : null
    },
    db
  );

  await registrarAuditoria(
    {
      actorUsuarioId: guardiaId,
      accion: 'REGISTRO_PARCIAL_CREADO',
      entidad: 'usuarios',
      entidadId: usuario.id,
      datos: {
        rol: usuario.rol,
        identificadoresLiberados: cuentasEliminadas.map((cuenta) => cuenta.id)
      }
    },
    db
  );

  return { usuario, token };
};
