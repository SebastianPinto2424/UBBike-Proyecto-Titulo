import 'package:flutter/material.dart';

import 'package:ubbike/core/tema/colores_ubb.dart';

const _cortePermitido = '\u200B';

TextSpan correoDestacado(String correo) => TextSpan(
      text: correo.replaceFirst('@', '@$_cortePermitido'),
      semanticsLabel: correo,
      style: const TextStyle(
        color: ColoresUbb.textoPrincipal,
        fontWeight: FontWeight.w800,
      ),
    );
