import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:ubbike/core/modelos/rol_usuario.dart';
import 'package:ubbike/core/providers/sesion_provider.dart';
import 'package:ubbike/core/servicios/excepcion_api.dart';
import 'package:ubbike/shared/utilidades/cerrar_ruta.dart';
import 'package:ubbike/shared/utilidades/enviar_desde_hoja.dart';

import 'soporte_api_falsa.dart';

class _Sesion extends SesionNotifier {
  @override
  Future<EstadoSesion> build() async => SesionActiva(
        usuario: usuarioDePrueba(RolUsuario.estudiante),
        token: 'token-prueba',
      );

  void terminar() => state = const AsyncData(SesionVacia());
}

class _Hoja extends StatefulWidget {
  const _Hoja({this.escrito, this.errorEnvio});

  final String? escrito;
  final String? errorEnvio;

  @override
  State<_Hoja> createState() => _HojaState();
}

class _HojaState extends State<_Hoja> {
  late final controlador = TextEditingController(text: widget.escrito);

  @override
  void dispose() {
    controlador.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          if (widget.errorEnvio != null) Text(widget.errorEnvio!),
          TextField(controller: controlador),
          TextButton(
            onPressed: () => cerrarRutaPropia(context, controlador.text),
            child: const Text('enviar'),
          ),
        ],
      );
}

class _Vista extends StatefulWidget {
  const _Vista(this.enviar);

  final Future<String> Function(String datos) enviar;

  @override
  State<_Vista> createState() => _VistaState();
}

class _VistaState extends State<_Vista> {
  bool enviando = false;

  @override
  Widget build(BuildContext context) => TextButton(
        onPressed: () => enviarDesdeHoja<String>(
          context,
          formulario: (escrito, errorEnvio) =>
              _Hoja(escrito: escrito, errorEnvio: errorEnvio),
          enviar: widget.enviar,
          alEnviar: (valor) => setState(() => enviando = valor),
        ),
        child: Text(enviando ? 'enviando' : 'abrir'),
      );
}

Future<_Sesion> _escribirYEnviar(
  WidgetTester tester,
  Future<String> Function(String datos) enviar,
) async {
  await tester.pumpWidget(
    ProviderScope(
      overrides: [sesionProvider.overrideWith(_Sesion.new)],
      child: MaterialApp(home: Scaffold(body: _Vista(enviar))),
    ),
  );
  final contenedor = ProviderScope.containerOf(
    tester.element(find.byType(_Vista)),
  );
  await contenedor.read(sesionProvider.future);
  await tocarTexto(tester, 'abrir');
  await tester.enterText(find.byType(TextField), 'lo escrito');
  await tester.tap(find.text('enviar'));
  await tester.pump();
  await tester.pump(const Duration(milliseconds: 400));
  return contenedor.read(sesionProvider.notifier) as _Sesion;
}

void main() {
  testWidgets('cierra el formulario al tocar enviar y avisa al terminar',
      (tester) async {
    final respuesta = Completer<String>();
    final enviados = <String>[];
    await _escribirYEnviar(tester, (datos) {
      enviados.add(datos);
      return respuesta.future;
    });

    expect(enviados, ['lo escrito']);
    expect(find.byType(_Hoja), findsNothing);
    expect(find.text('enviando'), findsOneWidget);

    respuesta.complete('enviado');
    await tester.pumpAndSettle();

    expect(find.text('enviado'), findsOneWidget);
    expect(find.text('abrir'), findsOneWidget);
    expect(find.byType(_Hoja), findsNothing);
  });

  testWidgets('si falla reabre el formulario con lo escrito y el motivo',
      (tester) async {
    var intentos = 0;
    await _escribirYEnviar(tester, (_) async {
      if (++intentos == 1) {
        throw const ExcepcionApi('El bicicletero está inactivo');
      }
      return 'enviado';
    });
    await tester.pumpAndSettle();

    expect(find.text('El bicicletero está inactivo'), findsOneWidget);
    expect(find.text('lo escrito'), findsOneWidget);
    expect(find.text('abrir'), findsOneWidget);

    await tocarTexto(tester, 'enviar');

    expect(intentos, 2);
    expect(find.byType(_Hoja), findsNothing);
    expect(find.text('enviado'), findsOneWidget);
  });

  testWidgets('un error inesperado se informa como falta de conexión',
      (tester) async {
    await _escribirYEnviar(tester, (_) async => throw StateError('corte'));
    await tester.pumpAndSettle();

    expect(find.text(mensajeSinConexion), findsOneWidget);
    expect(find.text('lo escrito'), findsOneWidget);
  });

  testWidgets('si la sesión terminó mientras se enviaba no reabre nada',
      (tester) async {
    final respuesta = Completer<String>();
    final sesion = await _escribirYEnviar(tester, (_) => respuesta.future);

    sesion.terminar();
    respuesta.completeError(const ExcepcionApi('Sesión expirada'));
    await tester.pumpAndSettle();

    expect(find.byType(_Hoja), findsNothing);
    expect(find.text('Sesión expirada'), findsNothing);
  });

  testWidgets('cerrar el formulario sin enviar no envía nada', (tester) async {
    var envios = 0;
    await tester.pumpWidget(
      ProviderScope(
        overrides: [sesionProvider.overrideWith(_Sesion.new)],
        child: MaterialApp(
          home: Scaffold(
            body: _Vista((_) async {
              envios++;
              return 'enviado';
            }),
          ),
        ),
      ),
    );
    await tocarTexto(tester, 'abrir');
    await tester.tapAt(const Offset(20, 20));
    await tester.pumpAndSettle();

    expect(find.byType(_Hoja), findsNothing);
    expect(envios, 0);
  });
}
