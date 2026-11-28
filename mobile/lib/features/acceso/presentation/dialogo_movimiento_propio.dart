import 'package:flutter/material.dart';

import 'package:ubbike/core/tema/colores_ubb.dart';
import 'package:ubbike/shared/widgets/botones_accion.dart';
import 'package:ubbike/shared/widgets/central_widgets.dart';
import 'package:ubbike/shared/widgets/dialogo_accion.dart';

Future<bool> confirmarMovimientoPropio(
  BuildContext context, {
  required bool esIngreso,
  required String bicicleta,
  required String bicicletero,
}) async {
  final confirmado = await showDialog<bool>(
    context: context,
    builder: (_) => _DialogoMovimientoPropio(
      esIngreso: esIngreso,
      bicicleta: bicicleta,
      bicicletero: bicicletero,
    ),
  );
  return confirmado ?? false;
}

class _DialogoMovimientoPropio extends StatelessWidget {
  const _DialogoMovimientoPropio({
    required this.esIngreso,
    required this.bicicleta,
    required this.bicicletero,
  });

  final bool esIngreso;
  final String bicicleta;
  final String bicicletero;

  @override
  Widget build(BuildContext context) {
    final operacion = esIngreso ? 'ingreso' : 'retiro';

    return DialogoAccion(
      icono: esIngreso ? Icons.login : Icons.logout,
      titulo: esIngreso ? 'Confirmar ingreso' : 'Confirmar retiro',
      contenido: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          FilaDato(etiqueta: 'Bicicleta', valor: bicicleta),
          FilaDato(etiqueta: 'Bicicletero', valor: bicicletero),
          const FilaDato(etiqueta: 'Tipo de registro', valor: 'Autorregistro'),
          const SizedBox(height: 10),
          Text(
            'Recibirás el comprobante del $operacion en tu correo.',
            textAlign: TextAlign.center,
            style: Theme.of(context).textTheme.bodySmall?.copyWith(
                  color: ColoresUbb.textoSecundario,
                ),
          ),
        ],
      ),
      acciones: BotonesAccion.confirmacion(
        textoConfirmar: esIngreso ? 'Confirmar ingreso' : 'Confirmar retiro',
        iconoConfirmar: esIngreso ? Icons.login : Icons.logout,
        claveConfirmar: const Key('confirmar-movimiento-propio'),
        onConfirmar: () => Navigator.of(context).pop(true),
        onCancelar: () => Navigator.of(context).pop(false),
      ),
    );
  }
}
