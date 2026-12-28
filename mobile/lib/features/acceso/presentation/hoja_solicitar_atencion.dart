import 'package:flutter/material.dart';

import 'package:ubbike/core/tema/colores_ubb.dart';
import 'package:ubbike/shared/modelos/bicicletero_app.dart';
import 'package:ubbike/shared/utilidades/cerrar_ruta.dart';
import 'package:ubbike/shared/widgets/estado_widgets.dart';
import 'package:ubbike/shared/widgets/estilos_formulario.dart';
import 'package:ubbike/shared/utilidades/revision_ortografica.dart';

typedef DatosSolicitudAtencion = ({String bicicleteroId, String mensaje});

class HojaSolicitarAtencion extends StatefulWidget {
  const HojaSolicitarAtencion({
    super.key,
    required this.bicicleteros,
    this.escrito,
    this.errorEnvio,
  });

  final List<BicicleteroApp> bicicleteros;
  final DatosSolicitudAtencion? escrito;
  final String? errorEnvio;

  @override
  State<HojaSolicitarAtencion> createState() => _HojaSolicitarAtencionState();
}

class _HojaSolicitarAtencionState extends State<HojaSolicitarAtencion> {
  final claveFormularioSolicitarAtencion = GlobalKey<FormState>();
  final controladorMensaje = TextEditingController();
  BicicleteroApp? seleccionado;

  @override
  void initState() {
    super.initState();
    final escrito = widget.escrito;
    seleccionado = widget.bicicleteros
            .where((bicicletero) => bicicletero.id == escrito?.bicicleteroId)
            .firstOrNull ??
        widget.bicicleteros.firstOrNull;
    controladorMensaje.text = escrito?.mensaje ?? '';
  }

  @override
  void dispose() {
    controladorMensaje.dispose();
    super.dispose();
  }

  void _enviar() {
    final bicicletero = seleccionado;
    if (bicicletero == null ||
        claveFormularioSolicitarAtencion.currentState?.validate() != true) {
      return;
    }
    cerrarRutaPropia<DatosSolicitudAtencion>(context, (
      bicicleteroId: bicicletero.id,
      mensaje: controladorMensaje.text.trim(),
    ));
  }

  @override
  Widget build(BuildContext context) {
    final errorEnvio = widget.errorEnvio;

    return Padding(
      padding: EdgeInsets.only(
        left: 20,
        right: 20,
        top: 4,
        bottom: MediaQuery.of(context).viewInsets.bottom + 20,
      ),
      child: SingleChildScrollView(
        child: Form(
          key: claveFormularioSolicitarAtencion,
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Text(
                'Solicitar atención',
                style: Theme.of(context).textTheme.titleLarge?.copyWith(
                      fontWeight: FontWeight.w900,
                    ),
              ),
              const SizedBox(height: 16),
              if (errorEnvio != null) ...[
                ErrorFormulario(mensaje: errorEnvio),
                const SizedBox(height: 16),
              ],
              LayoutBuilder(
                builder: (context, constraints) {
                  return DropdownAnclado<BicicleteroApp>(
                    isExpanded: true,
                    borderRadius: BorderRadius.circular(16),
                    menuMaxHeight: 300,
                    value: seleccionado,
                    decoration: decoracionCampoFormularioBicicleta(
                      labelText: 'Bicicletero',
                    ),
                    dropdownColor: Colors.white,
                    items: widget.bicicleteros
                        .map(
                          (bicicletero) => DropdownMenuItem(
                            value: bicicletero,
                            child: Text(
                              bicicletero.nombre,
                              overflow: TextOverflow.ellipsis,
                              maxLines: 1,
                            ),
                          ),
                        )
                        .toList(),
                    onChanged: (valor) => setState(() => seleccionado = valor),
                  );
                },
              ),
              const SizedBox(height: 16),
              Container(
                decoration: BoxDecoration(
                  color: ColoresUbb.azulApp.withValues(alpha: 0.05),
                  borderRadius: BorderRadius.circular(16),
                ),
                child: TextFormField(
                  controller: controladorMensaje,
                  spellCheckConfiguration: revisionOrtografica(),
                  textCapitalization: TextCapitalization.sentences,
                  maxLines: 3,
                  decoration: const InputDecoration(
                    labelText: 'Mensaje (opcional)',
                    hintText: 'Ej: Necesito retirar mi bicicleta.',
                    alignLabelWithHint: true,
                    border: InputBorder.none,
                    contentPadding: EdgeInsets.all(16),
                  ),
                  validator: _validarMensajeSolicitudGuardia,
                ),
              ),
              const SizedBox(height: 20),
              ElevatedButton.icon(
                style: ElevatedButton.styleFrom(
                  padding: const EdgeInsets.symmetric(vertical: 16),
                  backgroundColor: ColoresUbb.azulApp,
                  foregroundColor: Colors.white,
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(16),
                  ),
                ),
                onPressed: seleccionado == null ? null : _enviar,
                icon: const Icon(Icons.send_outlined),
                label: const Text(
                  'Solicitar atención',
                  style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

String? _validarMensajeSolicitudGuardia(String? valor) {
  final texto = valor?.trim() ?? '';
  if (texto.length > 600) {
    return 'Máximo 600 caracteres.';
  }
  return null;
}
