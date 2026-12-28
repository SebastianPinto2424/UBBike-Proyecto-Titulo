import 'package:ubbike/shared/utilidades/validaciones_identidad.dart';

String? validarSiCorresponde(
  String? valor,
  String? Function(String?) validar, {
  required bool requerido,
}) {
  final vacio = valor?.trim().isEmpty ?? true;
  return vacio && !requerido ? null : validar(valor);
}

bool identificaPersona(String correo, String rut) =>
    validarCorreoInstitucional(correo) == null || validarRut(rut) == null;

String? validarCorreoGestionManual(
  String? valor,
  String rutActual, {
  bool requiereCorreo = false,
}) {
  if (requiereCorreo) {
    return validarCorreoInstitucional(valor);
  }
  final sinCorreo = valor?.trim().isEmpty ?? true;
  if (sinCorreo) {
    return rutActual.trim().isEmpty ? 'Ingresa correo o RUT.' : null;
  }
  return validarCorreo(valor);
}

String? validarCampoOpcionalGestionManual(String? valor, int maximo) {
  final texto = valor?.trim() ?? '';
  if (texto.length > maximo) {
    return 'Máximo $maximo caracteres.';
  }
  return null;
}
