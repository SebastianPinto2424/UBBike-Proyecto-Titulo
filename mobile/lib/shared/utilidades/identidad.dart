import 'package:flutter/services.dart';

class FormateadorRut extends TextInputFormatter {
  @override
  TextEditingValue formatEditUpdate(
    TextEditingValue oldValue,
    TextEditingValue newValue,
  ) {
    final raw = newValue.text.toUpperCase();
    final tieneGuion = raw.contains('-');
    final partes = raw.split('-');

    final cuerpoDigitos = partes.first.replaceAll(RegExp(r'[^0-9]'), '');
    final cuerpo = cuerpoDigitos.length > 8
        ? cuerpoDigitos.substring(0, 8)
        : cuerpoDigitos;

    var dv = '';
    if (tieneGuion && partes.length > 1) {
      final dvLimpio =
          partes.sublist(1).join().replaceAll(RegExp(r'[^0-9K]'), '');
      dv = dvLimpio.isEmpty ? '' : dvLimpio.substring(0, 1);
    }

    final cuerpoFmt =
        cuerpo.replaceAllMapped(RegExp(r'\B(?=(\d{3})+(?!\d))'), (_) => '.');
    final texto = tieneGuion ? '$cuerpoFmt-$dv' : cuerpoFmt;

    return TextEditingValue(
      text: texto,
      selection: TextSelection.collapsed(offset: texto.length),
    );
  }
}

bool rutValido(String valor) {
  final limpio = valor.trim().toUpperCase();
  if (!RegExp(r'^[\d.]+-[\dK]$').hasMatch(limpio)) {
    return false;
  }

  final partes = limpio.split('-');
  final cuerpo = partes.first.replaceAll('.', '');
  final dv = partes[1];

  if (!RegExp(r'^\d{7,8}$').hasMatch(cuerpo)) {
    return false;
  }

  var suma = 0;
  var multiplicador = 2;
  for (var i = cuerpo.length - 1; i >= 0; i--) {
    suma += int.parse(cuerpo[i]) * multiplicador;
    multiplicador = multiplicador == 7 ? 2 : multiplicador + 1;
  }

  final esperado = 11 - (suma % 11);
  final dvEsperado = switch (esperado) {
    11 => '0',
    10 => 'K',
    _ => esperado.toString(),
  };

  return dv == dvEsperado;
}

final _palabraNombre = RegExp(
  r"^[A-Za-zÀ-ÖØ-öø-ſ]+(?:['’-][A-Za-zÀ-ÖØ-öø-ſ]+)*$",
);

const _enlacesNombre = {'de', 'del', 'la', 'las', 'los', 'san', 'santa', 'y'};

List<String> _palabras(String nombre) => nombre
    .trim()
    .split(RegExp(r'\s+'))
    .where((palabra) => palabra.isNotEmpty)
    .toList();

bool _esEnlace(String palabra) =>
    _enlacesNombre.contains(palabra.toLowerCase());

bool _esPalabraPropia(String palabra) =>
    palabra.length > 1 && !_esEnlace(palabra);

bool nombreCompletoValido(String valor) {
  final palabras = _palabras(valor);
  if (palabras.isEmpty || palabras.first.length < 2) {
    return false;
  }

  final siguientes = palabras.skip(1).where(_esPalabraPropia);
  return siguientes.length >= 2 && palabras.every(_palabraNombre.hasMatch);
}

String nombreCorto(String nombreCompleto) {
  final palabras = _palabras(nombreCompleto);
  if (palabras.length < 3) {
    return palabras.join(' ');
  }

  var fin = palabras.length > 3 ? palabras.length - 2 : 1;
  while (_esEnlace(palabras[fin]) && fin < palabras.length - 1) {
    fin++;
  }
  var inicio = fin;
  while (inicio > 1 && _esEnlace(palabras[inicio - 1])) {
    inicio--;
  }
  return [palabras.first, ...palabras.sublist(inicio, fin + 1)].join(' ');
}
