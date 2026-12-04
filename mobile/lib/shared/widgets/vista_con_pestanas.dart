import 'package:flutter/material.dart';

import 'package:ubbike/core/tema/colores_ubb.dart';

class VistaConPestanas extends StatelessWidget {
  const VistaConPestanas({
    super.key,
    required this.pestanas,
    required this.vistas,
    this.initialIndex = 0,
    this.controlador,
  });

  final List<Tab> pestanas;
  final List<Widget> vistas;
  final int initialIndex;
  final TabController? controlador;

  @override
  Widget build(BuildContext context) {
    final contenido = Column(
      children: [
        Material(
          color: ColoresUbb.superficieAzulSuave,
          borderRadius: BorderRadius.circular(14),
          child: TabBar(
            controller: controlador,
            tabs: pestanas,
            padding: const EdgeInsets.all(4),
            labelPadding: const EdgeInsets.symmetric(horizontal: 4),
            labelColor: Colors.white,
            unselectedLabelColor: ColoresUbb.textoSecundario,
            indicator: BoxDecoration(
              color: ColoresUbb.azulApp,
              borderRadius: BorderRadius.circular(10),
            ),
            indicatorSize: TabBarIndicatorSize.tab,
            dividerColor: Colors.transparent,
            splashBorderRadius: BorderRadius.circular(10),
          ),
        ),
        const SizedBox(height: 12),
        Expanded(
          child: TabBarView(controller: controlador, children: vistas),
        ),
      ],
    );

    if (controlador != null) {
      return contenido;
    }

    return DefaultTabController(
      length: pestanas.length,
      initialIndex: initialIndex,
      child: contenido,
    );
  }
}

Tab pestanaCompacta(IconData icono, String texto) {
  return Tab(
    height: 44,
    child: FittedBox(
      fit: BoxFit.scaleDown,
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icono, size: 16),
          const SizedBox(width: 6),
          Text(
            texto,
            maxLines: 1,
            style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w700),
          ),
        ],
      ),
    ),
  );
}
