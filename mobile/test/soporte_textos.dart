import 'package:flutter/rendering.dart';
import 'package:flutter_test/flutter_test.dart';

int lineasDe(WidgetTester tester, Finder texto) {
  final parrafo = tester.renderObject<RenderParagraph>(texto);
  final letras = parrafo.text.toPlainText(includeSemanticsLabels: false);
  return parrafo
      .getBoxesForSelection(
        TextSelection(baseOffset: 0, extentOffset: letras.length),
      )
      .map((tramo) => tramo.top)
      .toSet()
      .length;
}
