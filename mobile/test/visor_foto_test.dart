import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:ubbike/core/tema/tema_ubb.dart';
import 'package:ubbike/shared/utilidades/utiles_comun.dart';
import 'package:ubbike/shared/widgets/visor_foto.dart';

const _pngMinimo =
    'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';

Future<void> _abrirFotos(
  WidgetTester tester, {
  int cantidad = 1,
  int inicial = 0,
}) async {
  await tester.pumpWidget(
    MaterialApp(
      theme: crearTemaUbb(),
      home: Builder(
        builder: (context) => Scaffold(
          body: TextButton(
            onPressed: () => mostrarFotosAmpliadas(
              context,
              List.filled(cantidad, _pngMinimo),
              inicial: inicial,
            ),
            child: const Text('ver foto'),
          ),
        ),
      ),
    ),
  );
  await tester.tap(find.text('ver foto'));
  await tester.pumpAndSettle();
}

Finder get _foto => find.byType(InteractiveViewer).hitTestable();

Matrix4 _transformacion(WidgetTester tester) =>
    tester.widget<InteractiveViewer>(_foto).transformationController!.value;

Future<void> _dobleToque(WidgetTester tester) async {
  await tester.tap(_foto);
  await tester.pump(const Duration(milliseconds: 50));
  await tester.tap(_foto);
  await tester.pumpAndSettle();
}

Future<void> _deslizarDeGolpe(WidgetTester tester) async {
  final gesto = await tester.startGesture(tester.getCenter(_foto));
  for (var paso = 1; paso <= 5; paso++) {
    await gesto.moveBy(
      const Offset(-60, 0),
      timeStamp: Duration(milliseconds: 16 * paso),
    );
  }
  await gesto.up(timeStamp: const Duration(milliseconds: 96));
  await tester.pumpAndSettle();
}

Future<void> _pellizcar(WidgetTester tester) async {
  final centro = tester.getCenter(_foto);
  final izquierdo = await tester.startGesture(centro - const Offset(40, 0));
  final derecho = await tester.startGesture(centro + const Offset(40, 0));
  for (var paso = 0; paso < 6; paso++) {
    await izquierdo.moveBy(const Offset(-15, 0));
    await derecho.moveBy(const Offset(15, 0));
    await tester.pump();
  }
  await izquierdo.up();
  await derecho.up();
  await tester.pumpAndSettle();
}

void main() {
  testWidgets('la X queda entera en su barra, sin tapar la foto',
      (tester) async {
    tester.view.padding = const FakeViewPadding(top: 90);
    addTearDown(tester.view.resetPadding);
    await _abrirFotos(tester);

    final pantalla = tester.getRect(find.byType(VisorFoto));
    final boton = tester.getRect(find.byTooltip('Cerrar'));
    final foto = tester.getRect(find.byType(Image));

    expect(boton.top, greaterThanOrEqualTo(90 / tester.view.devicePixelRatio));
    expect(foto.top, greaterThanOrEqualTo(boton.bottom));
    expect(foto.width, pantalla.width);
    expect(foto.bottom, pantalla.bottom);
  });

  testWidgets('la X cierra la foto', (tester) async {
    await _abrirFotos(tester);

    await tester.tap(find.byTooltip('Cerrar'));
    await tester.pumpAndSettle();

    expect(find.byType(VisorFoto), findsNothing);
  });

  testWidgets('el doble toque acerca la foto y otro doble toque la devuelve',
      (tester) async {
    await _abrirFotos(tester);

    await _dobleToque(tester);
    expect(_transformacion(tester).getMaxScaleOnAxis(), greaterThan(1));

    await _dobleToque(tester);
    expect(_transformacion(tester), Matrix4.identity());
  });

  testWidgets('una sola foto no muestra el contador', (tester) async {
    await _abrirFotos(tester);

    expect(find.textContaining('Foto 1'), findsNothing);
  });

  testWidgets('deslizar pasa a la foto siguiente y a la anterior',
      (tester) async {
    await _abrirFotos(tester, cantidad: 3);
    expect(find.text('Foto 1 de 3'), findsOneWidget);

    await tester.drag(_foto, const Offset(-500, 0));
    await tester.pumpAndSettle();
    expect(find.text('Foto 2 de 3'), findsOneWidget);

    await tester.drag(_foto, const Offset(500, 0));
    await tester.pumpAndSettle();
    expect(find.text('Foto 1 de 3'), findsOneWidget);
  });

  testWidgets('un deslizamiento rápido también cambia de foto', (tester) async {
    await _abrirFotos(tester, cantidad: 3, inicial: 1);
    expect(find.text('Foto 2 de 3'), findsOneWidget);

    await _deslizarDeGolpe(tester);

    expect(find.text('Foto 3 de 3'), findsOneWidget);
  });

  testWidgets('pellizcar acerca la foto sin cambiar a otra', (tester) async {
    await _abrirFotos(tester, cantidad: 3);

    await _pellizcar(tester);

    expect(_transformacion(tester).getMaxScaleOnAxis(), greaterThan(1));
    expect(find.text('Foto 1 de 3'), findsOneWidget);
  });

  testWidgets('con la foto acercada, deslizar la recorre en vez de cambiarla',
      (tester) async {
    await _abrirFotos(tester, cantidad: 3);
    await _dobleToque(tester);
    final antes = _transformacion(tester).clone();

    await tester.drag(_foto, const Offset(-120, 0));
    await tester.pumpAndSettle();

    expect(find.text('Foto 1 de 3'), findsOneWidget);
    expect(_transformacion(tester), isNot(antes));

    await _dobleToque(tester);
    await tester.drag(_foto, const Offset(-500, 0));
    await tester.pumpAndSettle();
    expect(find.text('Foto 2 de 3'), findsOneWidget);
  });
}
