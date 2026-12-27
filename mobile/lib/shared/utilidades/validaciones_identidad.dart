import 'package:ubbike/shared/utilidades/identidad.dart';

const ayudaNombreCompleto =
    'Como en la cédula: al menos un nombre y un apellido';
const ayudaRut = 'Con guion, formato xx.xxx.xxx-x';
const ayudaCorreoInstitucional =
    'Debe terminar en @ubiobio.cl o @alumnos.ubiobio.cl';

final _formatoCorreo = RegExp(r'^[^\s@]+@[^\s@]+\.[^\s@]{2,}$');

String? validarNombreCompleto(String? valor) {
  final nombre = valor?.trim() ?? '';
  if (nombre.isEmpty) {
    return 'El nombre es obligatorio.';
  }
  if (nombre.length > 120) {
    return 'Máximo 120 caracteres.';
  }
  if (!nombreCompletoValido(nombre)) {
    return 'Ingresa al menos un nombre y un apellido, solo con letras.';
  }
  return null;
}

String? validarRut(String? valor) {
  final rut = valor?.trim() ?? '';
  if (rut.isEmpty) {
    return 'El RUT es obligatorio.';
  }
  if (!rut.contains('-')) {
    return 'El RUT debe incluir el guion (xx.xxx.xxx-x).';
  }
  if (!rutValido(rut)) {
    return 'RUT inválido. Revisa el número y el dígito verificador.';
  }
  return null;
}

String? validarCorreo(String? valor) {
  final correo = valor?.trim() ?? '';
  if (correo.isEmpty) {
    return 'El correo es obligatorio.';
  }
  if (correo.length > 160) {
    return 'Máximo 160 caracteres.';
  }
  if (!_formatoCorreo.hasMatch(correo)) {
    return 'Ingresa un correo válido. Ej: estudiante@alumnos.ubiobio.cl';
  }
  return null;
}

String? validarCorreoInstitucional(String? valor) {
  final error = validarCorreo(valor);
  if (error != null) {
    return error;
  }
  final correo = valor!.trim().toLowerCase();
  if (!correo.endsWith('@ubiobio.cl') &&
      !correo.endsWith('@alumnos.ubiobio.cl')) {
    return 'Debe ser @ubiobio.cl o @alumnos.ubiobio.cl';
  }
  return null;
}
