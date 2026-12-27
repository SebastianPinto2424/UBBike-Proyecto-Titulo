import bcrypt from 'bcrypt';
import type { ClientePrisma } from '../../configuracion/prisma';
import type { Usuario } from '../../generated/prisma/client';
import { ErrorHttp } from '../../comun/errores/error-http';
import { crearEnlaceCorreo } from '../enlaces/enlace.servicio';
import { registrarAuditoria } from '../auditoria/auditoria.servicio';
import {
  crearCorreoCompletarRegistro,
  crearCorreoCuentaVerificada,
  crearCorreoVerificacion
} from '../correos/cuenta.plantillas';
import { enviarCorreo } from '../correos/correo.servicio';
import { etiquetaRol } from '../correos/correo.formato';
import {
  crearNotificacion,
  ejecutarEfectosDiferidos,
  type EfectosDiferidos,
  notificarUsuariosPorRol
} from '../notificaciones/notificacion.servicio';
import { TipoNotificacion } from '../notificaciones/tipo-notificacion';
import { documentosAceptados } from '../privacidad/privacidad.reglas';
import { mapearUsuarioPublico } from '../usuarios/usuario.mapeador';
import { emitirCambioUsuarios } from '../usuarios/usuario.eventos';
import { archivarCorreoEliminado } from '../usuarios/usuario.reglas';
import { RolUsuario } from '../usuarios/rol-usuario';
import {
  crearTokenSeguro,
  hashearToken,
  horasExpiracionVerificacionCorreo,
  resolverRolRegistrable
} from './autenticacion.tokens';
import * as autenticacionRepositorio from './autenticacion.repositorio';

type DatosRegistro = {
  nombre: string;
  rut?: string;
  correo: string;
  contrasena: string;
};

type DatosCompletarRegistro = {
  token: string;
  nombre: string;
  contrasena: string;
};

type CuentaParcial = Pick<
  Usuario,
  | 'id'
  | 'correo'
  | 'registroParcial'
  | 'cuentaActiva'
  | 'eliminadoEn'
  | 'tokenVerificacionCorreo'
  | 'tokenVerificacionCorreoExpiraEn'
>;

const esParcialActivo = (usuario: CuentaParcial) =>
  usuario.registroParcial && usuario.cuentaActiva && !usuario.eliminadoEn;

const mensajeRegistroPendiente =
  'Ya tienes un registro pendiente del bicicletero. Para completarlo, selecciona Recuperar en el inicio de sesión con el correo que indicaste al guardia.';

export const liberarIdentificadores = async (
  cuentasEliminadas: Array<Pick<Usuario, 'id' | 'correo'>>,
  db: ClientePrisma
) => {
  for (const { id, correo } of cuentasEliminadas) {
    await autenticacionRepositorio.actualizar(
      id,
      { correo: archivarCorreoEliminado(correo, id), rut: null },
      db
    );
  }
};

export const registrarUsuario = async (datos: DatosRegistro) => {
  const correoNormalizado = datos.correo.trim().toLowerCase();
  const rut = datos.rut?.trim() || null;
  const rolAsignado = resolverRolRegistrable(correoNormalizado);
  const usuarioPorCorreo = await autenticacionRepositorio.buscarPorCorreo(correoNormalizado);
  const usuarioPorRut = rut ? await autenticacionRepositorio.buscarPorRut(rut) : null;

  if (usuarioPorCorreo && !usuarioPorCorreo.eliminadoEn) {
    throw new ErrorHttp(
      409,
      esParcialActivo(usuarioPorCorreo) ? mensajeRegistroPendiente : 'El correo ya está registrado'
    );
  }

  if (usuarioPorRut && !usuarioPorRut.eliminadoEn) {
    throw new ErrorHttp(
      409,
      esParcialActivo(usuarioPorRut) ? mensajeRegistroPendiente : 'El RUT ya está registrado'
    );
  }

  const contrasenaHash = await bcrypt.hash(datos.contrasena, 12);
  const tokenVerificacion = crearTokenSeguro();
  const tokenVerificacionCorreo = hashearToken(tokenVerificacion);
  const tokenVerificacionCorreoExpiraEn = new Date(
    Date.now() + 1000 * 60 * 60 * horasExpiracionVerificacionCorreo
  );
  const cuentasEliminadasALiberar = [usuarioPorCorreo, usuarioPorRut].filter(
    (cuenta, indice, lista): cuenta is Usuario =>
      Boolean(cuenta?.eliminadoEn) && lista.findIndex((otra) => otra?.id === cuenta?.id) === indice
  );

  const usuarioGuardado = await autenticacionRepositorio.ejecutarEnTransaccion(async (db) => {
    await liberarIdentificadores(cuentasEliminadasALiberar, db);

    return autenticacionRepositorio.crear(
      {
        nombre: datos.nombre.trim(),
        correo: correoNormalizado,
        rut,
        rol: rolAsignado,
        contrasenaHash,
        cuentaActiva: true,
        correoVerificado: false,
        registroParcial: false,
        debeCambiarContrasena: false,
        tokenVerificacionCorreo,
        tokenVerificacionCorreoExpiraEn
      },
      db
    );
  });
  const enlace = crearEnlaceCorreo('verificar-correo', tokenVerificacion);
  const correo = crearCorreoVerificacion(
    usuarioGuardado.nombre,
    usuarioGuardado.correo,
    enlace,
    tokenVerificacionCorreoExpiraEn
  );

  await enviarCorreo({
    para: usuarioGuardado.correo,
    asunto: correo.asunto,
    texto: correo.texto,
    html: correo.html
  });

  await notificarUsuariosPorRol({
    roles: [RolUsuario.ADMIN_CENTRAL, RolUsuario.ADMINISTRADOR],
    titulo: 'Nuevo registro pendiente',
    mensaje: `${usuarioGuardado.nombre} solicitó una cuenta de ${etiquetaRol(usuarioGuardado.rol)}. Revisa la solicitud para gestionar el acceso.`,
    tipo: TipoNotificacion.CUENTA,
    datos: { usuarioId: usuarioGuardado.id, rol: usuarioGuardado.rol }
  });

  await registrarAuditoria({
    actorUsuarioId: usuarioGuardado.id,
    accion: 'CUENTA_REGISTRADA',
    entidad: 'usuarios',
    entidadId: usuarioGuardado.id,
    datos: {
      correo: usuarioGuardado.correo,
      rol: usuarioGuardado.rol,
      identificadoresLiberados: cuentasEliminadasALiberar.map((cuenta) => cuenta.id),
      ...documentosAceptados
    }
  });

  return {
    message:
      'Registro recibido. Revisa tu correo para activar la cuenta. Si no lo ves en unos minutos, revisa la carpeta de spam.',
    usuario: mapearUsuarioPublico(usuarioGuardado)
  };
};

type CuentaPorConfirmar = {
  id: string;
  nombre: string;
  correo: string;
  correoVerificado: boolean;
  registroParcial: boolean;
  debeCambiarContrasena: boolean;
  cuentaActiva: boolean;
  eliminadoEn: Date | null;
  tokenVerificacionCorreoExpiraEn: Date | null;
};

const esperaEntreReenviosMs = 60 * 1000;
const duracionMs = 1000 * 60 * 60 * horasExpiracionVerificacionCorreo;

const envioReciente = (venceEn: Date | null) =>
  venceEn !== null && Date.now() - (venceEn.getTime() - duracionMs) < esperaEntreReenviosMs;

export const enviarCorreoCompletarRegistro = (
  correoUsuario: string,
  token: string,
  db: ClientePrisma
) => {
  const enlace = crearEnlaceCorreo('completar-registro', token);
  return enviarCorreo(
    { para: correoUsuario, ...crearCorreoCompletarRegistro(correoUsuario, enlace) },
    db
  );
};

export const renovarEnlaceParcial = async (
  usuario: CuentaParcial,
  db: ClientePrisma,
  actorUsuarioId?: string
) => {
  if (!esParcialActivo(usuario) || envioReciente(usuario.tokenVerificacionCorreoExpiraEn)) {
    return false;
  }

  const token = crearTokenSeguro();
  const { count } = await autenticacionRepositorio.renovarTokenRegistroParcial(
    usuario,
    hashearToken(token),
    new Date(Date.now() + duracionMs),
    db
  );
  if (count !== 1) return false;

  await enviarCorreoCompletarRegistro(usuario.correo, token, db);
  await registrarAuditoria(
    {
      actorUsuarioId: actorUsuarioId ?? null,
      accion: 'REGISTRO_PARCIAL_REENVIADO',
      entidad: 'usuarios',
      entidadId: usuario.id
    },
    db
  );
  return true;
};

export const solicitarEnlaceParcial = (usuario: CuentaParcial, actorUsuarioId?: string) =>
  autenticacionRepositorio.ejecutarEnTransaccion((db) =>
    renovarEnlaceParcial(usuario, db, actorUsuarioId)
  );

export const reenviarRegistroParcial = async (usuarioId: string, actorUsuarioId?: string) => {
  const usuario = await autenticacionRepositorio.buscarPorId(usuarioId);
  if (!usuario) throw new ErrorHttp(404, 'Usuario no encontrado');
  if (!esParcialActivo(usuario)) {
    throw new ErrorHttp(409, 'La cuenta no tiene un registro parcial activo');
  }
  if (!(await solicitarEnlaceParcial(usuario, actorUsuarioId))) {
    throw new ErrorHttp(429, 'Espera un minuto antes de solicitar otro enlace de registro');
  }
  return { message: 'Enlace para completar el registro reenviado' };
};

export const mensajeReenvioVerificacion =
  'Si hay una cuenta pendiente de confirmar con ese correo, te enviamos un enlace nuevo.';

const puedeConfirmarCorreo = (usuario: CuentaPorConfirmar) =>
  !usuario.correoVerificado &&
  !usuario.registroParcial &&
  !usuario.debeCambiarContrasena &&
  usuario.cuentaActiva &&
  !usuario.eliminadoEn;

const enviarNuevoEnlaceVerificacion = async (usuario: CuentaPorConfirmar) => {
  if (envioReciente(usuario.tokenVerificacionCorreoExpiraEn)) {
    return;
  }

  const token = crearTokenSeguro();
  const venceEn = new Date(Date.now() + duracionMs);
  await autenticacionRepositorio.actualizar(usuario.id, {
    tokenVerificacionCorreo: hashearToken(token),
    tokenVerificacionCorreoExpiraEn: venceEn
  });

  const correo = crearCorreoVerificacion(
    usuario.nombre,
    usuario.correo,
    crearEnlaceCorreo('verificar-correo', token),
    venceEn
  );
  await enviarCorreo({
    para: usuario.correo,
    asunto: correo.asunto,
    texto: correo.texto,
    html: correo.html
  });

  await registrarAuditoria({
    actorUsuarioId: usuario.id,
    accion: 'CORREO_VERIFICACION_REENVIADO',
    entidad: 'usuarios',
    entidadId: usuario.id
  });
};

export const reenviarVerificacion = async (correo: string) => {
  const usuario = await autenticacionRepositorio.buscarPorCorreo(correo.trim().toLowerCase());
  if (usuario?.registroParcial) {
    await solicitarEnlaceParcial(usuario);
  } else if (usuario && puedeConfirmarCorreo(usuario)) {
    await enviarNuevoEnlaceVerificacion(usuario);
  }
  return { message: mensajeReenvioVerificacion };
};

export const reenviarVerificacionConEnlace = async (token: string) => {
  const usuario = await autenticacionRepositorio.buscarPorTokenVerificacion(hashearToken(token));
  if (usuario?.registroParcial) return solicitarEnlaceParcial(usuario);
  if (!usuario || !puedeConfirmarCorreo(usuario)) {
    return false;
  }
  await enviarNuevoEnlaceVerificacion(usuario);
  return true;
};

export const verificarCorreo = async (token: string) => {
  const usuario = await autenticacionRepositorio.buscarPorTokenVerificacion(hashearToken(token));

  if (!usuario) {
    throw new ErrorHttp(400, 'El enlace de verificación no es válido');
  }

  if (usuario.registroParcial) {
    throw new ErrorHttp(409, 'Debes completar tu registro antes de activar la cuenta');
  }

  if (
    !usuario.tokenVerificacionCorreoExpiraEn ||
    usuario.tokenVerificacionCorreoExpiraEn.getTime() < Date.now()
  ) {
    await autenticacionRepositorio.limpiarTokenVerificacion(usuario.id);
    throw new ErrorHttp(
      400,
      'El enlace de verificación expiró. Pide al administrador que te reenvíe el correo de verificación.'
    );
  }

  const usuarioGuardado = await autenticacionRepositorio.marcarCorreoVerificado(usuario.id);

  await crearNotificacion({
    usuarioId: usuarioGuardado.id,
    titulo: 'Cuenta activada',
    mensaje: 'Tu cuenta está lista para usar UBBike.',
    tipo: TipoNotificacion.CUENTA
  });

  const correoCuentaVerificada = crearCorreoCuentaVerificada(
    usuarioGuardado.nombre,
    usuarioGuardado.rol
  );
  await enviarCorreo({
    para: usuarioGuardado.correo,
    asunto: correoCuentaVerificada.asunto,
    texto: correoCuentaVerificada.texto,
    html: correoCuentaVerificada.html
  });

  await registrarAuditoria({
    actorUsuarioId: usuarioGuardado.id,
    accion: 'CORREO_VERIFICADO',
    entidad: 'usuarios',
    entidadId: usuarioGuardado.id
  });

  return {
    message: 'Correo verificado correctamente',
    usuario: mapearUsuarioPublico(usuarioGuardado)
  };
};

export const completarRegistro = async (datos: DatosCompletarRegistro) => {
  const tokenHash = hashearToken(datos.token);
  const usuario = await autenticacionRepositorio.buscarRegistroParcialPorToken(tokenHash);

  if (!usuario || !esParcialActivo(usuario)) {
    throw new ErrorHttp(400, 'El enlace de registro no es válido');
  }

  if (
    !usuario.tokenVerificacionCorreoExpiraEn ||
    usuario.tokenVerificacionCorreoExpiraEn.getTime() <= Date.now()
  ) {
    throw new ErrorHttp(
      400,
      'El enlace de registro expiró. Pide uno nuevo desde la app o a un guardia.'
    );
  }

  const contrasenaHash = await bcrypt.hash(datos.contrasena, 12);
  const efectos: EfectosDiferidos = [];
  const usuarioGuardado = await autenticacionRepositorio.ejecutarEnTransaccion(async (db) => {
    const actualizado = await autenticacionRepositorio.completarRegistroParcial(
      usuario.id,
      tokenHash,
      { nombre: datos.nombre, contrasenaHash },
      db
    );
    if (!actualizado) {
      throw new ErrorHttp(400, 'El enlace de registro ya no es válido');
    }
    await crearNotificacion(
      {
        usuarioId: actualizado.id,
        titulo: 'Cuenta activada',
        mensaje: 'Completaste tu registro. Tu cuenta está lista para usar UBBike.',
        tipo: TipoNotificacion.CUENTA
      },
      db,
      efectos
    );
    await enviarCorreo(
      {
        para: actualizado.correo,
        ...crearCorreoCuentaVerificada(actualizado.nombre, actualizado.rol)
      },
      db
    );
    await registrarAuditoria(
      {
        actorUsuarioId: actualizado.id,
        accion: 'REGISTRO_PARCIAL_COMPLETADO',
        entidad: 'usuarios',
        entidadId: actualizado.id,
        datos: documentosAceptados
      },
      db
    );
    return actualizado;
  });
  ejecutarEfectosDiferidos(efectos);
  emitirCambioUsuarios();

  return {
    message: 'Registro completado correctamente',
    usuario: mapearUsuarioPublico(usuarioGuardado)
  };
};
