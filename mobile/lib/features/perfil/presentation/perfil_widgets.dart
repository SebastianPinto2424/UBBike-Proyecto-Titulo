import 'package:flutter/material.dart';

import 'package:ubbike/core/tema/colores_ubb.dart';

class IconoPerfil extends StatelessWidget {
  const IconoPerfil({
    super.key,
    required this.icono,
    this.color = ColoresUbb.azulApp,
  });

  final IconData icono;
  final Color color;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: 40,
      height: 40,
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.10),
        shape: BoxShape.circle,
      ),
      alignment: Alignment.center,
      child: Icon(icono, color: color, size: 20),
    );
  }
}

class FilaAccionPerfil extends StatelessWidget {
  const FilaAccionPerfil({
    super.key,
    required this.icono,
    required this.titulo,
    required this.onTap,
    this.detalle,
    this.color = ColoresUbb.azulApp,
    this.iconoFinal = Icons.chevron_right,
    this.cargando = false,
  });

  final IconData icono;
  final String titulo;
  final VoidCallback? onTap;
  final String? detalle;
  final Color color;
  final IconData iconoFinal;
  final bool cargando;

  @override
  Widget build(BuildContext context) {
    final detalle = this.detalle;

    return ListTile(
      contentPadding: EdgeInsets.symmetric(
        horizontal: 16,
        vertical: detalle == null ? 0 : 10,
      ),
      leading: IconoPerfil(icono: icono, color: color),
      title: Text(
        titulo,
        style: Theme.of(context).textTheme.bodyMedium?.copyWith(
              fontWeight: FontWeight.w800,
              color: ColoresUbb.azulNoche,
            ),
      ),
      subtitle: detalle == null
          ? null
          : Padding(
              padding: const EdgeInsets.only(top: 4),
              child: Text(detalle),
            ),
      trailing: cargando
          ? const SizedBox(
              width: 20,
              height: 20,
              child: CircularProgressIndicator(strokeWidth: 2),
            )
          : Icon(iconoFinal, color: ColoresUbb.textoSecundario),
      onTap: onTap,
    );
  }
}
