import 'package:flutter/gestures.dart';
import 'package:flutter/material.dart';

import 'package:ubbike/core/configuracion/configuracion_api.dart';
import 'package:ubbike/core/tema/colores_ubb.dart';
import 'package:ubbike/shared/utilidades/abrir_enlace.dart';

class AvisoTerminosPrivacidad extends StatefulWidget {
  const AvisoTerminosPrivacidad({super.key});

  @override
  State<AvisoTerminosPrivacidad> createState() =>
      _AvisoTerminosPrivacidadState();
}

class _AvisoTerminosPrivacidadState extends State<AvisoTerminosPrivacidad> {
  late final TapGestureRecognizer _toqueTerminos;
  late final TapGestureRecognizer _toquePolitica;

  @override
  void initState() {
    super.initState();
    _toqueTerminos = _abrirAlTocar(ConfiguracionApi.urlTerminos);
    _toquePolitica = _abrirAlTocar(ConfiguracionApi.urlPoliticaPrivacidad);
  }

  @override
  void dispose() {
    _toqueTerminos.dispose();
    _toquePolitica.dispose();
    super.dispose();
  }

  TapGestureRecognizer _abrirAlTocar(String direccion) =>
      TapGestureRecognizer()..onTap = () => abrirEnlace(context, direccion);

  @override
  Widget build(BuildContext context) {
    const estiloEnlace = TextStyle(fontWeight: FontWeight.w900);

    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
      child: Text.rich(
        TextSpan(
          text: 'Al registrarte, aceptas los ',
          children: [
            TextSpan(
              text: 'Términos de uso',
              style: estiloEnlace,
              recognizer: _toqueTerminos,
            ),
            const TextSpan(text: ' y la '),
            TextSpan(
              text: 'Política de privacidad',
              style: estiloEnlace,
              recognizer: _toquePolitica,
            ),
          ],
        ),
        textAlign: TextAlign.center,
        style: Theme.of(context).textTheme.bodyMedium?.copyWith(
              color: ColoresUbb.textoPrincipal,
              fontWeight: FontWeight.w500,
              height: 1.7,
            ),
      ),
    );
  }
}
