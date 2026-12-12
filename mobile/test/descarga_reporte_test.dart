import 'package:file_saver/file_saver.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:ubbike/shared/servicios/descarga_reporte.dart';

import 'soporte_entrega_falsa.dart';

final _contenido = Uint8List.fromList([0x25, 0x50, 0x44, 0x46]);

Future<bool> _descargarCon(GuardadorFalso guardador, String nombreArchivo) =>
    DescargaReporte(guardador: guardador).descargar(
      nombreArchivo: nombreArchivo,
      contenido: _contenido,
      tipoMime: 'application/pdf',
    );

void main() {
  test('guarda el archivo con su nombre, su extensión y su tipo', () async {
    final guardador = GuardadorFalso();

    final descargado = await _descargarCon(
      guardador,
      'historial-ubbike-2026-12-12_09-30.pdf',
    );

    expect(descargado, isTrue);
    final guardado = guardador.guardados.single;
    expect(guardado.nombre, 'historial-ubbike-2026-12-12_09-30');
    expect(guardado.extension, 'pdf');
    expect(guardado.tipo, MimeType.custom);
    expect(guardado.tipoPersonalizado, 'application/pdf');
    expect(guardado.contenido, _contenido);
  });

  test('sin una extensión válida guarda el archivo como bin', () async {
    final guardador = GuardadorFalso();

    for (final nombre in ['reporte', 'reporte.', '.reporte']) {
      await _descargarCon(guardador, nombre);
    }

    expect(guardador.guardados.map((guardado) => guardado.nombre),
        ['reporte', 'reporte', '.reporte']);
    expect(guardador.guardados.map((guardado) => guardado.extension),
        everyElement('bin'));
  });

  test('si la persona cierra el diálogo de guardado no lo da por descargado',
      () async {
    final descargado = await _descargarCon(
      GuardadorFalso(ruta: null),
      'historial-ubbike-2026-12-12_09-30.pdf',
    );

    expect(descargado, isFalse);
  });

  test('si la plataforma no puede guardar no lo da por descargado', () async {
    final descargado = await _descargarCon(
      GuardadorFalso(error: PlatformException(code: 'sin_permiso')),
      'historial-ubbike-2026-12-12_09-30.pdf',
    );

    expect(descargado, isFalse);
  });

  test('por defecto la app usa el guardado del sistema', () {
    final contenedor = ProviderContainer();
    addTearDown(contenedor.dispose);

    expect(contenedor.read(descargaReporteProvider), isA<DescargaReporte>());
  });
}
