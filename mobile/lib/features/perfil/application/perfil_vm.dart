import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'package:ubbike/core/providers/sesion_provider.dart';
import 'package:ubbike/features/autenticacion/data/autenticacion_repositorio.dart';
import 'package:ubbike/features/bicicletas/data/borrador_bicicleta.dart';
import 'package:ubbike/features/incidencias/data/borrador_incidencia.dart';
import 'package:ubbike/features/perfil/data/perfil_repositorio.dart';

class PerfilVm {
  const PerfilVm(this._ref);

  final Ref _ref;

  Future<String> solicitarCambioContrasena(String correo) => _ref
      .read(autenticacionRepositorioProvider)
      .solicitarCambioContrasena(correo);

  Future<void> eliminarCuenta(String contrasena) async {
    final sesion = _ref.read(sesionProvider.notifier);
    await _ref.read(perfilRepositorioProvider).eliminarCuenta(contrasena);
    await sesion.olvidar(motivo: mensajeCuentaEliminadaPorTitular);
    await borrarBorradorBicicleta();
    await borrarBorradorIncidencia();
  }
}

final perfilVmProvider = Provider.autoDispose<PerfilVm>((ref) => PerfilVm(ref));
