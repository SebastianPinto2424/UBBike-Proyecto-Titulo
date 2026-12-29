import 'package:flutter/material.dart';
import 'package:ubbike/core/tema/colores_ubb.dart';
import 'package:ubbike/shared/widgets/texto_en_una_linea.dart';

InputDecoration decoracionSoloLectura(
  InputDecoration base, {
  String? textoVacio,
}) {
  return base.copyWith(
    hintText: textoVacio,
    hintMaxLines: 1,
    filled: true,
    fillColor: ColoresUbb.fondo,
    floatingLabelBehavior: FloatingLabelBehavior.always,
  );
}

class CampoSoloLectura extends StatelessWidget {
  const CampoSoloLectura({
    super.key,
    required this.decoracion,
    this.valor,
    this.controlador,
    this.textoVacio = 'Sin información',
    this.enUnaLinea = false,
  })  : assert(valor == null || controlador == null),
        assert(!enUnaLinea || valor != null);

  final InputDecoration decoracion;
  final String? valor;
  final TextEditingController? controlador;
  final String textoVacio;
  final bool enUnaLinea;

  @override
  Widget build(BuildContext context) {
    final decoracionLectura =
        decoracionSoloLectura(decoracion, textoVacio: textoVacio);

    if (enUnaLinea) {
      return MergeSemantics(
        child: InputDecorator(
          decoration: decoracionLectura,
          child: TextoEnUnaLinea(
            TextSpan(text: valor),
            estilo: Theme.of(context).textTheme.bodyLarge,
            alineacion: AlignmentDirectional.centerStart,
          ),
        ),
      );
    }

    return TextFormField(
      key: controlador == null ? ValueKey(valor) : null,
      controller: controlador,
      initialValue: controlador == null ? valor : null,
      readOnly: true,
      canRequestFocus: false,
      enableInteractiveSelection: false,
      minLines: 1,
      maxLines: null,
      decoration: decoracionLectura,
    );
  }
}
