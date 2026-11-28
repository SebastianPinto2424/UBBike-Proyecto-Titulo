import 'package:ubbike/shared/modelos/bicicleta_app.dart';

BicicletaApp? elegirBicicletaPreferida(List<BicicletaApp> bicicletas) {
  if (bicicletas.isEmpty) {
    return null;
  }

  final dentro = bicicletas.where((bicicleta) => bicicleta.dentroBicicletero);
  final dentroActivas = dentro.where((bicicleta) => bicicleta.activa);
  if (dentroActivas.isNotEmpty) {
    return dentroActivas.first;
  }
  if (dentro.isNotEmpty) {
    return dentro.first;
  }

  final activas = bicicletas.where((bicicleta) => bicicleta.activa);
  if (activas.isNotEmpty) {
    return activas.first;
  }

  return bicicletas.first;
}
