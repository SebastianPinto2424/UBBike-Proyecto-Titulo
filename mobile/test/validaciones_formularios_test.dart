import 'package:flutter_test/flutter_test.dart';
import 'package:ubbike/shared/utilidades/identidad.dart';
import 'package:ubbike/shared/utilidades/opciones_bicicleta.dart';
import 'package:ubbike/shared/utilidades/validacion_texto.dart';
import 'package:ubbike/shared/utilidades/validaciones_identidad.dart';
import 'package:flutter/foundation.dart';
import 'package:ubbike/features/acceso/presentation/dialogo_nota_cierre.dart';
import 'package:ubbike/features/acceso/presentation/hoja_cancelar_solicitud.dart';
import 'package:ubbike/features/acceso/presentation/validaciones_gestion_manual.dart';
import 'package:ubbike/features/notificaciones/data/notificacion_api.dart';

void main() {
  group('validaciones de registro', () {
    test('valida RUT chileno con guion y digito verificador', () {
      expect(rutValido('12.345.678-5'), isTrue);
      expect(rutValido('12345678-5'), isTrue);
      expect(rutValido('12.345.670-K'), isTrue);
      expect(rutValido('12.345.678-9'), isFalse);
      expect(rutValido('123456785'), isFalse);
    });

    test('acepta cualquier nombre real con sus dos apellidos', () {
      for (final nombre in [
        'Ana Perez Soto',
        'Juan Carlos Pérez Soto',
        'Juan San Martín Rojas',
        'Rosa del Río Soto',
        'JUAN DE LA CRUZ SOTO',
        'María de los Ángeles Soto Rojas',
        'Santa Pérez Soto',
        'Ana Delgado Santana',
        'José Ruiz-Tagle Vial',
        "Ana O'Higgins Soto",
        'Ana O’Higgins Soto',
        'Loïc Müller Díaz',
      ]) {
        expect(nombreCompletoValido(nombre), isTrue, reason: nombre);
      }
    });

    test('rechaza un nombre que no está completo', () {
      for (final nombre in [
        '',
        'Juan',
        'Juan Pérez',
        'Juan San Martín',
        'Juan de la Cruz',
        'JUAN DE LA CRUZ',
        'Juan Pérez de la',
        'Juan P Soto',
        'Juan Pérez S',
        'J Pérez Soto',
      ]) {
        expect(nombreCompletoValido(nombre), isFalse, reason: nombre);
      }
    });

    test('rechaza un nombre con números o con otros signos', () {
      for (final nombre in [
        'Juan 123 Perez Soto',
        'Juan Pérez Soto.',
        'Juan -Pérez Soto',
        'Juan @Pérez Soto',
      ]) {
        expect(nombreCompletoValido(nombre), isFalse, reason: nombre);
      }
    });

    test('obtiene nombre corto para saludos', () {
      const cortos = {
        'Juan': 'Juan',
        'Juan Perez': 'Juan Perez',
        'María Soto Rojas': 'María Soto',
        'Rosa del Río': 'Rosa del Río',
        'Juan Carlos Perez Soto': 'Juan Perez',
        'Ana De la Fuente Soto': 'Ana De la Fuente',
        'Ana María de la Fuente': 'Ana de la Fuente',
        'Juan Pablo San Martín Rojas': 'Juan San Martín',
        'María de los Ángeles Soto Rojas': 'María Soto',
      };
      cortos.forEach((completo, corto) {
        expect(nombreCorto(completo), corto);
      });
    });

    test('cada error explica qué corregir', () {
      expect(validarNombreCompleto(' '), 'El nombre es obligatorio.');
      expect(
        validarNombreCompleto('Juan Pérez'),
        'Ingresa el nombre completo, con los dos apellidos y solo con letras.',
      );
      expect(
        validarNombreCompleto('Juan ${'a' * 120}'),
        'Máximo 120 caracteres.',
      );
      expect(validarNombreCompleto('Juan Pérez Soto'), isNull);

      expect(validarRut(''), 'El RUT es obligatorio.');
      expect(
        validarRut('12.345.678'),
        'El RUT debe incluir el guion (xx.xxx.xxx-x).',
      );
      expect(
        validarRut('12.345.678-9'),
        'RUT inválido. Revisa el número y el dígito verificador.',
      );
      expect(validarRut('12.345.678-5'), isNull);

      expect(validarCorreo(null), 'El correo es obligatorio.');
      expect(validarCorreo('${'a' * 160}@gmail.com'), 'Máximo 160 caracteres.');
      expect(
        validarCorreo('ana@gmail'),
        'Ingresa un correo válido. Ej: estudiante@alumnos.ubiobio.cl',
      );
      expect(validarCorreo('ana@gmail.com'), isNull);

      expect(
        validarCorreoInstitucional(''),
        'El correo es obligatorio.',
      );
      expect(
        validarCorreoInstitucional('ana@gmail.com'),
        'Debe ser @ubiobio.cl o @alumnos.ubiobio.cl',
      );
      expect(validarCorreoInstitucional('Ana@Alumnos.Ubiobio.cl'), isNull);
    });
  });

  group('validaciones de bicicleta', () {
    test('normaliza aros permitidos y rechaza valores desconocidos', () {
      expect(normalizarAroBicicleta('29'), '29');
      expect(normalizarAroBicicleta('700C'), '29');
      expect(normalizarAroBicicleta('27.5 / 650B (ISO 584)'), '27.5');
      expect(normalizarAroBicicleta('R26'), isNull);
    });

    test('normaliza colores y combinaciones validas', () {
      expect(normalizarColorBicicleta('plomo'), 'Gris');
      expect(normalizarColorBicicleta('negro / rojo / plateado'),
          'Negro / Rojo / Plateado');
      expect(normalizarColorBicicleta('Negro Y Rojo'), 'Negro / Rojo');
      expect(normalizarColorBicicleta('Rojo E Azul'), 'Rojo / Azul');
      expect(normalizarColorBicicleta('negro/rojo/azul/verde'), isNull);
      expect(normalizarColorBicicleta('negro/inventado'), isNull);
    });

    test('sugiere colores por catalogo y alias', () {
      expect(sugerirColoresBicicleta('plo'), contains('Gris'));
      expect(sugerirColoresBicicleta('marino'), contains('Azul marino'));
      expect(sugerirColoresBicicleta(''), contains('Negro'));
    });

    test('valida descripcion marca modelo color y serie', () {
      expect(validarDescripcionBicicleta('Bici urbana'), isNull);
      expect(validarDescripcionBicicleta('--'), isNotNull);
      expect(validarMarcaBicicleta('Oxford'), isNull);
      expect(validarMarcaBicicleta('A'), isNotNull);
      expect(validarModeloBicicleta('ATX 720'), isNull);
      expect(validarColorBicicleta('azul marino'), isNull);
      expect(
        validarColorBicicleta('azul123'),
        'Elige un color de la lista. Ej: Negro / Rojo',
      );
      expect(validarNumeroSerieBicicleta('AB-1234'), isNull);
      expect(
        validarNumeroSerieBicicleta('AB1234*'),
        'Usa solo letras, números y guion.',
      );
    });

    test('acepta marcas y modelos como los escribe el fabricante', () {
      for (final marca in [
        "B'Twin",
        'B’Twin',
        'Citroën',
        'Riese & Müller',
        'S-Works',
      ]) {
        expect(validarMarcaBicicleta(marca), isNull, reason: marca);
      }
      for (final modelo in [
        'Talon E+ 3',
        'Trance X 29/1',
        'Talon 3 (2022)',
        '2.0',
      ]) {
        expect(validarModeloBicicleta(modelo), isNull, reason: modelo);
      }
      for (final texto in ['Trek!!', '<b>x</b>']) {
        expect(validarMarcaBicicleta(texto), isNotNull, reason: texto);
        expect(validarModeloBicicleta(texto), isNotNull, reason: texto);
      }
    });

    test('la serie se puede escribir con espacios y se guarda sin ellos', () {
      expect(validarNumeroSerieBicicleta('wtu 2026 a0315'), isNull);
      expect(
        normalizarNumeroSerieBicicleta(' wtu 2026 a0315 '),
        'WTU2026A0315',
      );
      expect(
        validarNumeroSerieBicicleta('A 1 2'),
        'Debe tener al menos 4 caracteres.',
      );
      expect(validarNumeroSerieBicicleta('  '), 'Ingresa el número de serie.');
    });
  });

  group('validaciones alineadas con el backend', () {
    test('en Manual basta el correo o el RUT para buscar a la persona', () {
      expect(validarCorreoGestionManual('', ''), 'Ingresa correo o RUT.');
      expect(validarCorreoGestionManual('', '12.345.678-5'), isNull);
      expect(validarCorreoGestionManual('ana@gmail.com', ''), isNull);
      expect(
        validarCorreoGestionManual('ana@gmail', ''),
        validarCorreo('ana@gmail'),
      );
    });

    test('en Manual el correo o el RUT identifican solo si están completos',
        () {
      expect(identificaPersona('ana@alumnos.ubiobio.cl', ''), isTrue);
      expect(identificaPersona('', '12.345.678-5'), isTrue);
      expect(identificaPersona('ana@alumnos', '12.345.678'), isFalse);
      expect(identificaPersona('ana@gmail.com', ''), isFalse);
      expect(identificaPersona('', ''), isFalse);
    });

    test('en Manual una persona nueva exige correo institucional', () {
      String? correo(String valor) => validarCorreoGestionManual(
            valor,
            '12.345.678-5',
            requiereCorreo: true,
          );

      expect(correo(''), 'El correo es obligatorio.');
      expect(
        correo('ana@gmail.com'),
        'Debe ser @ubiobio.cl o @alumnos.ubiobio.cl',
      );
      expect(correo('ana@alumnos.ubiobio.cl'), isNull);
    });

    test('un dato que no es obligatorio igual se revisa si se escribe', () {
      expect(validarSiCorresponde('', validarRut, requerido: false), isNull);
      expect(
        validarSiCorresponde(' ', validarRut, requerido: true),
        'El RUT es obligatorio.',
      );
      expect(
        validarSiCorresponde('12.345.678-9', validarRut, requerido: false),
        validarRut('12.345.678-9'),
      );
    });

    test('el motivo de cierre de central tiene entre 3 y 600 caracteres', () {
      expect(validarNotaCierre(''), isNotNull);
      expect(validarNotaCierre('ok'), 'Debe tener al menos 3 caracteres.');
      expect(validarNotaCierre('Duplicada'), isNull);
      expect(validarNotaCierre('x' * 601), 'Máximo 600 caracteres.');
    });

    test('un texto obligatorio respeta sus límites y debe tener palabras', () {
      String? validar(String? valor) => validarTextoLibre(
            valor,
            vacio: 'Escribe la descripción.',
            minimo: 8,
            maximo: 20,
          );

      expect(validar('El candado falló'), isNull);
      expect(validar(null), 'Escribe la descripción.');
      expect(validar('   '), 'Escribe la descripción.');
      expect(validar(' corto  '), 'Debe tener al menos 8 caracteres.');
      expect(validar('x' * 21), 'Máximo 20 caracteres.');
      for (final sinPalabras in ['........', '12345678', '¿¿ 12 ??']) {
        expect(
          validar(sinPalabras),
          'Debe incluir texto, no solo números o símbolos.',
        );
        expect(validarNotaCierre(sinPalabras), validar(sinPalabras));
        expect(validarDetalleCancelacion(sinPalabras), validar(sinPalabras));
      }
    });

    test('el token push se registra con la plataforma real', () {
      expect(plataformaPush(TargetPlatform.iOS), 'ios');
      expect(plataformaPush(TargetPlatform.android), 'android');
    });
  });
}
