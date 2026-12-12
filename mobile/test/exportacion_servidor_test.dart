import 'dart:convert';
import 'dart:typed_data';

import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:ubbike/core/servicios/cliente_api.dart';
import 'package:ubbike/core/servicios/excepcion_api.dart';
import 'package:ubbike/features/historial/data/formato_reporte.dart';
import 'package:ubbike/features/historial/data/historial_api.dart';

void main() {
  late List<http.Request> solicitudes;

  HistorialApi crearApi(http.Response Function(http.Request) responder) {
    solicitudes = [];
    return HistorialApi(
      cliente: ClienteApi(
        obtenerToken: () => 'jwt-prueba',
        cliente: MockClient((solicitud) async {
          solicitudes.add(solicitud);
          return responder(solicitud);
        }),
      ),
    );
  }

  Future<Uint8List> exportarCon(HistorialApi api, FormatoReporte formato) =>
      api.exportar(
        formato: formato,
        filtro: 'ana',
        periodo: 'SEMANA',
        estado: 'CONFIRMADO',
        tipo: 'TODOS',
        bicicleteroId: 'bic-1',
      );

  test('cada formato se descarga del servidor con los mismos filtros',
      () async {
    final api = crearApi((_) => http.Response.bytes([1, 2, 3], 200));

    for (final formato in FormatoReporte.values) {
      final contenido = await exportarCon(api, formato);

      expect(contenido, Uint8List.fromList([1, 2, 3]));
    }

    expect(solicitudes.map((s) => s.url.path), [
      endsWith('/historial/exportar-excel'),
      endsWith('/historial/exportar-pdf'),
    ]);
    for (final solicitud in solicitudes) {
      expect(solicitud.method, 'GET');
      expect(solicitud.headers['Authorization'], 'Bearer jwt-prueba');
      expect(solicitud.url.queryParameters, {
        'q': 'ana',
        'periodo': 'SEMANA',
        'estado': 'CONFIRMADO',
        'bicicleteroId': 'bic-1',
      });
    }
  });

  test('con un rango de fechas envía desde y hasta en lugar del período',
      () async {
    final api = crearApi((_) => http.Response.bytes([1], 200));

    await api.exportar(
      formato: FormatoReporte.pdf,
      periodo: 'SEMANA',
      desde: DateTime(2026, 12, 1, 18, 30),
      hasta: DateTime(2026, 12, 11),
    );

    expect(solicitudes.single.url.queryParameters, {
      'desde': '2026-12-01',
      'hasta': '2026-12-11',
    });
  });

  test('muestra el mensaje del servidor cuando el PDF supera su tope',
      () async {
    const mensaje =
        'El PDF admite hasta 1.000 movimientos. Acota los filtros o exporta a Excel.';
    final api = crearApi(
        (_) => http.Response(jsonEncode({'message': mensaje}), 400, headers: {
              'content-type': 'application/json; charset=utf-8',
            }));

    await expectLater(
      exportarCon(api, FormatoReporte.pdf),
      throwsA(isA<ExcepcionApi>()
          .having((e) => e.mensaje, 'mensaje', mensaje)
          .having((e) => e.statusCode, 'statusCode', 400)),
    );
  });

  test('cada formato declara su etiqueta, extension y tipo de archivo', () {
    expect(FormatoReporte.pdf.etiqueta, 'PDF');
    expect(FormatoReporte.excel.etiqueta, 'Excel');
    expect(FormatoReporte.pdf.extension, 'pdf');
    expect(FormatoReporte.pdf.tipoMime, 'application/pdf');
    expect(FormatoReporte.excel.extension, 'xlsx');
    expect(
      FormatoReporte.excel.tipoMime,
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
  });
}
