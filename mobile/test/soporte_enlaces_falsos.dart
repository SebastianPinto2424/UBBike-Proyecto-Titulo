import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';

List<String> escucharEnlaces(WidgetTester tester, {bool abre = true}) {
  const canal = MethodChannel('plugins.flutter.io/url_launcher');
  final mensajero = tester.binding.defaultBinaryMessenger;
  final abiertos = <String>[];

  mensajero.setMockMethodCallHandler(canal, (llamada) async {
    abiertos.add((llamada.arguments as Map)['url'] as String);
    return abre;
  });
  addTearDown(() => mensajero.setMockMethodCallHandler(canal, null));

  return abiertos;
}
