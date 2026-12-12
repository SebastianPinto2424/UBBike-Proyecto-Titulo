import '../apoyo/configurar-entorno';
import {
  ENCABEZADOS_REPORTE,
  detalleBicicleta,
  filaReporte,
  metodoMovimiento,
  resumirFiltrosReporte,
  totalMovimientos
} from '../../src/modulos/historial/exportacion.formato';
import { crearDefinicionPdf, textoDibujable } from '../../src/modulos/historial/exportacion.pdf';
import type { MovimientoExportacion } from '../../src/modulos/historial/historial.repositorio';

type Celda = string | { text: string };
type Tabla = { table: { widths: string[]; body: Celda[][] } };
type Pie = { columns: Array<{ text: string }> };

const movimiento = {
  id: 'mov-1',
  tipo: 'RETIRO',
  estado: 'DENEGADO',
  origen: 'MANUAL',
  motivoDenegacion: 'No coincide la bicicleta',
  comentarioGuardia: null,
  creadoEn: new Date('2026-12-11T02:30:00.000Z'),
  usuarioId: 'user-1',
  validadoPorGuardiaId: 'guardia-1',
  usuario: {
    id: 'user-1',
    nombre: 'Ana Pérez',
    correo: 'ana@alumnos.ubiobio.cl',
    rut: null,
    rol: 'ESTUDIANTE',
    correoVerificado: true,
    cuentaActiva: true,
    creadoEn: new Date('2026-03-10T09:00:00.000Z')
  },
  bicicleta: {
    id: 'bici-1',
    descripcion: 'Urbana \u{1F6B2}',
    marca: 'Oxford',
    modelo: null,
    color: 'Rojo',
    aro: '26',
    numeroSerie: null,
    activa: true,
    dentroBicicletero: false,
    creadoEn: new Date('2026-04-02T15:30:00.000Z')
  },
  bicicletero: { id: 'bic-1', nombre: 'Biblioteca', ubicacion: 'Central' },
  validadoPorGuardia: {
    id: 'guardia-1',
    nombre: 'Guardia Turno',
    correo: 'guardia@ubiobio.cl',
    rut: '22.222.222-2'
  }
} as unknown as MovimientoExportacion;

const definicion = (movimientos: MovimientoExportacion[]) =>
  crearDefinicionPdf({
    movimientos,
    resumenFiltros: 'Período: Semana',
    generadoPor: 'Carla Central',
    generadoEn: new Date('2026-12-11T03:00:00.000Z')
  });

const contenido = (movimientos: MovimientoExportacion[]) =>
  definicion(movimientos).content as unknown as Array<{ text: unknown } & Partial<Tabla>>;

describe('filas del reporte de movimientos', () => {
  it('muestra la fecha y la hora de Chile aunque el movimiento sea de otro dia en UTC', () => {
    const fila = filaReporte(movimiento);

    expect(fila).toEqual([
      'Retiro',
      'Denegado',
      '10/12/2026',
      '23:30',
      'Ana Pérez',
      'ana@alumnos.ubiobio.cl',
      'Sin RUT',
      'Urbana \u{1F6B2}',
      'Oxford · Rojo · aro 26',
      '-',
      'Biblioteca',
      'Guardia Turno',
      'guardia@ubiobio.cl',
      'Manual'
    ]);
    expect(fila).toHaveLength(ENCABEZADOS_REPORTE.length);
  });

  it('usa el horario de invierno de Chile antes de septiembre', () => {
    const fila = filaReporte({ ...movimiento, creadoEn: new Date('2026-07-15T12:05:00.000Z') });

    expect(fila.slice(2, 4)).toEqual(['15/07/2026', '08:05']);
  });

  it('indica autorregistro cuando el guardia valido su propia bicicleta', () => {
    const fila = filaReporte({ ...movimiento, usuarioId: 'guardia-1', origen: 'QR' });

    expect(fila.at(-1)).toBe('Autorregistro');
  });

  it('muestra el origen tal cual cuando no tiene etiqueta', () => {
    expect(
      metodoMovimiento({ ...movimiento, origen: 'NFC' } as unknown as MovimientoExportacion)
    ).toBe('NFC');
  });

  it('arma el detalle solo con los datos informados de la bicicleta', () => {
    expect(detalleBicicleta(movimiento.bicicleta)).toBe('Oxford · Rojo · aro 26');
    expect(detalleBicicleta({ ...movimiento.bicicleta, marca: ' ', color: null, aro: null })).toBe(
      '-'
    );
  });

  it('escribe el total con separador de miles y en singular cuando corresponde', () => {
    expect(totalMovimientos(1)).toBe('1 movimiento');
    expect(totalMovimientos(0)).toBe('0 movimientos');
    expect(totalMovimientos(1234)).toBe('1.234 movimientos');
  });
});

describe('resumen de filtros del reporte', () => {
  it('describe una consulta sin filtros', () => {
    expect(resumirFiltrosReporte({}, {})).toBe(
      'Período: Todo el historial | Tipo: Todos | Resultado: Todos | Método: Todos | Bicicletero: Todos | Guardia: Todos'
    );
  });

  it('usa los nombres del bicicletero y del guardia y muestra la busqueda', () => {
    const resumen = resumirFiltrosReporte(
      {
        periodo: 'SEMANA',
        tipo: 'INGRESO',
        estado: 'CONFIRMADO',
        origen: 'AUTORREGISTRO',
        bicicleteroId: 'bic-1',
        guardiaId: 'guardia-1',
        q: ' ana '
      },
      { bicicletero: 'Biblioteca', guardia: 'Guardia Turno' }
    );

    expect(resumen).toBe(
      'Período: Semana | Tipo: Ingresos | Resultado: Confirmados | Método: Autorregistro | Bicicletero: Biblioteca | Guardia: Guardia Turno | Búsqueda: "ana"'
    );
  });

  it('muestra el rango de fechas y omite el periodo que el rango reemplaza', () => {
    const resumen = resumirFiltrosReporte(
      { periodo: 'MES', desde: '2026-12-01', hasta: '2026-12-11' },
      {}
    );

    expect(resumen.startsWith('Desde: 01/12/2026 | Hasta: 11/12/2026 | Tipo')).toBe(true);
  });

  it('mantiene el periodo cuando solo se indica la fecha final', () => {
    expect(resumirFiltrosReporte({ periodo: 'ANIO', hasta: '2026-12-11' }, {})).toMatch(
      /^Período: Año \| Hasta: 11\/12\/2026 \|/
    );
  });

  it('muestra tal cual un filtro que no tiene etiqueta', () => {
    expect(resumirFiltrosReporte({ tipo: 'TRASLADO' }, {})).toContain('Tipo: TRASLADO');
  });

  it('avisa el filtro aunque no encuentre el nombre y muestra el alcance propio', () => {
    const resumen = resumirFiltrosReporte(
      { bicicleteroId: 'bic-x', guardiaId: 'guardia-x', alcance: 'PROPIO' },
      {}
    );

    expect(resumen).toContain('Bicicletero: Bicicletero seleccionado');
    expect(resumen).toContain('Alcance: Solo mis movimientos');
    expect(resumen).not.toContain('Guardia:');
  });
});

describe('documento pdf del reporte', () => {
  it('cambia por un signo de pregunta lo que Helvetica no puede dibujar', () => {
    expect(textoDibujable('Ñandú, pingüino y € — ok')).toBe('Ñandú, pingüino y € — ok');
    expect(textoDibujable('Bici \u{1F6B2}')).toBe('Bici ?');
    expect(textoDibujable('Łukasz')).toBe('?ukasz');
    expect(textoDibujable('Ștefan Ă')).toBe('Stefan A');
    expect(textoDibujable('a\tb\nc')).toBe('a b c');
    expect(textoDibujable('\u{1F44D}\u{1F3FD}\u{200D}')).toBe('??');
  });

  it('repite los encabezados y limpia el texto de cada fila', () => {
    const tabla = contenido([movimiento]).at(-1) as Tabla;
    const [encabezados, fila] = tabla.table.body;

    expect(encabezados.map((celda) => (celda as { text: string }).text)).toEqual(
      ENCABEZADOS_REPORTE
    );
    expect(fila[7]).toBe('Urbana ?');
    expect(tabla.table.widths).toHaveLength(ENCABEZADOS_REPORTE.length);
    expect(
      tabla.table.widths.reduce((suma, ancho) => suma + parseFloat(ancho), 0)
    ).toBeLessThanOrEqual(100);
  });

  it('indica quien lo genero, cuando, los filtros y el total', () => {
    const [titulo, generado, filtros, total] = contenido([movimiento]);

    expect(titulo.text).toBe('Reporte de movimientos UBBike');
    expect(generado.text).toBe('Generado el 11/12/2026 a las 00:00 por Carla Central');
    expect(filtros.text).toEqual([{ text: 'Filtros: ', bold: true }, 'Período: Semana']);
    expect(total.text).toEqual([{ text: 'Total: ', bold: true }, '1 movimiento']);
  });

  it('numera las paginas en el pie', () => {
    const pie = (definicion([movimiento]).footer as (pagina: number, total: number) => Pie)(2, 5);

    expect(pie.columns.map((columna) => columna.text)).toEqual([
      'UBBike · Universidad del Bío-Bío',
      'Página 2 de 5'
    ]);
  });

  it('explica que no hay movimientos en vez de dibujar una tabla vacia', () => {
    expect(contenido([]).at(-1)).toEqual(
      expect.objectContaining({ text: 'No hay movimientos para los filtros seleccionados.' })
    );
  });

  it('crea anchos nuevos en cada documento porque pdfmake los modifica', () => {
    const primera = contenido([movimiento]).at(-1) as Tabla;
    const segunda = contenido([movimiento]).at(-1) as Tabla;

    expect(primera.table.widths).not.toBe(segunda.table.widths);
  });
});
