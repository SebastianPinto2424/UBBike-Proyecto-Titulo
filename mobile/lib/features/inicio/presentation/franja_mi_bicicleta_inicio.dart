import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'package:ubbike/core/tema/colores_ubb.dart';
import 'package:ubbike/features/inicio/application/mi_bicicleta_inicio_vm.dart';
import 'package:ubbike/shared/widgets/botones_accion.dart';
import 'package:ubbike/shared/widgets/franja_mi_bicicleta.dart';

class FranjaMiBicicletaInicio extends ConsumerWidget {
  const FranjaMiBicicletaInicio({
    super.key,
    this.onGenerarQr,
    this.onAbrirMisBicicletas,
  });

  final VoidCallback? onGenerarQr;
  final VoidCallback? onAbrirMisBicicletas;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final bicicleta = ref.watch(miBicicletaInicioProvider).valueOrNull;
    if (bicicleta == null) {
      return const SizedBox.shrink();
    }

    final onGenerarQr = this.onGenerarQr;
    final dentro = bicicleta.dentroBicicletero;

    return Padding(
      padding: const EdgeInsets.only(bottom: 16),
      child: KeyedSubtree(
        key: ValueKey('mi-bicicleta-$dentro'),
        child: FranjaMiBicicleta(
          key: const Key('franja-mi-bicicleta-inicio'),
          dentro: dentro,
          detalle: dentro
              ? '${bicicleta.descripcion} · ${bicicleta.bicicleteroActualNombre ?? 'Bicicletero no informado'}'
              : bicicleta.descripcion,
          aviso: dentro
              ? 'Para registrar el retiro, presenta tu QR al guardia del bicicletero.'
              : 'Para registrar el ingreso, presenta tu QR al guardia del bicicletero.',
          onAbrirMisBicicletas: onAbrirMisBicicletas,
          accion: onGenerarQr == null
              ? null
              : AccionBoton(
                  texto: 'Mi QR',
                  color: ColoresUbb.azulApp,
                  icono: Icons.qr_code_2,
                  clave: const Key('boton-generar-mi-qr'),
                  onPressed: onGenerarQr,
                ),
        ),
      ),
    );
  }
}
