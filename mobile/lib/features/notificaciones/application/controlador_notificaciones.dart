import 'dart:async';
import 'dart:math' as math;

import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'package:ubbike/core/servicios/registro_dispositivo_push.dart';
import 'package:ubbike/features/notificaciones/data/notificacion_repositorio.dart';
import 'package:ubbike/shared/modelos/notificacion_app.dart';
import 'package:ubbike/shared/utilidades/refresco_coalescido.dart';

class ControladorNotificaciones extends ChangeNotifier {
  ControladorNotificaciones({
    required NotificacionRepositorio notificacionRepositorio,
    Stream<void>? eventosTiempoReal,
    Duration intervalo = const Duration(seconds: 30),
  })  : _notificacionRepositorio = notificacionRepositorio,
        _eventosTiempoReal = eventosTiempoReal,
        _intervalo = intervalo;

  final NotificacionRepositorio _notificacionRepositorio;
  final Stream<void>? _eventosTiempoReal;
  final Duration _intervalo;
  final Set<String> _abiertas = {};

  late final RefrescoCoalescido _refresco = RefrescoCoalescido(
    alRefrescar: () => actualizar(avisarNuevas: true),
    intervaloRespaldo: _intervalo,
  );
  StreamSubscription<void>? _suscripcionTiempoReal;
  bool _inicializado = false;
  bool _actualizando = false;
  bool _cerrado = false;
  int _totalNoLeidas = 0;
  List<NotificacionApp> _ultimas = const [];
  NotificacionApp? _nuevaNotificacion;

  int get noLeidas => math.max(0, _totalNoLeidas - _porConfirmar.length);
  NotificacionApp? get nuevaNotificacion => _nuevaNotificacion;

  List<NotificacionApp> get _porConfirmar => _ultimas
      .where((aviso) => !aviso.leida && _abiertas.contains(aviso.id))
      .toList();

  void iniciar() {
    actualizar();
    _suscripcionTiempoReal =
        _eventosTiempoReal?.listen((_) => _refresco.solicitar());
    _refresco.iniciarRespaldo();
  }

  Future<void> actualizar({bool avisarNuevas = false}) async {
    if (_actualizando) {
      return;
    }

    _actualizando = true;
    try {
      final pagina = await _notificacionRepositorio.listarPagina();
      if (_cerrado) return;
      final conocidas = {
        ..._abiertas,
        for (final notificacion in _ultimas) notificacion.id,
      };
      final nuevas = pagina.datos
          .where(
            (notificacion) =>
                !notificacion.leida && !conocidas.contains(notificacion.id),
          )
          .toList();

      _ultimas = pagina.datos;
      _totalNoLeidas = pagina.noLeidas;
      _nuevaNotificacion = avisarNuevas && _inicializado && nuevas.isNotEmpty
          ? nuevas.first
          : null;
      _inicializado = true;
      notifyListeners();
      for (final notificacion in _porConfirmar) {
        unawaited(_confirmarLectura(notificacion.id));
      }
    } catch (_) {
    } finally {
      _actualizando = false;
    }
  }

  Future<void> marcarLeida(String notificacionId) async {
    _abiertas.add(notificacionId);
    notifyListeners();
    await _confirmarLectura(notificacionId);
    await actualizar();
  }

  Future<void> _confirmarLectura(String notificacionId) async {
    try {
      await _notificacionRepositorio.marcarLeida(notificacionId);
    } catch (_) {}
  }

  void marcarNuevaNotificacionMostrada() {
    _nuevaNotificacion = null;
  }

  @override
  void dispose() {
    _cerrado = true;
    _refresco.detener();
    _suscripcionTiempoReal?.cancel();
    super.dispose();
  }
}

final crearControladorNotificacionesProvider =
    Provider<ControladorNotificaciones Function(Stream<void> eventos)>(
  (ref) => (eventos) => ControladorNotificaciones(
        notificacionRepositorio: ref.read(notificacionRepositorioProvider),
        eventosTiempoReal: eventos,
      ),
);

final registroDispositivoPushProvider = Provider<RegistroDispositivoPush>(
  (ref) => ref.watch(notificacionRepositorioProvider),
);
