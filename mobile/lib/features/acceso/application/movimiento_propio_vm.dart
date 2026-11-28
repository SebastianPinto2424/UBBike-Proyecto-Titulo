import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'package:ubbike/core/providers/versiones_provider.dart';
import 'package:ubbike/shared/utilidades/bicicleta_preferida.dart';
import 'package:ubbike/features/acceso/data/acceso_repositorio.dart';
import 'package:ubbike/features/acceso/data/solicitud_guardia_repositorio.dart';
import 'package:ubbike/features/bicicletas/data/bicicleta_repositorio.dart';
import 'package:ubbike/shared/modelos/bicicleta_app.dart';
import 'package:ubbike/shared/modelos/bicicletero_app.dart';
import 'package:ubbike/shared/modelos/movimiento_app.dart';

enum SituacionMovimientoPropio {
  sinBicicleta,
  sinTurno,
  ingreso,
  retiro,
  enOtroBicicletero,
}

class EstadoMovimientoPropio {
  const EstadoMovimientoPropio({
    required this.situacion,
    this.bicicleta,
    this.turno,
  });

  final SituacionMovimientoPropio situacion;
  final BicicletaApp? bicicleta;
  final BicicleteroApp? turno;

  bool get puedeRegistrar =>
      situacion == SituacionMovimientoPropio.ingreso ||
      situacion == SituacionMovimientoPropio.retiro;

  bool get esRetiro => bicicleta?.dentroBicicletero ?? false;
}

EstadoMovimientoPropio calcularEstadoMovimientoPropio(
  List<BicicletaApp> bicicletas,
  BicicleteroApp? turno,
) {
  final bicicleta = elegirBicicletaPreferida(bicicletas);

  if (bicicleta == null) {
    return EstadoMovimientoPropio(
      situacion: SituacionMovimientoPropio.sinBicicleta,
      turno: turno,
    );
  }

  final situacion = switch ((bicicleta.dentroBicicletero, turno?.id)) {
    (_, null) => SituacionMovimientoPropio.sinTurno,
    (true, final turnoId?) when turnoId == bicicleta.bicicleteroActualId =>
      SituacionMovimientoPropio.retiro,
    (true, _) => SituacionMovimientoPropio.enOtroBicicletero,
    (false, _) => SituacionMovimientoPropio.ingreso,
  };

  return EstadoMovimientoPropio(
    situacion: situacion,
    bicicleta: bicicleta,
    turno: turno,
  );
}

class MovimientoPropioVm {
  const MovimientoPropioVm(this._ref);

  final Ref _ref;

  Future<MovimientoApp> registrar(String bicicletaId) async {
    final movimiento = await _ref
        .read(accesoRepositorioProvider)
        .registrarMovimientoPropio(bicicletaId);
    _ref.read(bicicletasVersionProvider.notifier).state++;
    _ref.read(movimientosVersionProvider.notifier).state++;
    _ref.read(bicicleterosVersionProvider.notifier).state++;
    return movimiento;
  }
}

final movimientoPropioVmProvider = Provider.autoDispose<MovimientoPropioVm>(
  (ref) => MovimientoPropioVm(ref),
);

final estadoMovimientoPropioProvider =
    FutureProvider.autoDispose<EstadoMovimientoPropio>((ref) async {
  ref.watch(bicicletasVersionProvider);
  ref.watch(movimientosVersionProvider);
  ref.watch(bicicleterosVersionProvider);

  final (bicicletas, turno) = await (
    ref.watch(bicicletaRepositorioProvider).listar(),
    ref
        .watch(solicitudGuardiaRepositorioProvider)
        .obtenerBicicleteroGestionado(),
  ).wait;

  return calcularEstadoMovimientoPropio(bicicletas, turno);
});
