import 'package:flutter/material.dart';

import 'package:ubbike/shared/widgets/estilos_formulario_autenticacion.dart';

class CampoContrasena extends StatefulWidget {
  const CampoContrasena({
    super.key,
    required this.controlador,
    required this.validador,
    this.autocompletado = AutofillHints.password,
    this.nodoFoco,
    this.ayuda,
    this.error,
    this.alCambiar,
    this.alEnviar,
  });

  final TextEditingController controlador;
  final FormFieldValidator<String> validador;
  final String autocompletado;
  final FocusNode? nodoFoco;
  final String? ayuda;
  final String? error;
  final ValueChanged<String>? alCambiar;
  final VoidCallback? alEnviar;

  @override
  State<CampoContrasena> createState() => _CampoContrasenaState();
}

class _CampoContrasenaState extends State<CampoContrasena> {
  bool _visible = false;

  @override
  Widget build(BuildContext context) {
    final alEnviar = widget.alEnviar;

    return TextFormField(
      controller: widget.controlador,
      focusNode: widget.nodoFoco,
      decoration: decoracionCampoAutenticacion(
        labelText: 'Contraseña',
        icono: Icons.lock_outline,
        helperText: widget.ayuda,
        suffixIcon: IconButton(
          tooltip: _visible ? 'Ocultar contraseña' : 'Mostrar contraseña',
          onPressed: () => setState(() => _visible = !_visible),
          icon: Icon(
            _visible
                ? Icons.visibility_off_outlined
                : Icons.visibility_outlined,
          ),
        ),
      ),
      obscureText: !_visible,
      autocorrect: false,
      enableSuggestions: false,
      autofillHints: [widget.autocompletado],
      textInputAction: TextInputAction.done,
      scrollPadding: const EdgeInsets.fromLTRB(20, 20, 20, 160),
      forceErrorText: widget.error,
      onChanged: widget.alCambiar,
      onFieldSubmitted: alEnviar == null ? null : (_) => alEnviar(),
      validator: widget.validador,
    );
  }
}
