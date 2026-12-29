import 'package:flutter/material.dart';

class TextoEnUnaLinea extends StatelessWidget {
  const TextoEnUnaLinea(
    this.contenido, {
    super.key,
    this.estilo,
    this.alineacion = Alignment.center,
  });

  final InlineSpan contenido;
  final TextStyle? estilo;
  final AlignmentGeometry alineacion;

  @override
  Widget build(BuildContext context) {
    return FittedBox(
      fit: BoxFit.scaleDown,
      alignment: alineacion,
      child: Text.rich(contenido, style: estilo, maxLines: 1, softWrap: false),
    );
  }
}
