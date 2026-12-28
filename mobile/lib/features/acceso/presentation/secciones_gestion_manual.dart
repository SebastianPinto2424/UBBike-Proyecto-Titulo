import 'package:flutter/material.dart';

import 'package:ubbike/core/tema/colores_ubb.dart';
import 'package:ubbike/features/acceso/data/acceso_modelos.dart';
import 'package:ubbike/features/acceso/presentation/aviso_registro_parcial.dart';
import 'package:ubbike/features/acceso/presentation/botones_decision_movimiento.dart';
import 'package:ubbike/features/acceso/presentation/campos_gestion_manual.dart';
import 'package:ubbike/features/acceso/presentation/gestion_manual_widgets.dart';
import 'package:ubbike/features/acceso/presentation/validaciones_gestion_manual.dart';
import 'package:ubbike/shared/utilidades/identidad.dart';
import 'package:ubbike/shared/utilidades/revision_ortografica.dart';
import 'package:ubbike/shared/utilidades/validaciones_identidad.dart';
import 'package:ubbike/shared/widgets/campo_solo_lectura.dart';
import 'package:ubbike/shared/widgets/contador_texto.dart';

const _maximoComentario = 600;

class SeccionUsuarioManual extends StatelessWidget {
  const SeccionUsuarioManual({
    super.key,
    required this.campos,
    required this.coincidencia,
    required this.retiroBloqueado,
    required this.onActualizada,
    required this.requiereDatosNuevos,
    required this.buscando,
    required this.errorBusqueda,
    required this.onNombreEditado,
  });

  final CamposGestionManual campos;
  final CoincidenciaManualApp? coincidencia;
  final bool retiroBloqueado;
  final ValueChanged<CoincidenciaManualApp> onActualizada;
  final bool requiereDatosNuevos;
  final bool buscando;
  final String? errorBusqueda;
  final VoidCallback onNombreEditado;

  @override
  Widget build(BuildContext context) {
    final datos = coincidencia;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      mainAxisSize: MainAxisSize.min,
      children: [
        Text(
          'Datos de usuario',
          style: Theme.of(context).textTheme.titleMedium?.copyWith(
                fontWeight: FontWeight.w900,
                color: ColoresUbb.azulNoche,
              ),
        ),
        const SizedBox(height: 10),
        TextFormField(
          controller: campos.correo,
          focusNode: campos.focoCorreo,
          keyboardType: TextInputType.emailAddress,
          autocorrect: false,
          enableSuggestions: false,
          textCapitalization: TextCapitalization.none,
          decoration: decoracionCampoGestionManual(
            labelText: 'Correo institucional',
            helperText: ayudaSiActivo(
              campos.focoCorreo,
              ayudaCorreoInstitucional,
            ),
          ),
          validator: (valor) => validarCorreoGestionManual(
            valor,
            campos.rut.text,
            requiereCorreo: requiereDatosNuevos,
          ),
        ),
        const SizedBox(height: 12),
        TextFormField(
          controller: campos.rut,
          focusNode: campos.focoRut,
          autocorrect: false,
          enableSuggestions: false,
          inputFormatters: [FormateadorRut()],
          decoration: decoracionCampoGestionManual(
            labelText: 'RUT',
            helperText: ayudaSiActivo(campos.focoRut, ayudaRut),
          ),
          validator: (valor) => validarSiCorresponde(
            valor,
            validarRut,
            requerido: requiereDatosNuevos,
          ),
        ),
        const SizedBox(height: 12),
        if (datos != null)
          CampoSoloLectura(
            decoracion: decoracionCampoGestionManual(
              labelText: 'Nombre completo',
            ),
            controlador: campos.nombre,
            textoVacio: 'Sin nombre',
          )
        else
          TextFormField(
            controller: campos.nombre,
            focusNode: campos.focoNombre,
            textCapitalization: TextCapitalization.words,
            decoration: decoracionCampoGestionManual(
              labelText: 'Nombre completo',
              helperText: ayudaSiActivo(campos.focoNombre, ayudaNombreCompleto),
            ),
            onChanged: (_) => onNombreEditado(),
            validator: (valor) => validarSiCorresponde(
              valor,
              validarNombreCompleto,
              requerido: requiereDatosNuevos,
            ),
          ),
        EstadoBusquedaManual(
          buscando: buscando,
          error: errorBusqueda,
        ),
        if (requiereDatosNuevos &&
            errorBusqueda == null &&
            identificaPersona(campos.correo.text, campos.rut.text))
          const AvisoPersonaSinCuenta(),
        if (datos != null &&
            datos.usuario.registroParcial &&
            datos.usuario.cuentaActiva)
          AvisoRegistroParcial(
            key: ValueKey(datos.usuario.id),
            coincidencia: datos,
            retiroBloqueado: retiroBloqueado,
            onActualizada: onActualizada,
          ),
      ],
    );
  }
}

class AccionesGestionManual extends StatelessWidget {
  const AccionesGestionManual({
    super.key,
    required this.campos,
    required this.operacion,
    required this.retiroBloqueado,
    required this.registrando,
    required this.buscando,
    required this.onRegistrar,
    required this.onRechazar,
    required this.onCancelar,
  });

  final CamposGestionManual campos;
  final String operacion;
  final bool retiroBloqueado;
  final bool registrando;
  final bool buscando;
  final VoidCallback onRegistrar;
  final VoidCallback onRechazar;
  final VoidCallback onCancelar;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      mainAxisSize: MainAxisSize.min,
      children: [
        TextFormField(
          controller: campos.comentario,
          spellCheckConfiguration: revisionOrtografica(),
          textCapitalization: TextCapitalization.sentences,
          focusNode: campos.focoComentario,
          maxLines: 3,
          maxLength: _maximoComentario,
          buildCounter: contadorSiActivo,
          decoration: InputDecoration(
            labelText: 'Comentario opcional del guardia',
            hintText: 'Ej: Usuario posee U-Lock',
            alignLabelWithHint: true,
            helperText: ayudaSiActivo(
              campos.focoComentario,
              'Solo observaciones operativas si corresponde',
            ),
          ),
          validator: (valor) =>
              validarCampoOpcionalGestionManual(valor, _maximoComentario),
        ),
        const SizedBox(height: 16),
        BotonesDecisionMovimiento(
          esIngreso: operacion == 'INGRESO',
          procesando: registrando,
          habilitado: !buscando && !retiroBloqueado,
          onConfirmar: onRegistrar,
          onRechazar: onRechazar,
          textoSecundario: 'Cancelar acción',
          iconoSecundario: Icons.close,
          onSecundario: onCancelar,
          secundarioCancela: true,
        ),
      ],
    );
  }
}
