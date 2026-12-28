import 'package:flutter/material.dart';

void cerrarRutaPropia<T>(BuildContext context, [T? resultado]) {
  final ruta = ModalRoute.of(context);
  if (ruta == null || !ruta.isActive) {
    return;
  }
  Navigator.of(context)
    ..popUntil((abierta) => abierta == ruta)
    ..pop(resultado);
}
