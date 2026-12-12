import type { Response } from 'express';
import { SolicitudAutenticada } from '../../comun/middlewares/autenticacion.middleware';
import { controladorAsync } from '../../comun/utilidades/controlador-async';
import type { AlcanceConsulta } from '../../comun/utilidades/esquemas-comunes';
import {
  exportarMovimientos,
  type ArchivoExportado,
  type FormatoExportacion
} from './exportacion.servicio';
import {
  listarMovimientos,
  opcionesHistorial,
  resumenHistorial,
  type OrigenFiltroHistorial
} from './historial.servicio';

const crearFiltrosHistorial = (req: SolicitudAutenticada) => ({
  usuarioId: req.usuario!.usuarioId,
  rol: req.usuario!.rol,
  q: req.query.q?.toString(),
  periodo: req.query.periodo as 'DIA' | 'SEMANA' | 'MES' | 'ANIO' | undefined,
  desde: req.query.desde?.toString(),
  hasta: req.query.hasta?.toString(),
  tipo: req.query.tipo as 'INGRESO' | 'RETIRO' | 'TODOS' | undefined,
  estado: req.query.estado as 'CONFIRMADO' | 'DENEGADO' | 'TODOS' | undefined,
  bicicleteroId: req.query.bicicleteroId?.toString(),
  guardiaId: req.query.guardiaId?.toString(),
  origen: req.query.origen as OrigenFiltroHistorial | undefined,
  alcance: req.query.alcance as AlcanceConsulta | undefined
});

export const listar = controladorAsync<SolicitudAutenticada>(async (req, res) => {
  const limite = req.query.limit ? parseInt(req.query.limit as string) : 100;
  const pagina = req.query.page ? parseInt(req.query.page as string) : 1;
  const resultado = await listarMovimientos({ ...crearFiltrosHistorial(req), limite, pagina });

  return res.status(200).json(resultado);
});

export const resumen = controladorAsync<SolicitudAutenticada>(async (req, res) => {
  const datos = await resumenHistorial(crearFiltrosHistorial(req));
  return res.status(200).json({ resumen: datos });
});

export const opciones = controladorAsync<SolicitudAutenticada>(async (req, res) => {
  const datos = await opcionesHistorial(req.usuario!.rol);
  return res.status(200).json(datos);
});

const enviarArchivo = (res: Response, archivo: ArchivoExportado) => {
  res.attachment(archivo.nombreArchivo);
  res.header('Content-Type', archivo.tipoMime);
  res.header('Cache-Control', 'no-store');
  return res.send(archivo.contenido);
};

const exportarComo = (formato: FormatoExportacion) =>
  controladorAsync<SolicitudAutenticada>(async (req, res) => {
    const archivo = await exportarMovimientos({
      ...crearFiltrosHistorial(req),
      formato,
      ip: req.ip,
      userAgent: req.get('user-agent')
    });
    return enviarArchivo(res, archivo);
  });

export const exportarExcel = exportarComo('EXCEL');

export const exportarPdf = exportarComo('PDF');
