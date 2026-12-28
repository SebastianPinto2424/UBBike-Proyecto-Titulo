import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:ubbike/app/principal/aviso_notificacion.dart';
import 'package:ubbike/app/principal/pantalla_principal.dart';
import 'package:ubbike/core/modelos/rol_usuario.dart';
import 'package:ubbike/core/servicios/cliente_api.dart';
import 'package:ubbike/core/servicios/fcm_servicio.dart';
import 'package:ubbike/features/notificaciones/application/controlador_notificaciones.dart';
import 'package:ubbike/features/notificaciones/data/notificacion_api.dart';
import 'package:ubbike/features/notificaciones/data/notificacion_repositorio.dart';

import 'soporte_api_falsa.dart';

class _Bandeja {
  _Bandeja(List<String> ids) {
    ids.forEach(recibir);
  }

  final _avisos = <Map<String, dynamic>>[];

  void recibir(String id) => _avisos.insert(0, {
        'id': id,
        'titulo': 'Solicitud $id',
        'mensaje': 'Piden atención en Biblioteca.',
        'tipo': 'SOLICITUD_GUARDIA',
        'leida': false,
        'creadaEn': DateTime.now().toUtc().toIso8601String(),
      });

  Map<String, dynamic> pagina() => {
        'notificaciones': [
          for (final aviso in _avisos) {...aviso}
        ],
        'nextCursor': null,
        'noLeidas': _avisos.where((aviso) => aviso['leida'] == false).length,
      };

  Map<String, dynamic> leer(String id) {
    _avisos.firstWhere((aviso) => aviso['id'] == id)['leida'] = true;
    return const {};
  }

  Map<String, Object?> get rutas => {
        'GET /notificaciones': (dynamic _) => pagina(),
        'PATCH /notificaciones/n1/leida': (dynamic _) => leer('n1'),
      };
}

const _lecturaN1 = 'PATCH /notificaciones/n1/leida';

int _lecturas(ApiFalsa api) =>
    api.llamadas.where((llamada) => llamada == _lecturaN1).length;

ControladorNotificaciones _controlador(ApiFalsa api) {
  final controlador = ControladorNotificaciones(
    notificacionRepositorio: NotificacionRepositorio(
      NotificacionApi(cliente: ClienteApi(cliente: api.cliente)),
    ),
  );
  addTearDown(controlador.dispose);
  return controlador;
}

int _campana(WidgetTester tester) => tester
    .widget<IconoNotificaciones>(find.byType(IconoNotificaciones))
    .cantidad;

Future<ApiFalsa> _montar(WidgetTester tester, _Bandeja bandeja) => montarConApi(
      tester,
      const PantallaPrincipal(),
      conScaffold: false,
      rol: RolUsuario.guardia,
      rutas: {
        'GET /bicicletas': const {'bicicletas': []},
        'GET /bicicletas/activa': const {'bicicleta': null},
        'GET /bicicleteros': const {'bicicleteros': []},
        'GET /guardias/me/bicicletero': const {'bicicletero': null},
        'GET /solicitudes-guardia': const {'solicitudes': []},
        'GET /incidencias': const {'incidencias': [], 'nextCursor': null},
        ...bandeja.rutas,
      },
    );

Future<void> _tocarEnElCelular(WidgetTester tester) async {
  FcmServicio.instancia.notificacionTocada.value = {
    'tipo': 'SOLICITUD_GUARDIA',
    'notificacionId': 'n1',
  };
  await tester.pumpAndSettle();
}

Future<void> _llegaConLaAppAbierta(
  WidgetTester tester,
  _Bandeja bandeja,
) async {
  bandeja.recibir('n1');
  await tester.pump(const Duration(seconds: 31));
  await tester.pump(const Duration(milliseconds: 500));
}

void main() {
  tearDown(() {
    FcmServicio.instancia
      ..notificacionTocada.value = null
      ..avisaEnElCelular = false;
  });

  group('lectura de una notificación', () {
    test('baja el número de la campana sin esperar al servidor', () async {
      final bandeja = _Bandeja(['n1', 'n2']);
      final espera = Completer<void>();
      final api = ApiFalsa({
        ...bandeja.rutas,
        _lecturaN1: (dynamic _) async {
          await espera.future;
          return bandeja.leer('n1');
        },
      });
      final controlador = _controlador(api);
      await controlador.actualizar();
      expect(controlador.noLeidas, 2);

      final lectura = controlador.marcarLeida('n1');
      expect(controlador.noLeidas, 1);

      espera.complete();
      await lectura;
      expect(controlador.noLeidas, 1);
      expect(_lecturas(api), 1);
    });

    test('una actualización en curso no devuelve el número anterior', () async {
      final bandeja = _Bandeja(['n1', 'n2']);
      final espera = Completer<void>();
      final api = ApiFalsa({
        ...bandeja.rutas,
        'GET /notificaciones': (dynamic _) async {
          final anterior = bandeja.pagina();
          await espera.future;
          return anterior;
        },
      });
      final controlador = _controlador(api);
      final enCurso = controlador.actualizar();

      await controlador.marcarLeida('n1');
      espera.complete();
      await enCurso;

      expect(controlador.noLeidas, 1);
    });

    test('si no llega al servidor lo vuelve a intentar', () async {
      final bandeja = _Bandeja(['n1']);
      final api = ApiFalsa({
        ...bandeja.rutas,
        _lecturaN1: const RespuestaFalsa(503),
      });
      final controlador = _controlador(api);
      await controlador.actualizar();

      await controlador.marcarLeida('n1');
      expect(controlador.noLeidas, 0);
      expect(bandeja.pagina()['noLeidas'], 1);

      api.responder(_lecturaN1, (dynamic _) => bandeja.leer('n1'));
      await controlador.actualizar();
      await pumpEventQueue();

      expect(bandeja.pagina()['noLeidas'], 0);
      expect(controlador.noLeidas, 0);
    });
  });

  testWidgets('tocar la notificación del celular la deja leída y abre su lugar',
      (tester) async {
    final bandeja = _Bandeja(['n1']);
    final api = await _montar(tester, bandeja);
    expect(_campana(tester), 1);

    await _tocarEnElCelular(tester);

    expect(find.text('Sin alertas'), findsOneWidget);
    expect(_campana(tester), 0);
    expect(_lecturas(api), 1);
    expect(find.byType(SnackBar), findsNothing);
  });

  testWidgets('tocar la notificación cierra lo que estaba abierto encima',
      (tester) async {
    await _montar(tester, _Bandeja(['n1']));
    await tocar(tester, find.byTooltip('Notificaciones'));
    expect(find.text('Solicitud n1'), findsOneWidget);

    await _tocarEnElCelular(tester);

    expect(find.text('Solicitud n1'), findsNothing);
    expect(find.text('Sin alertas'), findsOneWidget);
  });

  testWidgets('el mensaje flotante lleva directo a lo que avisa',
      (tester) async {
    final bandeja = _Bandeja([]);
    final api = await _montar(tester, bandeja);
    await _llegaConLaAppAbierta(tester, bandeja);
    expect(find.text('Solicitud n1'), findsOneWidget);
    expect(_campana(tester), 1);

    await tocarTexto(tester, 'Ver');

    expect(find.text('Sin alertas'), findsOneWidget);
    expect(find.text('Solicitud n1'), findsNothing);
    expect(_campana(tester), 0);
    expect(_lecturas(api), 1);
  });

  testWidgets('si el celular ya avisa no repite el mensaje dentro de la app',
      (tester) async {
    final bandeja = _Bandeja([]);
    await _montar(tester, bandeja);
    FcmServicio.instancia.avisaEnElCelular = true;

    await _llegaConLaAppAbierta(tester, bandeja);

    expect(_campana(tester), 1);
    expect(find.byType(SnackBar), findsNothing);
  });
}
