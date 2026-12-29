import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'package:ubbike/core/providers/sesion_provider.dart';
import 'package:ubbike/core/servicios/excepcion_api.dart';
import 'package:ubbike/core/tema/colores_ubb.dart';
import 'package:ubbike/features/perfil/application/perfil_vm.dart';
import 'package:ubbike/shared/utilidades/foco.dart';
import 'package:ubbike/shared/widgets/botones_accion.dart';
import 'package:ubbike/shared/widgets/campo_contrasena.dart';
import 'package:ubbike/shared/widgets/contenedor_responsivo.dart';
import 'package:ubbike/shared/widgets/dialogo_eliminar.dart';
import 'package:ubbike/shared/widgets/snackbar_semantico.dart';

const _datosBorradosAlMomento = [
  'Tu correo, tu contraseña y tus sesiones abiertas.',
  'Tus avisos, tus códigos QR y el registro de tu celular para recibir '
      'notificaciones.',
];

const _datosBorradosAlVencerPlazo = [
  'Tu nombre, tu RUT y el registro de seguridad de tu cuenta.',
  'Tus bicicletas, con sus datos y fotos.',
  'El texto de tus solicitudes al guardia y el texto y las fotos de tus '
      'incidencias.',
  'Durante ese plazo, los guardias y los administradores los ven en el '
      'historial para aclarar robos o reclamos.',
];

const _datosConservados = [
  'La fecha, el tipo y el bicicletero de cada ingreso y retiro, sin tus datos '
      'personales. Se usan en los reportes y las estadísticas de los '
      'bicicleteros.',
  'Las copias de seguridad diarias, que se borran a los 14 días.',
];

class PantallaEliminarCuenta extends ConsumerStatefulWidget {
  const PantallaEliminarCuenta({super.key});

  @override
  ConsumerState<PantallaEliminarCuenta> createState() =>
      _PantallaEliminarCuentaState();
}

class _PantallaEliminarCuentaState
    extends ConsumerState<PantallaEliminarCuenta> {
  final _formulario = GlobalKey<FormState>();
  final _contrasena = TextEditingController();
  bool _enviando = false;
  String? _error;

  @override
  void dispose() {
    _contrasena.dispose();
    super.dispose();
  }

  Future<void> _confirmar(String correo) async {
    if (_formulario.currentState?.validate() != true) return;
    soltarFoco();

    final confirmado = await confirmarEliminacion(
      context,
      titulo: '¿Eliminar tu cuenta?',
      nombre: correo,
      nombreEnUnaLinea: true,
      consecuencia: 'Tu cuenta se cerrará ahora mismo y no podrás recuperarla.',
    );
    if (confirmado && mounted) await _eliminar();
  }

  Future<void> _eliminar() async {
    setState(() => _enviando = true);
    try {
      await ref.read(perfilVmProvider).eliminarCuenta(_contrasena.text);
    } on ExcepcionApi catch (error) {
      if (!mounted) return;
      if (error.codigo == 'CONTRASENA_INCORRECTA') {
        setState(() => _error = error.mensaje);
      } else {
        context.mostrarError(error.mensaje);
      }
    } catch (_) {
      if (mounted) context.mostrarError(mensajeSinConexion);
    } finally {
      if (mounted) setState(() => _enviando = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final sesion = ref.watch(sesionProvider).valueOrNull;
    final correo = sesion is SesionActiva ? sesion.usuario.correo : null;

    return Scaffold(
      appBar: AppBar(title: const Text('Eliminar mi cuenta')),
      body: ContenedorResponsivo(
        anchoMaximo: 560,
        padding: const EdgeInsets.symmetric(horizontal: 16),
        child: ListView(
          padding: const EdgeInsets.symmetric(vertical: 16),
          children: [
            Text(
              'Tu cuenta se cierra en el momento y no se puede recuperar. Si '
              'tienes una bicicleta dentro de un bicicletero, registra primero '
              'su retiro.',
              style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                    color: ColoresUbb.textoSecundario,
                  ),
            ),
            const SizedBox(height: 16),
            const _ListaDatos(
              titulo: 'Qué se borra al momento',
              icono: Icons.delete_outline,
              color: ColoresUbb.rojoInstitucional,
              datos: _datosBorradosAlMomento,
            ),
            const SizedBox(height: 12),
            const _ListaDatos(
              titulo: 'Qué se borra a los 90 días',
              icono: Icons.schedule_outlined,
              color: ColoresUbb.rojoInstitucional,
              datos: _datosBorradosAlVencerPlazo,
            ),
            const SizedBox(height: 12),
            const _ListaDatos(
              titulo: 'Qué se conserva',
              icono: Icons.inventory_2_outlined,
              color: ColoresUbb.azulApp,
              datos: _datosConservados,
            ),
            const SizedBox(height: 24),
            Form(
              key: _formulario,
              autovalidateMode: AutovalidateMode.onUserInteractionIfError,
              child: CampoContrasena(
                controlador: _contrasena,
                ayuda: 'Escríbela para confirmar que eres tú.',
                error: _error,
                alCambiar: (_) {
                  if (_error != null) setState(() => _error = null);
                },
                validador: (valor) => valor == null || valor.isEmpty
                    ? 'Ingresa tu contraseña.'
                    : null,
              ),
            ),
            const SizedBox(height: 20),
            BotonAccion(
              accion: AccionBoton(
                texto: _enviando ? 'Eliminando…' : 'Eliminar mi cuenta',
                color: ColoresUbb.rojoInstitucional,
                icono: Icons.delete_forever_outlined,
                cargando: _enviando,
                onPressed: _enviando || correo == null
                    ? null
                    : () => _confirmar(correo),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _ListaDatos extends StatelessWidget {
  const _ListaDatos({
    required this.titulo,
    required this.icono,
    required this.color,
    required this.datos,
  });

  final String titulo;
  final IconData icono;
  final Color color;
  final List<String> datos;

  @override
  Widget build(BuildContext context) {
    final textos = Theme.of(context).textTheme;

    return Card(
      child: Padding(
        padding: const EdgeInsets.fromLTRB(16, 14, 16, 8),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Icon(icono, color: color, size: 20),
                const SizedBox(width: 8),
                Expanded(
                  child: Text(
                    titulo,
                    style: textos.titleSmall?.copyWith(
                      color: ColoresUbb.azulNoche,
                      fontWeight: FontWeight.w900,
                    ),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 10),
            for (final dato in datos)
              Padding(
                padding: const EdgeInsets.only(bottom: 8),
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Padding(
                      padding: const EdgeInsets.only(top: 6, right: 10),
                      child: Icon(Icons.circle, color: color, size: 6),
                    ),
                    Expanded(child: Text(dato, style: textos.bodyMedium)),
                  ],
                ),
              ),
          ],
        ),
      ),
    );
  }
}
