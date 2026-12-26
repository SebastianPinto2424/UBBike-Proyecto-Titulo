import 'package:flutter/material.dart';

import 'package:ubbike/core/configuracion/configuracion_api.dart';
import 'package:ubbike/core/tema/colores_ubb.dart';
import 'package:ubbike/features/perfil/presentation/pantalla_eliminar_cuenta.dart';
import 'package:ubbike/features/perfil/presentation/perfil_widgets.dart';
import 'package:ubbike/shared/utilidades/abrir_enlace.dart';
import 'package:ubbike/shared/widgets/estado_widgets.dart';

class SeccionPrivacidadAyuda extends StatelessWidget {
  const SeccionPrivacidadAyuda({super.key});

  void _abrirEliminarCuenta(BuildContext context) {
    Navigator.of(context).push(
      MaterialPageRoute<void>(builder: (_) => const PantallaEliminarCuenta()),
    );
  }

  @override
  Widget build(BuildContext context) {
    const separador = Divider(height: 1, indent: 16, endIndent: 16);

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        const TituloApartado(titulo: 'Privacidad y ayuda'),
        const SizedBox(height: 8),
        Card(
          clipBehavior: Clip.antiAlias,
          child: Column(
            children: [
              FilaAccionPerfil(
                icono: Icons.description_outlined,
                titulo: 'Términos de uso',
                iconoFinal: Icons.open_in_new,
                onTap: () => abrirEnlace(context, ConfiguracionApi.urlTerminos),
              ),
              separador,
              FilaAccionPerfil(
                icono: Icons.privacy_tip_outlined,
                titulo: 'Política de privacidad',
                iconoFinal: Icons.open_in_new,
                onTap: () => abrirEnlace(
                  context,
                  ConfiguracionApi.urlPoliticaPrivacidad,
                ),
              ),
              separador,
              FilaAccionPerfil(
                icono: Icons.help_outline,
                titulo: 'Ayuda y contacto',
                iconoFinal: Icons.open_in_new,
                onTap: () => abrirEnlace(context, ConfiguracionApi.urlSoporte),
              ),
              separador,
              FilaAccionPerfil(
                icono: Icons.delete_forever_outlined,
                color: ColoresUbb.rojoInstitucional,
                titulo: 'Eliminar mi cuenta',
                onTap: () => _abrirEliminarCuenta(context),
              ),
            ],
          ),
        ),
      ],
    );
  }
}
