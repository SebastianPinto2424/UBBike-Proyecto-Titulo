import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:ubbike/core/modelos/rol_usuario.dart';
import 'package:ubbike/core/modelos/usuario_app.dart';
import 'package:ubbike/core/providers/sesion_provider.dart';
import 'package:ubbike/core/tema/tema_ubb.dart';
import 'package:ubbike/features/acceso/application/gestion_manual_vm.dart';
import 'package:ubbike/features/acceso/data/acceso_modelos.dart';
import 'package:ubbike/features/acceso/presentation/vista_gestion_manual_guardia.dart';
import 'package:ubbike/shared/modelos/bicicleta_app.dart';
import 'package:ubbike/shared/modelos/movimiento_app.dart';
import 'package:ubbike/shared/widgets/campo_solo_lectura.dart';

import 'soporte_api_falsa.dart';

const _avisoDatosBloqueados =
    'Datos de la bicicleta registrada: en un retiro no se pueden cambiar.';

const _guardia = UsuarioApp(
  id: 'guardia-1',
  nombre: 'Guardia',
  correo: 'guardia@ubiobio.cl',
  rol: RolUsuario.guardia,
  correoVerificado: true,
  registroParcial: false,
  cuentaActiva: true,
);

const _usuario = UsuarioApp(
  id: 'usuario-1',
  nombre: 'Ana Pérez',
  correo: 'ana@alumnos.ubiobio.cl',
  rut: '11.111.111-1',
  rol: RolUsuario.estudiante,
  correoVerificado: true,
  registroParcial: false,
  cuentaActiva: true,
);

class _SesionGuardia extends SesionNotifier {
  @override
  Future<EstadoSesion> build() async =>
      const SesionActiva(usuario: _guardia, token: 'test');
}

class _VmConCoincidencia extends GestionManualVm {
  _VmConCoincidencia(super.ref);

  @override
  Future<CoincidenciaManualApp?> buscarCoincidencia({
    required String correo,
    required String rut,
  }) async =>
      const CoincidenciaManualApp(
        usuario: _usuario,
        bicicletas: [
          BicicletaApp(
            id: 'bici-1',
            descripcion: 'Bici roja',
            activa: true,
            dentroBicicletero: true,
            marca: 'Trek',
          ),
        ],
      );
}

const _beto = UsuarioApp(
  id: 'usuario-2',
  nombre: 'Beto Rojas',
  correo: 'beto@alumnos.ubiobio.cl',
  rut: '22.222.222-2',
  rol: RolUsuario.estudiante,
  correoVerificado: true,
  registroParcial: false,
  cuentaActiva: true,
);

class _VmDirectorio extends GestionManualVm {
  _VmDirectorio(super.ref);

  @override
  Future<CoincidenciaManualApp?> buscarCoincidencia({
    required String correo,
    required String rut,
  }) async {
    for (final persona in const [_usuario, _beto]) {
      if ((correo.isNotEmpty && correo == persona.correo) ||
          (rut.isNotEmpty && rut == persona.rut)) {
        return CoincidenciaManualApp(usuario: persona, bicicletas: const []);
      }
    }
    return null;
  }
}

class _VmRegistro extends _VmConCoincidencia {
  _VmRegistro(super.ref, this.solicitudes);

  final List<SolicitudRegistroManual> solicitudes;

  @override
  Future<MovimientoApp> registrarManual(
    SolicitudRegistroManual solicitud,
  ) async {
    solicitudes.add(solicitud);
    return MovimientoApp(
      id: 'movimiento-1',
      tipo: solicitud.tipo,
      estado: solicitud.denegar ? 'DENEGADO' : 'CONFIRMADO',
      origen: 'MANUAL',
      creadoEn: DateTime(2026, 11, 7, 10),
      usuarioNombre: 'Ana Pérez',
      usuarioCorreo: 'ana@alumnos.ubiobio.cl',
      usuarioRut: '11.111.111-1',
      bicicletaDescripcion: 'Bici roja',
      bicicleteroNombre: 'Bicicletero cercano a la FACE',
      guardiaNombre: 'Guardia',
    );
  }
}

bool _hayCampoConFoco() =>
    FocusManager.instance.primaryFocus?.context
        ?.findAncestorWidgetOfExactType<EditableText>() !=
    null;

Future<void> _buscarAna(WidgetTester tester) async {
  await tester.enterText(
    find.widgetWithText(TextFormField, 'Correo institucional'),
    'ana@alumnos.ubiobio.cl',
  );
  await tester.pump(const Duration(milliseconds: 600));
  await tester.pumpAndSettle();
}

Future<void> _escribirComentario(WidgetTester tester, String texto) async {
  final comentario =
      find.widgetWithText(TextFormField, 'Comentario opcional del guardia');
  await tester.ensureVisible(comentario);
  await tester.pumpAndSettle();
  await tester.enterText(comentario, texto);
  await tester.pump();
}

const _rutaReenvio = 'POST /accesos/manual/reenviar-registro';
const _rutaBusqueda = 'GET /accesos/manual/buscar';
const _rutaRegistro = 'POST /accesos/manual';

const _indicacion =
    'Solicita al usuario completar el registro con el enlace que enviamos a su '
    'correo para poder retirar su bicicleta.';
const _indicacionAlConfirmar =
    'Solicita al usuario completar el registro para poder retirar su bicicleta.';

Map<String, dynamic> _movimientoParcial({String estado = 'CONFIRMADO'}) => {
      'movimiento': {
        'id': 'movimiento-1',
        'tipo': 'INGRESO',
        'estado': estado,
        'origen': 'MANUAL',
        'creadoEn': '2026-12-28T10:00:00.000Z',
        'usuario': {
          'nombre': 'Ana Pérez',
          'correo': _usuario.correo,
          'registroParcial': true,
        },
        'bicicleta': {'descripcion': 'Bici roja'},
        'bicicletero': {'nombre': 'Bicicletero principal'},
        'guardia': {'nombre': 'Guardia'},
      },
    };

Map<String, dynamic> _coincidencia({bool parcial = true, bool dentro = true}) =>
    {
      'coincidencia': {
        'usuario': {
          'id': _usuario.id,
          'correo': _usuario.correo,
          'rut': _usuario.rut,
          'nombre': parcial ? 'Registro pendiente' : _usuario.nombre,
          'registroParcial': parcial,
          'correoVerificado': !parcial,
          'cuentaActiva': true,
        },
        'bicicletas': [
          {
            'id': 'bici-1',
            'descripcion': 'Bici roja',
            'activa': true,
            'dentroBicicletero': dentro,
            if (dentro) 'bicicleteroActual': {'id': 'estacion-1'},
          }
        ],
      }
    };

Future<ApiFalsa> _montarParcial(
  WidgetTester tester,
  Object respuesta, {
  bool dentro = true,
  RolUsuario rol = RolUsuario.guardia,
  String? turno = 'estacion-1',
}) async {
  final api = await montarConApi(
    tester,
    const VistaGestionManualGuardia(),
    rol: rol,
    rutas: {
      'GET /bicicleteros': {
        'bicicleteros': [
          if (turno != null)
            {
              'id': turno,
              'nombre': 'Bicicletero principal',
              'guardiaActivo': {'id': usuarioDePrueba(rol).id},
            },
        ],
      },
      _rutaBusqueda: _coincidencia(dentro: dentro),
      _rutaReenvio: respuesta,
    },
  );
  await _buscarAna(tester);
  return api;
}

void _verificarRetiro(WidgetTester tester, {required bool habilitado}) {
  for (final texto in ['Confirmar retiro', 'Rechazar retiro']) {
    final boton = tester.widget<ElevatedButton>(
      find.ancestor(
          of: find.text(texto), matching: find.bySubtype<ElevatedButton>()),
    );
    expect(boton.enabled, habilitado);
  }
}

Future<void> _montar(
  WidgetTester tester, {
  GestionManualVm Function(Ref ref) crearVm = _VmConCoincidencia.new,
}) async {
  await tester.pumpWidget(
    ProviderScope(
      overrides: [
        sesionProvider.overrideWith(_SesionGuardia.new),
        gestionManualVmProvider.overrideWith(crearVm),
        bicicleterosGestionManualProvider.overrideWith((ref) async => []),
      ],
      child: MaterialApp(
        theme: crearTemaUbb(),
        home: const Scaffold(body: VistaGestionManualGuardia()),
      ),
    ),
  );
  await tester.pumpAndSettle();
}

void main() {
  testWidgets('muestra las secciones del formulario', (tester) async {
    await _montar(tester);

    expect(find.text('Datos de usuario'), findsOneWidget);
    expect(find.text('Datos de bicicleta'), findsOneWidget);
    expect(find.text('Confirmar ingreso'), findsOneWidget);
    expect(find.text('Cancelar acción'), findsOneWidget);
  });

  testWidgets(
      'al encontrar a la persona autocompleta sus datos y detecta el retiro',
      (tester) async {
    await _montar(tester);

    await tester.enterText(
      find.widgetWithText(TextFormField, 'Correo institucional'),
      'ana@alumnos.ubiobio.cl',
    );
    await tester.pump(const Duration(milliseconds: 600));
    await tester.pumpAndSettle();

    expect(find.text('Retiro detectado'), findsOneWidget);
    expect(find.text('Ana Pérez'), findsOneWidget);
    expect(find.text('Bici roja'), findsWidgets);
    expect(find.text('Trek'), findsWidgets);
    expect(find.text('Confirmar retiro'), findsOneWidget);
    expect(find.text('Reenviar enlace de registro'), findsNothing);
  });

  testWidgets('cancelar limpia el formulario', (tester) async {
    await _montar(tester);
    await tester.enterText(
      find.widgetWithText(TextFormField, 'Correo institucional'),
      'ana@alumnos.ubiobio.cl',
    );
    await tester.pump(const Duration(milliseconds: 600));
    await tester.pumpAndSettle();

    await tester.ensureVisible(find.text('Cancelar acción'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Cancelar acción'));
    await tester.pumpAndSettle();

    expect(find.text('Ana Pérez'), findsNothing);
    expect(find.text('Bici roja'), findsNothing);
    expect(find.text('Confirmar ingreso'), findsOneWidget);
  });

  testWidgets(
      'el reenvío no registra un movimiento ni habilita el retiro '
      'hasta comprobar la activación', (tester) async {
    final api = await _montarParcial(tester, {'message': 'Enlace reenviado'});
    _verificarRetiro(tester, habilitado: false);
    await tocarTexto(tester, 'Reenviar enlace de registro');

    expect(api.cuerpoDe(_rutaReenvio), {'usuarioId': _usuario.id});
    expect(find.text('Enlace reenviado'), findsOneWidget);
    _verificarRetiro(tester, habilitado: false);
    await tocarTexto(tester, 'Comprobar activación');
    _verificarRetiro(tester, habilitado: false);

    api.responder(_rutaBusqueda, _coincidencia(parcial: false));
    await tocarTexto(tester, 'Comprobar activación');
    expect(find.text('Ana Pérez'), findsOneWidget);
    expect(find.text('Reenviar enlace de registro'), findsNothing);
    _verificarRetiro(tester, habilitado: true);
    expect(
        api.llamadas.where((ruta) => ruta.startsWith('POST')), [_rutaReenvio]);
  });

  testWidgets('un reenvío rechazado conserva el bloqueo y muestra la espera',
      (tester) async {
    await _montarParcial(
        tester,
        const RespuestaFalsa(
          429,
          {'message': 'Espera 60 segundos antes de reenviar.'},
        ));
    await tocarTexto(tester, 'Reenviar enlace de registro');
    expect(find.text('Espera 60 segundos antes de reenviar.'), findsOneWidget);
    _verificarRetiro(tester, habilitado: false);
  });

  testWidgets('sin una cuenta avisa que el registro será parcial',
      (tester) async {
    final api = await _montarParcial(tester, {});
    const aviso = 'No hay una cuenta con estos datos.';
    expect(find.textContaining(aviso), findsNothing);

    api.responder(_rutaBusqueda, {'coincidencia': null});
    final correo = find.widgetWithText(TextFormField, 'Correo institucional');
    for (final (escrito, avisa) in [
      ('ana@alumnos', false),
      ('ana@alumnos.ubiobio.cl', true),
      ('ana@alumnos.ubiobio', false),
    ]) {
      await tester.enterText(correo, escrito);
      await tester.pump(const Duration(milliseconds: 600));
      await tester.pumpAndSettle();
      expect(find.textContaining(aviso), avisa ? findsOneWidget : findsNothing,
          reason: escrito);
    }

    api.responder(
      _rutaBusqueda,
      const RespuestaFalsa(409, {'message': 'Los datos no coinciden'}),
    );
    await _buscarAna(tester);
    expect(find.text('Los datos no coinciden'), findsOneWidget);
    expect(find.textContaining(aviso), findsNothing);
  });

  testWidgets('al confirmar un ingreso parcial pide avisar a la persona',
      (tester) async {
    final api = await _montarParcial(tester, {}, dentro: false);
    api.responder(_rutaRegistro, _movimientoParcial());

    await tocarTexto(tester, 'Confirmar ingreso');
    await tester.pump(const Duration(seconds: 5));

    expect(find.text('Ingreso registrado'), findsOneWidget);
    expect(find.text(_indicacionAlConfirmar), findsOneWidget);
    expect(
      find.bySemanticsLabel(
        RegExp('Enviamos un enlace a\\s+${RegExp.escape(_usuario.correo)}'),
      ),
      findsOneWidget,
    );

    await tocarTexto(tester, 'Entendido');

    expect(find.text('Ingreso registrado'), findsNothing);
    expect(find.text(_indicacionAlConfirmar), findsNothing);
  });

  testWidgets('al rechazar un ingreso parcial no pide completar el registro',
      (tester) async {
    final api = await _montarParcial(tester, {}, dentro: false);
    api.responder(_rutaRegistro, _movimientoParcial(estado: 'DENEGADO'));

    await tocarTexto(tester, 'Rechazar ingreso');
    await tocarTexto(tester, 'La bicicleta no coincide');
    await tester.tap(find.widgetWithText(ElevatedButton, 'Rechazar'));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 600));

    expect(find.text('Ingreso rechazado'), findsOneWidget);
    expect(find.text(_indicacionAlConfirmar), findsNothing);
    await tester.pumpAndSettle(const Duration(seconds: 2));
    expect(find.text('Ingreso rechazado'), findsNothing);
  });

  testWidgets('un guardia sin ingreso activo solo ve el aviso de registro',
      (tester) async {
    final api = await _montarParcial(tester, {}, dentro: false);
    expect(find.text('Ingreso detectado'), findsOneWidget);
    expect(find.text('Registro parcial'), findsOneWidget);
    expect(find.text(_indicacion), findsOneWidget);
    expect(find.text('Reenviar enlace de registro'), findsNothing);
    expect(api.llamadas, isNot(contains(_rutaReenvio)));
  });

  for (final turno in [null, 'estacion-2']) {
    testWidgets('un guardia no puede reenviar con turno en $turno',
        (tester) async {
      final api = await _montarParcial(tester, {}, turno: turno);
      expect(find.text('Reenviar enlace de registro'), findsNothing);
      expect(find.text('Comprobar activación'), findsOneWidget);
      _verificarRetiro(tester, habilitado: false);
      expect(api.llamadas, isNot(contains(_rutaReenvio)));
    });
  }

  testWidgets(
      'el administrador reenvía sin ingreso ni turno y evita duplicados',
      (tester) async {
    final respuesta = Completer<Object>();
    final api = await _montarParcial(
      tester,
      respuesta.future,
      dentro: false,
      rol: RolUsuario.administrador,
      turno: null,
    );
    expect(find.text('Ingreso detectado'), findsOneWidget);
    final boton = find.text('Reenviar enlace de registro');
    await tester.tap(boton);
    await tester.pump();
    await tester.tap(boton);
    respuesta.complete({'message': 'Enlace reenviado'});
    await tester.pumpAndSettle();
    expect(
        api.llamadas.where((ruta) => ruta.startsWith('POST')), [_rutaReenvio]);
    expect(find.text('Enlace reenviado'), findsOneWidget);
  });

  testWidgets(
      'si el guardia corrige el RUT, busca a la nueva persona en vez de volver '
      'a la anterior', (tester) async {
    await _montar(tester, crearVm: _VmDirectorio.new);
    final campoRut = find.widgetWithText(TextFormField, 'RUT');

    await tester.enterText(campoRut, '11.111.111-1');
    await tester.pump(const Duration(milliseconds: 600));
    await tester.pumpAndSettle();
    expect(find.text('Ana Pérez'), findsOneWidget);
    expect(find.text('ana@alumnos.ubiobio.cl'), findsOneWidget);

    await tester.enterText(campoRut, '22.222.222-2');
    await tester.pump(const Duration(milliseconds: 600));
    await tester.pumpAndSettle();

    expect(find.text('Beto Rojas'), findsOneWidget);
    expect(find.text('22.222.222-2'), findsOneWidget);
    expect(find.text('beto@alumnos.ubiobio.cl'), findsOneWidget);
    expect(find.text('Ana Pérez'), findsNothing);
  });

  testWidgets(
      'en un retiro los datos registrados se leen bien, sin campos en gris y '
      'con un solo aviso', (tester) async {
    await _montar(tester);
    await _buscarAna(tester);

    expect(find.text(_avisoDatosBloqueados), findsOneWidget);
    expect(find.byIcon(Icons.lock_outline), findsOneWidget);
    expect(find.widgetWithText(CampoSoloLectura, 'Ana Pérez'), findsOneWidget);
    expect(find.widgetWithText(CampoSoloLectura, 'Trek'), findsOneWidget);
    expect(find.widgetWithText(CampoSoloLectura, 'Sin color'), findsOneWidget);
    expect(find.widgetWithText(CampoSoloLectura, 'Sin aro'), findsOneWidget);
    expect(
      find.byWidgetPredicate(
        (widget) => widget is TextField && widget.enabled == false,
      ),
      findsNothing,
    );
    expect(
      find.byWidgetPredicate(
        (widget) => widget is DropdownButton && widget.onChanged == null,
      ),
      findsNothing,
    );

    final marca = find.widgetWithText(CampoSoloLectura, 'Trek');
    await tocar(tester, marca);
    final campoMarca = tester.widget<EditableText>(
      find.descendant(of: marca, matching: find.byType(EditableText)),
    );
    expect(campoMarca.focusNode.hasFocus, isFalse);
    expect(campoMarca.readOnly, isTrue);
  });

  testWidgets('cancelar suelta el cursor del comentario', (tester) async {
    await _montar(tester);
    await _buscarAna(tester);
    await _escribirComentario(tester, 'Usuario con U-Lock');
    expect(_hayCampoConFoco(), isTrue);

    await tocarTexto(tester, 'Cancelar acción');

    expect(_hayCampoConFoco(), isFalse);
    expect(find.text('Usuario con U-Lock'), findsNothing);
  });

  testWidgets(
      'confirmar un retiro registra la bicicleta bloqueada y el cursor no '
      'vuelve al comentario al cerrar el aviso', (tester) async {
    final solicitudes = <SolicitudRegistroManual>[];
    await _montar(
      tester,
      crearVm: (ref) => _VmRegistro(ref, solicitudes),
    );
    await _buscarAna(tester);
    await _escribirComentario(tester, 'Usuario con U-Lock');

    await tocar(tester, find.text('Confirmar retiro'));
    await tester.pump(const Duration(seconds: 2));
    await tester.pumpAndSettle();

    expect(solicitudes, hasLength(1));
    expect(solicitudes.single.tipo, 'RETIRO');
    expect(solicitudes.single.bicicletaId, 'bici-1');
    expect(solicitudes.single.comentario, 'Usuario con U-Lock');
    expect(_hayCampoConFoco(), isFalse);
    expect(find.text('Confirmar ingreso'), findsOneWidget);
  });

  testWidgets('al cerrar la hoja de rechazo el cursor no vuelve al comentario',
      (tester) async {
    await _montar(tester);
    await _buscarAna(tester);
    await _escribirComentario(tester, 'Revisar el candado');

    await tocarTexto(tester, 'Rechazar retiro');
    expect(find.text('La bicicleta no coincide'), findsOneWidget);
    expect(_hayCampoConFoco(), isFalse);

    await tocarTexto(tester, 'Cancelar');

    expect(find.text('La bicicleta no coincide'), findsNothing);
    expect(_hayCampoConFoco(), isFalse);
    expect(find.text('Revisar el candado'), findsOneWidget);
  });

  testWidgets('registrar otra bicicleta deja el cursor en la descripción',
      (tester) async {
    await _montar(tester);
    await _buscarAna(tester);

    await tocarTexto(tester, 'Registrar otra bicicleta');

    final descripcion = tester.widget<EditableText>(
      find.descendant(
        of: find.widgetWithText(TextFormField, 'Descripción'),
        matching: find.byType(EditableText),
      ),
    );
    expect(descripcion.focusNode.hasFocus, isTrue);
    expect(descripcion.readOnly, isFalse);
    expect(find.text(_avisoDatosBloqueados), findsNothing);
    expect(find.text('Confirmar ingreso'), findsOneWidget);
  });
}
