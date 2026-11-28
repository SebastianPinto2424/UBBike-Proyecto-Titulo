import 'package:flutter_test/flutter_test.dart';

import 'package:ubbike/shared/modelos/movimiento_app.dart';
import 'package:ubbike/features/historial/presentation/exportacion_reporte.dart';

MovimientoApp _movimiento({
  String? marca,
  String? guardiaCorreo = 'guardia@ubiobio.cl',
  bool autorregistro = false,
}) =>
    MovimientoApp(
      id: 'mov-1',
      tipo: 'INGRESO',
      estado: 'CONFIRMADO',
      origen: 'QR',
      creadoEn: DateTime(2026, 9, 23, 16, 35),
      usuarioNombre: 'Camila Fernanda Rojas Fuentes',
      usuarioCorreo: 'camila.rojas@alumnos.ubiobio.cl',
      usuarioRut: '11.111.111-1',
      bicicletaDescripcion: 'bicicleta de hombre',
      bicicletaMarca: marca,
      bicicletaModelo: 'mtb',
      bicicletaColor: 'Amarillo',
      bicicletaAro: '27.5',
      bicicletaNumeroSerie: 'SERIE-PRUEBA-001',
      bicicleteroNombre: 'Bicicletero cercano a la FACE',
      guardiaNombre: 'Valentina Antonia Soto Riquelme',
      guardiaCorreo: guardiaCorreo,
      autorregistro: autorregistro,
    );

void main() {
  test('cada fila tiene exactamente una celda por encabezado', () {
    final fila = filaReporte(_movimiento(marca: 'Oxford'));

    expect(fila.length, encabezadosReporte.length);
  });

  test('fecha y hora van en columnas separadas', () {
    final fila = filaReporte(_movimiento(marca: 'Oxford'));

    expect(fila[encabezadosReporte.indexOf('Fecha')], contains('23'));
    expect(fila[encabezadosReporte.indexOf('Hora')], contains('16:35'));
  });

  test('la ficha de la bicicleta va junta en una celda', () {
    final fila = filaReporte(_movimiento(marca: 'Oxford'));
    final detalle = fila[encabezadosReporte.indexOf('Detalle bicicleta')];

    expect(detalle, 'Oxford · mtb · Amarillo · aro 27.5');
  });

  test('los datos faltantes no dejan la celda vacía', () {
    final fila = filaReporte(_movimiento(marca: null, guardiaCorreo: null));

    expect(fila[encabezadosReporte.indexOf('Detalle bicicleta')],
        'mtb · Amarillo · aro 27.5');
    expect(fila[encabezadosReporte.indexOf('Correo guardia')], '-');
    expect(fila.every((celda) => celda.isNotEmpty), isTrue);
  });

  test('el reporte sigue incluyendo la ficha del guardia', () {
    for (final titulo in [
      'Detalle bicicleta',
      'N° de serie',
      'Guardia',
      'Correo guardia',
    ]) {
      expect(encabezadosReporte, contains(titulo));
    }
  });

  test('el método distingue el autorregistro del guardia', () {
    final metodo = encabezadosReporte.indexOf('Método');

    expect(filaReporte(_movimiento(marca: 'Oxford'))[metodo], 'QR');
    expect(
      filaReporte(_movimiento(marca: 'Oxford', autorregistro: true))[metodo],
      'Autorregistro',
    );
  });

  test('entra en A4: no más de 14 columnas', () {
    expect(encabezadosReporte.length, lessThanOrEqualTo(14));
  });

  test('las columnas solo del Excel no se repiten en la tabla', () {
    for (final extra in columnasSoloExcel) {
      expect(encabezadosReporte, isNot(contains(extra)));
    }
  });
}
