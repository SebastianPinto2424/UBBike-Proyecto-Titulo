import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:ubbike/core/modelos/rol_usuario.dart';
import 'package:ubbike/features/acceso/presentation/vista_gestion_manual_guardia.dart';
import 'package:ubbike/features/autenticacion/presentation/pantalla_registro.dart';
import 'package:ubbike/features/bicicletas/presentation/formulario_bicicleta_usuario.dart';

import 'soporte_api_falsa.dart';

const _persona = ['Nombre completo', 'RUT', 'Correo institucional'];
const _bicicleta = [
  'Descripción',
  'Marca',
  'Modelo',
  'Color',
  'Número de serie',
];
const _mensajeFoto = 'Toma o sube una foto de la bicicleta.';

typedef Datos = Map<String, String>;

Finder _campo(String etiqueta) => find.widgetWithText(TextFormField, etiqueta);

InputDecoration _decoracion(WidgetTester tester, String etiqueta) => tester
    .widgetList<InputDecorator>(find.byType(InputDecorator))
    .map((campo) => campo.decoration)
    .singleWhere((decoracion) => decoracion.labelText == etiqueta);

Future<Map<String, String?>> _ayudas(
  WidgetTester tester,
  List<String> etiquetas,
) async {
  final ayudas = <String, String?>{};
  for (final etiqueta in etiquetas) {
    await tocar(tester, _campo(etiqueta));
    ayudas[etiqueta] = _decoracion(tester, etiqueta).helperText;
  }
  return ayudas;
}

Future<Map<String, String?>> _errores(
  WidgetTester tester,
  Datos datos, {
  required String boton,
}) async {
  for (final dato in datos.entries) {
    await tester.enterText(_campo(dato.key), dato.value);
  }
  await tester.pump(const Duration(milliseconds: 600));
  await tester.pumpAndSettle();
  await tocarTexto(tester, boton);
  return {
    for (final etiqueta in datos.keys)
      etiqueta: _decoracion(tester, etiqueta).errorText,
  };
}

Future<void> _montarRegistro(WidgetTester tester) => montarConApi(
      tester,
      const PantallaRegistro(),
      conScaffold: false,
      rutas: const {},
    );

Future<void> _montarBicicleta(WidgetTester tester) => montarConApi(
      tester,
      const HojaFormularioBicicleta(bicicleta: null),
      rutas: const {},
    );

Future<ApiFalsa> _montarManual(WidgetTester tester) => montarConApi(
      tester,
      const VistaGestionManualGuardia(),
      rol: RolUsuario.guardia,
      rutas: {
        'GET /bicicleteros': {'bicicleteros': const []},
        'GET /accesos/manual/buscar': {'coincidencia': null},
      },
    );

void main() {
  testWidgets('la persona ve las mismas ayudas que en Registrarse',
      (tester) async {
    await _montarRegistro(tester);
    final registro = await _ayudas(tester, _persona);

    await _montarManual(tester);
    final manual = await _ayudas(tester, _persona);

    expect(registro.values, everyElement(isNotEmpty));
    expect(manual, registro);
  });

  const sinNombre = {
    'Nombre completo': '',
    'RUT': '12.345.678-5',
    'Correo institucional': 'ana@alumnos.ubiobio.cl',
  };
  const sinCorreo = {
    'Nombre completo': 'Ana Pérez Soto',
    'RUT': '12.345.678-5',
    'Correo institucional': '',
  };
  const sinRut = {
    'Nombre completo': 'Ana Pérez Soto',
    'RUT': '',
    'Correo institucional': 'ana@alumnos.ubiobio.cl',
  };
  const incompletos = {
    'Nombre completo': 'Ana Pérez',
    'RUT': '12.345.678',
    'Correo institucional': 'ana@alumnos',
  };
  const invalidos = {
    'Nombre completo': 'Ana 2 Pérez Soto',
    'RUT': '12.345.678-9',
    'Correo institucional': 'ana@gmail.com',
  };

  for (final (caso, datos) in [
    ('sin nombre', sinNombre),
    ('sin correo', sinCorreo),
    ('sin RUT', sinRut),
    ('con datos incompletos', incompletos),
    ('con datos inválidos', invalidos),
  ]) {
    testWidgets('una persona nueva $caso ve los errores de Registrarse',
        (tester) async {
      await _montarRegistro(tester);
      final registro = await _errores(tester, datos, boton: 'Registrar');

      final api = await _montarManual(tester);
      final manual = await _errores(tester, datos, boton: 'Confirmar ingreso');

      expect(registro.values, contains(isNotNull));
      expect(manual, registro);
      expect(api.llamadas, isNot(contains('POST /accesos/manual')));
    });
  }

  testWidgets('la bicicleta nueva ve las mismas ayudas que al registrarla',
      (tester) async {
    await _montarBicicleta(tester);
    final formulario = await _ayudas(tester, _bicicleta);
    final aro = _decoracion(tester, 'Aro').helperText;

    await _montarManual(tester);
    final manual = await _ayudas(tester, _bicicleta);

    expect(formulario.values, everyElement(isNotEmpty));
    expect(manual, formulario);
    expect(_decoracion(tester, 'Aro').helperText, aro);
  });

  testWidgets('la ayuda del aro desaparece al elegir la medida',
      (tester) async {
    for (final montar in [_montarBicicleta, _montarManual]) {
      await montar(tester);
      expect(_decoracion(tester, 'Aro').helperText, isNotEmpty);

      await tocarTexto(tester, 'Seleccionar');
      await tocarTexto(tester, '26');
      expect(_decoracion(tester, 'Aro').helperText, isNull);
    }
  });

  const vacia = {
    'Descripción': '',
    'Marca': '',
    'Modelo': '',
    'Color': '',
    'Número de serie': '',
  };
  const mala = {
    'Descripción': '--',
    'Marca': 'Trek!!',
    'Modelo': '@@@',
    'Color': 'azul123',
    'Número de serie': 'AB1234*',
  };

  for (final (caso, datos) in [('vacía', vacia), ('inválida', mala)]) {
    testWidgets('una bicicleta $caso ve los errores de Registrar bicicleta',
        (tester) async {
      await _montarBicicleta(tester);
      final formulario = await _errores(tester, datos, boton: 'Guardar');
      final aro = _decoracion(tester, 'Aro').errorText;
      expect(find.text(_mensajeFoto), findsOneWidget);

      await _montarManual(tester);
      final manual = await _errores(tester, datos, boton: 'Confirmar ingreso');

      expect(formulario.values, everyElement(isNotNull));
      expect(manual, formulario);
      expect(_decoracion(tester, 'Aro').errorText, aro);
      expect(find.text(_mensajeFoto), findsOneWidget);
    });
  }
}
