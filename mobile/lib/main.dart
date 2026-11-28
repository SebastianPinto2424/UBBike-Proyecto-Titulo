import 'package:firebase_core/firebase_core.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'package:ubbike/app/aplicacion_ubbike.dart';
import 'package:ubbike/app/principal/destino_inicial.dart';
import 'package:ubbike/core/configuracion/licencias_terceros.dart';
import 'package:ubbike/core/servicios/fcm_servicio.dart';
import 'package:ubbike/features/incidencias/data/borrador_incidencia.dart';
import 'package:ubbike/shared/widgets/marca_ubbike.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  registrarLicenciasDeTerceros();
  await Future.wait([_inicializarFirebase(), precargarLogoUbbike()]);
  final incidenciaPendiente = await existeBorradorIncidencia();
  runApp(
    ProviderScope(
      overrides: [
        incidenciaPendienteAlIniciarProvider
            .overrideWith((ref) => incidenciaPendiente),
      ],
      child: const AplicacionUBBike(),
    ),
  );
}

Future<void> _inicializarFirebase() async {
  try {
    await Firebase.initializeApp();
    await FcmServicio.instancia.inicializar();
  } catch (error) {
    if (kDebugMode) {
      debugPrint('Firebase no disponible (push deshabilitado): $error');
    }
  }
}
