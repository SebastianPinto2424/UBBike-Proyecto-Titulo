import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:ubbike/core/modelos/rol_usuario.dart';
import 'package:ubbike/features/inicio/presentation/franja_mi_bicicleta_inicio.dart';
import 'package:ubbike/shared/modelos/bicicleta_app.dart';
import 'package:ubbike/shared/utilidades/bicicleta_preferida.dart';

import 'soporte_api_falsa.dart';

Map<String, dynamic> _bicicleta({bool dentro = false}) => {
      'id': 'b1',
      'descripcion': 'Bicicleta de la central',
      'activa': true,
      'dentroBicicletero': dentro,
      'bicicleteroActual':
          dentro ? {'id': 'r1', 'nombre': 'Biblioteca Central'} : null,
    };

Future<ApiFalsa> _montar(
  WidgetTester tester, {
  required Object bicicletas,
  VoidCallback? onGenerarQr,
  VoidCallback? onAbrirMisBicicletas,
  RolUsuario rol = RolUsuario.adminCentral,
}) =>
    montarConApi(
      tester,
      FranjaMiBicicletaInicio(
        onGenerarQr: onGenerarQr,
        onAbrirMisBicicletas: onAbrirMisBicicletas,
      ),
      rol: rol,
      rutas: {'GET /bicicletas': bicicletas},
    );

Future<void> _desplegar(WidgetTester tester) =>
    tocar(tester, find.byIcon(Icons.expand_more));

void main() {
  group('elegirBicicletaPreferida', () {
    BicicletaApp bici(String id, {bool activa = false, bool dentro = false}) =>
        BicicletaApp(
          id: id,
          descripcion: id,
          activa: activa,
          dentroBicicletero: dentro,
        );

    test('sin bicicletas no elige ninguna', () {
      expect(elegirBicicletaPreferida([]), isNull);
    });

    test('prefiere la que está dentro, luego la activa y luego la primera', () {
      expect(
        elegirBicicletaPreferida(
          [bici('activa', activa: true), bici('dentro', dentro: true)],
        )?.id,
        'dentro',
      );
      expect(
        elegirBicicletaPreferida([bici('otra'), bici('activa', activa: true)])
            ?.id,
        'activa',
      );
      expect(
        elegirBicicletaPreferida([bici('primera'), bici('segunda')])?.id,
        'primera',
      );
    });
  });

  group('FranjaMiBicicletaInicio', () {
    testWidgets('con la bicicleta dentro indica el bicicletero y abre el QR',
        (tester) async {
      var abiertos = 0;
      await _montar(
        tester,
        bicicletas: {
          'bicicletas': [_bicicleta(dentro: true)],
        },
        onGenerarQr: () => abiertos++,
      );

      expect(find.text('Bicicleta dentro del bicicletero'), findsOneWidget);
      expect(
        find.text('Bicicleta de la central · Biblioteca Central'),
        findsOneWidget,
      );
      expect(find.byKey(const Key('boton-generar-mi-qr')), findsNothing);

      await _desplegar(tester);
      expect(
        find.text(
          'Para registrar el retiro, presenta tu QR al guardia del bicicletero.',
        ),
        findsOneWidget,
      );

      await tocar(tester, find.byKey(const Key('boton-generar-mi-qr')));
      expect(abiertos, 1);
    });

    testWidgets('con la bicicleta fuera indica cómo registrar el ingreso',
        (tester) async {
      await _montar(
        tester,
        bicicletas: {
          'bicicletas': [_bicicleta()],
        },
        onGenerarQr: () {},
        rol: RolUsuario.administrador,
      );

      expect(find.text('Bicicleta fuera del bicicletero'), findsOneWidget);
      expect(find.text('Bicicleta de la central'), findsOneWidget);

      await _desplegar(tester);
      expect(
        find.text(
          'Para registrar el ingreso, presenta tu QR al guardia del bicicletero.',
        ),
        findsOneWidget,
      );
    });

    testWidgets('Mis bicicletas se abre desde el panel', (tester) async {
      var abiertas = 0;
      await _montar(
        tester,
        bicicletas: {
          'bicicletas': [_bicicleta()],
        },
        onGenerarQr: () {},
        onAbrirMisBicicletas: () => abiertas++,
      );
      await _desplegar(tester);

      await tocar(tester, find.byKey(const Key('boton-mis-bicicletas')));
      expect(abiertas, 1);
    });

    testWidgets('sin acceso al QR no muestra el botón', (tester) async {
      await _montar(
        tester,
        bicicletas: {
          'bicicletas': [_bicicleta()],
        },
      );
      await _desplegar(tester);

      expect(find.byKey(const Key('boton-generar-mi-qr')), findsNothing);
    });

    testWidgets('sin bicicletas registradas no ocupa espacio en Inicio',
        (tester) async {
      await _montar(
        tester,
        bicicletas: {'bicicletas': <Map<String, dynamic>>[]},
        onGenerarQr: () {},
      );

      expect(find.byKey(const Key('franja-mi-bicicleta-inicio')), findsNothing);
    });

    testWidgets('si no se pudo consultar tampoco interrumpe el tablero',
        (tester) async {
      await _montar(
        tester,
        bicicletas: const RespuestaFalsa(500),
        onGenerarQr: () {},
      );

      expect(find.byKey(const Key('franja-mi-bicicleta-inicio')), findsNothing);
    });
  });
}
