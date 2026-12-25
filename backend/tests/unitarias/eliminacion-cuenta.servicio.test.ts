import '../apoyo/configurar-entorno';
import { prismaSimulado } from '../apoyo/prisma-simulado';

jest.mock('../../src/modulos/auditoria/auditoria.servicio', () => ({
  registrarAuditoria: jest.fn().mockResolvedValue(undefined)
}));
jest.mock('../../src/modulos/correos/correo.servicio', () => ({
  enviarCorreo: jest.fn().mockResolvedValue(undefined)
}));
jest.mock('../../src/modulos/notificaciones/notificacion.servicio', () => ({
  crearNotificacion: jest.fn().mockResolvedValue(undefined),
  ejecutarEfectosDiferidos: jest.fn()
}));
jest.mock('../../src/modulos/acceso/asignaciones/asignacion-guardia.servicio', () => ({
  liberarBicicleteroGuardia: jest.fn().mockResolvedValue({ message: 'ok' })
}));
jest.mock('../../src/modulos/usuarios/usuario.eventos', () => ({
  emitirCambioUsuarios: jest.fn(),
  cerrarSesionesUsuario: jest.fn()
}));

import bcrypt from 'bcrypt';
import { liberarBicicleteroGuardia } from '../../src/modulos/acceso/asignaciones/asignacion-guardia.servicio';
import { registrarAuditoria } from '../../src/modulos/auditoria/auditoria.servicio';
import { enviarCorreo } from '../../src/modulos/correos/correo.servicio';
import { crearNotificacion } from '../../src/modulos/notificaciones/notificacion.servicio';
import {
  eliminarCuenta,
  eliminarCuentaConContrasena
} from '../../src/modulos/privacidad/eliminacion-cuenta.servicio';
import { RolUsuario } from '../../src/modulos/usuarios/rol-usuario';
import { cerrarSesionesUsuario } from '../../src/modulos/usuarios/usuario.eventos';

const clave = 'Bicicleta#2026ubb';
const cuenta = {
  id: '3f2b1c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d',
  nombre: 'Ana María Rojas Soto',
  correo: 'ana@alumnos.ubiobio.cl',
  rut: '20.111.111-0' as string | null,
  rol: RolUsuario.ESTUDIANTE as string,
  contrasenaHash: bcrypt.hashSync(clave, 4),
  registroParcial: false,
  cuentaActiva: true
};

const prepararCuenta = (cambios: Partial<typeof cuenta> = {}, dentro = false) => {
  prismaSimulado.usuario.findUnique.mockResolvedValue({ ...cuenta, ...cambios } as never);
  prismaSimulado.usuario.findMany.mockResolvedValue([]);
  prismaSimulado.$queryRaw.mockResolvedValue([{ dentro }] as never);
  prismaSimulado.solicitudGuardia.findMany.mockResolvedValue([]);
  prismaSimulado.incidencia.updateMany.mockResolvedValue({ count: 0 });
};

beforeEach(() => prepararCuenta());

describe('eliminar la cuenta propia', () => {
  it('cierra la cuenta y las sesiones, avisa por correo y mantiene la identidad en el historial', async () => {
    await expect(eliminarCuenta(cuenta.id, 'APP')).resolves.toEqual({
      message: 'Tu cuenta se eliminó'
    });

    const [{ data }] = prismaSimulado.usuario.update.mock.calls[0];
    expect(data).toMatchObject({
      correo: '3f2b1c4d5e6f@eliminada.invalid',
      rut: '20.111.111-0 (baja)',
      cuentaActiva: false,
      eliminadoEn: expect.any(Date),
      versionSesion: { increment: 1 }
    });
    expect(data.contrasenaHash).not.toBe(cuenta.contrasenaHash);
    expect(data).not.toHaveProperty('nombre');
    expect(prismaSimulado.movimiento.updateMany).not.toHaveBeenCalled();
    expect(prismaSimulado.bicicleta.updateMany).toHaveBeenCalledWith({
      where: { usuarioId: { in: [cuenta.id] }, eliminadoEn: null },
      data: { activa: false, eliminadoEn: expect.any(Date) }
    });
    expect(enviarCorreo).toHaveBeenCalledWith(
      expect.objectContaining({ para: cuenta.correo, asunto: 'Eliminamos tu cuenta UBBike' }),
      prismaSimulado
    );
    expect(registrarAuditoria).toHaveBeenCalledWith(
      expect.objectContaining({
        accion: 'CUENTA_ELIMINADA_POR_TITULAR',
        datos: { canal: 'APP', solicitudesCerradas: 0, incidenciasCerradas: 0 }
      }),
      prismaSimulado
    );
    expect(cerrarSesionesUsuario).toHaveBeenCalledWith(cuenta.id, 'CUENTA_ELIMINADA_POR_TITULAR');
    expect(liberarBicicleteroGuardia).not.toHaveBeenCalled();
  });

  it('si la persona ya había eliminado otra cuenta con ese RUT, lo libera antes de archivarlo', async () => {
    await eliminarCuenta(cuenta.id, 'APP');

    expect(prismaSimulado.usuario.updateMany).toHaveBeenCalledWith({
      where: { rut: '20.111.111-0 (baja)' },
      data: { rut: null }
    });
    const [liberacion] = prismaSimulado.usuario.updateMany.mock.invocationCallOrder;
    const [archivo] = prismaSimulado.usuario.update.mock.invocationCallOrder;
    expect(liberacion).toBeLessThan(archivo);
  });

  it('una cuenta sin RUT también se puede eliminar', async () => {
    prepararCuenta({ rut: null });

    await eliminarCuenta(cuenta.id, 'APP');

    expect(prismaSimulado.usuario.updateMany).not.toHaveBeenCalled();
    expect(prismaSimulado.usuario.update.mock.calls[0][0].data.rut).toBeNull();
  });

  it('no elimina nada si la bicicleta sigue dentro de un bicicletero', async () => {
    prepararCuenta({}, true);

    await expect(eliminarCuenta(cuenta.id, 'APP')).rejects.toMatchObject({
      statusCode: 409,
      message:
        'Tienes una bicicleta dentro de un bicicletero. Registra su retiro antes de eliminar tu cuenta.'
    });
    expect(prismaSimulado.usuario.update).not.toHaveBeenCalled();
    expect(enviarCorreo).not.toHaveBeenCalled();
    expect(cerrarSesionesUsuario).not.toHaveBeenCalled();
  });

  it('no deja a UBBike sin administradores', async () => {
    prepararCuenta({ rol: RolUsuario.ADMINISTRADOR });
    prismaSimulado.usuario.count.mockResolvedValue(0);

    await expect(eliminarCuenta(cuenta.id, 'APP')).rejects.toMatchObject({ statusCode: 409 });
    expect(prismaSimulado.usuario.update).not.toHaveBeenCalled();
  });

  it('un administrador suspendido puede eliminar su cuenta', async () => {
    prepararCuenta({ rol: RolUsuario.ADMINISTRADOR, cuentaActiva: false });
    prismaSimulado.usuario.count.mockResolvedValue(0);

    await eliminarCuenta(cuenta.id, 'WEB');

    expect(prismaSimulado.usuario.update).toHaveBeenCalledTimes(1);
  });

  it('avisa al guardia que iba en camino sin nombrar a la persona', async () => {
    prismaSimulado.solicitudGuardia.findMany.mockResolvedValue([
      {
        id: 'solicitud-1',
        guardiaAsignadoId: 'guardia-1',
        bicicletero: { id: 'rack', nombre: 'Biblioteca' }
      },
      { id: 'solicitud-2', guardiaAsignadoId: null, bicicletero: { id: 'rack', nombre: 'FACE' } }
    ] as never);

    await eliminarCuenta(cuenta.id, 'APP');

    expect(crearNotificacion).toHaveBeenCalledTimes(1);
    const [aviso] = (crearNotificacion as jest.Mock).mock.calls[0];
    expect(aviso).toMatchObject({ usuarioId: 'guardia-1', titulo: 'Solicitud cancelada' });
    expect(aviso.mensaje).toContain('Biblioteca');
    expect(aviso.mensaje).not.toContain('Ana');
  });

  it('un guardia deja libre su bicicletero', async () => {
    prepararCuenta({ rol: RolUsuario.GUARDIA });

    await eliminarCuenta(cuenta.id, 'APP');

    expect(liberarBicicleteroGuardia).toHaveBeenCalledWith(cuenta.id);
  });

  it('incluye las cuentas anteriores del mismo correo, pero no las de otra persona', async () => {
    const anterior = '9a8b7c6d-0000-4000-8000-000000000001';
    const ajena = '1a2b3c4d-0000-4000-8000-000000000002';
    prismaSimulado.usuario.findMany.mockResolvedValue([
      { ...cuenta, id: anterior, correo: `${cuenta.correo}.eliminado.9a8b7c6d` },
      { ...cuenta, id: ajena, correo: `${cuenta.correo}.eliminado.ffffffff` }
    ] as never);

    await eliminarCuenta(cuenta.id, 'APP');

    const eliminadas = prismaSimulado.usuario.update.mock.calls.map(([dato]) => dato.where.id);
    expect(eliminadas).toEqual([cuenta.id, anterior]);
  });

  it('si falla la liberación del bicicletero, la cuenta queda eliminada y el error se registra', async () => {
    const registro = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    prepararCuenta({ rol: RolUsuario.GUARDIA });
    (liberarBicicleteroGuardia as jest.Mock).mockRejectedValueOnce(new Error('sin conexión'));

    await expect(eliminarCuenta(cuenta.id, 'APP')).resolves.toBeDefined();

    expect(registro).toHaveBeenCalledWith(
      '[privacidad] No se pudo liberar el bicicletero de una cuenta eliminada',
      expect.any(Error)
    );
    registro.mockRestore();
  });

  it('una cuenta ya eliminada no se procesa otra vez', async () => {
    prepararCuenta({ correo: '3f2b1c4d5e6f@eliminada.invalid' });

    await expect(eliminarCuenta(cuenta.id, 'WEB')).rejects.toMatchObject({ statusCode: 404 });
  });
});

describe('eliminar la cuenta desde la app', () => {
  it('con otra contraseña responde 400 para que la app no cierre la sesión', async () => {
    await expect(eliminarCuentaConContrasena(cuenta.id, 'Otra#2026clave')).rejects.toMatchObject({
      statusCode: 400,
      codigo: 'CONTRASENA_INCORRECTA'
    });
    expect(prismaSimulado.usuario.update).not.toHaveBeenCalled();
  });

  it('con la contraseña correcta elimina la cuenta', async () => {
    await eliminarCuentaConContrasena(cuenta.id, clave);

    expect(prismaSimulado.usuario.update).toHaveBeenCalledTimes(1);
  });

  it('si la cuenta no existe responde 404', async () => {
    prismaSimulado.usuario.findUnique.mockResolvedValue(null);

    await expect(eliminarCuentaConContrasena(cuenta.id, clave)).rejects.toMatchObject({
      statusCode: 404
    });
  });
});
