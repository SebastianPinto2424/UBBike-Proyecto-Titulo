import 'dart:convert';
import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:ubbike/core/modelos/rol_usuario.dart';
import 'package:ubbike/features/acceso/presentation/vista_gestion_manual_guardia.dart';
import 'package:ubbike/shared/widgets/selector_foto.dart';

import 'soporte_api_falsa.dart';

const _canalFotos = MethodChannel('plugins.flutter.io/image_picker');
const _fotoPng =
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGA'
    'WjR9awAAAABJRU5ErkJggg==';
const _busqueda = 'GET /accesos/manual/buscar';
const _sinCoincidencia = {'coincidencia': null};
const _conBicicleta = {
  'coincidencia': {
    'usuario': {
      'id': 'usuario-1',
      'nombre': 'Ana Pérez',
      'correo': 'ana@alumnos.ubiobio.cl',
      'rut': '11.111.111-1',
      'registroParcial': false,
      'correoVerificado': true,
      'cuentaActiva': true,
    },
    'bicicletas': [
      {
        'id': 'bici-1',
        'descripcion': 'Bici roja',
        'marca': 'Trek',
        'color': 'Rojo',
        'activa': true,
        'dentroBicicletero': false,
      },
    ],
  },
};
const _escritos = {
  'Descripción': 'Bici azul de paseo',
  'Marca': 'Oxford',
  'Modelo': 'Merak 1',
  'Color': 'Azul',
  'Número de serie': 'OX123456',
};

Finder _campo(String etiqueta) => find.widgetWithText(TextFormField, etiqueta);

EditableText _editable(WidgetTester tester, String etiqueta) =>
    tester.widget<EditableText>(
      find.descendant(
        of: _campo(etiqueta),
        matching: find.byType(EditableText),
      ),
    );

Map<String, String> _bicicletaEscrita(WidgetTester tester) => {
      for (final etiqueta in _escritos.keys)
        etiqueta: _editable(tester, etiqueta).controller.text,
    };

Iterable<String?> _camposConError(WidgetTester tester) => tester
    .widgetList<InputDecorator>(find.byType(InputDecorator))
    .where((campo) => campo.decoration.errorText != null)
    .map((campo) => campo.decoration.labelText);

String? _foto(WidgetTester tester) =>
    tester.widget<SelectorFoto>(find.byType(SelectorFoto)).fotoDataUrl;

Future<ApiFalsa> _montar(WidgetTester tester, Object respuesta) => montarConApi(
      tester,
      const VistaGestionManualGuardia(),
      rol: RolUsuario.guardia,
      rutas: {
        'GET /bicicleteros': {'bicicleteros': const []},
        _busqueda: respuesta,
      },
    );

Future<void> _escribirCorreo(WidgetTester tester, String correo) async {
  await tester.enterText(_campo('Correo institucional'), correo);
  await tester.pump(const Duration(milliseconds: 600));
  await tester.pumpAndSettle();
}

Future<void> _escribirBicicleta(WidgetTester tester) async {
  for (final dato in _escritos.entries) {
    await tester.enterText(_campo(dato.key), dato.value);
  }
  await tester.pumpAndSettle();
}

Future<void> _dejarFotoTomada(WidgetTester tester) async {
  final carpeta = Directory.systemTemp.createTempSync('foto_manual');
  final archivo = File('${carpeta.path}/foto.png')
    ..writeAsBytesSync(base64Decode(_fotoPng));
  final mensajero = tester.binding.defaultBinaryMessenger;
  mensajero.setMockMethodCallHandler(
    _canalFotos,
    (llamada) async => llamada.method == 'retrieve'
        ? {'type': 'image', 'path': archivo.path}
        : null,
  );
  addTearDown(() {
    mensajero.setMockMethodCallHandler(_canalFotos, null);
    carpeta.deleteSync(recursive: true);
  });
}

Future<void> _esperarFoto(WidgetTester tester) async {
  for (var intento = 0; intento < 50 && _foto(tester) == null; intento++) {
    await tester.runAsync(
      () => Future<void>.delayed(const Duration(milliseconds: 10)),
    );
    await tester.pump();
  }
  await tester.pumpAndSettle();
}

void main() {
  testWidgets('cancelar deja el formulario vacío y sin errores',
      (tester) async {
    await _montar(tester, _sinCoincidencia);
    await _escribirCorreo(tester, 'ana@alumnos.ubiobio.cl');
    await _escribirBicicleta(tester);
    await tocarTexto(tester, 'Confirmar ingreso');
    expect(_camposConError(tester), ['RUT', 'Nombre completo', 'Aro']);

    await tocarTexto(tester, 'Cancelar acción');

    expect(_bicicletaEscrita(tester).values, everyElement(isEmpty));
    expect(_camposConError(tester), isEmpty);
  });

  testWidgets('editar el color de una bicicleta registrada conserva el cursor',
      (tester) async {
    await _montar(tester, _conBicicleta);
    await _escribirCorreo(tester, 'ana@alumnos.ubiobio.cl');
    expect(_editable(tester, 'Color').controller.text, 'Rojo');

    await tocar(tester, _campo('Color'));
    await tester.enterText(_campo('Color'), 'Azu');
    await tester.pumpAndSettle();

    expect(_editable(tester, 'Color').controller.text, 'Azu');
    expect(_editable(tester, 'Color').focusNode.hasFocus, isTrue);
  });

  testWidgets(
      'corregir el correo de una persona nueva conserva su bicicleta y la foto',
      (tester) async {
    await _dejarFotoTomada(tester);
    await _montar(tester, _sinCoincidencia);
    await _esperarFoto(tester);
    expect(_foto(tester), isNotNull);
    await _escribirCorreo(tester, 'ana@alumnos.ubiobio.cl');
    await _escribirBicicleta(tester);

    await _escribirCorreo(tester, 'ana.perez@alumnos.ubiobio.cl');

    expect(_bicicletaEscrita(tester), _escritos);
    expect(_foto(tester), isNotNull);
  });

  testWidgets(
      'corregir el correo de una persona encontrada quita los datos de su '
      'bicicleta', (tester) async {
    final api = await _montar(tester, _conBicicleta);
    await _escribirCorreo(tester, 'ana@alumnos.ubiobio.cl');
    expect(_bicicletaEscrita(tester)['Marca'], 'Trek');

    api.responder(_busqueda, _sinCoincidencia);
    await _escribirCorreo(tester, 'beto@alumnos.ubiobio.cl');

    expect(_bicicletaEscrita(tester).values, everyElement(isEmpty));
  });
}
