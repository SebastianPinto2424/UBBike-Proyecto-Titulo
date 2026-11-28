import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:ubbike/core/modelos/rol_usuario.dart';
import 'package:ubbike/features/acceso/application/movimiento_propio_vm.dart';
import 'package:ubbike/features/acceso/presentation/franja_movimiento_propio.dart';
import 'package:ubbike/shared/modelos/bicicleta_app.dart';
import 'package:ubbike/shared/modelos/bicicletero_app.dart';
import 'package:ubbike/shared/modelos/movimiento_app.dart';
import 'package:ubbike/shared/utilidades/etiquetas_movimiento.dart';

import 'soporte_api_falsa.dart';

const _turno = {'id': 'r1', 'nombre': 'Bicicletero Central'};

Map<String, dynamic> _bicicleta({
  bool dentro = false,
  Map<String, dynamic>? enBicicletero,
}) =>
    {
      'id': 'bici-1',
      'descripcion': 'Bicicleta azul del guardia',
      'activa': true,
      'dentroBicicletero': dentro,
      'bicicleteroActual': enBicicletero,
    };

Map<String, dynamic> _movimiento(String tipo) => {
      'id': 'mov-1',
      'tipo': tipo,
      'estado': 'CONFIRMADO',
      'origen': 'MANUAL',
      'autorregistro': true,
      'creadoEn': '2026-11-23T10:00:00.000Z',
      'usuario': {
        'id': 'yo',
        'nombre': 'Persona de Prueba',
        'correo': 'a@b.cl'
      },
      'bicicleta': {
        'id': 'bici-1',
        'descripcion': 'Bicicleta azul del guardia'
      },
      'bicicletero': _turno,
      'guardia': {'id': 'yo', 'nombre': 'Persona de Prueba'},
    };

BicicletaApp _bici(
  String id, {
  bool activa = false,
  bool dentro = false,
  String? bicicleteroId,
}) =>
    BicicletaApp(
      id: id,
      descripcion: 'Bicicleta $id',
      activa: activa,
      dentroBicicletero: dentro,
      bicicleteroActualId: bicicleteroId,
    );

final _central = BicicleteroApp.desdeJson(_turno);

Future<ApiFalsa> _montar(
  WidgetTester tester, {
  List<Map<String, dynamic>>? bicicletas,
  Map<String, dynamic>? turno = _turno,
  Object? respuestaRegistro,
  VoidCallback? onAbrirMisBicicletas,
}) =>
    montarConApi(
      tester,
      FranjaMovimientoPropio(onAbrirMisBicicletas: onAbrirMisBicicletas),
      rol: RolUsuario.guardia,
      rutas: {
        'GET /bicicletas': {
          'bicicletas': bicicletas ?? [_bicicleta()]
        },
        'GET /guardias/me/bicicletero': {'bicicletero': turno},
        'POST /accesos/propio': respuestaRegistro ??
            RespuestaFalsa(201, {'movimiento': _movimiento('INGRESO')}),
      },
    );

Future<void> _desplegar(WidgetTester tester) =>
    tocar(tester, find.byIcon(Icons.expand_more));

ElevatedButton _boton(WidgetTester tester) => tester.widget<ElevatedButton>(
      find.byKey(const Key('boton-movimiento-propio')),
    );

void main() {
  group('calcularEstadoMovimientoPropio', () {
    test('sin bicicletas pide registrar una', () {
      final estado = calcularEstadoMovimientoPropio([], _central);

      expect(estado.situacion, SituacionMovimientoPropio.sinBicicleta);
      expect(estado.puedeRegistrar, isFalse);
    });

    test('sin turno no permite registrar el ingreso', () {
      final estado =
          calcularEstadoMovimientoPropio([_bici('b1', activa: true)], null);

      expect(estado.situacion, SituacionMovimientoPropio.sinTurno);
      expect(estado.puedeRegistrar, isFalse);
    });

    test('con turno y la bicicleta fuera ofrece el ingreso', () {
      final estado =
          calcularEstadoMovimientoPropio([_bici('b1', activa: true)], _central);

      expect(estado.situacion, SituacionMovimientoPropio.ingreso);
      expect(estado.esRetiro, isFalse);
    });

    test('con la bicicleta en su bicicletero ofrece el retiro', () {
      final estado = calcularEstadoMovimientoPropio(
        [_bici('b1', activa: true, dentro: true, bicicleteroId: 'r1')],
        _central,
      );

      expect(estado.situacion, SituacionMovimientoPropio.retiro);
      expect(estado.puedeRegistrar, isTrue);
    });

    test('con la bicicleta en otro bicicletero no permite el retiro', () {
      final estado = calcularEstadoMovimientoPropio(
        [_bici('b1', activa: true, dentro: true, bicicleteroId: 'r2')],
        _central,
      );

      expect(estado.situacion, SituacionMovimientoPropio.enOtroBicicletero);
      expect(estado.esRetiro, isTrue);
      expect(estado.puedeRegistrar, isFalse);
    });

    test('con la bicicleta dentro y sin turno pide iniciar el turno', () {
      final estado = calcularEstadoMovimientoPropio(
        [_bici('b1', activa: true, dentro: true, bicicleteroId: 'r1')],
        null,
      );

      expect(estado.situacion, SituacionMovimientoPropio.sinTurno);
      expect(estado.esRetiro, isTrue);
      expect(estado.puedeRegistrar, isFalse);
    });

    test('prefiere la bicicleta que está dentro antes que la activa', () {
      final estado = calcularEstadoMovimientoPropio(
        [
          _bici('activa', activa: true),
          _bici('guardada', dentro: true, bicicleteroId: 'r1'),
        ],
        _central,
      );

      expect(estado.bicicleta?.id, 'guardada');
      expect(estado.situacion, SituacionMovimientoPropio.retiro);
    });
  });

  group('marca de autorregistro', () {
    test('el movimiento la lee de la API y por defecto es falsa', () {
      final propio = MovimientoApp.desdeJson(_movimiento('INGRESO'));
      final ajeno = MovimientoApp.desdeJson(
        {..._movimiento('INGRESO')}..remove('autorregistro'),
      );

      expect(propio.autorregistro, isTrue);
      expect(ajeno.autorregistro, isFalse);
    });

    test('el método se muestra como Autorregistro', () {
      expect(
        etiquetaMetodoMovimiento(origen: 'MANUAL', autorregistro: true),
        'Autorregistro',
      );
      expect(
        etiquetaMetodoMovimiento(origen: 'MANUAL', autorregistro: false),
        'Manual',
      );
      expect(etiquetaOrigenMovimientoFiltro('AUTORREGISTRO'), 'Autorregistro');
    });
  });

  group('FranjaMovimientoPropio', () {
    testWidgets('plegada muestra solo el estado de la bicicleta',
        (tester) async {
      await _montar(tester);

      expect(find.text('Bicicleta fuera del bicicletero'), findsOneWidget);
      expect(find.text('Bicicleta azul del guardia'), findsOneWidget);
      expect(find.byKey(const Key('boton-movimiento-propio')), findsNothing);
      expect(find.text('Se registrará en Bicicletero Central.'), findsNothing);
    });

    testWidgets('desplegada permite ingresar con confirmación y comprobante',
        (tester) async {
      final api = await _montar(tester);
      await _desplegar(tester);

      expect(
          find.text('Se registrará en Bicicletero Central.'), findsOneWidget);

      await tocar(tester, find.byKey(const Key('boton-movimiento-propio')));
      expect(find.text('Confirmar ingreso'), findsNWidgets(2));
      expect(find.text('Tipo de registro'), findsOneWidget);
      expect(find.text('Autorregistro'), findsOneWidget);
      expect(
        find.text('Recibirás el comprobante del ingreso en tu correo.'),
        findsOneWidget,
      );

      await tester.tap(find.byKey(const Key('confirmar-movimiento-propio')));
      await tester.pump();
      await tester.pump();
      await tester.pump();

      expect(api.cuerpoDe('POST /accesos/propio'), {'bicicletaId': 'bici-1'});
      expect(find.text('Ingreso registrado'), findsOneWidget);

      await tester.pump(const Duration(milliseconds: 1700));
      await tester.pumpAndSettle();
      expect(find.text('Ingreso registrado'), findsNothing);
    });

    testWidgets('después de registrar vuelve a quedar plegada', (tester) async {
      final api = await _montar(tester);
      await _desplegar(tester);
      await tocar(tester, find.byKey(const Key('boton-movimiento-propio')));

      api.responder('GET /bicicletas', {
        'bicicletas': [_bicicleta(dentro: true, enBicicletero: _turno)],
      });
      await tester.tap(find.byKey(const Key('confirmar-movimiento-propio')));
      await tester.pump();
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 1700));
      await tester.pumpAndSettle();

      expect(find.text('Bicicleta dentro del bicicletero'), findsOneWidget);
      expect(find.byKey(const Key('boton-movimiento-propio')), findsNothing);
    });

    testWidgets('cancelar la confirmación no registra nada', (tester) async {
      final api = await _montar(tester);
      await _desplegar(tester);

      await tocar(tester, find.byKey(const Key('boton-movimiento-propio')));
      await tocarTexto(tester, 'Cancelar');

      expect(api.llamadas, isNot(contains('POST /accesos/propio')));
    });

    testWidgets('con la bicicleta en su bicicletero ofrece retirar',
        (tester) async {
      await _montar(
        tester,
        bicicletas: [_bicicleta(dentro: true, enBicicletero: _turno)],
      );

      expect(
        find.text('Bicicleta azul del guardia · Bicicletero Central'),
        findsOneWidget,
      );

      await _desplegar(tester);
      expect(
        find.text('El retiro se registrará en Bicicletero Central.'),
        findsOneWidget,
      );
      expect(find.text('Retirar'), findsOneWidget);
      expect(_boton(tester).enabled, isTrue);
    });

    testWidgets('sin turno explica cómo iniciarlo y no ofrece registrar',
        (tester) async {
      await _montar(tester, turno: null);
      await _desplegar(tester);

      expect(
        find.text(
          'Inicia tu turno seleccionando un bicicletero para registrar el ingreso.',
        ),
        findsOneWidget,
      );
      expect(find.byKey(const Key('boton-movimiento-propio')), findsNothing);
    });

    testWidgets('dentro y sin turno indica dónde iniciar el turno',
        (tester) async {
      await _montar(
        tester,
        turno: null,
        bicicletas: [_bicicleta(dentro: true, enBicicletero: _turno)],
      );
      await _desplegar(tester);

      expect(
        find.text(
          'Inicia tu turno en Bicicletero Central para registrar el retiro.',
        ),
        findsOneWidget,
      );
      expect(find.byKey(const Key('boton-movimiento-propio')), findsNothing);
    });

    testWidgets('en otro bicicletero indica dónde se registra el retiro',
        (tester) async {
      await _montar(
        tester,
        bicicletas: [
          _bicicleta(
            dentro: true,
            enBicicletero: {'id': 'r2', 'nombre': 'Biblioteca'},
          ),
        ],
      );
      await _desplegar(tester);

      expect(
        find.text('El retiro debe registrarse en Biblioteca.'),
        findsOneWidget,
      );
      expect(find.byKey(const Key('boton-movimiento-propio')), findsNothing);
    });

    testWidgets('el botón Mis bicicletas abre el detalle', (tester) async {
      var abiertas = 0;
      await _montar(tester, onAbrirMisBicicletas: () => abiertas++);
      await _desplegar(tester);

      await tocar(tester, find.byKey(const Key('boton-mis-bicicletas')));
      expect(abiertas, 1);
    });

    testWidgets('muestra el aviso del servidor si no se pudo registrar',
        (tester) async {
      await _montar(
        tester,
        respuestaRegistro: const RespuestaFalsa(
          409,
          {'message': 'El bicicletero no tiene cupos disponibles'},
        ),
      );
      await _desplegar(tester);

      await tocar(tester, find.byKey(const Key('boton-movimiento-propio')));
      await tocar(tester, find.byKey(const Key('confirmar-movimiento-propio')));

      expect(
        find.text('El bicicletero no tiene cupos disponibles'),
        findsOneWidget,
      );
      expect(find.text('Ingreso registrado'), findsNothing);
    });

    testWidgets('sin bicicletas registradas no ocupa espacio', (tester) async {
      await _montar(tester, bicicletas: []);

      expect(find.byKey(const Key('franja-movimiento-propio')), findsNothing);
    });
  });
}
