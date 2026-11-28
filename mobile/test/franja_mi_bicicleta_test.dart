import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:ubbike/core/tema/colores_ubb.dart';
import 'package:ubbike/core/tema/tema_ubb.dart';
import 'package:ubbike/shared/widgets/botones_accion.dart';
import 'package:ubbike/shared/widgets/franja_mi_bicicleta.dart';

Future<void> _montar(WidgetTester tester, FranjaMiBicicleta franja) {
  return tester.pumpWidget(
    MaterialApp(theme: crearTemaUbb(), home: Scaffold(body: franja)),
  );
}

Future<void> _alternar(WidgetTester tester) async {
  await tester.tap(find.byIcon(Icons.expand_more));
  await tester.pumpAndSettle();
}

FranjaMiBicicleta _franja({
  VoidCallback? onAccion,
  VoidCallback? onAbrirMisBicicletas,
}) =>
    FranjaMiBicicleta(
      dentro: true,
      detalle: 'Bicicleta azul · Biblioteca Central',
      aviso: 'El retiro se registrará en Biblioteca Central.',
      onAbrirMisBicicletas: onAbrirMisBicicletas,
      accion: onAccion == null
          ? null
          : AccionBoton(
              texto: 'Retirar',
              color: ColoresUbb.azulApp,
              icono: Icons.logout,
              clave: const Key('accion-franja'),
              onPressed: onAccion,
            ),
    );

void main() {
  testWidgets('plegada muestra solo el estado y se despliega al tocarla',
      (tester) async {
    await _montar(
        tester, _franja(onAccion: () {}, onAbrirMisBicicletas: () {}));

    expect(find.text('Bicicleta dentro del bicicletero'), findsOneWidget);
    expect(find.text('Bicicleta azul · Biblioteca Central'), findsOneWidget);
    expect(find.text('El retiro se registrará en Biblioteca Central.'),
        findsNothing);
    expect(find.byKey(const Key('accion-franja')), findsNothing);

    await _alternar(tester);
    expect(find.text('El retiro se registrará en Biblioteca Central.'),
        findsOneWidget);
    expect(find.byKey(const Key('accion-franja')), findsOneWidget);
    expect(find.byKey(const Key('boton-mis-bicicletas')), findsOneWidget);

    await _alternar(tester);
    expect(find.byKey(const Key('accion-franja')), findsNothing);
  });

  testWidgets('cada botón del panel hace solo su acción', (tester) async {
    var acciones = 0;
    var detalles = 0;
    await _montar(
      tester,
      _franja(
        onAccion: () => acciones++,
        onAbrirMisBicicletas: () => detalles++,
      ),
    );
    await _alternar(tester);

    await tester.tap(find.byKey(const Key('accion-franja')));
    await tester.pump();
    expect(acciones, 1);
    expect(detalles, 0);

    await tester.tap(find.byKey(const Key('boton-mis-bicicletas')));
    await tester.pump();
    expect(acciones, 1);
    expect(detalles, 1);
    expect(find.byKey(const Key('accion-franja')), findsOneWidget);
  });

  testWidgets('sin acción del rol deja solo Mis bicicletas', (tester) async {
    await _montar(tester, _franja(onAbrirMisBicicletas: () {}));
    await _alternar(tester);

    expect(find.byKey(const Key('boton-mis-bicicletas')), findsOneWidget);
    expect(find.byKey(const Key('accion-franja')), findsNothing);
  });

  testWidgets('se pliega al cambiar de sección y volver', (tester) async {
    var indice = 0;
    late StateSetter cambiar;
    await tester.pumpWidget(
      MaterialApp(
        theme: crearTemaUbb(),
        home: Scaffold(
          body: StatefulBuilder(
            builder: (context, setState) {
              cambiar = setState;
              return IndexedStack(
                index: indice,
                children: [
                  _franja(onAccion: () {}),
                  const Text('Otra sección'),
                ],
              );
            },
          ),
        ),
      ),
    );
    await _alternar(tester);
    expect(find.byKey(const Key('accion-franja')), findsOneWidget);

    cambiar(() => indice = 1);
    await tester.pumpAndSettle();
    cambiar(() => indice = 0);
    await tester.pumpAndSettle();

    expect(find.text('Bicicleta dentro del bicicletero'), findsOneWidget);
    expect(find.byKey(const Key('accion-franja')), findsNothing);
  });

  testWidgets('se pliega al abrir otra pantalla encima y volver',
      (tester) async {
    await _montar(tester, _franja(onAccion: () {}));
    await _alternar(tester);

    final navegador = tester.state<NavigatorState>(find.byType(Navigator));
    unawaited(
      navegador.push(
        MaterialPageRoute<void>(
          builder: (_) => const Scaffold(body: Text('Mis bicicletas')),
        ),
      ),
    );
    await tester.pumpAndSettle();
    navegador.pop();
    await tester.pumpAndSettle();

    expect(find.byKey(const Key('accion-franja')), findsNothing);
  });

  testWidgets('sigue abierta mientras se muestra un diálogo', (tester) async {
    await _montar(tester, _franja(onAccion: () {}));
    await _alternar(tester);

    unawaited(
      showDialog<void>(
        context: tester.element(find.text('Bicicleta dentro del bicicletero')),
        builder: (_) => const AlertDialog(content: Text('Confirmar ingreso')),
      ),
    );
    await tester.pumpAndSettle();
    tester.state<NavigatorState>(find.byType(Navigator)).pop();
    await tester.pumpAndSettle();

    expect(find.byKey(const Key('accion-franja')), findsOneWidget);
  });

  testWidgets('anuncia si muestra u oculta las acciones', (tester) async {
    final manejador = tester.ensureSemantics();
    await _montar(tester, _franja(onAccion: () {}));

    final encabezado = find.text('Bicicleta dentro del bicicletero');

    expect(
      tester.getSemantics(encabezado),
      isSemantics(
        isButton: true,
        hasTapAction: true,
        onTapHint: 'Mostrar acciones',
      ),
    );

    await _alternar(tester);
    expect(
      tester.getSemantics(encabezado),
      isSemantics(
        isButton: true,
        hasTapAction: true,
        onTapHint: 'Ocultar acciones',
      ),
    );
    manejador.dispose();
  });

  testWidgets('usa los colores de la paleta según el estado', (tester) async {
    Color colorDe(IconData icono) =>
        tester.widget<Icon>(find.byIcon(icono)).color!;

    await _montar(
      tester,
      const FranjaMiBicicleta(dentro: true, detalle: 'Bici', aviso: 'Aviso'),
    );
    expect(colorDe(Icons.lock_outline), ColoresUbb.exito);

    await _montar(
      tester,
      const FranjaMiBicicleta(dentro: false, detalle: 'Bici', aviso: 'Aviso'),
    );
    expect(colorDe(Icons.lock_open_outlined), ColoresUbb.turquesa);

    await _montar(
      tester,
      const FranjaMiBicicleta(
        dentro: true,
        advertencia: true,
        detalle: 'Bici',
        aviso: 'Aviso',
      ),
    );
    expect(colorDe(Icons.lock_outline), ColoresUbb.amarilloInstitucional);
  });
}
