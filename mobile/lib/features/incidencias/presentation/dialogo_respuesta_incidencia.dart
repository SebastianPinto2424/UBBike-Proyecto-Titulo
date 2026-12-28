import 'package:flutter/material.dart';

import 'package:ubbike/core/tema/colores_ubb.dart';
import 'package:ubbike/shared/modelos/incidencia_modelos.dart';
import 'package:ubbike/shared/widgets/botones_accion.dart';
import 'package:ubbike/shared/widgets/contador_texto.dart';
import 'package:ubbike/shared/widgets/dialogo_accion.dart';
import 'package:ubbike/shared/utilidades/revision_ortografica.dart';
import 'package:ubbike/shared/utilidades/validacion_texto.dart';

const _maximoRespuesta = 1000;

class DialogoRespuestaGestion extends StatefulWidget {
  const DialogoRespuestaGestion({
    super.key,
    required this.incidencia,
    required this.estado,
    required this.respuestaInicial,
  });

  final IncidenciaApp incidencia;
  final String estado;
  final String respuestaInicial;

  @override
  State<DialogoRespuestaGestion> createState() =>
      _DialogoRespuestaGestionState();
}

class _DialogoRespuestaGestionState extends State<DialogoRespuestaGestion> {
  final claveFormularioRespuestaGestion = GlobalKey<FormState>();
  late final TextEditingController controlador;

  @override
  void initState() {
    super.initState();
    controlador = TextEditingController(text: widget.respuestaInicial);
  }

  @override
  void dispose() {
    controlador.dispose();
    super.dispose();
  }

  void _guardar() {
    if (claveFormularioRespuestaGestion.currentState?.validate() != true) {
      return;
    }

    final texto = controlador.text.trim();
    Navigator.of(context).pop(texto);
  }

  @override
  Widget build(BuildContext context) {
    final descartar = widget.estado == 'DESCARTADA';
    final color = descartar ? ColoresUbb.rojoInstitucional : ColoresUbb.azulApp;
    final incidencia = widget.incidencia;

    return DialogoAccion(
      icono: descartar ? Icons.block_outlined : Icons.check_circle_outline,
      colorIcono: color,
      titulo: descartar
          ? 'Descartar incidencia'
          : 'Marcar incidencia como resuelta',
      contenido: Form(
        key: claveFormularioRespuestaGestion,
        autovalidateMode: AutovalidateMode.onUserInteractionIfError,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            TextFormField(
              controller: controlador,
              spellCheckConfiguration: revisionOrtografica(),
              textCapitalization: TextCapitalization.sentences,
              minLines: 3,
              maxLines: 5,
              maxLength: _maximoRespuesta,
              buildCounter: contadorSiActivo,
              decoration: const InputDecoration(
                labelText: 'Respuesta de cierre',
                hintText: 'Explica la resolución o el motivo del cierre.',
                alignLabelWithHint: true,
              ),
              validator: _validarRespuestaGestionIncidencia,
            ),
            Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Icon(
                  Icons.mark_email_read_outlined,
                  size: 16,
                  color: ColoresUbb.textoSecundario,
                ),
                const SizedBox(width: 6),
                Expanded(
                  child: Text(
                    'Esta respuesta le llegará a ${incidencia.reportadaPorUsuario.nombre} por correo y notificación.',
                    style: Theme.of(context).textTheme.bodySmall?.copyWith(
                          color: ColoresUbb.textoSecundario,
                        ),
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
      acciones: BotonesAccion.confirmacion(
        destructiva: descartar,
        textoConfirmar: descartar ? 'Descartar' : 'Marcar resuelta',
        onCancelar: () => Navigator.of(context).pop(null),
        onConfirmar: _guardar,
      ),
    );
  }
}

String? _validarRespuestaGestionIncidencia(String? valor) => validarTextoLibre(
      valor,
      vacio: 'Ingresa una respuesta de cierre.',
      minimo: 8,
      maximo: _maximoRespuesta,
    );
