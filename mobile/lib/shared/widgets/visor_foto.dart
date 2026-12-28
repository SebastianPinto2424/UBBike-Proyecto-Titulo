import 'package:flutter/gestures.dart';
import 'package:flutter/material.dart';

class VisorFoto extends StatefulWidget {
  const VisorFoto({super.key, required this.imagenes, this.inicial = 0});

  final List<Widget> imagenes;
  final int inicial;

  @override
  State<VisorFoto> createState() => _VisorFotoState();
}

class _VisorFotoState extends State<VisorFoto> {
  late final _paginas = PageController(initialPage: widget.inicial);
  late int _actual = widget.inicial;
  bool _ampliada = false;

  @override
  void dispose() {
    _paginas.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final total = widget.imagenes.length;

    return Scaffold(
      backgroundColor: Colors.black,
      appBar: AppBar(
        backgroundColor: Colors.black,
        leading: IconButton(
          tooltip: 'Cerrar',
          onPressed: () => Navigator.of(context).pop(),
          icon: const Icon(Icons.close),
        ),
        title: total > 1 ? Text('Foto ${_actual + 1} de $total') : null,
      ),
      body: PageView(
        controller: _paginas,
        allowImplicitScrolling: true,
        physics: _ampliada ? const NeverScrollableScrollPhysics() : null,
        onPageChanged: (pagina) => setState(() => _actual = pagina),
        children: [
          for (final imagen in widget.imagenes)
            _FotoAmpliable(
              imagen: imagen,
              ampliada: _ampliada,
              onCambioZoom: (ampliada) => setState(() => _ampliada = ampliada),
            ),
        ],
      ),
    );
  }
}

class _FotoAmpliable extends StatefulWidget {
  const _FotoAmpliable({
    required this.imagen,
    required this.ampliada,
    required this.onCambioZoom,
  });

  final Widget imagen;
  final bool ampliada;
  final ValueChanged<bool> onCambioZoom;

  @override
  State<_FotoAmpliable> createState() => _FotoAmpliableState();
}

class _FotoAmpliableState extends State<_FotoAmpliable> {
  static const _zoomDobleToque = 2.5;
  static const _soloPellizcar = DeviceGestureSettings(
    touchSlop: double.infinity,
  );

  final _transformacion = TransformationController();
  Offset _ultimoToque = Offset.zero;

  @override
  void initState() {
    super.initState();
    _transformacion.addListener(_avisarZoom);
  }

  @override
  void dispose() {
    _transformacion.dispose();
    super.dispose();
  }

  void _avisarZoom() {
    final ampliada = _transformacion.value.getMaxScaleOnAxis() > 1.01;
    if (ampliada != widget.ampliada) {
      widget.onCambioZoom(ampliada);
    }
  }

  void _alternarZoom() {
    if (widget.ampliada) {
      _transformacion.value = Matrix4.identity();
      return;
    }
    final desplazamiento = _ultimoToque * (1 - _zoomDobleToque);
    _transformacion.value =
        Matrix4.diagonal3Values(_zoomDobleToque, _zoomDobleToque, 1)
          ..setTranslationRaw(desplazamiento.dx, desplazamiento.dy, 0);
  }

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onDoubleTapDown: (detalles) => _ultimoToque = detalles.localPosition,
      onDoubleTap: _alternarZoom,
      child: MediaQuery(
        data: MediaQuery.of(context).copyWith(
          gestureSettings: widget.ampliada ? null : _soloPellizcar,
        ),
        child: InteractiveViewer(
          transformationController: _transformacion,
          minScale: 1,
          maxScale: 5,
          child: SizedBox.expand(child: widget.imagen),
        ),
      ),
    );
  }
}
