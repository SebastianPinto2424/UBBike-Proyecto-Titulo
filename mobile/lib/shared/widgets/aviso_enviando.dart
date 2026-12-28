import 'package:flutter/material.dart';

import 'package:ubbike/core/tema/colores_ubb.dart';

class AvisoEnviando extends StatelessWidget {
  const AvisoEnviando({super.key, required this.texto});

  final String texto;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      liveRegion: true,
      child: Container(
        padding: const EdgeInsets.all(14),
        decoration: BoxDecoration(
          color: ColoresUbb.superficieAzulSuave,
          borderRadius: BorderRadius.circular(12),
          border: Border.all(color: ColoresUbb.azulApp.withValues(alpha: 0.25)),
        ),
        child: Row(
          children: [
            const SizedBox.square(
              dimension: 20,
              child: CircularProgressIndicator(strokeWidth: 2),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Text(
                texto,
                style: Theme.of(context).textTheme.titleSmall?.copyWith(
                      color: ColoresUbb.azulNoche,
                      fontWeight: FontWeight.w800,
                    ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
