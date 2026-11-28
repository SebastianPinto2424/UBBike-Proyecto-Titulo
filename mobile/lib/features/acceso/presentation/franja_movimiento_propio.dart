import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'package:ubbike/core/servicios/excepcion_api.dart';
import 'package:ubbike/core/tema/colores_ubb.dart';
import 'package:ubbike/features/acceso/application/movimiento_propio_vm.dart';
import 'package:ubbike/features/acceso/presentation/dialogo_movimiento_propio.dart';
import 'package:ubbike/features/acceso/presentation/dialogo_resultado_movimiento.dart';
import 'package:ubbike/shared/widgets/botones_accion.dart';
import 'package:ubbike/shared/widgets/franja_mi_bicicleta.dart';
import 'package:ubbike/shared/widgets/snackbar_semantico.dart';

class FranjaMovimientoPropio extends ConsumerStatefulWidget {
  const FranjaMovimientoPropio({super.key, this.onAbrirMisBicicletas});

  final VoidCallback? onAbrirMisBicicletas;

  @override
  ConsumerState<FranjaMovimientoPropio> createState() =>
      _FranjaMovimientoPropioState();
}

class _FranjaMovimientoPropioState
    extends ConsumerState<FranjaMovimientoPropio> {
  bool _registrando = false;

  Future<void> _registrar(EstadoMovimientoPropio estado) async {
    final bicicleta = estado.bicicleta;
    final turno = estado.turno;
    if (bicicleta == null || turno == null) {
      return;
    }
    final esIngreso = !estado.esRetiro;

    final confirmado = await confirmarMovimientoPropio(
      context,
      esIngreso: esIngreso,
      bicicleta: bicicleta.descripcion,
      bicicletero: turno.nombre,
    );
    if (!confirmado || !mounted) {
      return;
    }

    setState(() => _registrando = true);
    final error = await _enviar(bicicleta.id);
    if (!mounted) {
      return;
    }
    setState(() => _registrando = false);

    if (error != null) {
      context.mostrarError(error);
      ref.invalidate(estadoMovimientoPropioProvider);
      return;
    }

    unawaited(avisarMovimientoRegistrado(
      context,
      confirmado: true,
      esIngreso: esIngreso,
      persona: '${bicicleta.descripcion} · ${turno.nombre}',
    ));
  }

  Future<String?> _enviar(String bicicletaId) async {
    try {
      await ref.read(movimientoPropioVmProvider).registrar(bicicletaId);
      return null;
    } on ExcepcionApi catch (error) {
      return error.mensaje;
    } catch (_) {
      return mensajeSinConexion;
    }
  }

  @override
  Widget build(BuildContext context) {
    final consulta = ref.watch(estadoMovimientoPropioProvider);
    final estado = consulta.valueOrNull;
    final bicicleta = estado?.bicicleta;
    if (estado == null || bicicleta == null) {
      return const SizedBox.shrink();
    }

    final ubicacion =
        bicicleta.bicicleteroActualNombre ?? 'el bicicletero donde ingresó';
    final aviso = switch (estado.situacion) {
      SituacionMovimientoPropio.ingreso =>
        'Se registrará en ${estado.turno?.nombre}.',
      SituacionMovimientoPropio.retiro =>
        'El retiro se registrará en $ubicacion.',
      SituacionMovimientoPropio.enOtroBicicletero =>
        'El retiro debe registrarse en $ubicacion.',
      _ when estado.esRetiro =>
        'Inicia tu turno en $ubicacion para registrar el retiro.',
      _ =>
        'Inicia tu turno seleccionando un bicicletero para registrar el ingreso.',
    };

    return Padding(
      padding: const EdgeInsets.only(bottom: 10),
      child: KeyedSubtree(
        key: ValueKey('${estado.situacion.name}-${estado.esRetiro}'),
        child: FranjaMiBicicleta(
          key: const Key('franja-movimiento-propio'),
          dentro: estado.esRetiro,
          advertencia: estado.esRetiro && !estado.puedeRegistrar,
          detalle: estado.esRetiro
              ? '${bicicleta.descripcion} · $ubicacion'
              : bicicleta.descripcion,
          aviso: aviso,
          onAbrirMisBicicletas: widget.onAbrirMisBicicletas,
          accion: estado.puedeRegistrar
              ? AccionBoton(
                  texto: estado.esRetiro ? 'Retirar' : 'Ingresar',
                  color: ColoresUbb.azulApp,
                  icono: estado.esRetiro ? Icons.logout : Icons.login,
                  clave: const Key('boton-movimiento-propio'),
                  cargando: _registrando,
                  onPressed: _registrando || consulta.isLoading
                      ? null
                      : () => _registrar(estado),
                )
              : null,
        ),
      ),
    );
  }
}
