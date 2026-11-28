import 'dart:async';

import 'package:flutter/material.dart';

import 'package:ubbike/core/tema/colores_ubb.dart';

const imagenLogoUbbike =
    AssetImage('assets/imagenes/ubbike-logo-transparente.png');

Future<void> precargarLogoUbbike() {
  final completador = Completer<void>();
  final flujo = imagenLogoUbbike.resolve(ImageConfiguration.empty);
  late final ImageStreamListener oyente;
  void terminar() {
    if (!completador.isCompleted) {
      completador.complete();
    }
    flujo.removeListener(oyente);
  }

  oyente = ImageStreamListener(
    (imagen, _) {
      imagen.dispose();
      terminar();
    },
    onError: (_, __) => terminar(),
  );
  flujo.addListener(oyente);
  return completador.future.timeout(_esperaMaximaLogo, onTimeout: terminar);
}

const _esperaMaximaLogo = Duration(seconds: 2);

class MarcaUbbike extends StatelessWidget {
  const MarcaUbbike({
    super.key,
    this.compacta = false,
    this.sobreAzul = false,
    this.alto,
  });

  final bool compacta;
  final bool sobreAzul;
  final double? alto;

  @override
  Widget build(BuildContext context) {
    final altoLogo = alto ?? (compacta ? 34.0 : 68.0);
    final anchoLogo =
        alto != null ? alto! * (224.0 / 68.0) : (compacta ? 128.0 : 224.0);
    final logo = Image(
      image: imagenLogoUbbike,
      semanticLabel: 'Logo UBBike',
      height: altoLogo,
      width: anchoLogo,
      fit: BoxFit.contain,
      filterQuality: FilterQuality.high,
      color: sobreAzul ? Colors.white : null,
      colorBlendMode: sobreAzul ? BlendMode.srcIn : null,
    );

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      mainAxisSize: MainAxisSize.min,
      children: [
        if (sobreAzul)
          Padding(
            padding: EdgeInsets.symmetric(
              horizontal: compacta ? 0 : 2,
              vertical: compacta ? 0 : 2,
            ),
            child: logo,
          )
        else
          Padding(
            padding: EdgeInsets.symmetric(
              horizontal: compacta ? 4 : 0,
              vertical: compacta ? 4 : 0,
            ),
            child: logo,
          ),
        if (!compacta) ...[
          const SizedBox(height: 10),
          Text(
            'Universidad del Bio-Bio',
            style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                  color: sobreAzul ? Colors.white : ColoresUbb.turquesa,
                  fontWeight: FontWeight.w900,
                ),
          ),
        ],
      ],
    );
  }
}
