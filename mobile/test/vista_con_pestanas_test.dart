import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:ubbike/shared/widgets/vista_con_pestanas.dart';

Future<void> _montar(
  WidgetTester tester,
  List<Tab> pestanas,
  List<Widget> vistas, {
  TabController? controlador,
}) =>
    tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: VistaConPestanas(
            controlador: controlador,
            pestanas: pestanas,
            vistas: vistas,
          ),
        ),
      ),
    );

void main() {
  testWidgets('las pestañas compactas muestran el texto completo',
      (tester) async {
    tester.view.physicalSize = const Size(320, 640);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);

    await _montar(
      tester,
      [
        pestanaCompacta(Icons.pedal_bike_outlined, 'Bicicletas'),
        pestanaCompacta(Icons.qr_code_2, 'QR'),
        pestanaCompacta(Icons.manage_search_outlined, 'Movimientos'),
      ],
      const [SizedBox(), SizedBox(), SizedBox()],
    );

    for (final texto in ['Bicicletas', 'QR', 'Movimientos']) {
      final parrafo = tester.renderObject<RenderParagraph>(find.text(texto));
      expect(parrafo.didExceedMaxLines, isFalse, reason: texto);
    }
    expect(tester.takeException(), isNull);
  });

  testWidgets('usa el controlador recibido', (tester) async {
    final controlador = TabController(
      length: 2,
      initialIndex: 1,
      vsync: const TestVSync(),
    );
    addTearDown(controlador.dispose);

    await _montar(
      tester,
      [
        pestanaCompacta(Icons.pedal_bike_outlined, 'Mi bicicleta'),
        pestanaCompacta(Icons.person_outline, 'Perfil'),
      ],
      const [Text('Vista de bicicleta'), Text('Vista de perfil')],
      controlador: controlador,
    );
    expect(find.text('Vista de perfil'), findsOneWidget);

    controlador.index = 0;
    await tester.pumpAndSettle();

    expect(find.text('Vista de bicicleta'), findsOneWidget);
    expect(find.text('Vista de perfil'), findsNothing);
  });
}
