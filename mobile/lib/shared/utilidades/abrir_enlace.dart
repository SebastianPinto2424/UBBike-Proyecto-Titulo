import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:url_launcher/url_launcher.dart';

import 'package:ubbike/shared/widgets/snackbar_semantico.dart';

Future<void> abrirEnlace(BuildContext context, String direccion) async {
  var abierto = false;
  try {
    abierto = await launchUrl(
      Uri.parse(direccion),
      mode: LaunchMode.externalApplication,
    );
  } on PlatformException catch (_) {}

  if (!abierto && context.mounted) {
    context.mostrarError('No pudimos abrir la página. Intenta nuevamente.');
  }
}
