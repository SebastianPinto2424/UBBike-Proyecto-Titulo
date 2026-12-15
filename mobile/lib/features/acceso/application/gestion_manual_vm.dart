import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'package:ubbike/core/modelos/rol_usuario.dart';
import 'package:ubbike/core/providers/sesion_provider.dart';
import 'package:ubbike/core/providers/versiones_provider.dart';
import 'package:ubbike/shared/utilidades/bicicleta_preferida.dart';
import 'package:ubbike/features/acceso/data/acceso_repositorio.dart';
import 'package:ubbike/features/acceso/data/acceso_modelos.dart';
import 'package:ubbike/shared/modelos/bicicleta_app.dart';
import 'package:ubbike/shared/modelos/bicicletero_app.dart';
import 'package:ubbike/shared/data/bicicleteros_repositorio.dart';
import 'package:ubbike/shared/modelos/movimiento_app.dart';

class GestionManualVm {
  const GestionManualVm(this._ref);

  final Ref _ref;

  Future<CoincidenciaManualApp?> buscarCoincidencia({
    required String correo,
    required String rut,
  }) =>
      _ref.read(accesoRepositorioProvider).buscarCoincidenciaManual(
            correo: correo,
            rut: rut,
          );

  Future<String> reenviarRegistroParcial(String usuarioId) =>
      _ref.read(accesoRepositorioProvider).reenviarRegistroParcial(usuarioId);

  Future<MovimientoApp> registrarManual(SolicitudRegistroManual solicitud) =>
      _ref.read(accesoRepositorioProvider).registrarManual(solicitud);

  bool datoBusquedaSuficiente(String correo, String rut) {
    final rutLimpio = rut.replaceAll('.', '').replaceAll('-', '');
    return correo.contains('@') || rutLimpio.length >= 7;
  }

  BicicletaApp? bicicletaPreferidaAutodetectada(
          List<BicicletaApp> bicicletas) =>
      elegirBicicletaPreferida(bicicletas);

  String operacionParaBicicleta(BicicletaApp bicicleta) {
    return bicicleta.dentroBicicletero ? 'RETIRO' : 'INGRESO';
  }
}

final gestionManualVmProvider = Provider.autoDispose<GestionManualVm>(
  (ref) => GestionManualVm(ref),
);

final bicicleterosGestionManualProvider =
    FutureProvider.autoDispose<List<BicicleteroApp>>(
  (ref) {
    ref.watch(bicicleterosVersionProvider);
    return ref.watch(bicicleterosRepositorioProvider).listar();
  },
);

final puedeReenviarRegistroManualProvider =
    Provider.autoDispose.family<bool, CoincidenciaManualApp>((ref, datos) {
  final sesion = ref.watch(sesionProvider).valueOrNull;
  if (sesion is! SesionActiva) return false;
  final actor = sesion.usuario;
  if (actor.rol == RolUsuario.administrador) return true;
  if (actor.rol != RolUsuario.guardia) return false;

  final bicicleteros = ref.watch(bicicleterosGestionManualProvider).valueOrNull;
  final turno = bicicleteros
      ?.where((sitio) => sitio.guardiaActivoId == actor.id)
      .firstOrNull;
  return turno != null &&
      datos.bicicletas.any((bicicleta) =>
          bicicleta.dentroBicicletero &&
          bicicleta.bicicleteroActualId == turno.id);
});
