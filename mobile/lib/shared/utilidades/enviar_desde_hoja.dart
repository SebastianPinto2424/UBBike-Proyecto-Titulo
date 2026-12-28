import 'package:flutter/material.dart';

import 'package:ubbike/core/servicios/excepcion_api.dart';
import 'package:ubbike/shared/utilidades/utilidades_sesion.dart';
import 'package:ubbike/shared/widgets/snackbar_semantico.dart';

Future<void> enviarDesdeHoja<T extends Object>(
  BuildContext context, {
  required Widget Function(T? escrito, String? errorEnvio) formulario,
  required Future<String> Function(T datos) enviar,
  required ValueChanged<bool> alEnviar,
  T? escrito,
  String? errorEnvio,
}) async {
  final contexto = Navigator.of(context).context;
  final usuarioId = idSesionActual(contexto);
  final datos = await showModalBottomSheet<T>(
    context: contexto,
    isScrollControlled: true,
    showDragHandle: true,
    useSafeArea: true,
    builder: (_) => formulario(escrito, errorEnvio),
  );
  if (datos == null) {
    return;
  }

  String? motivo;
  alEnviar(true);
  try {
    final confirmacion = await enviar(datos);
    if (contexto.mounted) {
      contexto.mostrarExito(confirmacion);
    }
  } on ExcepcionApi catch (error) {
    motivo = error.mensaje;
  } catch (_) {
    motivo = mensajeSinConexion;
  } finally {
    alEnviar(false);
  }

  if (motivo != null &&
      contexto.mounted &&
      idSesionActual(contexto) == usuarioId) {
    await enviarDesdeHoja<T>(
      contexto,
      formulario: formulario,
      enviar: enviar,
      alEnviar: alEnviar,
      escrito: datos,
      errorEnvio: motivo,
    );
  }
}
