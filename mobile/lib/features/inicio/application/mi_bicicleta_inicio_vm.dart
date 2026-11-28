import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'package:ubbike/core/providers/versiones_provider.dart';
import 'package:ubbike/features/bicicletas/data/bicicleta_repositorio.dart';
import 'package:ubbike/shared/modelos/bicicleta_app.dart';
import 'package:ubbike/shared/utilidades/bicicleta_preferida.dart';

final miBicicletaInicioProvider =
    FutureProvider.autoDispose<BicicletaApp?>((ref) async {
  ref.watch(bicicletasVersionProvider);
  ref.watch(movimientosVersionProvider);

  final bicicletas = await ref.watch(bicicletaRepositorioProvider).listar();
  return elegirBicicletaPreferida(bicicletas);
});
