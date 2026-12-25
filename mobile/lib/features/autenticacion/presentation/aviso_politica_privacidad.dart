import 'package:flutter/material.dart';

import 'package:ubbike/core/configuracion/configuracion_api.dart';
import 'package:ubbike/core/tema/colores_ubb.dart';
import 'package:ubbike/shared/utilidades/abrir_enlace.dart';

class AvisoPoliticaPrivacidad extends StatelessWidget {
  const AvisoPoliticaPrivacidad({super.key});

  @override
  Widget build(BuildContext context) {
    return TextButton(
      onPressed: () =>
          abrirEnlace(context, ConfiguracionApi.urlPoliticaPrivacidad),
      style: TextButton.styleFrom(
        foregroundColor: ColoresUbb.textoPrincipal,
        shape: const StadiumBorder(),
      ),
      child: Text.rich(
        const TextSpan(
          text: 'Al registrarte, aceptas nuestra ',
          children: [
            TextSpan(
              text: 'Política de privacidad',
              style: TextStyle(fontWeight: FontWeight.w900),
            ),
          ],
        ),
        textAlign: TextAlign.center,
        style: Theme.of(context).textTheme.bodyMedium?.copyWith(
              color: ColoresUbb.textoPrincipal,
              fontWeight: FontWeight.w500,
            ),
      ),
    );
  }
}
