import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'package:ubbike/core/providers/cliente_api_provider.dart';
import 'package:ubbike/features/perfil/data/perfil_api.dart';

class PerfilRepositorio {
  const PerfilRepositorio(this._api);

  final PerfilApi _api;

  Future<void> eliminarCuenta(String contrasena) =>
      _api.eliminarCuenta(contrasena);
}

final perfilRepositorioProvider = Provider<PerfilRepositorio>((ref) {
  final cliente = ref.watch(clienteApiProvider);
  return PerfilRepositorio(PerfilApi(cliente: cliente));
});
