import 'package:flutter/material.dart';

import 'package:ubbike/core/tema/colores_ubb.dart';
import 'package:ubbike/shared/widgets/texto_en_una_linea.dart';

const _cortePermitido = '\u200B';

TextSpan correoDestacado(String correo) => TextSpan(
      text: correo.replaceFirst('@', '@$_cortePermitido'),
      semanticsLabel: correo,
      style: const TextStyle(
        color: ColoresUbb.textoPrincipal,
        fontWeight: FontWeight.w800,
      ),
    );

class CorreoDestacado extends StatelessWidget {
  const CorreoDestacado({
    super.key,
    required this.frase,
    required this.correo,
    this.estilo,
  });

  final String frase;
  final String correo;
  final TextStyle? estilo;

  @override
  Widget build(BuildContext context) {
    return MergeSemantics(
      child: Column(
        children: [
          Text(frase, textAlign: TextAlign.center, style: estilo),
          TextoEnUnaLinea(
            TextSpan(
              children: [
                TextSpan(
                  text: correo,
                  style: const TextStyle(
                    color: ColoresUbb.textoPrincipal,
                    fontWeight: FontWeight.w800,
                  ),
                ),
                const TextSpan(text: '.'),
              ],
            ),
            estilo: estilo,
          ),
        ],
      ),
    );
  }
}
