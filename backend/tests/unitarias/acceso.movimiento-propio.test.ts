import '../apoyo/configurar-entorno';
import '../apoyo/prisma-simulado';

jest.mock('../../src/modulos/correos/operacion.plantillas', () => ({
  crearCorreoMovimiento: jest.fn().mockReturnValue({ asunto: '', texto: '', html: '' })
}));

jest.mock('../../src/modulos/correos/correo.servicio', () => ({
  enviarCorreo: jest.fn().mockResolvedValue(undefined)
}));

jest.mock('../../src/modulos/auditoria/auditoria.servicio', () => ({
  registrarAuditoria: jest.fn().mockResolvedValue(undefined)
}));

jest.mock('../../src/modulos/acceso/operaciones/acceso.repositorio', () => ({
  ejecutarEnTransaccion: jest.fn((transaccion: (db: unknown) => unknown) => transaccion({})),
  buscarUsuarioPorCriterios: jest.fn(),
  buscarBicicletaParaGestionManual: jest.fn(),
  buscarAsignacionActivaConBicicletero: jest.fn(),
  buscarAsignacionActiva: jest.fn(),
  buscarBicicletero: jest.fn(),
  contarOcupacion: jest.fn(),
  moverBicicletaSiCoincide: jest.fn(),
  crearMovimiento: jest.fn(),
  buscarMovimientoCompleto: jest.fn()
}));

import * as accesoRepositorio from '../../src/modulos/acceso/operaciones/acceso.repositorio';
import { enviarCorreo } from '../../src/modulos/correos/correo.servicio';
import { crearCorreoMovimiento } from '../../src/modulos/correos/operacion.plantillas';
import { registrarMovimientoPropio } from '../../src/modulos/acceso/operaciones/movimiento-propio.servicio';
import { RolUsuario } from '../../src/modulos/usuarios/rol-usuario';

const repositorio = accesoRepositorio as jest.Mocked<typeof accesoRepositorio>;

const bicicletero = { id: 'bicicletero-1', nombre: 'Central', activo: true, capacidad: 80 };
const otroBicicletero = { id: 'bicicletero-2', nombre: 'Biblioteca', activo: true, capacidad: 40 };
const guardia = { id: 'guardia-1', nombre: 'Gabriel', correo: 'guardia@ubiobio.cl', rut: null };

const bicicletaFuera = {
  id: 'bici-1',
  usuarioId: 'guardia-1',
  descripcion: 'Bici azul',
  dentroBicicletero: false,
  bicicleteroActualId: null,
  bicicleteroActual: null
};

const bicicletaDentro = (enBicicletero: typeof bicicletero) => ({
  ...bicicletaFuera,
  dentroBicicletero: true,
  bicicleteroActualId: enBicicletero.id,
  bicicleteroActual: enBicicletero
});

const movimientoCompleto = (tipo: 'INGRESO' | 'RETIRO') => ({
  id: 'mov-1',
  tipo,
  estado: 'CONFIRMADO',
  origen: 'MANUAL',
  motivoDenegacion: null,
  comentarioGuardia: null,
  creadoEn: new Date(),
  usuarioId: guardia.id,
  validadoPorGuardiaId: guardia.id,
  usuario: guardia,
  bicicleta: bicicletaFuera,
  bicicletero,
  validadoPorGuardia: guardia
});

const datos = { guardiaId: 'guardia-1', rol: RolUsuario.GUARDIA, bicicletaId: 'bici-1' };

beforeEach(() => {
  jest.clearAllMocks();
  repositorio.buscarUsuarioPorCriterios.mockResolvedValue(guardia as never);
  repositorio.buscarAsignacionActivaConBicicletero.mockResolvedValue({
    id: 'asignacion-1',
    bicicleteroId: bicicletero.id,
    bicicletero
  } as never);
  repositorio.buscarAsignacionActiva.mockResolvedValue({ id: 'asignacion-1' } as never);
  repositorio.buscarBicicletero.mockResolvedValue(bicicletero as never);
  repositorio.contarOcupacion.mockResolvedValue(0 as never);
  repositorio.moverBicicletaSiCoincide.mockResolvedValue({ count: 1 } as never);
  repositorio.crearMovimiento.mockResolvedValue({ id: 'mov-1' } as never);
});

describe('registrarMovimientoPropio', () => {
  it('registra el ingreso de la bicicleta del guardia en el bicicletero de su turno', async () => {
    repositorio.buscarBicicletaParaGestionManual.mockResolvedValue(bicicletaFuera as never);
    repositorio.buscarMovimientoCompleto.mockResolvedValue(movimientoCompleto('INGRESO') as never);

    const movimiento = await registrarMovimientoPropio(datos);

    expect(repositorio.buscarBicicletaParaGestionManual).toHaveBeenCalledWith(
      { id: 'bici-1', usuarioId: 'guardia-1', eliminadoEn: null },
      expect.anything()
    );
    expect(repositorio.crearMovimiento).toHaveBeenCalledWith(
      expect.objectContaining({
        usuarioId: 'guardia-1',
        validadoPorGuardiaId: 'guardia-1',
        bicicleteroId: 'bicicletero-1',
        tipo: 'INGRESO',
        estado: 'CONFIRMADO',
        origen: 'MANUAL'
      }),
      expect.anything()
    );
    expect(movimiento).toMatchObject({ tipo: 'INGRESO', autorregistro: true });
    expect(crearCorreoMovimiento).toHaveBeenCalledWith(
      expect.objectContaining({ origen: 'AUTORREGISTRO', guardia: 'Gabriel' })
    );
    expect(enviarCorreo).toHaveBeenCalledWith(
      expect.objectContaining({ para: 'guardia@ubiobio.cl' }),
      expect.anything()
    );
  });

  it('registra el retiro cuando la bicicleta ya está en su bicicletero', async () => {
    repositorio.buscarBicicletaParaGestionManual.mockResolvedValue(
      bicicletaDentro(bicicletero) as never
    );
    repositorio.buscarMovimientoCompleto.mockResolvedValue(movimientoCompleto('RETIRO') as never);

    await registrarMovimientoPropio(datos);

    expect(repositorio.crearMovimiento).toHaveBeenCalledWith(
      expect.objectContaining({ tipo: 'RETIRO', bicicleteroId: 'bicicletero-1' }),
      expect.anything()
    );
    expect(repositorio.moverBicicletaSiCoincide).toHaveBeenCalledWith(
      'bici-1',
      true,
      'bicicletero-1',
      { dentroBicicletero: false, bicicleteroActualId: null },
      expect.anything()
    );
  });

  it('solo el guardia registra su propia bicicleta por esta vía', async () => {
    await expect(
      registrarMovimientoPropio({ ...datos, rol: RolUsuario.ADMINISTRADOR })
    ).rejects.toMatchObject({ statusCode: 403 });
    expect(repositorio.ejecutarEnTransaccion).not.toHaveBeenCalled();
  });

  it('rechaza una bicicleta que no es del guardia', async () => {
    repositorio.buscarBicicletaParaGestionManual.mockResolvedValue(null);

    await expect(registrarMovimientoPropio(datos)).rejects.toMatchObject({ statusCode: 404 });
    expect(repositorio.crearMovimiento).not.toHaveBeenCalled();
  });

  it('pide tomar un bicicletero cuando el guardia no tiene turno', async () => {
    repositorio.buscarBicicletaParaGestionManual.mockResolvedValue(bicicletaFuera as never);
    repositorio.buscarAsignacionActivaConBicicletero.mockResolvedValue(null);

    await expect(registrarMovimientoPropio(datos)).rejects.toMatchObject({ statusCode: 409 });
    expect(repositorio.crearMovimiento).not.toHaveBeenCalled();
  });

  it('no retira la bicicleta desde un bicicletero distinto al que la tiene', async () => {
    repositorio.buscarBicicletaParaGestionManual.mockResolvedValue(
      bicicletaDentro(otroBicicletero) as never
    );

    await expect(registrarMovimientoPropio(datos)).rejects.toMatchObject({
      statusCode: 409,
      message: expect.stringContaining('Biblioteca')
    });
    expect(repositorio.crearMovimiento).not.toHaveBeenCalled();
  });
});
