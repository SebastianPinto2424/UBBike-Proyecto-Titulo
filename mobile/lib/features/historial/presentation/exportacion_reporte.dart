import 'dart:typed_data';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'package:ubbike/features/historial/application/nombre_reporte.dart';
import 'package:ubbike/core/servicios/excepcion_api.dart';
import 'package:ubbike/features/historial/application/movimientos_vm.dart';
import 'package:ubbike/features/historial/data/formato_reporte.dart';
import 'package:ubbike/shared/modelos/historial_modelos.dart';
import 'package:ubbike/shared/modelos/movimiento_app.dart';
import 'package:ubbike/shared/servicios/compartir_reporte.dart';
import 'package:ubbike/shared/servicios/descarga_reporte.dart';
import 'package:ubbike/shared/utilidades/etiquetas_movimiento.dart';
import 'package:ubbike/shared/utilidades/utiles_comun.dart';
import 'package:ubbike/shared/widgets/snackbar_semantico.dart';
import 'package:ubbike/shared/widgets/vista_previa_reporte.dart';

typedef FiltrosReporte = ({
  String? filtro,
  String? periodo,
  DateTime? desde,
  DateTime? hasta,
  String? tipo,
  String? estado,
  String? bicicleteroId,
  String? guardiaId,
  String? origen,
});

const encabezadosReporte = <String>[
  'Tipo',
  'Estado',
  'Fecha',
  'Hora',
  'Usuario',
  'Correo',
  'RUT',
  'Bicicleta',
  'Detalle bicicleta',
  'N° de serie',
  'Bicicletero',
  'Guardia',
  'Correo guardia',
  'Método',
];

const columnasSoloExcel = <String>[
  'Rol',
  'Correo verificado',
  'Cuenta activa',
  'Fecha de registro del usuario',
  'Ubicación del bicicletero',
];

String _detalleBicicleta(MovimientoApp m) {
  final partes = [
    m.bicicletaMarca,
    m.bicicletaModelo,
    m.bicicletaColor,
    if (m.bicicletaAro != null && m.bicicletaAro!.trim().isNotEmpty)
      'aro ${m.bicicletaAro}',
  ].whereType<String>().where((parte) => parte.trim().isNotEmpty);

  return partes.isEmpty ? '-' : partes.join(' · ');
}

List<String> filaReporte(MovimientoApp m) => [
      m.tipo == 'INGRESO' ? 'Ingreso' : 'Retiro',
      m.estado == 'CONFIRMADO' ? 'Confirmado' : 'Denegado',
      formatearFecha(m.creadoEn),
      formatearHora(m.creadoEn),
      m.usuarioNombre,
      m.usuarioCorreo,
      m.usuarioRut ?? 'Sin RUT',
      m.bicicletaDescripcion,
      _detalleBicicleta(m),
      m.bicicletaNumeroSerie ?? '-',
      m.bicicleteroNombre,
      m.guardiaNombre,
      m.guardiaCorreo ?? '-',
      etiquetaMetodoMovimiento(
        origen: m.origen,
        autorregistro: m.autorregistro,
      ),
    ];

enum AccionReporte { descargar, compartir }

class ExportadorReporte {
  const ExportadorReporte(this.ref);

  final WidgetRef ref;

  Future<PaginaMovimientosApp?> _obtenerMuestra(
      BuildContext context, FiltrosReporte filtros) async {
    try {
      return await ref.read(movimientosCentralVmProvider).listarPagina(
            filtro: filtros.filtro,
            periodo: filtros.periodo,
            desde: filtros.desde,
            hasta: filtros.hasta,
            tipo: filtros.tipo,
            estado: filtros.estado,
            bicicleteroId: filtros.bicicleteroId,
            guardiaId: filtros.guardiaId,
            origen: filtros.origen,
            limite: VistaPreviaReporte.maximoFilas,
          );
    } on ExcepcionApi catch (error) {
      if (context.mounted) context.mostrarError(error.mensaje);
      return null;
    } catch (_) {
      if (context.mounted) {
        context.mostrarError(
            'No se pudo preparar el reporte. Revisa tu conexión.');
      }
      return null;
    }
  }

  Future<bool> exportar({
    required BuildContext context,
    required FormatoReporte formato,
    required FiltrosReporte filtros,
    required String resumenFiltros,
    AccionReporte accion = AccionReporte.descargar,
  }) async {
    final muestra = await _obtenerMuestra(context, filtros);
    if (muestra == null || !context.mounted) return false;

    final confirmado = await showModalBottomSheet<bool>(
      context: context,
      showDragHandle: true,
      isScrollControlled: true,
      useRootNavigator: true,
      useSafeArea: true,
      builder: (_) => VistaPreviaReporte(
        formato: formato.etiqueta,
        encabezados: encabezadosReporte,
        filas: muestra.movimientos.map(filaReporte).toList(),
        totalRegistros: muestra.total,
        resumenFiltros: resumenFiltros,
        columnasAdicionales:
            formato == FormatoReporte.excel ? columnasSoloExcel : const [],
        textoConfirmar:
            accion == AccionReporte.compartir ? 'Compartir' : 'Descargar',
        iconoConfirmar: accion == AccionReporte.compartir
            ? Icons.ios_share
            : Icons.download_outlined,
      ),
    );

    if (confirmado != true || !context.mounted) return false;

    return _descargarArchivo(context, formato, filtros, accion);
  }

  Future<bool> _entregar(
    BuildContext context, {
    required String nombreArchivo,
    required Uint8List contenido,
    required String tipoMime,
    required AccionReporte accion,
  }) async {
    if (accion == AccionReporte.compartir) {
      final compartido = await ref.read(compartirReporteProvider).compartir(
            nombreArchivo: nombreArchivo,
            contenido: contenido,
            tipoMime: tipoMime,
            asunto: 'Reporte de movimientos UBBike',
            texto: 'Adjunto el reporte generado desde UBBike.',
          );

      if (context.mounted) {
        if (compartido) {
          context.mostrarExito('Reporte compartido');
        } else {
          context.mostrarError('No se pudo compartir el reporte');
        }
      }
      return compartido;
    }

    final descargado = await ref.read(descargaReporteProvider).descargar(
          nombreArchivo: nombreArchivo,
          contenido: contenido,
          tipoMime: tipoMime,
        );

    if (context.mounted) {
      context.mostrarExito(
          descargado ? 'Reporte descargado' : 'Descarga cancelada');
    }
    return descargado;
  }

  Future<bool> _descargarArchivo(BuildContext context, FormatoReporte formato,
      FiltrosReporte filtros, AccionReporte accion) async {
    try {
      final contenido = await ref.read(movimientosCentralVmProvider).exportar(
            formato: formato,
            filtro: filtros.filtro,
            periodo: filtros.periodo,
            desde: filtros.desde,
            hasta: filtros.hasta,
            tipo: filtros.tipo,
            estado: filtros.estado,
            bicicleteroId: filtros.bicicleteroId,
            guardiaId: filtros.guardiaId,
            origen: filtros.origen,
          );

      if (!context.mounted) return false;

      return _entregar(
        context,
        nombreArchivo: nombreArchivoReporte(DateTime.now(), formato.extension),
        contenido: contenido,
        tipoMime: formato.tipoMime,
        accion: accion,
      );
    } on ExcepcionApi catch (error) {
      if (context.mounted) context.mostrarError(error.mensaje);
      return false;
    } catch (_) {
      if (context.mounted) {
        context.mostrarError('No se pudo exportar. Revisa tu conexión.');
      }
      return false;
    }
  }
}
