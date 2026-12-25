import '../apoyo/configurar-entorno';
import { prismaSimulado } from '../apoyo/prisma-simulado';

jest.mock('../../src/modulos/auditoria/auditoria.servicio', () => ({
  registrarAuditoria: jest.fn().mockResolvedValue(undefined)
}));
jest.mock('../../src/modulos/bicicletas/foto-bicicleta.servicio', () => ({
  eliminarArchivoFotoBicicleta: jest.fn().mockResolvedValue(undefined)
}));
jest.mock('../../src/modulos/incidencias/foto-incidencia.servicio', () => ({
  eliminarArchivosFotosIncidencia: jest.fn().mockResolvedValue(undefined)
}));

import { registrarAuditoria } from '../../src/modulos/auditoria/auditoria.servicio';
import { eliminarArchivoFotoBicicleta } from '../../src/modulos/bicicletas/foto-bicicleta.servicio';
import { eliminarArchivosFotosIncidencia } from '../../src/modulos/incidencias/foto-incidencia.servicio';
import { anonimizarCuentasVencidas } from '../../src/modulos/privacidad/anonimizacion-cuenta.servicio';

const ahora = new Date('2026-12-25T15:00:00Z');
const cuenta = {
  id: '3f2b1c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d',
  nombre: 'Ana María Rojas Soto',
  registroParcial: false
};
const otra = { ...cuenta, id: '9a8b7c6d-0000-4000-8000-000000000001' };

const prepararVencidas = (...cuentas: Array<typeof cuenta>) => {
  prismaSimulado.usuario.findMany.mockResolvedValue(cuentas as never);
  prismaSimulado.bicicleta.findMany.mockResolvedValue([
    { fotoNombreArchivo: 'bicicleta.png' }
  ] as never);
  prismaSimulado.incidenciaFoto.findMany.mockResolvedValue([
    { nombreArchivo: 'incidencia.png' }
  ] as never);
};

const anonimizadas = () => prismaSimulado.usuario.update.mock.calls.map(([{ where }]) => where.id);

describe('anonimizar las cuentas eliminadas al vencer el plazo', () => {
  it('busca solo las que su titular eliminó hace 90 días o más', async () => {
    prepararVencidas();

    await anonimizarCuentasVencidas(ahora);

    expect(prismaSimulado.usuario.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          correo: { endsWith: '@eliminada.invalid' },
          nombre: { not: 'Cuenta eliminada' },
          eliminadoEn: { lte: new Date('2026-09-26T15:00:00Z') }
        }
      })
    );
    expect(prismaSimulado.$transaction).not.toHaveBeenCalled();
  });

  it('borra lo que identifica a la persona y deja el movimiento', async () => {
    prepararVencidas(cuenta);

    await anonimizarCuentasVencidas(ahora);

    expect(eliminarArchivoFotoBicicleta).toHaveBeenCalledWith('bicicleta.png');
    expect(eliminarArchivosFotosIncidencia).toHaveBeenCalledWith(['incidencia.png']);
    expect(prismaSimulado.usuario.update).toHaveBeenCalledWith({
      where: { id: cuenta.id },
      data: { nombre: 'Cuenta eliminada', rut: null, registroParcial: false }
    });
    expect(prismaSimulado.movimiento.updateMany).toHaveBeenCalledWith({
      where: { usuarioId: cuenta.id },
      data: { motivoDenegacion: null, comentarioGuardia: null }
    });
    expect(prismaSimulado.movimiento.deleteMany).not.toHaveBeenCalled();
    expect(registrarAuditoria).toHaveBeenCalledWith(
      { accion: 'CUENTA_ANONIMIZADA', entidad: 'usuarios', entidadId: cuenta.id },
      prismaSimulado
    );
  });

  it('si una falla, registra el error, sigue con las demás y la deja para el próximo intento', async () => {
    const registro = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    prepararVencidas(cuenta, otra);
    (eliminarArchivoFotoBicicleta as jest.Mock).mockRejectedValueOnce(new Error('sin permiso'));

    await anonimizarCuentasVencidas(ahora);

    expect(anonimizadas()).toEqual([otra.id]);
    expect(registro).toHaveBeenCalledWith(
      '[privacidad] No se pudo anonimizar una cuenta eliminada',
      expect.any(Error)
    );
    registro.mockRestore();
  });
});
