import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:share_plus/share_plus.dart';

class CompartirReporte {
  CompartirReporte({SharePlus? compartidor})
      : _compartidor = compartidor ?? SharePlus.instance;

  final SharePlus _compartidor;

  Future<bool> compartir({
    required String nombreArchivo,
    required Uint8List contenido,
    required String tipoMime,
    String? asunto,
    String? texto,
  }) async {
    try {
      final archivo = XFile.fromData(
        contenido,
        mimeType: tipoMime,
        name: nombreArchivo,
      );

      final resultado = await _compartidor.share(
        ShareParams(
          files: [archivo],
          fileNameOverrides: [nombreArchivo],
          subject: asunto,
          text: texto,
        ),
      );

      return resultado.status != ShareResultStatus.dismissed;
    } catch (_) {
      return false;
    }
  }
}

final compartirReporteProvider = Provider((ref) => CompartirReporte());
