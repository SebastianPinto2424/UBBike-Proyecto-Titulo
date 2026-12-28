import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:ubbike/core/tema/tema_ubb.dart';
import 'package:ubbike/features/acceso/presentation/dialogo_resultado_movimiento.dart';
import 'package:ubbike/features/acceso/presentation/gestion_manual_widgets.dart';

const _correo = 'ana.perez@alumnos.ubiobio.cl';

Finder _correoVisible() => find.textContaining('alumnos.ubiobio.cl');

Future<void> _avisar(
  WidgetTester tester, {
  required bool confirmado,
  required bool esIngreso,
  String? correoPorCompletar,
  VoidCallback? alTerminar,
}) async {
  await tester.pumpWidget(
    MaterialApp(
      theme: crearTemaUbb(),
      home: Scaffold(
        body: Builder(
          builder: (context) => ElevatedButton(
            onPressed: () => avisarMovimientoRegistrado(
              context,
              confirmado: confirmado,
              esIngreso: esIngreso,
              persona: 'Ana Pérez',
              correoPorCompletar: correoPorCompletar,
              alTerminar: alTerminar,
            ),
            child: const Text('registrar'),
          ),
        ),
      ),
    ),
  );
  await tester.tap(find.text('registrar'));
  await tester.pump();
  await tester.pump();
}

void main() {
  testWidgets('muestra el registro, se cierra solo y lleva al historial',
      (tester) async {
    var historial = 0;
    await _avisar(
      tester,
      confirmado: true,
      esIngreso: true,
      alTerminar: () => historial++,
    );

    expect(find.text('Ingreso registrado'), findsOneWidget);
    expect(find.text('Ana Pérez'), findsOneWidget);
    expect(find.text('Abriendo el historial…'), findsOneWidget);
    expect(find.byIcon(Icons.check_circle_outline), findsOneWidget);
    expect(historial, 0);

    await tester.pump(const Duration(milliseconds: 1700));
    await tester.pumpAndSettle();

    expect(find.text('Ingreso registrado'), findsNothing);
    expect(historial, 1);
  });

  testWidgets('con un registro parcial espera a que el guardia avise',
      (tester) async {
    var historial = 0;
    await _avisar(
      tester,
      confirmado: true,
      esIngreso: true,
      correoPorCompletar: _correo,
      alTerminar: () => historial++,
    );
    await tester.pump(const Duration(seconds: 5));
    await tester.tapAt(const Offset(10, 10));
    await tester.pumpAndSettle();

    expect(find.text('Ingreso registrado'), findsOneWidget);
    expect(find.text('Registro parcial'), findsOneWidget);
    expect(
      find.bySemanticsLabel('Enviamos un enlace a\n$_correo.'),
      findsOneWidget,
    );
    expect(
      find.text(
        'Solicita al usuario completar el registro para poder retirar su '
        'bicicleta.',
      ),
      findsOneWidget,
    );
    expect(find.text('Abriendo el historial…'), findsNothing);
    expect(historial, 0);

    await tester.tap(find.text('Entendido'));
    await tester.pumpAndSettle();

    expect(find.text('Ingreso registrado'), findsNothing);
    expect(historial, 1);
  });

  testWidgets('el aviso del registro parcial va centrado', (tester) async {
    await _avisar(
      tester,
      confirmado: true,
      esIngreso: true,
      correoPorCompletar: _correo,
    );

    final centro = tester.getCenter(find.byType(Dialog)).dx;
    for (final elemento in [
      find.byIcon(Icons.mail_outline),
      find.text('Registro parcial'),
      find.text('Enviamos un enlace a'),
      _correoVisible(),
      find.textContaining('Solicita al usuario'),
    ]) {
      expect(tester.getCenter(elemento).dx, moreOrLessEquals(centro));
    }
    final texto = tester.renderObject<RenderParagraph>(
      find.textContaining('Solicita al usuario'),
    );
    expect(texto.textAlign, TextAlign.center);
  });

  testWidgets('un correo largo sale completo y en una sola línea',
      (tester) async {
    tester.view.physicalSize = const Size(320, 640);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    await _avisar(
      tester,
      confirmado: true,
      esIngreso: true,
      correoPorCompletar: 'maria.fernandez2101@alumnos.ubiobio.cl',
    );

    final parrafo = tester.renderObject<RenderParagraph>(_correoVisible());
    final letras = parrafo.text.toPlainText(includeSemanticsLabels: false);
    final renglones = parrafo
        .getBoxesForSelection(
          TextSelection(baseOffset: 0, extentOffset: letras.length),
        )
        .map((tramo) => tramo.top)
        .toSet();
    expect(renglones, hasLength(1));

    final caja = tester.getRect(find.byType(CajaBusquedaManual));
    final correo = tester.getRect(_correoVisible());
    expect(correo.left, greaterThanOrEqualTo(caja.left));
    expect(correo.right, lessThanOrEqualTo(caja.right));
  });

  testWidgets('con el celular en horizontal se llega al botón desplazando',
      (tester) async {
    tester.view.physicalSize = const Size(800, 360);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    await _avisar(
      tester,
      confirmado: true,
      esIngreso: true,
      correoPorCompletar: _correo,
    );
    await tester.pumpAndSettle();

    await tester.ensureVisible(find.text('Entendido'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Entendido'));
    await tester.pumpAndSettle();

    expect(find.text('Ingreso registrado'), findsNothing);
  });

  testWidgets('si el aviso se cierra a mano no cierra la página de abajo',
      (tester) async {
    await _avisar(tester, confirmado: true, esIngreso: true);
    await tester.pump(const Duration(milliseconds: 1500));
    await tester.tapAt(const Offset(10, 10));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 120));
    await tester.pumpAndSettle();

    expect(find.text('Ingreso registrado'), findsNothing);
    expect(find.text('registrar'), findsOneWidget);
  });

  testWidgets('el rechazo usa su propio ícono y título', (tester) async {
    await _avisar(tester, confirmado: false, esIngreso: false);

    expect(find.text('Retiro rechazado'), findsOneWidget);
    expect(find.byIcon(Icons.block), findsOneWidget);
    expect(find.text('Abriendo el historial…'), findsNothing);

    await tester.pump(const Duration(milliseconds: 1700));
    await tester.pumpAndSettle();
  });
}
