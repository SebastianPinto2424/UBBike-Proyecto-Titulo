import 'package:file_saver/file_saver.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

String _nombreSinExtension(String nombreArchivo) {
  final punto = nombreArchivo.lastIndexOf('.');
  return punto <= 0 ? nombreArchivo : nombreArchivo.substring(0, punto);
}

String _extension(String nombreArchivo, String porDefecto) {
  final punto = nombreArchivo.lastIndexOf('.');
  return punto <= 0 || punto == nombreArchivo.length - 1
      ? porDefecto
      : nombreArchivo.substring(punto + 1);
}

class DescargaReporte {
  DescargaReporte({FileSaver? guardador})
      : _guardador = guardador ?? FileSaver.instance;

  final FileSaver _guardador;

  Future<bool> descargar({
    required String nombreArchivo,
    required Uint8List contenido,
    required String tipoMime,
  }) async {
    try {
      final ruta = await _guardador.saveAs(
        name: _nombreSinExtension(nombreArchivo),
        bytes: contenido,
        fileExtension: _extension(nombreArchivo, 'bin'),
        mimeType: MimeType.custom,
        customMimeType: tipoMime,
      );
      return ruta != null;
    } catch (_) {
      return false;
    }
  }
}

final descargaReporteProvider = Provider((ref) => DescargaReporte());
