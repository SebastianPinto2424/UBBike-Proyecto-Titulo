import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:ubbike/shared/utilidades/cerrar_ruta.dart';

class _Hoja extends StatelessWidget {
  const _Hoja(this.respuesta);

  final Future<void> respuesta;

  Future<void> _guardar(BuildContext context) async {
    await respuesta;
    if (context.mounted) {
      cerrarRutaPropia(context, 'guardado');
    }
  }

  @override
  Widget build(BuildContext context) => Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          TextButton(
            onPressed: () => _guardar(context),
            child: const Text('guardar'),
          ),
          TextButton(
            onPressed: () => Navigator.of(context).push<void>(
              MaterialPageRoute(
                builder: (_) => const Scaffold(body: Text('foto ampliada')),
              ),
            ),
            child: const Text('ampliar'),
          ),
        ],
      );
}

Future<List<String?>> _guardar(
  WidgetTester tester,
  Future<void> respuesta,
) async {
  final resultados = <String?>[];
  await tester.pumpWidget(
    MaterialApp(
      home: Scaffold(
        body: Builder(
          builder: (context) => TextButton(
            onPressed: () async => resultados.add(
              await showModalBottomSheet<String>(
                context: context,
                builder: (_) => _Hoja(respuesta),
              ),
            ),
            child: const Text('página de abajo'),
          ),
        ),
      ),
    ),
  );
  await tester.tap(find.text('página de abajo'));
  await tester.pumpAndSettle();
  await tester.tap(find.text('guardar'));
  await tester.pump();
  return resultados;
}

void main() {
  testWidgets('cierra su hoja aunque haya otra pantalla encima',
      (tester) async {
    final respuesta = Completer<void>();
    final resultados = await _guardar(tester, respuesta.future);
    await tester.tap(find.text('ampliar'));
    await tester.pumpAndSettle();
    expect(find.text('foto ampliada'), findsOneWidget);

    respuesta.complete();
    await tester.pumpAndSettle();

    expect(find.text('foto ampliada'), findsNothing);
    expect(find.byType(_Hoja), findsNothing);
    expect(find.text('página de abajo'), findsOneWidget);
    expect(resultados, ['guardado']);
  });

  testWidgets('si la hoja ya se estaba cerrando no cierra la página de abajo',
      (tester) async {
    final respuesta = Completer<void>();
    final resultados = await _guardar(tester, respuesta.future);
    Navigator.of(tester.element(find.byType(_Hoja))).pop();
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 60));

    respuesta.complete();
    await tester.pumpAndSettle();

    expect(find.text('página de abajo'), findsOneWidget);
    expect(resultados, [null]);
  });
}
