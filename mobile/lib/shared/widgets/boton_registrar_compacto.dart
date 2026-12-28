import 'package:flutter/material.dart';
import 'package:ubbike/core/tema/colores_ubb.dart';

class BotonRegistrarCompacto extends StatelessWidget {
  const BotonRegistrarCompacto({
    super.key,
    required this.texto,
    required this.onPressed,
    this.enviando = false,
  });

  final String texto;
  final VoidCallback? onPressed;
  final bool enviando;

  @override
  Widget build(BuildContext context) {
    return ElevatedButton.icon(
      style: ElevatedButton.styleFrom(
        minimumSize: const Size(0, 40),
        padding: const EdgeInsets.symmetric(horizontal: 14),
        backgroundColor: ColoresUbb.azulApp,
        foregroundColor: Colors.white,
        disabledBackgroundColor: ColoresUbb.azulApp,
        disabledForegroundColor: Colors.white,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(12),
        ),
      ),
      onPressed: enviando ? null : onPressed,
      icon: enviando
          ? const SizedBox(
              width: 18,
              height: 18,
              child: CircularProgressIndicator(
                strokeWidth: 2,
                color: Colors.white,
              ),
            )
          : const Icon(Icons.add, size: 18),
      label: Text(
        enviando ? 'Enviando…' : texto,
        style: const TextStyle(fontWeight: FontWeight.bold),
      ),
    );
  }
}
