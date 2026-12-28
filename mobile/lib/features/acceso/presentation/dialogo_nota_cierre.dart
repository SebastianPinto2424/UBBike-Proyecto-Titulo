import 'package:flutter/material.dart';

import 'package:ubbike/core/tema/colores_ubb.dart';
import 'package:ubbike/shared/widgets/botones_accion.dart';
import 'package:ubbike/shared/widgets/contador_texto.dart';
import 'package:ubbike/shared/widgets/dialogo_accion.dart';
import 'package:ubbike/shared/utilidades/revision_ortografica.dart';
import 'package:ubbike/shared/utilidades/validacion_texto.dart';

const _maximoNota = 600;

class DialogoNotaCierre extends StatefulWidget {
  const DialogoNotaCierre({super.key});

  @override
  State<DialogoNotaCierre> createState() => _DialogoNotaCierreState();
}

class _DialogoNotaCierreState extends State<DialogoNotaCierre> {
  final claveFormularioNotaCierre = GlobalKey<FormState>();
  late final TextEditingController controlador;

  @override
  void initState() {
    super.initState();
    controlador = TextEditingController();
  }

  @override
  void dispose() {
    controlador.dispose();
    super.dispose();
  }

  void _confirmar() {
    if (claveFormularioNotaCierre.currentState?.validate() != true) {
      return;
    }

    Navigator.of(context).pop(controlador.text.trim());
  }

  @override
  Widget build(BuildContext context) {
    return DialogoAccion(
      icono: Icons.cancel_outlined,
      colorIcono: ColoresUbb.rojoInstitucional,
      titulo: 'Cerrar solicitud sin resolver',
      contenido: Form(
        key: claveFormularioNotaCierre,
        autovalidateMode: AutovalidateMode.onUserInteractionIfError,
        child: TextFormField(
          controller: controlador,
          spellCheckConfiguration: revisionOrtografica(),
          textCapitalization: TextCapitalization.sentences,
          minLines: 3,
          maxLines: 5,
          maxLength: _maximoNota,
          buildCounter: contadorSiActivo,
          autofocus: true,
          decoration: const InputDecoration(
            labelText: 'Motivo del cierre',
            hintText: 'Ej: Solicitud duplicada o el solicitante no responde.',
            alignLabelWithHint: true,
          ),
          validator: validarNotaCierre,
        ),
      ),
      acciones: BotonesAccion.confirmacion(
        destructiva: true,
        textoConfirmar: 'Confirmar',
        onCancelar: () => Navigator.of(context).pop(),
        onConfirmar: _confirmar,
      ),
    );
  }
}

String? validarNotaCierre(String? valor) => validarTextoLibre(
      valor,
      vacio: 'Escribe un motivo para cerrar la solicitud.',
      minimo: 3,
      maximo: _maximoNota,
    );
