import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:share_plus/share_plus.dart';
import 'package:ubbike/shared/servicios/compartir_reporte.dart';

import 'soporte_entrega_falsa.dart';

const _nombre = 'historial-ubbike-2026-12-12_09-30.xlsx';
const _tipoExcel =
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
final _contenido = Uint8List.fromList([0x50, 0x4b, 0x03, 0x04]);

Future<bool> _compartirCon(CompartidorFalso compartidor) =>
    CompartirReporte(compartidor: compartidor).compartir(
      nombreArchivo: _nombre,
      contenido: _contenido,
      tipoMime: _tipoExcel,
      asunto: 'Reporte de movimientos UBBike',
      texto: 'Adjunto el reporte generado desde UBBike.',
    );

void main() {
  test('comparte el archivo con su nombre, su tipo, el asunto y el texto',
      () async {
    final compartidor = CompartidorFalso();

    expect(await _compartirCon(compartidor), isTrue);

    final parametros = compartidor.compartidos.single;
    final archivo = parametros.files!.single;
    expect(archivo.mimeType, _tipoExcel);
    expect(await archivo.readAsBytes(), _contenido);
    expect(parametros.fileNameOverrides, [_nombre]);
    expect(parametros.subject, 'Reporte de movimientos UBBike');
    expect(parametros.text, 'Adjunto el reporte generado desde UBBike.');
  });

  test('si la persona cierra la hoja de compartir no lo da por compartido',
      () async {
    final compartido = await _compartirCon(
      CompartidorFalso(estado: ShareResultStatus.dismissed),
    );

    expect(compartido, isFalse);
  });

  test('si el sistema no informa el resultado lo da por compartido', () async {
    final compartido = await _compartirCon(
      CompartidorFalso(estado: ShareResultStatus.unavailable),
    );

    expect(compartido, isTrue);
  });

  test('si la plataforma falla no lo da por compartido', () async {
    final compartido = await _compartirCon(
      CompartidorFalso(error: PlatformException(code: 'sin_aplicaciones')),
    );

    expect(compartido, isFalse);
  });

  test('por defecto la app usa la hoja de compartir del sistema', () {
    final contenedor = ProviderContainer();
    addTearDown(contenedor.dispose);

    expect(contenedor.read(compartirReporteProvider), isA<CompartirReporte>());
  });
}
