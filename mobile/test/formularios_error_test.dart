import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:ubbike/core/tema/tema_ubb.dart';
import 'package:ubbike/features/acceso/presentation/hoja_denegacion_qr.dart';
import 'package:ubbike/features/acceso/presentation/hoja_solicitar_atencion.dart';
import 'package:ubbike/shared/modelos/bicicletero_app.dart';

const _bicicletero = BicicleteroApp(
  id: 'bicicletero-1',
  nombre: 'Bicicletero FACE',
  ubicacion: 'Sector FACE',
  capacidad: 20,
  ocupados: 5,
  cuposDisponibles: 15,
  porcentajeUso: 25,
);

const _otroBicicletero = BicicleteroApp(
  id: 'bicicletero-2',
  nombre: 'Bicicletero Idiomas',
  ubicacion: 'Centro de Idiomas',
  capacidad: 20,
  ocupados: 0,
  cuposDisponibles: 20,
  porcentajeUso: 0,
);

Future<List<Object?>> _abrirHoja(WidgetTester tester, Widget hoja) async {
  final resultados = <Object?>[];
  await tester.pumpWidget(
    MaterialApp(
      theme: crearTemaUbb(),
      home: Scaffold(
        body: Builder(
          builder: (context) => ElevatedButton(
            onPressed: () async => resultados.add(
              await showModalBottomSheet<Object>(
                context: context,
                isScrollControlled: true,
                builder: (_) => hoja,
              ),
            ),
            child: const Text('abrir'),
          ),
        ),
      ),
    ),
  );
  await tester.tap(find.text('abrir'));
  await tester.pumpAndSettle();
  return resultados;
}

void main() {
  group('Solicitar atención', () {
    testWidgets('si no se pudo enviar, muestra el motivo y lo ya escrito',
        (tester) async {
      await _abrirHoja(
        tester,
        const HojaSolicitarAtencion(
          bicicleteros: [_otroBicicletero, _bicicletero],
          escrito: (
            bicicleteroId: 'bicicletero-1',
            mensaje: 'Necesito retirar mi bicicleta',
          ),
          errorEnvio: 'El bicicletero está inactivo',
        ),
      );

      expect(find.text('El bicicletero está inactivo'), findsOneWidget);
      expect(find.text('Bicicletero FACE'), findsOneWidget);
      expect(find.text('Necesito retirar mi bicicleta'), findsOneWidget);
    });

    testWidgets('al enviar se cierra al instante y devuelve lo escrito',
        (tester) async {
      final resultados = await _abrirHoja(
        tester,
        const HojaSolicitarAtencion(bicicleteros: [_bicicletero]),
      );

      await tester.enterText(find.byType(TextFormField), ' Ayuda con el QR ');
      await tester
          .tap(find.widgetWithText(ElevatedButton, 'Solicitar atención'));
      await tester.pumpAndSettle();

      expect(find.byType(HojaSolicitarAtencion), findsNothing);
      expect(resultados.single, (
        bicicleteroId: 'bicicletero-1',
        mensaje: 'Ayuda con el QR',
      ));
    });
  });

  group('Rechazar un movimiento', () {
    testWidgets('pide elegir el motivo antes de enviar', (tester) async {
      var enviados = 0;
      await _abrirHoja(
        tester,
        HojaDenegacion(
          esIngreso: true,
          onConfirmar: (_) async {
            enviados++;
            return null;
          },
        ),
      );

      expect(find.text('Rechazar ingreso'), findsOneWidget);
      await tester.tap(find.widgetWithText(ElevatedButton, 'Rechazar'));
      await tester.pumpAndSettle();

      expect(find.text('Selecciona el motivo del rechazo.'), findsOneWidget);
      expect(enviados, 0);
    });

    testWidgets('envía el motivo elegido con el detalle opcional',
        (tester) async {
      String? enviado;
      await _abrirHoja(
        tester,
        HojaDenegacion(
          esIngreso: false,
          onConfirmar: (motivo) async {
            enviado = motivo;
            return null;
          },
        ),
      );

      await tester.tap(find.text('La bicicleta no coincide'));
      await tester.pump();
      await tester.enterText(find.byType(TextFormField), 'Es de otro color');
      await tester.tap(find.widgetWithText(ElevatedButton, 'Rechazar'));
      await tester.pumpAndSettle();

      expect(enviado, 'La bicicleta no coincide. Es de otro color');
      expect(find.byType(HojaDenegacion), findsNothing);
    });

    testWidgets('si el servidor lo impide, muestra el motivo en la hoja',
        (tester) async {
      await _abrirHoja(
        tester,
        HojaDenegacion(
          esIngreso: true,
          onConfirmar: (_) async => 'Este QR ya se usó',
        ),
      );

      await tester.tap(find.text('Los datos no coinciden con el titular'));
      await tester.pump();
      await tester.tap(find.widgetWithText(ElevatedButton, 'Rechazar'));
      await tester.pumpAndSettle();

      expect(find.text('Este QR ya se usó'), findsOneWidget);
      expect(find.byType(HojaDenegacion), findsOneWidget);
    });
  });
}
