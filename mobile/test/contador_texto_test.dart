import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:ubbike/core/tema/tema_ubb.dart';
import 'package:ubbike/features/acceso/presentation/dialogo_nota_cierre.dart';

final _campo = find.byType(TextFormField);

Future<void> _abrirCierre(WidgetTester tester) async {
  await tester.pumpWidget(
    MaterialApp(
      theme: crearTemaUbb(),
      home: const Scaffold(body: DialogoNotaCierre()),
    ),
  );
  await tester.pumpAndSettle();
}

void main() {
  testWidgets('el contador acompaña al campo solo mientras se escribe',
      (tester) async {
    await _abrirCierre(tester);
    await tester.enterText(_campo, 'Duplicada');
    await tester.pump();
    expect(find.text('9/600'), findsOneWidget);

    FocusManager.instance.primaryFocus?.unfocus();
    await tester.pumpAndSettle();
    expect(find.text('9/600'), findsNothing);
  });

  testWidgets('no deja escribir más del máximo', (tester) async {
    await _abrirCierre(tester);
    await tester.enterText(_campo, 'a' * 700);
    await tester.pump();

    expect(find.text('600/600'), findsOneWidget);
    expect(tester.widget<TextFormField>(_campo).controller!.text.length, 600);
  });

  testWidgets('el error se quita apenas se corrige', (tester) async {
    const error = 'Escribe un motivo para cerrar la solicitud.';
    await _abrirCierre(tester);
    await tester.enterText(_campo, 'x');
    await tester.pump();
    expect(find.text('Debe tener al menos 3 caracteres.'), findsNothing);

    await tester.enterText(_campo, '');
    await tester.tap(find.text('Confirmar'));
    await tester.pump();
    expect(find.text(error), findsOneWidget);

    await tester.enterText(_campo, 'Solicitud duplicada');
    await tester.pump();
    expect(find.text(error), findsNothing);
  });
}
