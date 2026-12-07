import 'dart:async';

import 'package:flutter/material.dart';
import 'package:ubbike/features/autenticacion/application/autenticacion_vm.dart';
import 'package:ubbike/shared/widgets/dialogo_correo_enviado.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'package:ubbike/core/servicios/excepcion_api.dart';
import 'package:ubbike/core/tema/colores_ubb.dart';
import 'package:ubbike/shared/utilidades/identidad.dart';
import 'package:ubbike/shared/widgets/contenedor_responsivo.dart';
import 'package:ubbike/shared/widgets/marca_ubbike.dart';
import 'package:ubbike/shared/widgets/snackbar_semantico.dart';
import 'package:ubbike/shared/widgets/estilos_formulario_autenticacion.dart';

class PantallaRegistro extends ConsumerStatefulWidget {
  const PantallaRegistro({super.key});

  @override
  ConsumerState<PantallaRegistro> createState() => _PantallaRegistroState();
}

class _PantallaRegistroState extends ConsumerState<PantallaRegistro> {
  final claveFormulario = GlobalKey<FormState>();
  final controladorNombre = TextEditingController();
  final controladorRut = TextEditingController();
  final controladorCorreo = TextEditingController();
  final controladorContrasena = TextEditingController();
  final nombreFocusNode = FocusNode();
  final rutFocusNode = FocusNode();
  final correoFocusNode = FocusNode();
  final contrasenaFocusNode = FocusNode();
  bool cargando = false;
  bool mostrarContrasena = false;

  @override
  void initState() {
    super.initState();
    nombreFocusNode.addListener(_actualizarAyudaCampo);
    rutFocusNode.addListener(_actualizarAyudaCampo);
    correoFocusNode.addListener(_actualizarAyudaCampo);
    contrasenaFocusNode.addListener(_actualizarAyudaCampo);
  }

  @override
  void dispose() {
    nombreFocusNode.removeListener(_actualizarAyudaCampo);
    rutFocusNode.removeListener(_actualizarAyudaCampo);
    correoFocusNode.removeListener(_actualizarAyudaCampo);
    contrasenaFocusNode.removeListener(_actualizarAyudaCampo);
    nombreFocusNode.dispose();
    rutFocusNode.dispose();
    correoFocusNode.dispose();
    contrasenaFocusNode.dispose();
    controladorNombre.dispose();
    controladorRut.dispose();
    controladorCorreo.dispose();
    controladorContrasena.dispose();
    super.dispose();
  }

  void _actualizarAyudaCampo() {
    if (mounted) {
      setState(() {});
    }
  }

  String? _ayudaSiActivo(FocusNode focusNode, String texto) {
    return focusNode.hasFocus ? texto : null;
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Registro')),
      body: ContenedorResponsivo(
        anchoMaximo: 560,
        child: ListView(
          children: [
            const MarcaUbbike(compacta: true),
            const SizedBox(height: 22),
            Text(
              'Crear cuenta',
              style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                    color: ColoresUbb.textoPrincipal,
                    fontWeight: FontWeight.w900,
                  ),
            ),
            const SizedBox(height: 8),
            Text(
              'Usa tu correo institucional. Te enviaremos un enlace para confirmarlo y activar tu cuenta.',
              style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                    color: ColoresUbb.textoSecundario,
                  ),
            ),
            const SizedBox(height: 18),
            AutofillGroup(
              child: Form(
                key: claveFormulario,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    TextFormField(
                      controller: controladorNombre,
                      focusNode: nombreFocusNode,
                      decoration: decoracionCampoAutenticacion(
                        labelText: 'Nombre completo',
                        icono: Icons.person_outline,
                        helperText: _ayudaSiActivo(
                          nombreFocusNode,
                          'Dos nombres y dos apellidos (ej: Nombre Nombre Apellido Apellido)',
                        ),
                      ),
                      textCapitalization: TextCapitalization.words,
                      textInputAction: TextInputAction.next,
                      autofillHints: const [AutofillHints.name],
                      validator: (value) {
                        return _validarNombreRegistroFrontend(value);
                      },
                    ),
                    const SizedBox(height: 24),
                    TextFormField(
                      controller: controladorRut,
                      focusNode: rutFocusNode,
                      decoration: decoracionCampoAutenticacion(
                        labelText: 'RUT',
                        icono: Icons.badge_outlined,
                        helperText: _ayudaSiActivo(
                          rutFocusNode,
                          'Con guion, formato xx.xxx.xxx-x',
                        ),
                      ),
                      keyboardType: TextInputType.text,
                      inputFormatters: [FormateadorRut()],
                      textInputAction: TextInputAction.next,
                      autocorrect: false,
                      enableSuggestions: false,
                      textCapitalization: TextCapitalization.none,
                      validator: (value) {
                        return _validarRutRegistroFrontend(value);
                      },
                    ),
                    const SizedBox(height: 24),
                    TextFormField(
                      controller: controladorCorreo,
                      focusNode: correoFocusNode,
                      decoration: decoracionCampoAutenticacion(
                        labelText: 'Correo institucional',
                        icono: Icons.mail_outline,
                        helperText: _ayudaSiActivo(
                          correoFocusNode,
                          'Debe terminar en @ubiobio.cl o @alumnos.ubiobio.cl',
                        ),
                      ),
                      keyboardType: TextInputType.emailAddress,
                      textInputAction: TextInputAction.next,
                      autocorrect: false,
                      enableSuggestions: false,
                      textCapitalization: TextCapitalization.none,
                      autofillHints: const [
                        AutofillHints.username,
                        AutofillHints.email,
                      ],
                      validator: (value) {
                        final correo = value?.trim() ?? '';
                        if (correo.isEmpty) {
                          return 'El correo es obligatorio.';
                        }
                        if (correo.length > 160) {
                          return 'Máximo 160 caracteres.';
                        }
                        final correoValido =
                            RegExp(r'^[^\s@]+@[^\s@]+\.[^\s@]{2,}$');
                        if (!correoValido.hasMatch(correo)) {
                          return 'Ingresa un correo válido. Ej: estudiante@alumnos.ubiobio.cl';
                        }
                        final correoNormalizado = correo.toLowerCase();
                        if (!correoNormalizado.endsWith('@ubiobio.cl') &&
                            !correoNormalizado
                                .endsWith('@alumnos.ubiobio.cl')) {
                          return 'Debe ser @ubiobio.cl o @alumnos.ubiobio.cl';
                        }
                        return null;
                      },
                    ),
                    const SizedBox(height: 24),
                    TextFormField(
                      controller: controladorContrasena,
                      focusNode: contrasenaFocusNode,
                      decoration: decoracionCampoAutenticacion(
                        labelText: 'Contraseña',
                        icono: Icons.lock_outline,
                        helperText: _ayudaSiActivo(
                          contrasenaFocusNode,
                          'Mínimo 12 caracteres con mayúscula, minúscula, número y símbolo',
                        ),
                        suffixIcon: IconButton(
                          tooltip: mostrarContrasena
                              ? 'Ocultar contraseña'
                              : 'Mostrar contraseña',
                          onPressed: () {
                            setState(
                              () => mostrarContrasena = !mostrarContrasena,
                            );
                          },
                          icon: Icon(
                            mostrarContrasena
                                ? Icons.visibility_off_outlined
                                : Icons.visibility_outlined,
                          ),
                        ),
                      ),
                      obscureText: !mostrarContrasena,
                      autocorrect: false,
                      enableSuggestions: false,
                      autofillHints: const [AutofillHints.newPassword],
                      textInputAction: TextInputAction.done,
                      validator: (value) {
                        if (value == null || value.isEmpty) {
                          return 'La contraseña es obligatoria.';
                        }
                        final segura = RegExp(
                          r'^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{12,}$',
                        );
                        if (!segura.hasMatch(value)) {
                          return 'Mínimo 12 caracteres con mayúscula, minúscula, número y símbolo.';
                        }
                        return null;
                      },
                    ),
                    const SizedBox(height: 26),
                    ElevatedButton(
                      style: estiloBotonAutenticacion(),
                      onPressed: cargando ? null : _registrar,
                      child: cargando
                          ? indicadorBotonAutenticacion()
                          : const Text('Registrar'),
                    ),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Future<void> _registrar() async {
    if (claveFormulario.currentState?.validate() != true) {
      return;
    }

    setState(() => cargando = true);

    try {
      final correo = controladorCorreo.text.trim().toLowerCase();

      await ref.read(autenticacionVmProvider).registrar(
            nombre: controladorNombre.text.trim(),
            rut: controladorRut.text.trim(),
            correo: correo,
            contrasena: controladorContrasena.text,
          );

      if (mounted) {
        unawaited(_mostrarCorreoEnviado(correo));
      }
    } on ExcepcionApi catch (error) {
      if (mounted) {
        context.mostrarError(error.mensaje);
      }
    } catch (_) {
      if (mounted) {
        context.mostrarError(mensajeSinConexion);
      }
    } finally {
      if (mounted) {
        setState(() => cargando = false);
      }
    }
  }

  Future<void> _mostrarCorreoEnviado(String correo) async {
    await showDialog<void>(
      context: context,
      barrierDismissible: false,
      builder: (_) => DialogoCorreoEnviado(
        correo: correo,
        proposito: 'activar tu cuenta',
        textoBoton: 'Volver al ingreso',
      ),
    );
    if (mounted) {
      Navigator.of(context).pop();
    }
  }
}

String? _validarNombreRegistroFrontend(String? valor) {
  final texto = valor?.trim() ?? '';
  if (texto.isEmpty) {
    return 'El nombre es obligatorio.';
  }
  if (texto.length > 120) {
    return 'Máximo 120 caracteres.';
  }
  if (!nombreCompletoValido(texto)) {
    return 'Ingresa dos nombres y dos apellidos (Nombre Nombre Apellido Apellido).';
  }
  return null;
}

String? _validarRutRegistroFrontend(String? valor) {
  final texto = valor?.trim() ?? '';
  if (texto.isEmpty) {
    return 'El RUT es obligatorio.';
  }
  if (!texto.contains('-')) {
    return 'El RUT debe incluir el guion (xx.xxx.xxx-x).';
  }
  if (!rutValido(texto)) {
    return 'RUT inválido. Revisa el número y el dígito verificador.';
  }
  return null;
}
