import 'dart:typed_data';

import 'package:file_saver/file_saver.dart';
import 'package:share_plus/share_plus.dart';

typedef ArchivoGuardado = ({
  String nombre,
  String extension,
  MimeType tipo,
  String? tipoPersonalizado,
  Uint8List? contenido,
});

class GuardadorFalso extends FileSaver {
  GuardadorFalso({this.ruta = '/descargas/reporte', this.error});

  final String? ruta;
  final Exception? error;
  final guardados = <ArchivoGuardado>[];

  @override
  Future<String?> saveAs({
    required String name,
    Uint8List? bytes,
    Object? file,
    String? filePath,
    Object? link,
    String fileExtension = '',
    bool includeExtension = true,
    required MimeType mimeType,
    String? customMimeType,
    Object? dioClient,
    Object? transformDioResponse,
  }) async {
    guardados.add((
      nombre: name,
      extension: fileExtension,
      tipo: mimeType,
      tipoPersonalizado: customMimeType,
      contenido: bytes,
    ));
    if (error case final falla?) throw falla;
    return ruta;
  }
}

class CompartidorFalso implements SharePlus {
  CompartidorFalso({this.estado = ShareResultStatus.success, this.error});

  final ShareResultStatus estado;
  final Exception? error;
  final compartidos = <ShareParams>[];

  @override
  Future<ShareResult> share(ShareParams params) async {
    compartidos.add(params);
    if (error case final falla?) throw falla;
    return ShareResult('prueba', estado);
  }
}
