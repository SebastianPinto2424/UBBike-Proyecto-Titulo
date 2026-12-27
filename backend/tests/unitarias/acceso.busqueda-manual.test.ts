import '../apoyo/configurar-entorno';

jest.mock('../../src/modulos/acceso/operaciones/acceso.repositorio', () => ({
  buscarIdentidadesManuales: jest.fn(),
  buscarUsuarioGestionManual: jest.fn()
}));

import * as accesoRepositorio from '../../src/modulos/acceso/operaciones/acceso.repositorio';
import { buscarCoincidenciaGestionManual } from '../../src/modulos/acceso/operaciones/gestion-manual.servicio';
import { RolUsuario } from '../../src/modulos/usuarios/rol-usuario';

const repo = accesoRepositorio as jest.Mocked<typeof accesoRepositorio>;
const identidad = {
  id: 'u1',
  correo: 'ana@alumnos.ubiobio.cl',
  rut: '11.111.111-1',
  cuentaActiva: true,
  eliminadoEn: null
};
const guardia = { guardiaId: 'guardia-1', rol: RolUsuario.GUARDIA };

describe('buscarCoincidenciaGestionManual', () => {
  it('exige correo o RUT', async () => {
    await expect(
      buscarCoincidenciaGestionManual({
        guardiaId: 'guardia-1',
        rol: RolUsuario.GUARDIA,
        correo: ' ',
        rut: ''
      })
    ).rejects.toMatchObject({
      statusCode: 400
    });
    expect(repo.buscarIdentidadesManuales).not.toHaveBeenCalled();
  });

  it('normaliza el correo y busca todas las variantes del RUT', async () => {
    repo.buscarIdentidadesManuales.mockResolvedValue([]);

    await expect(
      buscarCoincidenciaGestionManual({
        guardiaId: 'guardia-1',
        rol: RolUsuario.GUARDIA,
        correo: ' Ana@Alumnos.UBiobio.cl ',
        rut: '11111111-1'
      })
    ).resolves.toBeNull();

    const criterios = repo.buscarIdentidadesManuales.mock.calls[0][0];
    expect(criterios[0]).toEqual({ correo: 'ana@alumnos.ubiobio.cl' });
    expect(criterios.length).toBeGreaterThan(1);
    expect(criterios.slice(1).every((criterio) => 'rut' in criterio)).toBe(true);
  });

  it.each([
    [
      'el correo es de otra cuenta',
      [{ ...identidad, rut: '22.222.222-2' }],
      'El correo ya está registrado, pero el RUT no coincide. Revisa los datos.'
    ],
    [
      'la cuenta del correo no tiene RUT',
      [{ ...identidad, rut: null }],
      'El correo ya está registrado, pero el RUT no coincide. Revisa los datos.'
    ],
    [
      'el RUT es de otra cuenta',
      [{ ...identidad, correo: 'otra@ubiobio.cl' }],
      'El RUT ya está registrado, pero el correo no coincide. Revisa los datos.'
    ],
    [
      'cada dato es de una cuenta distinta',
      [
        { ...identidad, rut: '22.222.222-2' },
        { ...identidad, id: 'u2', correo: 'otra@ubiobio.cl' }
      ],
      'El correo y el RUT pertenecen a cuentas distintas. Revisa los datos.'
    ],
    [
      'la cuenta está desactivada',
      [{ ...identidad, cuentaActiva: false }],
      'La cuenta no está habilitada. Solicita apoyo a administración.'
    ]
  ] as const)('no expone datos e indica qué revisar si %s', async (_, coincidencias, mensaje) => {
    repo.buscarIdentidadesManuales.mockResolvedValue([...coincidencias]);
    await expect(
      buscarCoincidenciaGestionManual({ ...guardia, correo: identidad.correo, rut: identidad.rut })
    ).rejects.toMatchObject({ statusCode: 409, message: mensaje });
    expect(repo.buscarUsuarioGestionManual).not.toHaveBeenCalled();
  });

  it('una cuenta eliminada no se muestra y permite registrar de nuevo a la persona', async () => {
    repo.buscarIdentidadesManuales.mockResolvedValue([
      { ...identidad, rut: '22.222.222-2', cuentaActiva: false, eliminadoEn: new Date() }
    ]);
    await expect(
      buscarCoincidenciaGestionManual({ ...guardia, correo: identidad.correo, rut: identidad.rut })
    ).resolves.toBeNull();
    expect(repo.buscarUsuarioGestionManual).not.toHaveBeenCalled();
  });

  it('una cuenta eliminada no oculta que el otro dato es de una cuenta vigente', async () => {
    repo.buscarIdentidadesManuales.mockResolvedValue([
      { ...identidad, rut: null, cuentaActiva: false, eliminadoEn: new Date() },
      { ...identidad, id: 'u2', correo: 'otra@ubiobio.cl' }
    ]);
    await expect(
      buscarCoincidenciaGestionManual({ ...guardia, correo: identidad.correo, rut: identidad.rut })
    ).rejects.toMatchObject({
      statusCode: 409,
      message: 'El RUT ya está registrado, pero el correo no coincide. Revisa los datos.'
    });
  });

  it('evita presentar datos de una cuenta que cambió entre las dos lecturas', async () => {
    repo.buscarIdentidadesManuales.mockResolvedValue([identidad]);
    repo.buscarUsuarioGestionManual.mockResolvedValue(null);
    await expect(
      buscarCoincidenciaGestionManual({ ...guardia, rut: '111111111' })
    ).rejects.toMatchObject({ statusCode: 409 });
    expect(repo.buscarUsuarioGestionManual).toHaveBeenCalledWith(identidad);
  });

  it('entrega la persona y sus bicicletas sin datos internos', async () => {
    repo.buscarIdentidadesManuales.mockResolvedValue([identidad]);
    repo.buscarUsuarioGestionManual.mockResolvedValue({
      id: 'u1',
      nombre: 'Ana Rojas',
      correo: 'ana@alumnos.ubiobio.cl',
      rut: '11.111.111-1',
      rol: 'ESTUDIANTE',
      correoVerificado: true,
      registroParcial: false,
      cuentaActiva: true,
      contrasenaHash: 'secreto',
      bicicletas: [
        {
          id: 'b1',
          descripcion: 'Urbana azul',
          marca: 'Oxford',
          modelo: null,
          color: 'Azul',
          aro: '26',
          numeroSerie: 'SN1',
          fotoUrl: null,
          activa: true,
          dentroBicicletero: true,
          bicicleteroActual: { id: 'r1', nombre: 'Biblioteca Central', capacidad: 20 }
        }
      ]
    } as never);

    const resultado = await buscarCoincidenciaGestionManual({
      guardiaId: 'guardia-1',
      rol: RolUsuario.GUARDIA,
      correo: ' Ana@Alumnos.Ubiobio.cl ',
      rut: '11111111-1'
    });

    expect(resultado?.usuario).not.toHaveProperty('contrasenaHash');
    expect(resultado?.usuario.nombre).toBe('Ana Rojas');
    expect(resultado?.bicicletas[0]).toMatchObject({
      id: 'b1',
      dentroBicicletero: true,
      bicicleteroActual: { id: 'r1', nombre: 'Biblioteca Central' }
    });
  });

  it('un administrador no puede buscarse a sí mismo para registrar su propia bicicleta', async () => {
    repo.buscarIdentidadesManuales.mockResolvedValue([
      { ...identidad, id: 'admin-1', correo: 'admin@ubiobio.cl' }
    ]);

    await expect(
      buscarCoincidenciaGestionManual({
        guardiaId: 'admin-1',
        rol: RolUsuario.ADMINISTRADOR,
        correo: 'admin@ubiobio.cl'
      })
    ).rejects.toMatchObject({ statusCode: 403 });
  });

  it('el guardia sí puede buscarse a sí mismo para registrar su propia bicicleta', async () => {
    repo.buscarIdentidadesManuales.mockResolvedValue([
      { ...identidad, id: 'guardia-1', correo: 'guardia@ubiobio.cl', rut: '13.333.333-3' }
    ]);
    repo.buscarUsuarioGestionManual.mockResolvedValue({
      id: 'guardia-1',
      nombre: 'Guardia Bicicletero',
      correo: 'guardia@ubiobio.cl',
      rut: '13.333.333-3',
      rol: 'GUARDIA',
      correoVerificado: true,
      registroParcial: false,
      cuentaActiva: true,
      bicicletas: []
    } as never);

    const resultado = await buscarCoincidenciaGestionManual({
      guardiaId: 'guardia-1',
      rol: RolUsuario.GUARDIA,
      correo: 'guardia@ubiobio.cl'
    });

    expect(resultado?.usuario.id).toBe('guardia-1');
  });
});
