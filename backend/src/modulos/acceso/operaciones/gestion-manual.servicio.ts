import { bloquearClave } from '../../../comun/utilidades/bloqueos';
import bcrypt from 'bcrypt';
import { ErrorHttp } from '../../../comun/errores/error-http';
import type { ClientePrisma } from '../../../configuracion/prisma';
import { Prisma } from '../../../generated/prisma/client';
import {
  enviarCorreoCompletarRegistro,
  renovarEnlaceParcial
} from '../../autenticacion/registro.servicio';
import { EstadoMovimiento } from '../../historial/estado-movimiento';
import { TipoMovimiento } from '../../historial/tipo-movimiento';
import {
  crearTokenSeguro,
  hashearToken,
  horasExpiracionVerificacionCorreo,
  resolverRolRegistrable
} from '../../autenticacion/autenticacion.tokens';
import { guardarFotoBicicleta } from '../../bicicletas/foto-bicicleta.servicio';
import { mapearMovimiento } from './acceso.mapeador';
import * as accesoRepositorio from './acceso.repositorio';
import {
  impedirAutovalidacion,
  validarBicicleteroDelRetiro,
  validarReglaMovimiento
} from './acceso.reglas';
import {
  obtenerBicicleteroOperacion,
  registrarMovimiento,
  notificarMovimiento
} from './registro-movimiento.servicio';

type DatosGestionManual = {
  guardiaId: string;
  rol: string;
  nombre?: string;
  correo?: string;
  rut?: string;
  bicicletaId?: string;
  bicicletaDescripcion?: string;
  bicicletaMarca?: string | null;
  bicicletaModelo?: string | null;
  bicicletaColor?: string | null;
  bicicletaAro?: string | null;
  bicicletaNumeroSerie?: string | null;
  bicicletaFotoUrl?: string | null;
  crearBicicletaNueva?: boolean;
  bicicleteroId?: string;
  tipo: TipoMovimiento;
  denegar?: boolean;
  motivo?: string | null;
  comentario?: string | null;
};

type DatosBuscarGestionManual = {
  guardiaId: string;
  rol: string;
  correo?: string;
  rut?: string;
};

type IdentidadManual = Awaited<
  ReturnType<typeof accesoRepositorio.buscarIdentidadesManuales>
>[number];

const limpiarRut = (rut: string) => rut.replace(/\./g, '').replace('-', '').toUpperCase();

const formatearRutConPuntos = (rutLimpio: string) => {
  if (!/^\d{7,8}[0-9K]$/.test(rutLimpio)) {
    return null;
  }

  const cuerpo = rutLimpio.slice(0, -1);
  const dv = rutLimpio.slice(-1);
  const cuerpoFormateado = cuerpo.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${cuerpoFormateado}-${dv}`;
};

const obtenerVariantesRut = (rut?: string) => {
  const original = rut?.trim();
  if (!original) {
    return [];
  }

  const limpio = limpiarRut(original);
  const sinPuntos = limpio.length > 1 ? `${limpio.slice(0, -1)}-${limpio.slice(-1)}` : limpio;
  const conPuntos = formatearRutConPuntos(limpio);

  return [
    ...new Set([original, original.toUpperCase(), limpio, sinPuntos, conPuntos].filter(Boolean))
  ];
};

const asegurarMismaCuenta = (cuentas: IdentidadManual[], correo?: string, rut?: string) => {
  const [cuenta, otra] = cuentas;

  if (otra) {
    throw new ErrorHttp(
      409,
      'El correo y el RUT pertenecen a cuentas distintas. Revisa los datos.'
    );
  }
  if (correo && correo !== cuenta.correo) {
    throw new ErrorHttp(
      409,
      'El RUT ya está registrado, pero el correo no coincide. Revisa los datos.'
    );
  }
  if (rut && (!cuenta.rut || limpiarRut(rut) !== limpiarRut(cuenta.rut))) {
    throw new ErrorHttp(
      409,
      'El correo ya está registrado, pero el RUT no coincide. Revisa los datos.'
    );
  }
};

const buscarIdentidadManual = async (datos: DatosBuscarGestionManual, db?: ClientePrisma) => {
  const criterios: Prisma.UsuarioWhereInput[] = [];
  const correo = datos.correo?.trim().toLowerCase();
  const rut = datos.rut?.trim();

  if (correo) {
    criterios.push({ correo });
  }

  for (const varianteRut of obtenerVariantesRut(rut)) {
    criterios.push({ rut: varianteRut });
  }

  if (!criterios.length) {
    throw new ErrorHttp(400, 'Debes indicar correo o RUT para buscar coincidencias');
  }

  const coincidencias = await accesoRepositorio.buscarIdentidadesManuales(criterios, db);
  const usuario = coincidencias[0];
  if (!usuario) return null;
  asegurarMismaCuenta(coincidencias, correo, rut);
  if (!usuario.cuentaActiva || usuario.eliminadoEn) {
    throw new ErrorHttp(409, 'La cuenta no está habilitada. Solicita apoyo a administración.');
  }

  impedirAutovalidacion(usuario.id, datos.guardiaId, datos.rol);
  if (db) await accesoRepositorio.bloquearUsuarioManual(usuario.id, db);
  return usuario;
};

const mapearBicicletaManual = (
  bicicleta: Prisma.BicicletaGetPayload<{ include: { bicicleteroActual: true } }>
) => ({
  id: bicicleta.id,
  descripcion: bicicleta.descripcion,
  marca: bicicleta.marca,
  modelo: bicicleta.modelo,
  color: bicicleta.color,
  aro: bicicleta.aro,
  numeroSerie: bicicleta.numeroSerie,
  fotoUrl: bicicleta.fotoUrl,
  activa: bicicleta.activa,
  dentroBicicletero: bicicleta.dentroBicicletero,
  bicicleteroActual: bicicleta.bicicleteroActual
    ? {
        id: bicicleta.bicicleteroActual.id,
        nombre: bicicleta.bicicleteroActual.nombre,
        ubicacion: bicicleta.bicicleteroActual.ubicacion
      }
    : null
});

const crearBicicletaManual = async (
  db: ClientePrisma,
  usuarioId: string,
  datos: DatosGestionManual
) => {
  await bloquearClave(db, `bicicletas:${usuarioId}`);
  const descripcion = datos.bicicletaDescripcion?.trim();
  const marca = datos.bicicletaMarca?.trim();
  const modelo = datos.bicicletaModelo?.trim();
  const color = datos.bicicletaColor?.trim();
  const aro = datos.bicicletaAro?.trim();
  const numeroSerie = datos.bicicletaNumeroSerie?.trim();
  const fotoUrl = datos.bicicletaFotoUrl?.trim();

  if (!descripcion || !marca || !modelo || !color || !aro || !numeroSerie || !fotoUrl) {
    throw new ErrorHttp(
      400,
      'Debes indicar todos los datos y la foto de la bicicleta para el ingreso manual'
    );
  }

  await accesoRepositorio.desactivarBicicletasDeUsuario(usuarioId, db);

  const bicicleta = await accesoRepositorio.crearBicicleta(
    {
      usuarioId,
      descripcion,
      marca,
      modelo,
      color,
      aro,
      numeroSerie,
      activa: true,
      dentroBicicletero: false,
      bicicleteroActualId: null
    },
    db
  );

  const fotoGuardada = await guardarFotoBicicleta(bicicleta.id, fotoUrl);
  await accesoRepositorio.actualizarBicicleta(bicicleta.id, fotoGuardada, db);

  return {
    ...bicicleta,
    ...fotoGuardada
  };
};

export const buscarCoincidenciaGestionManual = async (datos: DatosBuscarGestionManual) => {
  const identidad = await buscarIdentidadManual(datos);
  if (!identidad) return null;
  const usuario = await accesoRepositorio.buscarUsuarioGestionManual(identidad);
  if (!usuario) throw new ErrorHttp(409, 'Los datos de la cuenta cambiaron. Vuelve a consultar.');

  return {
    usuario: {
      id: usuario.id,
      nombre: usuario.nombre,
      correo: usuario.correo,
      rut: usuario.rut,
      rol: usuario.rol,
      correoVerificado: usuario.correoVerificado,
      registroParcial: usuario.registroParcial,
      cuentaActiva: usuario.cuentaActiva
    },
    bicicletas: usuario.bicicletas.map(mapearBicicletaManual)
  };
};

export const registrarGestionManual = async (datos: DatosGestionManual) => {
  const estado = datos.denegar ? EstadoMovimiento.DENEGADO : EstadoMovimiento.CONFIRMADO;
  const movimientoCompleto = await accesoRepositorio.ejecutarEnTransaccion(async (db) => {
    const identidad = await buscarIdentidadManual(datos, db);
    let usuario = identidad
      ? await accesoRepositorio.buscarUsuarioPorCriterios([identidad], db)
      : null;
    if (identidad && !usuario) {
      throw new ErrorHttp(409, 'Los datos de la cuenta cambiaron. Vuelve a consultar.');
    }

    let tokenCompletarRegistro: string | null = null;
    if (!usuario) {
      if (!datos.correo?.trim() || !datos.rut?.trim()) {
        throw new ErrorHttp(
          400,
          'Para registrar un usuario nuevo debes indicar correo institucional y RUT'
        );
      }

      if (datos.tipo !== TipoMovimiento.INGRESO) {
        throw new ErrorHttp(404, 'Usuario no encontrado para registrar retiro manual');
      }

      const correoNormalizado = datos.correo.trim().toLowerCase();
      const rolAsignado = resolverRolRegistrable(correoNormalizado);
      tokenCompletarRegistro = estado === EstadoMovimiento.CONFIRMADO ? crearTokenSeguro() : null;

      usuario = await accesoRepositorio.crearUsuario(
        {
          nombre: datos.nombre?.trim() || 'Registro pendiente',
          correo: correoNormalizado,
          rut: datos.rut,
          rol: rolAsignado,
          contrasenaHash: await bcrypt.hash(crearTokenSeguro(), 12),
          cuentaActiva: true,
          correoVerificado: false,
          registroParcial: true,
          tokenVerificacionCorreo: tokenCompletarRegistro
            ? hashearToken(tokenCompletarRegistro)
            : null,
          tokenVerificacionCorreoExpiraEn: tokenCompletarRegistro
            ? new Date(Date.now() + 1000 * 60 * 60 * horasExpiracionVerificacionCorreo)
            : null
        },
        db
      );
    } else if (usuario.registroParcial && datos.tipo === TipoMovimiento.RETIRO) {
      throw new ErrorHttp(
        409,
        'El usuario debe completar su registro (revisa el correo de activación) antes de retirar la bicicleta.'
      );
    }

    if (datos.crearBicicletaNueva && datos.bicicletaId) {
      throw new ErrorHttp(400, 'No puedes seleccionar y crear una bicicleta al mismo tiempo');
    }

    const criteriosBicicleta = datos.bicicletaId
      ? {
          id: datos.bicicletaId,
          usuarioId: usuario.id,
          eliminadoEn: null
        }
      : {
          usuarioId: usuario.id,
          activa: true,
          eliminadoEn: null
        };

    let bicicleta = datos.crearBicicletaNueva
      ? null
      : await accesoRepositorio.buscarBicicletaParaGestionManual(criteriosBicicleta, db);

    if (!bicicleta) {
      if (datos.tipo !== TipoMovimiento.INGRESO) {
        throw new ErrorHttp(404, 'Bicicleta activa no encontrada para el usuario');
      }

      bicicleta = await crearBicicletaManual(db, usuario.id, datos);
    }

    const bicicletero = await obtenerBicicleteroOperacion(
      datos.guardiaId,
      datos.rol,
      datos.bicicleteroId,
      bicicleta.bicicleteroActual,
      db
    );

    if (estado === EstadoMovimiento.CONFIRMADO) {
      validarReglaMovimiento(bicicleta, datos.tipo);
      validarBicicleteroDelRetiro(bicicleta, datos.tipo, bicicletero.id);
    }

    if (tokenCompletarRegistro) {
      await enviarCorreoCompletarRegistro(usuario.correo, tokenCompletarRegistro, db);
    } else if (usuario.registroParcial && estado === EstadoMovimiento.CONFIRMADO) {
      await renovarEnlaceParcial(usuario, db, datos.guardiaId);
    }

    return registrarMovimiento({
      usuario,
      bicicleta,
      bicicletero,
      guardiaId: datos.guardiaId,
      rol: datos.rol,
      tipo: datos.tipo,
      estado,
      origen: 'MANUAL',
      motivo: datos.motivo,
      comentario: datos.comentario,
      db
    });
  });

  void notificarMovimiento(movimientoCompleto);
  return mapearMovimiento(movimientoCompleto);
};
