import { Prisma } from '../../generated/prisma/client';
import { prisma, type ClientePrisma } from '../../configuracion/prisma';

export const ejecutarEnTransaccion = <T>(callback: (client: ClientePrisma) => Promise<T>) =>
  prisma.$transaction(callback);

export const buscarPorCorreo = (correo: string, client: ClientePrisma = prisma) =>
  client.usuario.findUnique({
    where: { correo }
  });

export const buscarPorRut = (rut: string, client: ClientePrisma = prisma) =>
  client.usuario.findUnique({
    where: { rut }
  });

export const buscarPorId = (id: string, client: ClientePrisma = prisma) =>
  client.usuario.findUnique({
    where: { id }
  });

export const buscarPorTokenVerificacion = (tokenHash: string, client: ClientePrisma = prisma) =>
  client.usuario.findFirst({
    where: {
      tokenVerificacionCorreo: tokenHash
    }
  });

export const buscarRegistroParcialPorToken = (tokenHash: string, client: ClientePrisma = prisma) =>
  client.usuario.findFirst({
    where: {
      tokenVerificacionCorreo: tokenHash,
      registroParcial: true,
      cuentaActiva: true,
      eliminadoEn: null
    }
  });

export const buscarPorTokenCambioContrasena = (tokenHash: string, client: ClientePrisma = prisma) =>
  client.usuario.findFirst({
    where: {
      tokenCambioContrasena: tokenHash,
      registroParcial: false,
      cuentaActiva: true,
      eliminadoEn: null
    }
  });

export const crear = (data: Prisma.UsuarioUncheckedCreateInput, client: ClientePrisma = prisma) =>
  client.usuario.create({ data });

export const actualizar = (
  id: string,
  data: Prisma.UsuarioUpdateInput,
  client: ClientePrisma = prisma
) =>
  client.usuario.update({
    where: { id },
    data
  });

export const limpiarTokenVerificacion = (id: string, client: ClientePrisma = prisma) =>
  actualizar(
    id,
    {
      tokenVerificacionCorreo: null,
      tokenVerificacionCorreoExpiraEn: null
    },
    client
  );

export const marcarCorreoVerificado = (id: string, client: ClientePrisma = prisma) =>
  actualizar(
    id,
    {
      correoVerificado: true,
      tokenVerificacionCorreo: null,
      tokenVerificacionCorreoExpiraEn: null
    },
    client
  );

export const renovarTokenRegistroParcial = (
  usuario: { id: string; correo: string; tokenVerificacionCorreo: string | null },
  tokenHash: string,
  venceEn: Date,
  client: ClientePrisma
) =>
  client.usuario.updateMany({
    where: {
      id: usuario.id,
      correo: usuario.correo,
      registroParcial: true,
      cuentaActiva: true,
      eliminadoEn: null,
      tokenVerificacionCorreo: usuario.tokenVerificacionCorreo
    },
    data: {
      tokenVerificacionCorreo: tokenHash,
      tokenVerificacionCorreoExpiraEn: venceEn,
      tokenCambioContrasena: null,
      tokenCambioContrasenaExpiraEn: null
    }
  });

export const completarRegistroParcial = async (
  id: string,
  tokenHash: string,
  data: { nombre: string; contrasenaHash: string },
  client: ClientePrisma
) => {
  const usuarios = await client.usuario.updateManyAndReturn({
    where: {
      id,
      registroParcial: true,
      cuentaActiva: true,
      eliminadoEn: null,
      tokenVerificacionCorreo: tokenHash,
      tokenVerificacionCorreoExpiraEn: { gt: new Date() }
    },
    data: {
      ...data,
      correoVerificado: true,
      registroParcial: false,
      debeCambiarContrasena: false,
      tokenVerificacionCorreo: null,
      tokenVerificacionCorreoExpiraEn: null,
      tokenCambioContrasena: null,
      tokenCambioContrasenaExpiraEn: null,
      versionSesion: {
        increment: 1
      }
    }
  });
  return usuarios.at(0) ?? null;
};

export const guardarTokenCambioContrasena = (
  id: string,
  tokenHash: string,
  expiraEn: Date,
  client: ClientePrisma = prisma
) =>
  actualizar(
    id,
    {
      tokenCambioContrasena: tokenHash,
      tokenCambioContrasenaExpiraEn: expiraEn
    },
    client
  );

export const actualizarContrasena = (
  id: string,
  tokenHash: string,
  contrasenaHash: string,
  client: ClientePrisma = prisma
) =>
  client.usuario.updateMany({
    where: {
      id,
      registroParcial: false,
      cuentaActiva: true,
      eliminadoEn: null,
      tokenCambioContrasena: tokenHash,
      tokenCambioContrasenaExpiraEn: { gt: new Date() }
    },
    data: {
      contrasenaHash,
      correoVerificado: true,
      debeCambiarContrasena: false,
      tokenVerificacionCorreo: null,
      tokenVerificacionCorreoExpiraEn: null,
      tokenCambioContrasena: null,
      tokenCambioContrasenaExpiraEn: null,
      versionSesion: {
        increment: 1
      }
    }
  });
