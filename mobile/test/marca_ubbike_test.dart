import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:ubbike/core/tema/tema_ubb.dart';
import 'package:ubbike/shared/widgets/marca_ubbike.dart';

void main() {
  testWidgets('el logo queda en memoria antes de mostrar la primera pantalla',
      (tester) async {
    await tester.runAsync(() async {
      PaintingBinding.instance.imageCache.clear();

      await precargarLogoUbbike();

      final clave = await imagenLogoUbbike.obtainKey(ImageConfiguration.empty);
      expect(PaintingBinding.instance.imageCache.containsKey(clave), isTrue);
    });
  });

  testWidgets('la marca usa la misma imagen que se precarga', (tester) async {
    await tester.pumpWidget(
      MaterialApp(
        theme: crearTemaUbb(),
        home: const Scaffold(body: MarcaUbbike()),
      ),
    );

    expect(tester.widget<Image>(find.byType(Image)).image, imagenLogoUbbike);
  });
}
