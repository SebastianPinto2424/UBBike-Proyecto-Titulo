import '../apoyo/configurar-entorno';
import '../apoyo/prisma-simulado';
import { prismaSimulado } from '../apoyo/prisma-simulado';

jest.mock('../../src/modulos/correos/cuenta.plantillas', () => ({
  crearCorreoCompletarRegistro: jest.fn()
}));

jest.mock('../../src/modulos/correos/operacion.plantillas', () => ({
  crearCorreoMovimiento: jest.fn()
}));

jest.mock('../../src/modulos/correos/correo.servicio', () => ({
  enviarCorreo: jest.fn().mockResolvedValue(undefined)
}));

jest.mock('../../src/modulos/auditoria/auditoria.servicio', () => ({
  registrarAuditoria: jest.fn().mockResolvedValue(undefined)
}));

jest.mock('../../src/modulos/notificaciones/notificacion.servicio', () => ({
  crearNotificacion: jest.fn().mockResolvedValue(undefined),
  notificarUsuariosPorRol: jest.fn().mockResolvedValue(undefined)
}));

import { registrarGestionManual } from '../../src/modulos/acceso/operaciones/gestion-manual.servicio';
import { TipoMovimiento } from '../../src/modulos/historial/tipo-movimiento';
import { RolUsuario } from '../../src/modulos/usuarios/rol-usuario';

describe('registrarGestionManual', () => {
  it('bloquea el retiro manual si el usuario tiene registro parcial (debe completar registro)', async () => {
    const identidad = {
      id: 'user-uuid-1',
      correo: 'estudiante@alumnos.ubiobio.cl',
      rut: '11.111.111-1',
      cuentaActiva: true,
      eliminadoEn: null
    };
    prismaSimulado.usuario.findMany.mockResolvedValue([identidad] as never);
    prismaSimulado.usuario.findFirst.mockResolvedValue({
      ...identidad,
      registroParcial: true
    } as never);

    await expect(
      registrarGestionManual({
        guardiaId: 'guardia-uuid-1',
        rol: RolUsuario.GUARDIA,
        correo: 'estudiante@alumnos.ubiobio.cl',
        rut: '11.111.111-1',
        tipo: TipoMovimiento.RETIRO
      })
    ).rejects.toMatchObject({
      statusCode: 409,
      message: expect.stringContaining('debe completar su registro')
    });

    expect(prismaSimulado.usuario.findFirst).toHaveBeenCalledWith({ where: { OR: [identidad] } });
    expect(prismaSimulado.movimiento.create).not.toHaveBeenCalled();
  });

  it('un administrador no registra a mano un movimiento de su propia bicicleta', async () => {
    prismaSimulado.usuario.findMany.mockResolvedValue([
      {
        id: 'admin-uuid-1',
        correo: 'admin@ubiobio.cl',
        rut: '22.222.222-2',
        cuentaActiva: true,
        eliminadoEn: null
      }
    ] as never);

    await expect(
      registrarGestionManual({
        guardiaId: 'admin-uuid-1',
        rol: RolUsuario.ADMINISTRADOR,
        rut: '22.222.222-2',
        bicicletaId: 'bici-uuid-1',
        tipo: TipoMovimiento.INGRESO
      })
    ).rejects.toMatchObject({ statusCode: 403 });

    expect(prismaSimulado.movimiento.create).not.toHaveBeenCalled();
  });
});
