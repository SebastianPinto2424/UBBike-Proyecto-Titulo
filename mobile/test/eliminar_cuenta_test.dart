import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:ubbike/core/configuracion/configuracion_api.dart';
import 'package:ubbike/core/modelos/rol_usuario.dart';
import 'package:ubbike/core/providers/sesion_provider.dart';
import 'package:ubbike/core/servicios/excepcion_api.dart';
import 'package:ubbike/features/perfil/presentation/pantalla_eliminar_cuenta.dart';
import 'package:ubbike/features/perfil/presentation/pantalla_principal_perfil.dart';
import 'package:ubbike/shared/widgets/dialogo_accion.dart';

import 'soporte_api_falsa.dart';
import 'soporte_enlaces_falsos.dart';
import 'soporte_textos.dart';

const _ruta = 'DELETE /privacidad/cuenta';
const _clave = 'Bicicleta#2026ubb';

Finder get _boton => find.widgetWithText(ElevatedButton, 'Eliminar mi cuenta');

Future<ApiFalsa> _montarPantalla(
  WidgetTester tester, {
  Object? respuesta = const {'message': 'Cuenta eliminada'},
}) =>
    montarConApi(
      tester,
      const PantallaEliminarCuenta(),
      conScaffold: false,
      rutas: {_ruta: respuesta},
    );

Future<void> _confirmarCon(WidgetTester tester, String contrasena) async {
  await tester.enterText(find.byType(TextFormField), contrasena);
  await tester.pump();
  await tocar(tester, _boton);
  await tocar(tester, find.byKey(const Key('eliminar-confirmar')));
}

EstadoSesion? _sesion(WidgetTester tester) => ProviderScope.containerOf(
      tester.element(find.byType(PantallaEliminarCuenta)),
    ).read(sesionProvider).valueOrNull;

void main() {
  group('privacidad y ayuda en el perfil', () {
    testWidgets('abre los términos, la política de privacidad y la ayuda',
        (tester) async {
      final abiertos = escucharEnlaces(tester);
      await montarConApi(
        tester,
        const VistaPerfil(rol: RolUsuario.estudiante),
        rutas: const {},
      );

      await tocarTexto(tester, 'Términos de uso');
      await tocarTexto(tester, 'Política de privacidad');
      await tocarTexto(tester, 'Ayuda y contacto');

      expect(abiertos, [
        '${ConfiguracionApi.baseUrl}/privacidad/terminos',
        '${ConfiguracionApi.baseUrl}/privacidad',
        '${ConfiguracionApi.baseUrl}/soporte',
      ]);
    });

    testWidgets('avisa si el celular no puede abrir la página', (tester) async {
      escucharEnlaces(tester, abre: false);
      await montarConApi(
        tester,
        const VistaPerfil(rol: RolUsuario.estudiante),
        rutas: const {},
      );

      await tocarTexto(tester, 'Política de privacidad');

      expect(find.text('No pudimos abrir la página. Intenta nuevamente.'),
          findsOneWidget);
    });

    for (final rol in RolUsuario.values) {
      testWidgets('${rol.etiqueta} llega a la pantalla para eliminar su cuenta',
          (tester) async {
        await montarConApi(tester, VistaPerfil(rol: rol),
            rol: rol, rutas: const {});

        await tocarTexto(tester, 'Eliminar mi cuenta');

        expect(find.byType(PantallaEliminarCuenta), findsOneWidget);
        expect(find.text('Qué se borra al momento'), findsOneWidget);
        expect(find.text('Qué se borra a los 90 días'), findsOneWidget);
        expect(find.text('Qué se conserva'), findsOneWidget);
      });
    }
  });

  group('eliminar la cuenta', () {
    testWidgets('exige la contraseña antes de preguntar', (tester) async {
      final api = await _montarPantalla(tester);

      await tocar(tester, _boton);

      expect(find.text('Ingresa tu contraseña.'), findsOneWidget);
      expect(find.text('¿Eliminar tu cuenta?'), findsNothing);
      expect(api.llamadas, isEmpty);
    });

    testWidgets('cancelar la confirmación no elimina nada', (tester) async {
      final api = await _montarPantalla(tester);
      await tester.enterText(find.byType(TextFormField), _clave);
      await tocar(tester, _boton);

      expect(find.text('persona@alumnos.ubiobio.cl'), findsOneWidget);
      await tocar(tester, find.byKey(const Key('eliminar-cancelar')));

      expect(api.llamadas, isEmpty);
      expect(_sesion(tester), isA<SesionActiva>());
    });

    testWidgets(
        'al confirmar cierra la sesión y borra lo guardado en el '
        'celular', (tester) async {
      final api = await _montarPantalla(tester);
      const almacen = FlutterSecureStorage();
      await almacen.write(key: 'ubbike_borrador_incidencia', value: '{}');
      await almacen.write(key: 'ubbike_borrador_bicicleta', value: '{}');

      await _confirmarCon(tester, _clave);

      expect(api.cuerpoDe(_ruta), {'contrasena': _clave});
      expect((_sesion(tester) as SesionVacia).motivo,
          mensajeCuentaEliminadaPorTitular);
      expect(await almacen.readAll(), isEmpty);
    });

    testWidgets(
        'una contraseña incorrecta se marca en el campo y se puede '
        'corregir', (tester) async {
      final api = await _montarPantalla(
        tester,
        respuesta: const RespuestaFalsa(400, {
          'message': 'La contraseña no es correcta',
          'codigo': 'CONTRASENA_INCORRECTA',
        }),
      );
      await _confirmarCon(tester, 'Otra#2026ubb');

      expect(find.text('La contraseña no es correcta'), findsOneWidget);
      expect(tester.testTextInput.isVisible, isFalse);
      expect(_sesion(tester), isA<SesionActiva>());

      api.responder(_ruta, const {'message': 'Cuenta eliminada'});
      await _confirmarCon(tester, _clave);

      expect(find.text('La contraseña no es correcta'), findsNothing);
      expect(_sesion(tester), isA<SesionVacia>());
    });

    testWidgets(
        'con la bicicleta dentro muestra qué hacer y mantiene la '
        'sesión', (tester) async {
      const mensaje = 'Tienes una bicicleta dentro de un bicicletero. Registra '
          'su retiro antes de eliminar tu cuenta.';
      await _montarPantalla(
        tester,
        respuesta: const RespuestaFalsa(409, {'message': mensaje}),
      );

      await _confirmarCon(tester, _clave);

      expect(find.text(mensaje), findsOneWidget);
      expect(_sesion(tester), isA<SesionActiva>());
    });

    testWidgets('sin conexión avisa y deja reintentar', (tester) async {
      await _montarPantalla(
        tester,
        respuesta: (_) => throw TimeoutException('sin red'),
      );

      await _confirmarCon(tester, _clave);

      expect(find.text(mensajeSinConexion), findsOneWidget);
      expect(_boton, findsOneWidget);
      expect(_sesion(tester), isA<SesionActiva>());
    });

    testWidgets('mientras elimina no permite repetir la solicitud',
        (tester) async {
      final respuesta = Completer<Object?>();
      final api = await _montarPantalla(
        tester,
        respuesta: (_) => respuesta.future,
      );
      await tester.enterText(find.byType(TextFormField), _clave);
      await tocar(tester, _boton);
      await tester.tap(find.byKey(const Key('eliminar-confirmar')));
      await tester.pump();
      await tester.pump(const Duration(seconds: 1));

      expect(find.text('Eliminando…'), findsOneWidget);
      expect(
        tester.widget<ElevatedButton>(find.byType(ElevatedButton)).onPressed,
        isNull,
      );

      respuesta.complete(const {'message': 'Cuenta eliminada'});
      await tester.pumpAndSettle();
      expect(api.llamadas, [_ruta]);
    });

    testWidgets('se lee completa en una pantalla angosta con letra grande',
        (tester) async {
      await _montarPantalla(tester);
      tester.view.physicalSize = const Size(320, 640);
      tester.view.devicePixelRatio = 1;
      tester.platformDispatcher.textScaleFactorTestValue = 1.8;
      addTearDown(tester.platformDispatcher.clearTextScaleFactorTestValue);
      await tester.pumpAndSettle();

      expect(tester.takeException(), isNull);
      await tester.scrollUntilVisible(_boton, 200,
          scrollable: find.byType(Scrollable).first);
      expect(tester.takeException(), isNull);

      await tester.enterText(find.byType(TextFormField), _clave);
      await tocar(tester, _boton);

      final correo = find.text('persona@alumnos.ubiobio.cl');
      expect(lineasDe(tester, correo), 1);
      final aviso = tester.getRect(find.byType(DialogoAccion));
      expect(tester.getRect(correo).left, greaterThan(aviso.left));
      expect(tester.getRect(correo).right, lessThan(aviso.right));
      expect(tester.takeException(), isNull);
    });
  });
}
