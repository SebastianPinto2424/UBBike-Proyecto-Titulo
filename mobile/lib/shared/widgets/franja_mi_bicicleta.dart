import 'package:flutter/material.dart';

import 'package:ubbike/core/tema/colores_ubb.dart';
import 'package:ubbike/shared/widgets/botones_accion.dart';
import 'package:ubbike/shared/widgets/encabezado_widgets.dart';

const _duracionDespliegue = Duration(milliseconds: 220);

class FranjaMiBicicleta extends StatefulWidget {
  const FranjaMiBicicleta({
    super.key,
    required this.dentro,
    required this.detalle,
    required this.aviso,
    this.advertencia = false,
    this.accion,
    this.onAbrirMisBicicletas,
  });

  final bool dentro;
  final String detalle;
  final String aviso;
  final bool advertencia;
  final AccionBoton? accion;
  final VoidCallback? onAbrirMisBicicletas;

  @override
  State<FranjaMiBicicleta> createState() => _FranjaMiBicicletaState();
}

class _FranjaMiBicicletaState extends State<FranjaMiBicicleta> {
  bool _desplegada = false;

  Color get _color {
    if (widget.advertencia) {
      return ColoresUbb.amarilloInstitucional;
    }
    return widget.dentro ? ColoresUbb.exito : ColoresUbb.turquesa;
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    final pantallaVisible =
        Visibility.of(context) && TickerMode.valuesOf(context).enabled;
    if (!pantallaVisible) {
      _desplegada = false;
    }
  }

  void _alternar() => setState(() => _desplegada = !_desplegada);

  @override
  Widget build(BuildContext context) {
    return Card(
      clipBehavior: Clip.antiAlias,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Semantics(
            container: true,
            button: true,
            onTapHint: _desplegada ? 'Ocultar acciones' : 'Mostrar acciones',
            child: InkWell(
              onTap: _alternar,
              child: Padding(
                padding: const EdgeInsets.fromLTRB(14, 12, 12, 12),
                child: Row(
                  children: [
                    Expanded(
                      child: EstadoInicioLiviano(
                        icono: widget.dentro
                            ? Icons.lock_outline
                            : Icons.lock_open_outlined,
                        color: _color,
                        titulo: widget.dentro
                            ? 'Bicicleta dentro del bicicletero'
                            : 'Bicicleta fuera del bicicletero',
                        detalle: widget.detalle,
                      ),
                    ),
                    const SizedBox(width: 8),
                    AnimatedRotation(
                      turns: _desplegada ? 0.5 : 0,
                      duration: _duracionDespliegue,
                      child: const Icon(
                        Icons.expand_more,
                        color: ColoresUbb.textoSecundario,
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
          AnimatedSize(
            duration: _duracionDespliegue,
            curve: Curves.easeInOut,
            alignment: Alignment.topCenter,
            child: _desplegada
                ? _PanelAcciones(
                    aviso: widget.aviso,
                    accion: widget.accion,
                    onAbrirMisBicicletas: widget.onAbrirMisBicicletas,
                  )
                : const SizedBox(width: double.infinity),
          ),
        ],
      ),
    );
  }
}

class _PanelAcciones extends StatelessWidget {
  const _PanelAcciones({
    required this.aviso,
    this.accion,
    this.onAbrirMisBicicletas,
  });

  final String aviso;
  final AccionBoton? accion;
  final VoidCallback? onAbrirMisBicicletas;

  @override
  Widget build(BuildContext context) {
    final accion = this.accion;
    final onAbrirMisBicicletas = this.onAbrirMisBicicletas;
    final misBicicletas = onAbrirMisBicicletas == null
        ? null
        : AccionBoton(
            texto: 'Mis bicicletas',
            color: ColoresUbb.azulNoche,
            icono: Icons.pedal_bike_outlined,
            clave: const Key('boton-mis-bicicletas'),
            onPressed: onAbrirMisBicicletas,
          );
    final accionUnica = accion ?? misBicicletas;

    return Padding(
      padding: const EdgeInsets.fromLTRB(14, 0, 14, 14),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          const Divider(height: 1, color: ColoresUbb.borde),
          const SizedBox(height: 12),
          _AvisoFranja(texto: aviso),
          if (misBicicletas != null && accion != null) ...[
            const SizedBox(height: 14),
            BotonesAccion(secundaria: misBicicletas, principal: accion),
          ] else if (accionUnica != null) ...[
            const SizedBox(height: 14),
            BotonAccion(accion: accionUnica),
          ],
        ],
      ),
    );
  }
}

class _AvisoFranja extends StatelessWidget {
  const _AvisoFranja({required this.texto});

  final String texto;

  @override
  Widget build(BuildContext context) {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const Icon(
          Icons.info_outline,
          size: 20,
          color: ColoresUbb.amarilloInstitucional,
        ),
        const SizedBox(width: 8),
        Expanded(
          child: Text(
            texto,
            style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                  color: ColoresUbb.textoSecundario,
                  height: 1.32,
                ),
          ),
        ),
      ],
    );
  }
}
