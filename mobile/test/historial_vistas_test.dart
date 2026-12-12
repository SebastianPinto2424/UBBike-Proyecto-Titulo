import 'dart:async';
import 'dart:typed_data';

import 'package:file_saver/file_saver.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:share_plus/share_plus.dart';
import 'package:ubbike/core/modelos/rol_usuario.dart';
import 'package:ubbike/features/historial/presentation/vista_movimientos_central.dart';
import 'package:ubbike/features/historial/presentation/vista_movimientos_usuario.dart';
import 'package:ubbike/features/historial/presentation/vista_operaciones_guardias_central.dart';
import 'package:ubbike/shared/servicios/compartir_reporte.dart';
import 'package:ubbike/shared/servicios/descarga_reporte.dart';

import 'soporte_api_falsa.dart';
import 'soporte_entrega_falsa.dart';

Map<String, dynamic> _movimiento(
  String id, {
  String tipo = 'INGRESO',
  String estado = 'CONFIRMADO',
  String guardia = 'Pedro Soto',
  String bicicletero = 'Biblioteca Central',
  String? motivo,
}) =>
    {
      'id': id,
      'tipo': tipo,
      'estado': estado,
      'origen': 'QR',
      'creadoEn': '2026-10-20T13:30:00.000Z',
      'motivoDenegacion': motivo,
      'usuario': {
        'id': 'u1',
        'nombre': 'Ana Rojas',
        'correo': 'ana@alumnos.ubiobio.cl',
        'rut': '11.111.111-1',
      },
      'bicicleta': {
        'id': 'b1',
        'descripcion': 'Urbana azul',
        'marca': 'Oxford'
      },
      'bicicletero': {'id': 'r1', 'nombre': bicicletero},
      'guardia': {
        'id': 'g1',
        'nombre': guardia,
        'correo': 'guardia@ubiobio.cl'
      },
    };

Map<String, dynamic> _pagina(
  List<Map<String, dynamic>> movimientos, {
  int pagina = 1,
  int totalPaginas = 1,
  int? total,
}) =>
    {
      'movimientos': movimientos,
      'metadatos': {
        'pagina': pagina,
        'totalPaginas': totalPaginas,
        'total': total ?? movimientos.length,
        'limite': 20,
      },
    };

const _opciones = {
  'bicicleteros': [
    {'id': 'r1', 'nombre': 'Biblioteca Central'},
  ],
  'guardias': [
    {'id': 'g1', 'nombre': 'Pedro Soto', 'rol': 'GUARDIA'},
  ],
};

Iterable<Map<String, String>> _consultas(ApiFalsa api) => api.peticiones
    .where((p) => p.method == 'GET' && p.url.path == '/historial')
    .map((p) => p.url.queryParameters);

Object? _porPagina(http.Request peticion) =>
    peticion.url.queryParameters['page'] == '2'
        ? _pagina([_movimiento('m2', tipo: 'RETIRO')],
            pagina: 2, totalPaginas: 2, total: 2)
        : _pagina([_movimiento('m1')], totalPaginas: 2, total: 2);

final _pdf = Uint8List.fromList([0x25, 0x50, 0x44, 0x46]);
final _excel = Uint8List.fromList([0x50, 0x4b, 0x03, 0x04]);
const _tipoExcel =
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const _nombreReporte = r'^historial-ubbike-\d{4}-\d{2}-\d{2}_\d{2}-\d{2}';

Map<String, Object?> _rutasComunes() => {
      'GET /historial/opciones': _opciones,
      'GET /historial/exportar-excel': _excel,
      'GET /historial/exportar-pdf': _pdf,
    };

List<Override> _entregaFalsa({
  GuardadorFalso? guardador,
  CompartidorFalso? compartidor,
}) =>
    [
      descargaReporteProvider.overrideWithValue(
          DescargaReporte(guardador: guardador ?? GuardadorFalso())),
      compartirReporteProvider.overrideWithValue(
          CompartirReporte(compartidor: compartidor ?? CompartidorFalso())),
    ];

Future<void> _abrirVistaPrevia(
  WidgetTester tester,
  String formato, {
  String accion = 'Descargar',
}) async {
  await tocarTexto(tester, 'Exportar');
  await tocarTexto(tester, formato);
  await tester.tap(find.text(accion).hitTestable().last);
  await tester.pump();
  await tester.pump(const Duration(seconds: 1));
}

void main() {
  group('movimientos del usuario', () {
    Future<ApiFalsa> montar(WidgetTester tester, Object? historial) =>
        montarConApi(
          tester,
          const VistaMovimientosUsuario(),
          rutas: {'GET /historial': historial},
        );

    testWidgets('sin movimientos lo indica', (tester) async {
      await montar(tester, _pagina([]));

      expect(find.text('Mis movimientos'), findsOneWidget);
      expect(find.text('Sin movimientos'), findsOneWidget);
    });

    testWidgets('si falla la carga permite reintentar', (tester) async {
      final api = await montar(tester, const RespuestaFalsa(500));

      expect(find.text('No se pudieron cargar movimientos'), findsOneWidget);

      api.responder('GET /historial', _pagina([_movimiento('m1')]));
      await tocarTexto(tester, 'No se pudieron cargar movimientos');

      expect(find.text('Biblioteca Central'), findsWidgets);
    });

    testWidgets('muestra el detalle de un retiro denegado', (tester) async {
      await montar(
        tester,
        _pagina([
          _movimiento('m1',
              tipo: 'RETIRO',
              estado: 'DENEGADO',
              motivo: 'La bicicleta no coincide'),
        ]),
      );

      expect(find.text('Denegado'), findsWidgets);
      expect(find.textContaining('Retiro'), findsWidgets);
    });

    testWidgets('filtrar por tipo consulta solo ingresos', (tester) async {
      final api = await montar(tester, _pagina([_movimiento('m1')]));

      await tocarTexto(tester, 'Filtros');
      await tocarTexto(tester, 'Ingresos');

      expect(_consultas(api).last['tipo'], 'INGRESO');
    });

    testWidgets('carga la página siguiente', (tester) async {
      final api = await montar(tester, _porPagina);

      await tocarTexto(tester, 'Cargar más movimientos');

      expect(_consultas(api).last['page'], '2');
      expect(find.text('Cargar más movimientos'), findsNothing);
    });

    testWidgets('siempre pide solo los movimientos propios', (tester) async {
      final api = await montar(tester, _porPagina);

      await tocarTexto(tester, 'Cargar más movimientos');

      expect(_consultas(api).map((consulta) => consulta['alcance']),
          everyElement('PROPIO'));
    });
  });

  group('historial de central', () {
    Future<ApiFalsa> montar(
      WidgetTester tester,
      Object? historial, {
      GuardadorFalso? guardador,
      CompartidorFalso? compartidor,
    }) =>
        montarConApi(
          tester,
          const VistaMovimientosCentral(),
          rol: RolUsuario.adminCentral,
          rutas: {'GET /historial': historial, ..._rutasComunes()},
          overrides:
              _entregaFalsa(guardador: guardador, compartidor: compartidor),
        );

    testWidgets('lista los movimientos con su detalle', (tester) async {
      await montar(tester, _pagina([_movimiento('m1')]));

      expect(find.text('Historial'), findsOneWidget);
      expect(find.text('Ingreso | Ana Rojas'), findsWidgets);
      expect(find.text('Pedro Soto'), findsWidgets);
      expect(find.text('Confirmado'), findsWidgets);
    });

    testWidgets('sin coincidencias muestra el estado vacío', (tester) async {
      await montar(tester, _pagina([]));

      expect(find.text('Sin movimientos'), findsOneWidget);
    });

    testWidgets('si falla la carga lo informa', (tester) async {
      await montar(tester, const RespuestaFalsa(500));

      expect(find.text('No se pudieron cargar movimientos'), findsOneWidget);
    });

    testWidgets('usa la semana como período por defecto', (tester) async {
      final api = await montar(tester, _pagina([_movimiento('m1')]));

      expect(_consultas(api).first['periodo'], 'SEMANA');
      expect(_consultas(api).first.containsKey('alcance'), isFalse);
    });

    testWidgets('buscar envía el texto al backend', (tester) async {
      final api = await montar(tester, _pagina([_movimiento('m1')]));

      await tester.enterText(
        find.widgetWithText(
            TextField, 'Buscar por bicicleta, bicicletero o guardia'),
        'oxford',
      );
      await tester.pump(const Duration(milliseconds: 600));
      await tester.pumpAndSettle();

      expect(_consultas(api).last['q'], 'oxford');
    });

    testWidgets('los filtros cambian la consulta y se pueden quitar',
        (tester) async {
      final api = await montar(tester, _pagina([_movimiento('m1')]));

      await tocarTexto(tester, 'Filtros');
      await tocarTexto(tester, 'Mes');
      expect(_consultas(api).last['periodo'], 'MES');

      await tocarTexto(tester, 'Retiros');
      expect(_consultas(api).last['tipo'], 'RETIRO');

      await tocarTexto(tester, 'Denegados');
      expect(_consultas(api).last['estado'], 'DENEGADO');

      await tocarTexto(tester, 'Manual');
      expect(_consultas(api).last['origen'], 'MANUAL');

      await tocarTexto(tester, 'Restablecer filtros');
      final consulta = _consultas(api).last;
      expect(consulta['periodo'], 'SEMANA');
      expect(consulta.containsKey('tipo'), isFalse);
    });

    testWidgets('carga más movimientos por página', (tester) async {
      final api = await montar(tester, _porPagina);

      expect(find.text('Mostrando 1 de 2 movimientos'), findsOneWidget);
      await tocarTexto(tester, 'Cargar más');

      expect(_consultas(api).last['page'], '2');
      expect(
          find.text('Mostrando los 2 movimientos del filtro'), findsOneWidget);
    });

    testWidgets('la vista previa pide 20 filas y muestra el total del servidor',
        (tester) async {
      final api = await montar(
        tester,
        _pagina([_movimiento('m1')], totalPaginas: 62, total: 1234),
      );
      await _abrirVistaPrevia(tester, 'PDF');

      expect(_consultas(api).last['limit'], '20');
      expect(_consultas(api).last['periodo'], 'SEMANA');
      expect(find.text('Vista previa · PDF'), findsOneWidget);
      expect(find.textContaining('1234 registros'), findsOneWidget);
      expect(find.textContaining('El archivo además incluye'), findsNothing);
      expect(api.llamadas, isNot(contains('GET /historial/exportar-pdf')));
    });

    testWidgets('la vista previa del Excel avisa las columnas que agrega',
        (tester) async {
      final api = await montar(tester, _pagina([_movimiento('m1')]));
      await _abrirVistaPrevia(tester, 'Excel');

      expect(find.text('Vista previa · Excel'), findsOneWidget);
      expect(
        find.textContaining(
            'El archivo además incluye: Rol, Correo verificado, Cuenta activa'),
        findsOneWidget,
      );
      expect(api.llamadas, isNot(contains('GET /historial/exportar-excel')));
    });

    for (final (formato, ruta) in [
      ('Excel', '/historial/exportar-excel'),
      ('PDF', '/historial/exportar-pdf'),
    ]) {
      testWidgets(
          'el $formato se descarga del servidor con los filtros de la vista',
          (tester) async {
        final api = await montar(tester, _pagina([_movimiento('m1')]));
        await tocarTexto(tester, 'Filtros');
        await tocarTexto(tester, 'Mes');
        await tocarTexto(tester, 'Retiros');
        await _abrirVistaPrevia(tester, formato);

        await tocar(tester, find.byKey(const Key('previa-descargar')));

        final exportacion = api.peticiones.last;
        expect(exportacion.url.path, ruta);
        expect(exportacion.url.queryParameters,
            {'periodo': 'MES', 'tipo': 'RETIRO'});
      });
    }

    testWidgets('si el PDF supera su tope muestra el aviso del servidor',
        (tester) async {
      const aviso =
          'El PDF admite hasta 1.000 movimientos. Acota los filtros o exporta a Excel.';
      final api = await montar(tester, _pagina([_movimiento('m1')]));
      await _abrirVistaPrevia(tester, 'PDF');
      api.responder('GET /historial/exportar-pdf',
          const RespuestaFalsa(400, {'message': aviso}));

      await tocar(tester, find.byKey(const Key('previa-descargar')));

      expect(find.text(aviso), findsOneWidget);
    });

    for (final (formato, extension, tipo, contenido) in [
      ('Excel', 'xlsx', _tipoExcel, _excel),
      ('PDF', 'pdf', 'application/pdf', _pdf),
    ]) {
      testWidgets('el $formato se guarda con su nombre, su extensión y su tipo',
          (tester) async {
        final guardador = GuardadorFalso();
        await montar(tester, _pagina([_movimiento('m1')]),
            guardador: guardador);
        await _abrirVistaPrevia(tester, formato);

        await tocar(tester, find.byKey(const Key('previa-descargar')));

        final guardado = guardador.guardados.single;
        expect(guardado.nombre, matches('$_nombreReporte\$'));
        expect(guardado.extension, extension);
        expect(guardado.tipo, MimeType.custom);
        expect(guardado.tipoPersonalizado, tipo);
        expect(guardado.contenido, contenido);
        expect(find.text('Reporte descargado'), findsOneWidget);
      });
    }

    testWidgets('si se cancela el guardado avisa que la descarga se canceló',
        (tester) async {
      await montar(tester, _pagina([_movimiento('m1')]),
          guardador: GuardadorFalso(ruta: null));
      await _abrirVistaPrevia(tester, 'PDF');

      await tocar(tester, find.byKey(const Key('previa-descargar')));

      expect(find.text('Descarga cancelada'), findsOneWidget);
    });

    testWidgets('comparte el PDF con su nombre, su tipo y un mensaje',
        (tester) async {
      final compartidor = CompartidorFalso();
      await montar(tester, _pagina([_movimiento('m1')]),
          compartidor: compartidor);
      await _abrirVistaPrevia(tester, 'PDF', accion: 'Compartir');

      await tocar(tester, find.byKey(const Key('previa-descargar')));

      final parametros = compartidor.compartidos.single;
      final archivo = parametros.files!.single;
      expect(parametros.fileNameOverrides!.single,
          matches('$_nombreReporte\\.pdf\$'));
      expect(archivo.mimeType, 'application/pdf');
      expect(await archivo.readAsBytes(), _pdf);
      expect(parametros.subject, 'Reporte de movimientos UBBike');
      expect(parametros.text, 'Adjunto el reporte generado desde UBBike.');
      expect(find.text('Reporte compartido'), findsOneWidget);
    });

    testWidgets('si no se pudo compartir lo avisa', (tester) async {
      await montar(tester, _pagina([_movimiento('m1')]),
          compartidor: CompartidorFalso(estado: ShareResultStatus.dismissed));
      await _abrirVistaPrevia(tester, 'PDF', accion: 'Compartir');

      await tocar(tester, find.byKey(const Key('previa-descargar')));

      expect(find.text('No se pudo compartir el reporte'), findsOneWidget);
    });

    testWidgets('si la vista previa no se puede preparar muestra el motivo',
        (tester) async {
      final api = await montar(tester, _pagina([_movimiento('m1')]));
      api.responder(
          'GET /historial',
          const RespuestaFalsa(
              400, {'message': 'La fecha final no es válida'}));

      await _abrirVistaPrevia(tester, 'PDF');

      expect(find.text('La fecha final no es válida'), findsOneWidget);
      expect(find.text('Vista previa · PDF'), findsNothing);
    });

    testWidgets(
        'si la vista previa falla de forma inesperada pide revisar la conexión',
        (tester) async {
      final api = await montar(tester, _pagina([_movimiento('m1')]));
      api.responder('GET /historial',
          (http.Request _) => throw StateError('respuesta inesperada'));

      await _abrirVistaPrevia(tester, 'PDF');

      expect(find.text('No se pudo preparar el reporte. Revisa tu conexión.'),
          findsOneWidget);
    });

    testWidgets(
        'si la descarga falla de forma inesperada pide revisar la conexión',
        (tester) async {
      final guardador = GuardadorFalso();
      final api = await montar(tester, _pagina([_movimiento('m1')]),
          guardador: guardador);
      await _abrirVistaPrevia(tester, 'PDF');
      api.responder('GET /historial/exportar-pdf',
          (http.Request _) => throw StateError('respuesta inesperada'));

      await tocar(tester, find.byKey(const Key('previa-descargar')));

      expect(find.text('No se pudo exportar. Revisa tu conexión.'),
          findsOneWidget);
      expect(guardador.guardados, isEmpty);
    });

    testWidgets('si se sale de la pantalla mientras se exporta no guarda nada',
        (tester) async {
      final guardador = GuardadorFalso();
      final archivo = Completer<Object?>();
      final api = await montar(tester, _pagina([_movimiento('m1')]),
          guardador: guardador);
      await _abrirVistaPrevia(tester, 'PDF');
      api.responder(
          'GET /historial/exportar-pdf', (http.Request _) => archivo.future);

      await tester.tap(find.byKey(const Key('previa-descargar')));
      await tester.pump();
      expect(api.llamadas.last, 'GET /historial/exportar-pdf');

      await tester.pumpWidget(const SizedBox());
      archivo.complete(_pdf);
      await tester.pumpAndSettle();

      expect(guardador.guardados, isEmpty);
      expect(tester.takeException(), isNull);
    });
  });

  group('operaciones por guardia', () {
    Future<ApiFalsa> montar(
      WidgetTester tester,
      Object? historial, {
      CompartidorFalso? compartidor,
    }) =>
        montarConApi(
          tester,
          const VistaOperacionesGuardiasCentral(),
          rol: RolUsuario.adminCentral,
          rutas: {
            'GET /historial': historial,
            ..._rutasComunes(),
            'GET /bicicleteros': {
              'bicicleteros': _opciones['bicicleteros'],
            },
          },
          overrides: _entregaFalsa(compartidor: compartidor),
        );

    testWidgets('agrupa las validaciones de cada guardia', (tester) async {
      await montar(tester, {
        'movimientos': [
          _movimiento('m1'),
          _movimiento('m2', estado: 'DENEGADO'),
          _movimiento('m3', guardia: 'Rosa Díaz'),
        ],
      });

      expect(find.text('Operaciones por guardia'), findsOneWidget);
      expect(find.text('Pedro Soto'), findsOneWidget);
      expect(find.text('Rosa Díaz'), findsOneWidget);
      expect(find.textContaining('2 validaciones'), findsOneWidget);
      expect(find.textContaining('1 denegaciones'), findsOneWidget);
    });

    testWidgets('abrir un guardia muestra sus movimientos', (tester) async {
      await montar(tester, {
        'movimientos': [_movimiento('m1')],
      });

      await tocarTexto(tester, 'Pedro Soto');

      expect(find.text('Ingreso | Ana Rojas'), findsWidgets);
    });

    testWidgets('sin validaciones en el período lo indica', (tester) async {
      final api = await montar(tester, {'movimientos': []});

      expect(find.text('Sin operaciones'), findsOneWidget);
      expect(_consultas(api).first['periodo'], 'DIA');
    });

    testWidgets('si falla la carga lo informa', (tester) async {
      await montar(tester, const RespuestaFalsa(500));

      expect(find.text('No se pudieron cargar operaciones'), findsOneWidget);
    });

    testWidgets('exporta el PDF con el período y la búsqueda de la vista',
        (tester) async {
      final api = await montar(tester, _pagina([_movimiento('m1')]));
      await tocarTexto(tester, 'Filtros de operaciones');
      await tocarTexto(tester, 'Mes');
      await tester.enterText(
        find.widgetWithText(
            TextField, 'Buscar por guardia, bicicleta o bicicletero'),
        ' oxford ',
      );
      await tester.pump(const Duration(milliseconds: 600));
      await tester.pumpAndSettle();
      await _abrirVistaPrevia(tester, 'PDF');

      expect(find.text('Vista previa · PDF'), findsOneWidget);
      await tocar(tester, find.byKey(const Key('previa-descargar')));

      final exportacion = api.peticiones.last;
      expect(exportacion.url.path, '/historial/exportar-pdf');
      expect(
          exportacion.url.queryParameters, {'periodo': 'MES', 'q': 'oxford'});
    });

    testWidgets('comparte el Excel desde operaciones por guardia',
        (tester) async {
      final compartidor = CompartidorFalso();
      await montar(tester, _pagina([_movimiento('m1')]),
          compartidor: compartidor);
      await _abrirVistaPrevia(tester, 'Excel', accion: 'Compartir');

      await tocar(tester, find.byKey(const Key('previa-descargar')));

      final parametros = compartidor.compartidos.single;
      expect(parametros.fileNameOverrides!.single, endsWith('.xlsx'));
      expect(parametros.files!.single.mimeType, _tipoExcel);
      expect(find.text('Reporte compartido'), findsOneWidget);
    });
  });
}
