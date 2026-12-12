import '../apoyo/configurar-entorno';

jest.mock('../../src/modulos/historial/historial.servicio', () => ({
  listarMovimientos: jest.fn(),
  listarMovimientosParaExportar: jest.fn(),
  opcionesHistorial: jest.fn(),
  resumenHistorial: jest.fn()
}));

jest.mock('../../src/modulos/historial/historial.repositorio', () => ({
  buscarNombresUsuarios: jest.fn(),
  buscarNombresBicicleteros: jest.fn()
}));

jest.mock('../../src/modulos/auditoria/auditoria.servicio', () => ({
  registrarAuditoria: jest.fn()
}));

import { ejecutarDescarga } from '../apoyo/descarga-simulada';
import { registrarAuditoria } from '../../src/modulos/auditoria/auditoria.servicio';
import * as exportacionPdf from '../../src/modulos/historial/exportacion.pdf';
import { LIMITE_EXPORTACION_PDF } from '../../src/modulos/historial/exportacion.servicio';
import { exportarPdf } from '../../src/modulos/historial/historial.controlador';
import * as historialRepositorio from '../../src/modulos/historial/historial.repositorio';
import { listarMovimientosParaExportar } from '../../src/modulos/historial/historial.servicio';
import { RolUsuario } from '../../src/modulos/usuarios/rol-usuario';

const repo = historialRepositorio as jest.Mocked<typeof historialRepositorio>;

const movimiento = {
  id: 'mov-1',
  tipo: 'INGRESO',
  estado: 'CONFIRMADO',
  origen: 'QR',
  motivoDenegacion: null,
  comentarioGuardia: null,
  creadoEn: new Date('2026-09-01T12:00:00.000Z'),
  usuarioId: 'user-2',
  validadoPorGuardiaId: 'guardia-1',
  usuario: {
    id: 'user-2',
    nombre: 'Ana Pérez',
    correo: 'ana@alumnos.ubiobio.cl',
    rut: '11.111.111-1',
    rol: 'ESTUDIANTE',
    correoVerificado: true,
    cuentaActiva: true,
    creadoEn: new Date('2026-03-10T09:00:00.000Z')
  },
  bicicleta: {
    id: 'bici-1',
    descripcion: 'Bicicleta roja',
    marca: 'Oxford',
    modelo: 'Cuya',
    color: 'Rojo',
    aro: '26',
    numeroSerie: 'SN-12345',
    activa: true,
    dentroBicicletero: true,
    creadoEn: new Date('2026-04-02T15:30:00.000Z')
  },
  bicicletero: { id: 'bic-1', nombre: 'Bicicletero cercano a la FACE', ubicacion: 'FACE' },
  validadoPorGuardia: {
    id: 'guardia-1',
    nombre: 'Guardia Turno',
    correo: 'guardia@ubiobio.cl',
    rut: '22.222.222-2'
  }
};

const ejecutarExportacion = (rol: string, query?: Record<string, string>) =>
  ejecutarDescarga(exportarPdf, rol, query);

const contarPaginas = (contenido: Buffer) =>
  (contenido.toString('latin1').match(/\/Type \/Page\b(?!s)/g) ?? []).length;

describe('exportacion del historial a PDF', () => {
  beforeEach(() => {
    (listarMovimientosParaExportar as jest.Mock).mockResolvedValue([movimiento]);
    repo.buscarNombresUsuarios.mockResolvedValue([
      { id: 'user-1', nombre: 'Carla Central' },
      { id: 'guardia-1', nombre: 'Guardia Turno' }
    ]);
    repo.buscarNombresBicicleteros.mockResolvedValue([
      { id: 'bic-1', nombre: 'Bicicletero cercano a la FACE' }
    ]);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('responde un pdf real con el tipo, el nombre y la cabecera sin cache', async () => {
    const { res, error } = await ejecutarExportacion(RolUsuario.ADMIN_CENTRAL);

    expect(error).toBeUndefined();
    expect(res.cabeceras['Content-Type']).toBe('application/pdf');
    expect(res.cabeceras['Cache-Control']).toBe('no-store');
    expect(res.adjunto).toBe('historial-movimientos-ubbike.pdf');

    const contenido = res.enviado!;
    expect(contenido.subarray(0, 5).toString()).toBe('%PDF-');
    expect(contenido.toString('latin1').trimEnd().endsWith('%%EOF')).toBe(true);
    expect(contenido.toString('latin1')).toContain('(Reporte de movimientos UBBike)');
    expect(contarPaginas(contenido)).toBe(1);
  });

  it('reparte muchos movimientos en varias paginas', async () => {
    (listarMovimientosParaExportar as jest.Mock).mockResolvedValue(
      Array.from({ length: 120 }, (_, indice) => ({ ...movimiento, id: `mov-${indice}` }))
    );

    const { res } = await ejecutarExportacion(RolUsuario.ADMINISTRADOR);

    expect(contarPaginas(res.enviado!)).toBeGreaterThan(1);
  });

  it('pide un movimiento mas que el tope para saber si la consulta lo supera', async () => {
    await ejecutarExportacion(RolUsuario.ADMIN_CENTRAL, { periodo: 'MES' });

    expect(listarMovimientosParaExportar).toHaveBeenCalledWith(
      expect.objectContaining({ periodo: 'MES', limite: LIMITE_EXPORTACION_PDF + 1 })
    );
  });

  it('acepta justo el tope del pdf y lo genera con todos los movimientos', async () => {
    (listarMovimientosParaExportar as jest.Mock).mockResolvedValue(
      Array.from({ length: LIMITE_EXPORTACION_PDF }, (_, indice) => ({
        ...movimiento,
        id: `mov-${indice}`
      }))
    );
    const generar = jest
      .spyOn(exportacionPdf, 'crearPdfMovimientos')
      .mockResolvedValueOnce(Buffer.from('%PDF-1.7 prueba'));

    const { res, error } = await ejecutarExportacion(RolUsuario.ADMIN_CENTRAL);

    expect(error).toBeUndefined();
    expect(generar.mock.calls[0][0].movimientos).toHaveLength(LIMITE_EXPORTACION_PDF);
    expect(res.enviado).toEqual(Buffer.from('%PDF-1.7 prueba'));
    expect(registrarAuditoria).toHaveBeenCalledWith(
      expect.objectContaining({
        datos: expect.objectContaining({ formato: 'PDF', total: LIMITE_EXPORTACION_PDF })
      })
    );
  });

  it('rechaza con 400 una consulta que supera el tope del pdf y no la registra', async () => {
    (listarMovimientosParaExportar as jest.Mock).mockResolvedValue(
      Array.from({ length: LIMITE_EXPORTACION_PDF + 1 }, () => movimiento)
    );

    const { res, error } = await ejecutarExportacion(RolUsuario.ADMIN_CENTRAL);

    expect(error).toEqual(
      expect.objectContaining({
        statusCode: 400,
        message: 'El PDF admite hasta 1.000 movimientos. Acota los filtros o exporta a Excel.'
      })
    );
    expect(res.enviado).toBeUndefined();
    expect(registrarAuditoria).not.toHaveBeenCalled();
  });

  it('registra la exportacion con el formato, el total y los filtros usados', async () => {
    await ejecutarExportacion(RolUsuario.ADMIN_CENTRAL, {
      periodo: 'SEMANA',
      bicicleteroId: 'bic-1',
      guardiaId: 'guardia-1',
      q: 'ana'
    });

    expect(repo.buscarNombresUsuarios).toHaveBeenCalledWith(['user-1', 'guardia-1']);
    expect(repo.buscarNombresBicicleteros).toHaveBeenCalledWith(['bic-1']);
    expect(registrarAuditoria).toHaveBeenCalledWith({
      actorUsuarioId: 'user-1',
      accion: 'HISTORIAL_EXPORTADO',
      entidad: 'movimientos',
      ip: '10.0.0.5',
      userAgent: 'agente-prueba',
      datos: {
        formato: 'PDF',
        total: 1,
        filtros: { periodo: 'SEMANA', bicicleteroId: 'bic-1', guardiaId: 'guardia-1', q: 'ana' }
      }
    });
  });

  it('identifica a quien genera el pdf y a los filtros por su nombre', async () => {
    const generar = jest.spyOn(exportacionPdf, 'crearPdfMovimientos');

    await ejecutarExportacion(RolUsuario.ADMIN_CENTRAL, {
      bicicleteroId: 'bic-1',
      guardiaId: 'guardia-1'
    });

    expect(generar).toHaveBeenCalledWith(
      expect.objectContaining({
        generadoPor: 'Carla Central',
        resumenFiltros: expect.stringContaining(
          'Bicicletero: Bicicletero cercano a la FACE | Guardia: Guardia Turno'
        )
      })
    );
  });

  it('firma el pdf como la administracion si no encuentra el nombre de quien exporta', async () => {
    repo.buscarNombresUsuarios.mockResolvedValue([]);
    const generar = jest.spyOn(exportacionPdf, 'crearPdfMovimientos');

    const { error } = await ejecutarExportacion(RolUsuario.ADMINISTRADOR);

    expect(error).toBeUndefined();
    expect(generar).toHaveBeenCalledWith(
      expect.objectContaining({ generadoPor: 'Administración UBBike' })
    );
  });

  it('no registra la exportacion si el pdf no se pudo generar', async () => {
    const generar = jest
      .spyOn(exportacionPdf, 'crearPdfMovimientos')
      .mockRejectedValueOnce(new Error('pdfmake no pudo dibujar la tabla'));

    const { res, error } = await ejecutarExportacion(RolUsuario.ADMIN_CENTRAL);

    expect(generar).toHaveBeenCalledTimes(1);
    expect(error).toEqual(new Error('pdfmake no pudo dibujar la tabla'));
    expect(res.enviado).toBeUndefined();
    expect(registrarAuditoria).not.toHaveBeenCalled();
  });

  it.each([RolUsuario.GUARDIA, RolUsuario.ESTUDIANTE, RolUsuario.FUNCIONARIO])(
    'rechaza con 403 la exportacion de %s sin consultar movimientos',
    async (rol) => {
      const { error } = await ejecutarExportacion(rol);

      expect(error).toEqual(
        expect.objectContaining({
          statusCode: 403,
          message: 'Solo la administración puede exportar el historial'
        })
      );
      expect(listarMovimientosParaExportar).not.toHaveBeenCalled();
      expect(registrarAuditoria).not.toHaveBeenCalled();
    }
  );
});
