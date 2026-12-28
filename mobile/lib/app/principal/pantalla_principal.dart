import 'dart:async';
import 'package:ubbike/shared/utilidades/refresco_coalescido.dart';
import 'package:ubbike/core/providers/conexion_provider.dart';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'package:ubbike/core/providers/sesion_provider.dart';
import 'package:ubbike/core/tema/colores_ubb.dart';
import 'package:ubbike/core/servicios/fcm_servicio.dart';
import 'package:ubbike/core/servicios/tiempo_real_servicio.dart';
import 'package:ubbike/features/incidencias/application/incidencias_vm.dart';
import 'package:ubbike/features/notificaciones/application/controlador_notificaciones.dart';
import 'package:ubbike/features/notificaciones/presentation/pantalla_notificaciones.dart';
import 'package:ubbike/shared/modelos/notificacion_app.dart';
import 'package:ubbike/core/modelos/rol_usuario.dart';
import 'package:ubbike/shared/utilidades/utilidades_sesion.dart';
import 'package:ubbike/shared/widgets/contenedor_responsivo.dart';
import 'package:ubbike/shared/widgets/snackbar_semantico.dart';

import 'package:ubbike/features/inicio/presentation/vista_inicio_usuario.dart';
import 'package:ubbike/features/bicicletas/presentation/vista_bicicletas_usuario.dart';
import 'package:ubbike/features/qr/application/qr_usuario_vm.dart';
import 'package:ubbike/features/qr/presentation/vista_qr_usuario.dart';
import 'package:ubbike/features/acceso/presentation/vista_inicio_guardia.dart';
import 'package:ubbike/features/acceso/presentation/vista_ingreso_guardia.dart';
import 'package:ubbike/features/inicio/presentation/vista_tablero_central.dart';
import 'package:ubbike/features/inicio/presentation/vista_tablero_administrador.dart';
import 'package:ubbike/features/admin/presentation/vista_gestion_bicicleteros.dart';
import 'package:ubbike/features/admin/presentation/vista_gestion_usuarios.dart';
import 'package:ubbike/app/principal/vista_menu_gestion.dart';
import 'package:ubbike/features/historial/presentation/vista_movimientos_central.dart';
import 'package:ubbike/app/principal/aviso_notificacion.dart';
import 'package:ubbike/app/principal/destino_inicial.dart';
import 'package:ubbike/app/principal/destinos_por_rol.dart';
import 'package:ubbike/app/principal/puente_tiempo_real.dart';
import 'package:ubbike/app/principal/seccion_personal.dart';
import 'package:ubbike/app/principal/vista_soporte.dart';
import 'package:ubbike/features/perfil/presentation/pantalla_principal_perfil.dart';
import 'package:ubbike/core/providers/versiones_provider.dart';
import 'package:ubbike/features/historial/presentation/vista_movimientos_usuario.dart';

class PantallaPrincipal extends ConsumerStatefulWidget {
  const PantallaPrincipal({super.key});

  @override
  ConsumerState<PantallaPrincipal> createState() => _PantallaPrincipalState();
}

class _PantallaPrincipalState extends ConsumerState<PantallaPrincipal>
    with WidgetsBindingObserver {
  int indice = 0;
  ModoIngresoGuardia modoIngresoGuardia = ModoIngresoGuardia.qr;
  int tabSoporte = 0;
  int tabBicicletas = 0;
  int navegacionesBicicletas = 0;
  int navegacionesSoporte = 0;
  int navegacionesIngreso = 0;
  RolUsuario? rolPaginas;
  Set<int> indicesVisitados = {0};
  late final ControladorNotificaciones controladorNotificaciones;
  late final PuenteTiempoReal puenteTiempoReal;

  TiempoRealServicio get tiempoRealServicio => puenteTiempoReal.servicio;

  void _seleccionarIndice(int nuevoIndice) {
    setState(() {
      indice = nuevoIndice;
      indicesVisitados.add(nuevoIndice);
    });
  }

  void _abrirIngresoGuardia(ModoIngresoGuardia modo) {
    setState(() {
      modoIngresoGuardia = modo;
      navegacionesIngreso++;
      indice = indiceValidar;
      indicesVisitados.add(indiceValidar);
    });
  }

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    RefrescoCoalescido.aplicacionActiva = true;
    puenteTiempoReal = PuenteTiempoReal(
      alCambiarConexion: (estado) {
        RefrescoCoalescido.socketConectado = estado == EstadoConexion.conectado;
        Future.microtask(() {
          if (mounted) ref.read(conexionProvider.notifier).state = estado;
        });
      },
      alCambiarVersion: (version) {
        if (mounted) ref.read(version.notifier).state++;
      },
      alEventoQr: (datos) {
        if (mounted) ref.read(eventoQrProvider.notifier).recibir(datos);
      },
      alCerrarSesionRemota: (motivo) =>
          ref.read(sesionProvider.notifier).cerrarPorAvisoDelServidor(motivo),
      alRenovarSesion: () => ref.read(sesionProvider.notifier).renovarSesion(),
    );
    controladorNotificaciones =
        ref.read(crearControladorNotificacionesProvider)(
      tiempoRealServicio.notificaciones,
    );
    controladorNotificaciones.addListener(_sincronizarNotificaciones);
    controladorNotificaciones.iniciar();
    FcmServicio.instancia.notificacionTocada.addListener(_alTocarPush);
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) {
        _sincronizarTiempoRealConSesion(ref.read(sesionProvider).value);
        _alTocarPush();
        ref.read(incidenciaPendienteAlIniciarProvider.notifier).state = false;
      }
    });
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    controladorNotificaciones.removeListener(_sincronizarNotificaciones);
    controladorNotificaciones.dispose();
    FcmServicio.instancia.notificacionTocada.removeListener(_alTocarPush);
    puenteTiempoReal.dispose();
    super.dispose();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState estado) {
    final oculta = estado == AppLifecycleState.paused ||
        estado == AppLifecycleState.hidden;
    RefrescoCoalescido.aplicacionActiva = !oculta;

    if (estado == AppLifecycleState.resumed) {
      _sincronizarTiempoRealConSesion(ref.read(sesionProvider).valueOrNull);
      controladorNotificaciones.actualizar();
      _forzarRefrescoPantallas();
    } else if (oculta) {
      tiempoRealServicio.desconectar();
    }
  }

  void _forzarRefrescoPantallas() {
    if (!mounted) {
      return;
    }

    for (final version in <StateProvider<int>>[
      solicitudesGuardiaVersionProvider,
      incidenciasVersionProvider,
      movimientosVersionProvider,
      usuariosVersionProvider,
      bicicleterosVersionProvider,
    ]) {
      ref.read(version.notifier).state = ref.read(version) + 1;
    }
  }

  void _alTocarPush() {
    final datos = FcmServicio.instancia.notificacionTocada.value;
    if (datos == null || !mounted) {
      return;
    }

    FcmServicio.instancia.notificacionTocada.value = null;
    _abrirAviso(
      id: datos['notificacionId']?.toString(),
      tipo: datos['tipo']?.toString(),
      propia: datos['alcance'] == 'PROPIO',
    );
  }

  void _abrirAviso({String? id, String? tipo, required bool propia}) {
    ScaffoldMessenger.of(context).hideCurrentSnackBar();
    Navigator.of(context).popUntil((ruta) => ruta.isFirst);
    _navegarPorTipo(tipo, rolSesionActual(context), propia: propia);
    unawaited(
      id == null
          ? controladorNotificaciones.actualizar()
          : controladorNotificaciones.marcarLeida(id),
    );
  }

  void _sincronizarTiempoRealConSesion(EstadoSesion? sesion) {
    final repositorio = ref.read(registroDispositivoPushProvider);

    if (sesion is SesionActiva) {
      tiempoRealServicio.conectar(sesion.token);
      FcmServicio.instancia.registrarToken(repositorio);
      return;
    }

    tiempoRealServicio.desconectar();
    FcmServicio.instancia.eliminarToken(repositorio);
  }

  Future<void> _abrirNotificaciones() async {
    final notificacion = await Navigator.of(context).push<NotificacionApp>(
      MaterialPageRoute(
        builder: (_) => const PantallaNotificaciones(),
      ),
    );

    if (mounted) {
      if (notificacion != null) {
        _navegarPorTipo(
          notificacion.tipo,
          rolSesionActual(context),
          propia: notificacion.esPersonal,
        );
      }
      await controladorNotificaciones.actualizar();
    }
  }

  void _navegarPorTipo(String? tipo, RolUsuario rol, {required bool propia}) {
    switch (tipo) {
      case 'SOLICITUD_GUARDIA':
        _abrirDestinoSoporte(rol, pestana: 0, propia: propia);
      case 'INCIDENCIA':
        _abrirDestinoSoporte(rol, pestana: 1, propia: propia);
      case 'MOVIMIENTO':
        _abrirDestinoMovimiento(rol);
    }
  }

  void _abrirDestinoSoporte(
    RolUsuario rol, {
    required int pestana,
    bool propia = false,
  }) {
    if (propia && usaDestinoMiCuenta(rol)) {
      _seleccionarIndice(indicePerfil);
      abrirAtencionPersonal(context, pestana: pestana);
      return;
    }
    if (pestana == 1 && !rol.esUsuarioRegular) {
      ref.read(filtrosIncidenciasProvider.notifier).state =
          const FiltrosIncidencias(estado: 'ABIERTAS');
    }
    setState(() {
      tabSoporte = pestana;
      navegacionesSoporte++;
      indice = indiceSoportePorRol(rol);
      indicesVisitados.add(indice);
    });
  }

  void _abrirDestinoMovimiento(RolUsuario rol) {
    setState(() {
      if (rol == RolUsuario.guardia || rol == RolUsuario.adminCentral) {
        indice = 1;
      } else if (rol == RolUsuario.administrador) {
        indice = indiceGestionAdministrador;
      } else {
        tabBicicletas = 1;
        navegacionesBicicletas++;
        indice = 1;
      }
      indicesVisitados.add(indice);
    });
    if (rol == RolUsuario.administrador) {
      abrirSeccionGestion(
        context,
        titulo: 'Movimientos',
        pantalla: const VistaMovimientosCentral(),
      );
    }
  }

  void _abrirHistorialPropio() {
    setState(() {
      tabBicicletas = 1;
      navegacionesBicicletas++;
      indice = 1;
      indicesVisitados.add(indice);
    });
  }

  void _abrirGestionAdmin(String titulo, Widget pantalla) {
    _seleccionarIndice(indiceGestionAdministrador);
    abrirSeccionGestion(context, titulo: titulo, pantalla: pantalla);
  }

  void _sincronizarNotificaciones() {
    if (!mounted) {
      return;
    }

    setState(() {});
    final nueva = controladorNotificaciones.nuevaNotificacion;
    if (nueva == null) {
      return;
    }

    controladorNotificaciones.marcarNuevaNotificacionMostrada();
    if (FcmServicio.instancia.avisaEnElCelular) {
      return;
    }
    context.mostrarAvisoUnico(
      avisoNotificacion(
        nueva,
        onVer: () => _abrirAviso(
          id: nueva.id,
          tipo: nueva.tipo,
          propia: nueva.esPersonal,
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    ref.listen(sesionProvider, (_, siguiente) {
      _sincronizarTiempoRealConSesion(siguiente.value);
    });
    ref.watch(filtrosIncidenciasProvider.notifier);

    final sesion = ref.watch(sesionProvider).value;
    final rol =
        sesion is SesionActiva ? sesion.usuario.rol : RolUsuario.estudiante;
    final destinos = destinosPorRol(rol);
    final paginas = _paginasPorRol(rol);

    if (rolPaginas != rol) {
      final retomarIncidencia = ref.read(incidenciaPendienteAlIniciarProvider);
      rolPaginas = rol;
      tabBicicletas = 0;
      indice = retomarIncidencia ? indiceSoportePorRol(rol) : 0;
      if (retomarIncidencia) tabSoporte = 1;
      indicesVisitados = {0, indice};
    }
    if (indice >= paginas.length) {
      indice = 0;
      indicesVisitados = {0};
    }
    indicesVisitados.add(indice);

    final datos = titulosPorRol(rol);
    final datoActual = indice < datos.length ? datos[indice] : null;
    final paginasStack = [
      for (var i = 0; i < paginas.length; i++)
        indicesVisitados.contains(i)
            ? KeyedSubtree(
                key: ValueKey('${rol.name}-pagina-$i'),
                child: paginas[i],
              )
            : const SizedBox.shrink(),
    ];

    return Scaffold(
      backgroundColor: ColoresUbb.fondo,
      appBar: AppBar(
        automaticallyImplyLeading: false,
        title: Text(datoActual?.$2 ?? 'UBBike'),
        actions: [
          IconButton(
            tooltip: 'Notificaciones',
            onPressed: _abrirNotificaciones,
            icon: IconoNotificaciones(
              cantidad: controladorNotificaciones.noLeidas,
            ),
          ),
        ],
      ),
      body: ColoredBox(
        color: ColoresUbb.fondo,
        child: ContenedorResponsivo(
          anchoMaximo: indice == 0 ? double.infinity : 940,
          padding: indice == 0
              ? EdgeInsets.zero
              : const EdgeInsets.fromLTRB(16, 8, 16, 16),
          child: IndexedStack(
            index: indice,
            sizing: StackFit.expand,
            children: paginasStack,
          ),
        ),
      ),
      bottomNavigationBar: NavigationBar(
        selectedIndex: indice,
        onDestinationSelected: _seleccionarIndice,
        destinations: destinos,
      ),
    );
  }

  List<Widget> _paginasPorRol(RolUsuario rol) {
    if (rol == RolUsuario.guardia) {
      return [
        VistaInicioGuardia(
          onAbrirIngreso: _abrirIngresoGuardia,
          onAbrirMisBicicletas: () => abrirBicicletasPersonales(context),
        ),
        const VistaMovimientosCentral(),
        VistaIngresoGuardia(
          key: ValueKey('ingreso-guardia-$navegacionesIngreso'),
          modoInicial: modoIngresoGuardia,
          onIrAHistorial: () => _seleccionarIndice(1),
        ),
        VistaSoporteGuardia(
          key: ValueKey('soporte-guardia-$tabSoporte-$navegacionesSoporte'),
          initialIndex: tabSoporte,
        ),
        _perfilConSeccionPersonal(rol),
      ];
    }

    if (rol == RolUsuario.adminCentral) {
      return [
        VistaTableroCentral(
          onAbrirMovimientos: () => _seleccionarIndice(1),
          onAbrirGuardias: () => _seleccionarIndice(2),
          onAbrirSolicitudes: () => _abrirDestinoSoporte(rol, pestana: 0),
          onAbrirIncidencias: () => _abrirDestinoSoporte(rol, pestana: 1),
          onAbrirMiQr: () =>
              abrirBicicletasPersonales(context, pestana: pestanaQrPersonal),
          onAbrirMisBicicletas: () => abrirBicicletasPersonales(context),
        ),
        const VistaMovimientosCentral(),
        const VistaGuardias(),
        VistaSoporteCentral(
          key: ValueKey('soporte-central-$tabSoporte-$navegacionesSoporte'),
          initialIndex: tabSoporte,
        ),
        _perfilConSeccionPersonal(rol),
      ];
    }

    if (rol == RolUsuario.administrador) {
      return [
        VistaTableroAdministrador(
          onAbrirMovimientos: () => _abrirDestinoMovimiento(rol),
          onAbrirGuardias: () => _abrirGestionAdmin(
            'Guardias',
            const VistaGuardias(),
          ),
          onAbrirSolicitudes: () => _abrirDestinoSoporte(rol, pestana: 0),
          onAbrirIncidencias: () => _abrirDestinoSoporte(rol, pestana: 1),
          onAbrirUsuarios: () => _abrirGestionAdmin(
            'Usuarios y permisos',
            const VistaGestionUsuarios(),
          ),
          onAbrirBicicleteros: () => _abrirGestionAdmin(
            'Bicicleteros',
            const VistaGestionBicicleteros(),
          ),
          onAbrirMiQr: () =>
              abrirBicicletasPersonales(context, pestana: pestanaQrPersonal),
          onAbrirMisBicicletas: () => abrirBicicletasPersonales(context),
        ),
        VistaSoporteAdministrador(
          key: ValueKey('soporte-admin-$tabSoporte-$navegacionesSoporte'),
          initialIndex: tabSoporte,
        ),
        VistaIngresoGuardia(
          key: ValueKey('ingreso-admin-$navegacionesIngreso'),
          modoInicial: modoIngresoGuardia,
        ),
        const VistaMenuGestionAdmin(),
        _perfilConSeccionPersonal(rol),
      ];
    }

    return [
      const VistaInicioUsuario(),
      VistaBicicletas(
        key: ValueKey(
          'bicicletas-usuario-$tabBicicletas-$navegacionesBicicletas',
        ),
        initialIndex: tabBicicletas,
        vistaMovimientos: const VistaMovimientosUsuario(),
      ),
      VistaQrUsuario(onVerHistorial: _abrirHistorialPropio),
      VistaSoporteUsuario(
        key: ValueKey('soporte-usuario-$tabSoporte-$navegacionesSoporte'),
        initialIndex: tabSoporte,
      ),
      VistaPerfil(rol: rol),
    ];
  }

  Widget _perfilConSeccionPersonal(RolUsuario rol) {
    return VistaSeccionPersonal(rol: rol);
  }
}
