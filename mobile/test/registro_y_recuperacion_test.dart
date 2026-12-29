import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:ubbike/core/configuracion/configuracion_api.dart';
import 'package:ubbike/core/servicios/cliente_api.dart';
import 'package:ubbike/features/autenticacion/data/autenticacion_api.dart';
import 'package:ubbike/features/autenticacion/presentation/aviso_terminos_privacidad.dart';
import 'package:ubbike/features/autenticacion/presentation/pantalla_inicio_sesion.dart';
import 'package:ubbike/features/autenticacion/presentation/pantalla_registro.dart';

import 'soporte_api_falsa.dart';
import 'soporte_enlaces_falsos.dart';

const _clave = 'Bicicleta#2026ubb';

Finder _campo(String etiqueta) => find.widgetWithText(TextFormField, etiqueta);

Finder _enlace(String texto) => find.textContaining(texto, findRichText: true);

Finder _enDialogo(String texto) => find.descendant(
      of: find.byType(AlertDialog),
      matching: _enlace(texto),
    );

Future<ApiFalsa> _montarInicioSesion(
  WidgetTester tester, [
  Map<String, Object?> rutas = const {},
]) =>
    montarConApi(
      tester,
      const PantallaInicioSesion(),
      conScaffold: false,
      rutas: rutas,
    );

Future<void> _llenarRegistro(
  WidgetTester tester, {
  String nombre = 'Ana María Rojas Soto',
  String rut = '11.111.111-1',
  String correo = 'ana.rojas@alumnos.ubiobio.cl',
  String clave = _clave,
}) async {
  await tester.enterText(_campo('Nombre completo'), nombre);
  await tester.enterText(_campo('RUT'), rut);
  await tester.enterText(_campo('Correo institucional'), correo);
  await tester.enterText(_campo('Contraseña'), clave);
}

void main() {
  group('registro', () {
    testWidgets('valida los datos antes de enviar', (tester) async {
      final api = await _montarInicioSesion(tester);
      await tocar(tester, _enlace('Registrarse'));
      expect(find.byType(PantallaRegistro), findsOneWidget);

      await tocarTexto(tester, 'Registrar');

      expect(find.text('El nombre es obligatorio.'), findsOneWidget);
      expect(find.text('El RUT es obligatorio.'), findsOneWidget);
      expect(find.text('El correo es obligatorio.'), findsOneWidget);
      expect(find.text('La contraseña es obligatoria.'), findsOneWidget);
      expect(api.llamadas, isEmpty);
    });

    testWidgets('no deja registrarse con el nombre incompleto', (tester) async {
      final api = await _montarInicioSesion(tester);
      await tocar(tester, _enlace('Registrarse'));

      await _llenarRegistro(tester, nombre: 'Ana Rojas');
      await tocarTexto(tester, 'Registrar');

      expect(
        find.text(
          'Ingresa el nombre completo, con los dos apellidos y solo con letras.',
        ),
        findsOneWidget,
      );
      expect(api.llamadas, isEmpty);
    });

    testWidgets('exige correo institucional y RUT válido', (tester) async {
      final api = await _montarInicioSesion(tester);
      await tocar(tester, _enlace('Registrarse'));

      await _llenarRegistro(
        tester,
        rut: '11.111.111-2',
        correo: 'ana@gmail.com',
      );
      await tocarTexto(tester, 'Registrar');

      expect(find.text('Debe ser @ubiobio.cl o @alumnos.ubiobio.cl'),
          findsOneWidget);
      expect(
        find.text('RUT inválido. Revisa el número y el dígito verificador.'),
        findsOneWidget,
      );
      expect(api.llamadas, isEmpty);
    });

    testWidgets('enlaza los términos de uso y la política de privacidad',
        (tester) async {
      final abiertos = escucharEnlaces(tester);
      await _montarInicioSesion(tester);
      await tocar(tester, _enlace('Registrarse'));

      await tester.ensureVisible(find.byType(AvisoTerminosPrivacidad));
      await tester.pumpAndSettle();
      await tester.tapOnText(find.textRange.ofSubstring('Términos de uso'));
      await tester
          .tapOnText(find.textRange.ofSubstring('Política de privacidad'));
      await tester.pumpAndSettle();

      expect(abiertos, [
        '${ConfiguracionApi.baseUrl}/privacidad/terminos',
        '${ConfiguracionApi.baseUrl}/privacidad',
      ]);
    });

    testWidgets('envía el registro y vuelve al ingreso', (tester) async {
      final api = await _montarInicioSesion(tester, {
        'POST /autenticacion/registro': {
          'message': 'Te enviamos un correo para verificar tu cuenta.',
        },
      });
      await tocar(tester, _enlace('Registrarse'));

      await _llenarRegistro(tester);
      await tocarTexto(tester, 'Registrar');

      final cuerpo = api.cuerpoDe('POST /autenticacion/registro');
      expect(cuerpo['nombre'], 'Ana María Rojas Soto');
      expect(cuerpo['rut'], '11.111.111-1');
      expect(cuerpo['correo'], 'ana.rojas@alumnos.ubiobio.cl');
      expect(cuerpo['contrasena'], _clave);
      expect(find.text('Revisa tu correo'), findsOneWidget);
      expect(
        find.bySemanticsLabel(
          'Enviamos un enlace para activar tu cuenta\u00A0a\n'
          'ana.rojas@alumnos.ubiobio.cl.',
        ),
        findsOneWidget,
      );

      await tocarTexto(tester, 'Volver al ingreso');

      expect(find.byType(PantallaRegistro), findsNothing);
      expect(find.byType(PantallaInicioSesion), findsOneWidget);
    });

    testWidgets('acepta el dominio con mayúsculas y lo envía en minúsculas',
        (tester) async {
      final api = await _montarInicioSesion(tester, {
        'POST /autenticacion/registro': {
          'message': 'Te enviamos un correo para verificar tu cuenta.',
        },
      });
      await tocar(tester, _enlace('Registrarse'));

      await _llenarRegistro(tester,
          correo: ' Ana.Rojas2301@Alumnos.Ubiobio.cl ');
      await tocarTexto(tester, 'Registrar');

      expect(find.text('Debe ser @ubiobio.cl o @alumnos.ubiobio.cl'),
          findsNothing);
      expect(api.cuerpoDe('POST /autenticacion/registro')['correo'],
          'ana.rojas2301@alumnos.ubiobio.cl');
      expect(find.text('Revisa tu correo'), findsOneWidget);

      await tocarTexto(tester, 'Volver al ingreso');
    });

    testWidgets('si el correo ya existe muestra el motivo', (tester) async {
      await _montarInicioSesion(tester, {
        'POST /autenticacion/registro': const RespuestaFalsa(
          409,
          {'message': 'El correo ya está registrado'},
        ),
      });
      await tocar(tester, _enlace('Registrarse'));

      await _llenarRegistro(tester);
      await tocarTexto(tester, 'Registrar');

      expect(find.text('El correo ya está registrado'), findsOneWidget);
      expect(find.text('Revisa tu correo'), findsNothing);
    });
  });

  group('inicio de sesión sin confirmar el correo', () {
    testWidgets('ofrece reenviar el enlace en vez de solo mostrar el error',
        (tester) async {
      final api = await _montarInicioSesion(tester, {
        'POST /autenticacion/login': const RespuestaFalsa(403, {
          'message': 'Aún no confirmas tu correo.',
          'codigo': 'CORREO_NO_VERIFICADO',
        }),
        'POST /autenticacion/reenviar-verificacion': {'message': 'ok'},
      });

      await tester.enterText(
          _campo('Correo electrónico'), 'ana@alumnos.ubiobio.cl');
      await tester.enterText(_campo('Contraseña'), _clave);
      await tocarTexto(tester, 'Ingresar');

      expect(find.text('Confirma tu correo'), findsOneWidget);
      expect(_enDialogo('ana@alumnos.ubiobio.cl'), findsOneWidget);
      expect(
        find.bySemanticsLabel('Aún no confirmas\nana@alumnos.ubiobio.cl.'),
        findsOneWidget,
      );

      await tocar(tester, find.byKey(const Key('reenviar-correo')));

      expect(api.cuerpoDe('POST /autenticacion/reenviar-verificacion'),
          {'correo': 'ana@alumnos.ubiobio.cl'});
      expect(find.text('Te enviamos un enlace nuevo.'), findsOneWidget);

      await tocarTexto(tester, 'Entendido');
      expect(find.text('Confirma tu correo'), findsNothing);
    });

    testWidgets('si el reenvío falla lo dice dentro del diálogo',
        (tester) async {
      await _montarInicioSesion(tester, {
        'POST /autenticacion/login': const RespuestaFalsa(403, {
          'message': 'Aún no confirmas tu correo.',
          'codigo': 'CORREO_NO_VERIFICADO',
        }),
        'POST /autenticacion/reenviar-verificacion': const RespuestaFalsa(429, {
          'message': 'Demasiadas solicitudes de reenvío. Intenta más tarde.',
        }),
      });

      await tester.enterText(
          _campo('Correo electrónico'), 'ana@alumnos.ubiobio.cl');
      await tester.enterText(_campo('Contraseña'), _clave);
      await tocarTexto(tester, 'Ingresar');
      await tocar(tester, find.byKey(const Key('reenviar-correo')));

      expect(find.text('Demasiadas solicitudes de reenvío. Intenta más tarde.'),
          findsOneWidget);
      expect(find.text('Reenviar correo'), findsOneWidget);

      await tocarTexto(tester, 'Entendido');
    });

    testWidgets('los demás errores se muestran como siempre', (tester) async {
      await _montarInicioSesion(tester, {
        'POST /autenticacion/login': const RespuestaFalsa(
          403,
          {'message': 'La cuenta está desactivada'},
        ),
      });

      await tester.enterText(
          _campo('Correo electrónico'), 'ana@alumnos.ubiobio.cl');
      await tester.enterText(_campo('Contraseña'), _clave);
      await tocarTexto(tester, 'Ingresar');

      expect(find.text('La cuenta está desactivada'), findsOneWidget);
      expect(find.text('Confirma tu correo'), findsNothing);
      expect(find.byType(AlertDialog), findsNothing);
    });
  });

  group('recuperación de contraseña', () {
    testWidgets('envía el enlace al correo indicado', (tester) async {
      final api = await _montarInicioSesion(tester, {
        'POST /autenticacion/solicitar-cambio-contrasena': {
          'message':
              'Si el correo existe, enviaremos instrucciones de recuperación.',
        },
      });

      await tester.enterText(
          _campo('Correo electrónico'), 'ana@alumnos.ubiobio.cl');
      await tocar(tester, _enlace('Recuperar'));
      expect(find.text('Recuperar acceso'), findsOneWidget);
      expect(find.textContaining('para completar tu registro'), findsOneWidget);
      expect(find.text('ana@alumnos.ubiobio.cl'), findsWidgets);

      await tocarTexto(tester, 'Enviar correo');

      expect(
        api.cuerpoDe(
            'POST /autenticacion/solicitar-cambio-contrasena')['correo'],
        'ana@alumnos.ubiobio.cl',
      );
      expect(
        find.text(
            'Si el correo existe, enviaremos instrucciones de recuperación.'),
        findsOneWidget,
      );
    });

    testWidgets('no envía sin un correo válido', (tester) async {
      final api = await _montarInicioSesion(tester);

      await tocar(tester, _enlace('Recuperar'));
      await tocarTexto(tester, 'Enviar correo');

      expect(find.text('Recuperar acceso'), findsOneWidget);
      expect(api.llamadas, isEmpty);
    });
  });

  group('ingreso', () {
    testWidgets(
        'credenciales incorrectas muestran el diálogo y conservan el correo',
        (tester) async {
      final api = await _montarInicioSesion(tester, {
        'POST /autenticacion/login': const RespuestaFalsa(401, {
          'message': 'Credenciales inválidas',
          'codigo': 'CREDENCIALES_INVALIDAS',
        }),
      });

      await tester.enterText(
          _campo('Correo electrónico'), ' Ana@Alumnos.UBiobio.cl ');
      await tester.enterText(_campo('Contraseña'), 'Equivocada#2026');
      await tocarTexto(tester, 'Ingresar');

      expect(api.cuerpoDe('POST /autenticacion/login')['correo'],
          'ana@alumnos.ubiobio.cl');
      expect(find.byType(AlertDialog), findsOneWidget);
      expect(find.text('No pudimos iniciar sesión'), findsOneWidget);
      expect(
        _enDialogo('selecciona Recuperar'),
        findsOneWidget,
      );
      expect(find.text('Revisar datos'), findsOneWidget);
      expect(find.text('Crear cuenta'), findsOneWidget);

      await tocar(tester, find.byKey(const Key('revisar-credenciales')));

      expect(find.byType(AlertDialog), findsNothing);
      expect(
        tester
            .widget<TextFormField>(_campo('Correo electrónico'))
            .controller
            ?.text,
        ' Ana@Alumnos.UBiobio.cl ',
      );
    });

    testWidgets('crear cuenta desde el diálogo abre el registro',
        (tester) async {
      await _montarInicioSesion(tester, {
        'POST /autenticacion/login': const RespuestaFalsa(
          401,
          {'message': 'Credenciales inválidas'},
        ),
      });

      await tester.enterText(
          _campo('Correo electrónico'), 'nueva@alumnos.ubiobio.cl');
      await tester.enterText(_campo('Contraseña'), 'Equivocada#2026');
      await tocarTexto(tester, 'Ingresar');
      await tocar(
          tester, find.byKey(const Key('crear-cuenta-desde-credenciales')));

      expect(find.byType(PantallaRegistro), findsOneWidget);
      expect(find.byType(AlertDialog), findsNothing);
    });
  });

  group('API de autenticación', () {
    late ApiFalsa api;
    late AutenticacionApi autenticacion;

    setUp(() {
      api = ApiFalsa({
        'POST /autenticacion/login': {
          'token': 't1',
          'refreshToken': 'r1',
          'usuario': {
            'id': 'u1',
            'nombre': 'Ana Rojas',
            'correo': 'ana@alumnos.ubiobio.cl',
            'rol': 'ESTUDIANTE',
            'correoVerificado': true,
          },
        },
        'POST /autenticacion/refresh': {'token': 't2', 'refreshToken': 'r2'},
      });
      autenticacion =
          AutenticacionApi(cliente: ClienteApi(cliente: api.cliente));
    });

    test('inicia sesión y entrega los tokens y el usuario', () async {
      final resultado = await autenticacion.iniciarSesion(
        correo: 'ana@alumnos.ubiobio.cl',
        contrasena: _clave,
      );

      expect(resultado.token, 't1');
      expect(resultado.refreshToken, 'r1');
      expect(resultado.usuario.nombre, 'Ana Rojas');
    });

    test('renueva los tokens', () async {
      final resultado = await autenticacion.refrescarToken(
          usuarioId: 'u1', refreshToken: 'r1');

      expect(resultado.token, 't2');
      expect(api.cuerpoDe('POST /autenticacion/refresh'),
          {'usuarioId': 'u1', 'refreshToken': 'r1'});
    });
  });
}
