import '../apoyo/configurar-entorno';

jest.mock('bcrypt', () => ({ hash: jest.fn(async () => 'hash') }));

jest.mock('../../src/comun/utilidades/bloqueos', () => ({
  bloquearClave: jest.fn().mockResolvedValue(undefined),
  bloquearFila: jest.fn().mockResolvedValue(undefined)
}));

jest.mock('../../src/modulos/acceso/operaciones/acceso.repositorio', () => ({
  ejecutarEnTransaccion: jest.fn(),
  buscarAsignacionActiva: jest.fn(),
  buscarAsignacionActivaConBicicletero: jest.fn(),
  buscarBicicletero: jest.fn(),
  contarOcupacion: jest.fn(),
  moverBicicletaSiCoincide: jest.fn(),
  crearMovimiento: jest.fn(),
  actualizarBicicleta: jest.fn(),
  buscarMovimientoCompleto: jest.fn(),
  desactivarBicicletasDeUsuario: jest.fn(),
  crearBicicleta: jest.fn(),
  buscarIdentidadesManuales: jest.fn(),
  bloquearUsuarioManual: jest.fn(),
  buscarUsuarioPorCriterios: jest.fn(),
  crearUsuario: jest.fn(),
  buscarBicicletaParaGestionManual: jest.fn()
}));

jest.mock('../../src/modulos/autenticacion/autenticacion.repositorio', () => ({
  actualizar: jest.fn(),
  renovarTokenRegistroParcial: jest.fn()
}));

jest.mock('../../src/modulos/bicicletas/foto-bicicleta.servicio', () => ({
  guardarFotoBicicleta: jest.fn().mockResolvedValue({
    fotoUrl: '/uploads/bicicletas/n1.jpg',
    fotoNombreArchivo: 'n1.jpg',
    fotoMimeType: 'image/jpeg',
    fotoTamanoBytes: 100,
    fotoActualizadaEn: new Date()
  })
}));

jest.mock('../../src/modulos/correos/cuenta.plantillas', () => ({
  crearCorreoCompletarRegistro: jest.fn().mockReturnValue({ asunto: 'a', texto: 't', html: 'h' })
}));

jest.mock('../../src/modulos/correos/operacion.plantillas', () => ({
  crearCorreoMovimiento: jest.fn().mockReturnValue({ asunto: 'a', texto: 't', html: 'h' })
}));

jest.mock('../../src/modulos/correos/correo.servicio', () => ({
  enviarCorreo: jest.fn().mockResolvedValue(undefined)
}));

jest.mock('../../src/modulos/auditoria/auditoria.servicio', () => ({
  registrarAuditoria: jest.fn().mockResolvedValue(undefined)
}));

jest.mock('../../src/tiempo-real/tiempo-real', () => ({
  EventosTiempoReal: { MOVIMIENTO: 'movimiento', BICICLETEROS: 'bicicleteros' },
  emitirTiempoReal: jest.fn(),
  emitirATodos: jest.fn(),
  salaRol: (rol: string) => `rol:${rol}`,
  salaUsuario: (id: string) => `usuario:${id}`
}));

import * as accesoRepositorio from '../../src/modulos/acceso/operaciones/acceso.repositorio';
import {
  actualizar,
  renovarTokenRegistroParcial
} from '../../src/modulos/autenticacion/autenticacion.repositorio';
import { registrarGestionManual } from '../../src/modulos/acceso/operaciones/gestion-manual.servicio';
import { registrarAuditoria } from '../../src/modulos/auditoria/auditoria.servicio';
import { crearCorreoCompletarRegistro } from '../../src/modulos/correos/cuenta.plantillas';
import { crearCorreoMovimiento } from '../../src/modulos/correos/operacion.plantillas';
import { enviarCorreo } from '../../src/modulos/correos/correo.servicio';
import { TipoMovimiento } from '../../src/modulos/historial/tipo-movimiento';
import { RolUsuario } from '../../src/modulos/usuarios/rol-usuario';
import { emitirATodos } from '../../src/tiempo-real/tiempo-real';

const repo = accesoRepositorio as jest.Mocked<typeof accesoRepositorio>;

const rack = { id: 'r1', nombre: 'Biblioteca Central', activo: true, capacidad: 20 };
const identidad = {
  id: 'u1',
  correo: 'ana@alumnos.ubiobio.cl',
  rut: '11.111.111-1',
  cuentaActiva: true,
  eliminadoEn: null
};
const usuario = {
  ...identidad,
  nombre: 'Ana Rojas',
  tokenVerificacionCorreo: null,
  tokenVerificacionCorreoExpiraEn: null,
  registroParcial: false
};
const bici = (cambios: Record<string, unknown> = {}) => ({
  id: 'b1',
  descripcion: 'Urbana azul',
  dentroBicicletero: false,
  bicicleteroActualId: null,
  bicicleteroActual: null,
  ...cambios
});

const movimiento = (estado: 'CONFIRMADO' | 'DENEGADO', tipo = 'INGRESO') => ({
  id: 'm1',
  tipo,
  estado,
  origen: 'MANUAL',
  motivoDenegacion: estado === 'DENEGADO' ? 'Datos no coinciden' : null,
  comentarioGuardia: null,
  creadoEn: new Date(),
  usuario: { ...usuario },
  bicicleta: { ...bici(), fotoNombreArchivo: null },
  bicicletero: rack,
  validadoPorGuardia: { id: 'g1', nombre: 'Pedro Soto', correo: 'guardia@ubiobio.cl' }
});

const base = {
  guardiaId: 'g1',
  rol: RolUsuario.GUARDIA,
  correo: 'ana@alumnos.ubiobio.cl',
  tipo: TipoMovimiento.INGRESO,
  bicicleteroId: 'r1'
};

const personaNueva = {
  nombre: 'Nueva Persona Soto',
  correo: 'nueva.persona@alumnos.ubiobio.cl',
  rut: '11.111.111-1'
};

const datosBiciNueva = {
  crearBicicletaNueva: true,
  bicicletaDescripcion: 'Urbana azul',
  bicicletaMarca: 'Oxford',
  bicicletaModelo: 'Venus',
  bicicletaColor: 'Azul',
  bicicletaAro: '26',
  bicicletaNumeroSerie: 'SN1',
  bicicletaFotoUrl: 'data:image/jpeg;base64,AAAA'
};

beforeEach(() => {
  repo.ejecutarEnTransaccion.mockImplementation(((callback: (db: unknown) => unknown) =>
    callback({})) as never);
  repo.buscarIdentidadesManuales.mockResolvedValue([identidad]);
  repo.buscarUsuarioPorCriterios.mockResolvedValue(usuario as never);
  repo.buscarBicicletaParaGestionManual.mockResolvedValue(bici() as never);
  repo.buscarBicicletero.mockResolvedValue(rack as never);
  repo.buscarAsignacionActiva.mockResolvedValue({ id: 'a1' } as never);
  repo.contarOcupacion.mockResolvedValue(3);
  repo.moverBicicletaSiCoincide.mockResolvedValue({ count: 1 } as never);
  repo.crearMovimiento.mockResolvedValue({ id: 'm1' } as never);
  repo.buscarMovimientoCompleto.mockResolvedValue(movimiento('CONFIRMADO') as never);
  repo.crearBicicleta.mockResolvedValue(bici({ id: 'n1' }) as never);
});

describe('validaciones de la gestión manual', () => {
  it('exige correo o RUT', async () => {
    await expect(registrarGestionManual({ ...base, correo: undefined })).rejects.toMatchObject({
      statusCode: 400
    });
  });

  it('un retiro de alguien sin cuenta responde 404', async () => {
    repo.buscarIdentidadesManuales.mockResolvedValue([]);

    await expect(
      registrarGestionManual({ ...base, rut: '11.111.111-1', tipo: TipoMovimiento.RETIRO })
    ).rejects.toMatchObject({ statusCode: 404 });
  });

  it.each(['nombre', 'correo', 'rut'])('para crear a alguien nuevo exige %s', async (dato) => {
    repo.buscarIdentidadesManuales.mockResolvedValue([]);

    await expect(
      registrarGestionManual({ ...base, ...personaNueva, ...datosBiciNueva, [dato]: ' ' })
    ).rejects.toMatchObject({
      statusCode: 400,
      message:
        'Para registrar a una persona nueva debes indicar su nombre completo, correo institucional y RUT'
    });
    expect(repo.crearUsuario).not.toHaveBeenCalled();
  });

  it.each([
    [
      { nombre: 'Juan Pérez' },
      'Ingresa el nombre completo, con los dos apellidos y solo con letras'
    ],
    [
      { nombre: 'Juan 123 Soto' },
      'Ingresa el nombre completo, con los dos apellidos y solo con letras'
    ],
    [{ rut: '11.111.111-2' }, 'RUT inválido. Usa el formato con guion: xx.xxx.xxx-x'],
    [{ correo: 'nueva@gmail.com' }, 'Debes usar un correo @ubiobio.cl o @alumnos.ubiobio.cl']
  ])('a la persona nueva le aplica las reglas de Registrarse (%j)', async (dato, mensaje) => {
    repo.buscarIdentidadesManuales.mockResolvedValue([]);

    await expect(
      registrarGestionManual({ ...base, ...personaNueva, ...datosBiciNueva, ...dato })
    ).rejects.toMatchObject({ statusCode: 400, message: mensaje });
    expect(repo.crearUsuario).not.toHaveBeenCalled();
  });

  it('a quien ya tiene cuenta no le exige corregir el nombre guardado', async () => {
    await registrarGestionManual({ ...base, nombre: 'Ana' });

    expect(repo.crearMovimiento).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['solo coincide el correo', [identidad]],
    ['solo coincide el RUT', [{ ...identidad, correo: 'otra@ubiobio.cl', rut: '22.222.222-2' }]],
    ['coinciden dos personas', [identidad, { ...identidad, id: 'u2', rut: '22.222.222-2' }]]
  ] as const)('evita una asociación errónea si %s', async (_, coincidencias) => {
    repo.buscarIdentidadesManuales.mockResolvedValue([...coincidencias]);
    await expect(
      registrarGestionManual({ ...base, rut: '22.222.222-2', ...datosBiciNueva })
    ).rejects.toMatchObject({ statusCode: 409 });
    expect(repo.crearUsuario).not.toHaveBeenCalled();
    expect(repo.crearBicicleta).not.toHaveBeenCalled();
    expect(repo.crearMovimiento).not.toHaveBeenCalled();
    expect(enviarCorreo).not.toHaveBeenCalled();
  });

  it('impide movimientos y renovaciones sobre una cuenta desactivada', async () => {
    repo.buscarIdentidadesManuales.mockResolvedValue([{ ...identidad, cuentaActiva: false }]);
    await expect(registrarGestionManual(base)).rejects.toMatchObject({ statusCode: 409 });
    expect(renovarTokenRegistroParcial).not.toHaveBeenCalled();
    expect(repo.crearMovimiento).not.toHaveBeenCalled();
    expect(repo.crearUsuario).not.toHaveBeenCalled();
  });

  it('si la cuenta cambia durante el bloqueo, no crea otra ni registra un movimiento', async () => {
    repo.buscarUsuarioPorCriterios.mockResolvedValue(null);
    await expect(registrarGestionManual({ ...base, rut: '11111111-1' })).rejects.toMatchObject({
      statusCode: 409
    });
    expect(repo.bloquearUsuarioManual).toHaveBeenCalledWith(identidad.id, {});
    expect(repo.buscarUsuarioPorCriterios).toHaveBeenCalledWith([identidad], {});
    expect(repo.crearUsuario).not.toHaveBeenCalled();
    expect(repo.crearMovimiento).not.toHaveBeenCalled();
  });

  it('un registro parcial no puede retirar', async () => {
    repo.buscarUsuarioPorCriterios.mockResolvedValue({
      ...usuario,
      registroParcial: true
    } as never);

    await expect(
      registrarGestionManual({ ...base, tipo: TipoMovimiento.RETIRO })
    ).rejects.toMatchObject({ statusCode: 409 });
  });

  it('no permite elegir y crear bicicleta a la vez', async () => {
    await expect(
      registrarGestionManual({ ...base, ...datosBiciNueva, bicicletaId: 'b1' })
    ).rejects.toMatchObject({ statusCode: 400 });
  });

  it('un retiro sin bicicleta activa responde 404', async () => {
    repo.buscarBicicletaParaGestionManual.mockResolvedValue(null);

    await expect(
      registrarGestionManual({ ...base, tipo: TipoMovimiento.RETIRO })
    ).rejects.toMatchObject({ statusCode: 404 });
  });

  it('una bicicleta nueva necesita todos sus datos y foto', async () => {
    repo.buscarBicicletaParaGestionManual.mockResolvedValue(null);

    await expect(
      registrarGestionManual({ ...base, ...datosBiciNueva, bicicletaFotoUrl: undefined })
    ).rejects.toMatchObject({ statusCode: 400 });
  });
});

describe('bicicletero de la operación', () => {
  it('el guardia debe estar asignado al bicicletero', async () => {
    repo.buscarAsignacionActiva.mockResolvedValue(null);

    await expect(registrarGestionManual(base)).rejects.toMatchObject({ statusCode: 403 });
  });

  it('no opera en un bicicletero inactivo', async () => {
    repo.buscarBicicletero.mockResolvedValue({ ...rack, activo: false } as never);

    await expect(registrarGestionManual(base)).rejects.toMatchObject({ statusCode: 409 });
  });

  it('responde 404 si el bicicletero no existe', async () => {
    repo.buscarBicicletero.mockResolvedValue(null);

    await expect(registrarGestionManual(base)).rejects.toMatchObject({ statusCode: 404 });
  });

  it('sin bicicletero indicado usa la asignación del guardia', async () => {
    repo.buscarAsignacionActivaConBicicletero.mockResolvedValue({ bicicletero: rack } as never);

    await registrarGestionManual({ ...base, bicicleteroId: undefined });

    expect(repo.buscarBicicletero).toHaveBeenCalledWith('r1', {});
  });

  it('sin bicicletero ni asignación pide indicarlo', async () => {
    repo.buscarAsignacionActivaConBicicletero.mockResolvedValue(null);

    await expect(
      registrarGestionManual({ ...base, bicicleteroId: undefined })
    ).rejects.toMatchObject({ statusCode: 400 });
  });

  it('el administrador no necesita asignación', async () => {
    repo.buscarAsignacionActiva.mockResolvedValue(null);

    await registrarGestionManual({ ...base, rol: RolUsuario.ADMINISTRADOR });

    expect(repo.buscarAsignacionActiva).not.toHaveBeenCalled();
  });
});

describe('reglas del movimiento', () => {
  it('no ingresa una bicicleta que ya está dentro', async () => {
    repo.buscarBicicletaParaGestionManual.mockResolvedValue(
      bici({ dentroBicicletero: true, bicicleteroActualId: 'r1' }) as never
    );

    await expect(registrarGestionManual(base)).rejects.toMatchObject({ statusCode: 409 });
  });

  it('el retiro debe hacerse en el bicicletero donde ingresó', async () => {
    repo.buscarBicicletaParaGestionManual.mockResolvedValue(
      bici({ dentroBicicletero: true, bicicleteroActualId: 'r2' }) as never
    );

    await expect(
      registrarGestionManual({ ...base, tipo: TipoMovimiento.RETIRO })
    ).rejects.toMatchObject({ statusCode: 409 });
  });

  it('un bicicletero lleno no acepta ingresos', async () => {
    repo.contarOcupacion.mockResolvedValue(20);

    await expect(registrarGestionManual(base)).rejects.toMatchObject({ statusCode: 409 });
  });

  it('detecta si la bicicleta cambió de estado a la vez', async () => {
    repo.moverBicicletaSiCoincide.mockResolvedValue({ count: 0 } as never);

    await expect(registrarGestionManual(base)).rejects.toMatchObject({ statusCode: 409 });
  });
});

describe('registro del movimiento', () => {
  it('un ingreso confirmado mueve la bicicleta y actualiza la ocupación', async () => {
    const resultado = await registrarGestionManual({ ...base, comentario: '  sin novedad ' });

    expect(renovarTokenRegistroParcial).not.toHaveBeenCalled();
    expect(repo.crearMovimiento).toHaveBeenCalledWith(
      expect.objectContaining({
        estado: 'CONFIRMADO',
        origen: 'MANUAL',
        comentarioGuardia: 'sin novedad'
      }),
      {}
    );
    expect(repo.moverBicicletaSiCoincide).toHaveBeenCalledWith(
      'b1',
      false,
      null,
      { dentroBicicletero: true, bicicleteroActualId: 'r1' },
      {}
    );
    expect(emitirATodos).toHaveBeenCalledWith('bicicleteros');
    expect(resultado).toMatchObject({ id: 'm1', estado: 'CONFIRMADO' });
  });

  it.each([true, false])(
    'la respuesta indica si la persona tiene un registro parcial (%s)',
    async (registroParcial) => {
      repo.buscarMovimientoCompleto.mockResolvedValue({
        ...movimiento('CONFIRMADO'),
        usuario: { ...usuario, registroParcial }
      } as never);

      const { usuario: persona } = await registrarGestionManual(base);

      expect(persona.registroParcial).toBe(registroParcial);
    }
  );

  it('un retiro confirmado saca la bicicleta del bicicletero', async () => {
    repo.buscarBicicletaParaGestionManual.mockResolvedValue(
      bici({ dentroBicicletero: true, bicicleteroActualId: 'r1' }) as never
    );
    repo.buscarMovimientoCompleto.mockResolvedValue(movimiento('CONFIRMADO', 'RETIRO') as never);

    await registrarGestionManual({ ...base, tipo: TipoMovimiento.RETIRO });

    expect(repo.moverBicicletaSiCoincide).toHaveBeenCalledWith(
      'b1',
      true,
      'r1',
      { dentroBicicletero: false, bicicleteroActualId: null },
      {}
    );
  });

  it('una denegación queda registrada sin mover la bicicleta', async () => {
    repo.buscarBicicletaParaGestionManual.mockResolvedValue(
      bici({ dentroBicicletero: true, bicicleteroActualId: 'r1' }) as never
    );
    repo.buscarMovimientoCompleto.mockResolvedValue(movimiento('DENEGADO') as never);

    await registrarGestionManual({ ...base, denegar: true, motivo: 'Datos no coinciden' });

    expect(repo.crearMovimiento).toHaveBeenCalledWith(
      expect.objectContaining({ estado: 'DENEGADO', motivoDenegacion: 'Datos no coinciden' }),
      {}
    );
    expect(repo.moverBicicletaSiCoincide).not.toHaveBeenCalled();
  });

  it('una persona nueva queda con registro parcial y recibe el enlace', async () => {
    repo.buscarIdentidadesManuales.mockResolvedValue([]);
    repo.crearUsuario.mockResolvedValue({
      ...usuario,
      id: 'u9',
      correo: 'nueva.persona@alumnos.ubiobio.cl',
      registroParcial: true
    } as never);
    repo.buscarBicicletaParaGestionManual.mockResolvedValue(null);

    await registrarGestionManual({
      ...base,
      ...personaNueva,
      correo: 'Nueva.Persona@Alumnos.Ubiobio.cl',
      ...datosBiciNueva
    });

    expect(repo.crearUsuario).toHaveBeenCalledWith(
      expect.objectContaining({
        correo: 'nueva.persona@alumnos.ubiobio.cl',
        rol: RolUsuario.ESTUDIANTE,
        registroParcial: true,
        correoVerificado: false,
        nombre: 'Nueva Persona Soto'
      }),
      {}
    );
    expect(actualizar).not.toHaveBeenCalled();
    expect(repo.desactivarBicicletasDeUsuario).toHaveBeenCalledWith('u9', {});
    expect(repo.actualizarBicicleta).toHaveBeenCalledWith(
      'n1',
      expect.objectContaining({ fotoNombreArchivo: 'n1.jpg' }),
      {}
    );
    const enlace = (crearCorreoCompletarRegistro as jest.Mock).mock.calls[0][1] as string;
    expect(enlace).toMatch(/\/enlaces\/completar-registro\?token=[a-f0-9]{64}$/);
    expect(enviarCorreo).toHaveBeenCalledWith(
      expect.objectContaining({ para: 'nueva.persona@alumnos.ubiobio.cl' }),
      {}
    );
  });

  it('una persona nueva con el ingreso denegado queda sin enlace de activación', async () => {
    repo.buscarIdentidadesManuales.mockResolvedValue([]);
    repo.crearUsuario.mockResolvedValue({
      ...usuario,
      id: 'u9',
      correo: 'nueva.persona@alumnos.ubiobio.cl',
      registroParcial: true
    } as never);
    repo.buscarBicicletaParaGestionManual.mockResolvedValue(null);
    repo.buscarMovimientoCompleto.mockResolvedValue(movimiento('DENEGADO') as never);

    await registrarGestionManual({
      ...base,
      ...personaNueva,
      ...datosBiciNueva,
      denegar: true,
      motivo: 'Datos no coinciden'
    });

    expect(repo.crearUsuario).toHaveBeenCalledWith(
      expect.objectContaining({
        registroParcial: true,
        tokenVerificacionCorreo: null,
        tokenVerificacionCorreoExpiraEn: null
      }),
      {}
    );
    expect(repo.crearMovimiento).toHaveBeenCalledWith(
      expect.objectContaining({ estado: 'DENEGADO' }),
      {}
    );
    expect(renovarTokenRegistroParcial).not.toHaveBeenCalled();
    expect(crearCorreoCompletarRegistro).not.toHaveBeenCalled();
  });

  it('libera el correo y el RUT de una cuenta eliminada antes de registrar a la persona', async () => {
    repo.buscarIdentidadesManuales.mockResolvedValue([
      {
        id: 'eliminada-1',
        correo: personaNueva.correo,
        rut: '22.222.222-2',
        cuentaActiva: false,
        eliminadoEn: new Date()
      }
    ]);
    repo.crearUsuario.mockResolvedValue({
      ...usuario,
      ...personaNueva,
      id: 'u9',
      rol: RolUsuario.ESTUDIANTE,
      registroParcial: true
    } as never);
    repo.buscarBicicletaParaGestionManual.mockResolvedValue(null);

    await registrarGestionManual({ ...base, ...personaNueva, ...datosBiciNueva });

    expect(actualizar).toHaveBeenCalledTimes(1);
    expect(actualizar).toHaveBeenCalledWith(
      'eliminada-1',
      { correo: `${personaNueva.correo}.eliminado.eliminad`, rut: null },
      {}
    );
    expect(jest.mocked(actualizar).mock.invocationCallOrder[0]).toBeLessThan(
      repo.crearUsuario.mock.invocationCallOrder[0]
    );
    expect(registrarAuditoria).toHaveBeenCalledWith(
      {
        actorUsuarioId: 'g1',
        accion: 'REGISTRO_PARCIAL_CREADO',
        entidad: 'usuarios',
        entidadId: 'u9',
        datos: { rol: RolUsuario.ESTUDIANTE, identificadoresLiberados: ['eliminada-1'] }
      },
      {}
    );
  });

  it.each([
    ['una cuenta activa', { nombre: 'Ana Rojas', registroParcial: false }, 'Ana Rojas'],
    ['un registro parcial', { nombre: 'Registro pendiente', registroParcial: true }, undefined]
  ] as const)(
    'el comprobante de %s solo saluda con un nombre confirmado',
    async (_, cuenta, nombreSaludo) => {
      repo.buscarUsuarioPorCriterios.mockResolvedValue({ ...usuario, ...cuenta } as never);
      jest.mocked(renovarTokenRegistroParcial).mockResolvedValue({ count: 1 });
      repo.buscarMovimientoCompleto.mockResolvedValue({
        ...movimiento('CONFIRMADO'),
        usuario: { ...usuario, ...cuenta }
      } as never);

      await registrarGestionManual(base);

      expect(jest.mocked(crearCorreoMovimiento).mock.calls[0][0].nombre).toBe(nombreSaludo);
    }
  );

  it('a un registro parcial que ingresa se le renueva el enlace', async () => {
    repo.buscarUsuarioPorCriterios.mockResolvedValue({
      ...usuario,
      registroParcial: true
    } as never);
    jest.mocked(renovarTokenRegistroParcial).mockResolvedValue({ count: 1 });

    await registrarGestionManual(base);

    expect(renovarTokenRegistroParcial).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'u1', registroParcial: true }),
      expect.any(String),
      expect.any(Date),
      {}
    );
    expect(crearCorreoCompletarRegistro).toHaveBeenCalledWith(
      'ana@alumnos.ubiobio.cl',
      expect.stringContaining('/enlaces/completar-registro?token=')
    );
  });

  it('no envía otro enlace si la renovación perdió la carrera con la activación', async () => {
    repo.buscarUsuarioPorCriterios.mockResolvedValue({
      ...usuario,
      registroParcial: true
    } as never);
    jest.mocked(renovarTokenRegistroParcial).mockResolvedValue({ count: 0 });
    await registrarGestionManual(base);
    expect(renovarTokenRegistroParcial).toHaveBeenCalledTimes(1);
    expect(crearCorreoCompletarRegistro).not.toHaveBeenCalled();
  });

  it('conserva un enlace recién emitido sin impedir un ingreso válido', async () => {
    repo.buscarUsuarioPorCriterios.mockResolvedValue({
      ...usuario,
      registroParcial: true,
      tokenVerificacionCorreo: 'hash-anterior',
      tokenVerificacionCorreoExpiraEn: new Date(Date.now() + 24 * 60 * 60 * 1000)
    } as never);
    await registrarGestionManual(base);
    expect(repo.crearMovimiento).toHaveBeenCalledTimes(1);
    expect(renovarTokenRegistroParcial).not.toHaveBeenCalled();
    expect(crearCorreoCompletarRegistro).not.toHaveBeenCalled();
  });

  it('un ingreso denegado no reemplaza el enlace de una cuenta parcial', async () => {
    repo.buscarUsuarioPorCriterios.mockResolvedValue({
      ...usuario,
      registroParcial: true
    } as never);
    repo.buscarMovimientoCompleto.mockResolvedValue(movimiento('DENEGADO') as never);
    await registrarGestionManual({ ...base, denegar: true, motivo: 'Datos no coinciden' });
    expect(renovarTokenRegistroParcial).not.toHaveBeenCalled();
    expect(crearCorreoCompletarRegistro).not.toHaveBeenCalled();
  });
});
