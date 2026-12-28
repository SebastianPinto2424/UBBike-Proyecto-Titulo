import 'package:flutter/material.dart';

import 'package:ubbike/core/tema/colores_ubb.dart';

Widget? contadorSiActivo(
  BuildContext context, {
  required int currentLength,
  required bool isFocused,
  required int? maxLength,
}) {
  if (!isFocused) {
    return null;
  }

  return Text(
    '$currentLength/$maxLength',
    style: Theme.of(context).textTheme.bodySmall?.copyWith(
          color: ColoresUbb.textoSecundario,
        ),
  );
}
