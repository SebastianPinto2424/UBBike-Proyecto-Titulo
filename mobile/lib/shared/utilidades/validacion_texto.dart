final _letra = RegExp(r'[A-Za-zÀ-ÖØ-öø-ſ]');

String? validarTextoLibre(
  String? valor, {
  required String vacio,
  required int minimo,
  required int maximo,
}) {
  final texto = valor?.trim() ?? '';
  if (texto.isEmpty) {
    return vacio;
  }
  if (texto.length < minimo) {
    return 'Debe tener al menos $minimo caracteres.';
  }
  if (texto.length > maximo) {
    return 'Máximo $maximo caracteres.';
  }
  if (!_letra.hasMatch(texto)) {
    return 'Debe incluir texto, no solo números o símbolos.';
  }
  return null;
}
