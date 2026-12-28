import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'package:ubbike/core/servicios/excepcion_api.dart';
import 'package:ubbike/core/tema/colores_ubb.dart';
import 'package:ubbike/features/acceso/application/gestion_manual_vm.dart';
import 'package:ubbike/features/acceso/data/acceso_modelos.dart';
import 'package:ubbike/features/acceso/presentation/gestion_manual_widgets.dart';
import 'package:ubbike/shared/widgets/correo_destacado.dart';
import 'package:ubbike/shared/widgets/snackbar_semantico.dart';

const _titulo = 'Registro parcial';
const _indicacion =
    'Pídele que complete su registro con el enlace que enviamos a su correo. '
    'Lo necesita para retirar la bicicleta.';

class AvisoPersonaSinCuenta extends StatelessWidget {
  const AvisoPersonaSinCuenta({super.key});

  @override
  Widget build(BuildContext context) {
    return const Padding(
      padding: EdgeInsets.only(top: 12),
      child: CajaBusquedaManual(
        icono: Icons.person_add_alt_1_outlined,
        color: ColoresUbb.azulApp,
        titulo: _titulo,
        children: [
          Text(
            'No hay una cuenta con estos datos. Al confirmar el ingreso, la '
            'persona recibirá un correo con un enlace para completar su '
            'registro.',
          ),
        ],
      ),
    );
  }
}

class AvisoEnlaceEnviado extends StatelessWidget {
  const AvisoEnlaceEnviado({super.key, required this.correo});

  final String correo;

  @override
  Widget build(BuildContext context) {
    return CajaBusquedaManual(
      icono: Icons.mail_outline,
      color: ColoresUbb.azulApp,
      titulo: _titulo,
      centrada: true,
      children: [
        Text.rich(
          TextSpan(
            children: [
              const TextSpan(text: 'Enviamos un enlace a\n'),
              correoDestacado(correo),
              const TextSpan(text: '.'),
            ],
          ),
        ),
        const SizedBox(height: 8),
        const Text(
          'Solicita al usuario completar el registro para poder retirar su '
          'bicicleta.',
        ),
      ],
    );
  }
}

class IndicacionRegistroParcial extends StatelessWidget {
  const IndicacionRegistroParcial({super.key});

  @override
  Widget build(BuildContext context) {
    return const CajaBusquedaManual(
      icono: Icons.mail_outline,
      color: ColoresUbb.azulApp,
      titulo: _titulo,
      children: [Text(_indicacion)],
    );
  }
}

class AvisoRegistroParcial extends ConsumerStatefulWidget {
  const AvisoRegistroParcial({
    super.key,
    required this.coincidencia,
    required this.retiroBloqueado,
    required this.onActualizada,
  });

  final CoincidenciaManualApp coincidencia;
  final bool retiroBloqueado;
  final ValueChanged<CoincidenciaManualApp> onActualizada;

  @override
  ConsumerState<AvisoRegistroParcial> createState() =>
      _AvisoRegistroParcialState();
}

class _AvisoRegistroParcialState extends ConsumerState<AvisoRegistroParcial> {
  bool procesando = false;

  Future<void> _gestionar({required bool reenviar}) async {
    if (procesando) return;
    setState(() => procesando = true);
    final vm = ref.read(gestionManualVmProvider);
    final usuario = widget.coincidencia.usuario;
    try {
      if (reenviar) {
        final mensaje = await vm.reenviarRegistroParcial(usuario.id);
        if (mounted) context.mostrarExito(mensaje);
        return;
      }

      final actual = await vm.buscarCoincidencia(
        correo: usuario.correo,
        rut: usuario.rut ?? '',
      );
      if (!mounted || !widget.retiroBloqueado) return;
      if (actual == null ||
          actual.usuario.id != usuario.id ||
          !actual.usuario.cuentaActiva) {
        context.mostrarError(
            'Vuelve a buscar a la persona para verificar sus datos.');
      } else if (actual.usuario.registroParcial) {
        context.mostrarInfo('La persona aún debe completar su registro.');
      } else {
        widget.onActualizada(actual);
        context
            .mostrarExito('Registro completado. Revisa los datos del retiro.');
      }
    } on ExcepcionApi catch (error) {
      if (mounted) context.mostrarError(error.mensaje);
    } catch (_) {
      if (mounted) context.mostrarError(mensajeSinConexion);
    } finally {
      if (mounted) setState(() => procesando = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final bloqueado = widget.retiroBloqueado;
    final puedeReenviar =
        ref.watch(puedeReenviarRegistroManualProvider(widget.coincidencia));
    return Padding(
      padding: const EdgeInsets.only(top: 12),
      child: CajaBusquedaManual(
        icono: bloqueado ? Icons.lock_outline : Icons.mail_outline,
        color: bloqueado ? ColoresUbb.rojoInstitucional : ColoresUbb.azulApp,
        titulo: _titulo,
        children: [
          Text(bloqueado
              ? 'Retiro bloqueado. La persona debe completar su registro desde el enlace enviado a su correo.'
              : _indicacion),
          const SizedBox(height: 8),
          if (puedeReenviar)
            OutlinedButton(
              onPressed: procesando ? null : () => _gestionar(reenviar: true),
              child: const Text('Reenviar enlace de registro'),
            )
          else
            const Text(
                'Puede pedir otro enlace desde Recuperar en el inicio de sesión.'),
          if (bloqueado)
            TextButton(
              onPressed: procesando ? null : () => _gestionar(reenviar: false),
              child: const Text('Comprobar activación'),
            ),
          if (procesando) const LinearProgressIndicator(),
        ],
      ),
    );
  }
}
