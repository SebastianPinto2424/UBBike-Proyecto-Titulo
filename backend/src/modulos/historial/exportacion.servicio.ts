import { ErrorHttp } from '../../comun/errores/error-http';
import { registrarAuditoria } from '../auditoria/auditoria.servicio';
import { RolUsuario } from '../usuarios/rol-usuario';
import { crearExcelMovimientos, mimeExcel } from './exportacion.excel';
import { resumirFiltrosReporte } from './exportacion.formato';
import { crearPdfMovimientos, mimePdf } from './exportacion.pdf';
import * as historialRepositorio from './historial.repositorio';
import { listarMovimientosParaExportar, type FiltrosHistorial } from './historial.servicio';

export type FormatoExportacion = 'EXCEL' | 'PDF';

type FiltrosExportacion = Omit<FiltrosHistorial, 'limite' | 'pagina'>;

type SolicitudExportacion = FiltrosExportacion & {
  formato: FormatoExportacion;
  ip?: string | null;
  userAgent?: string | null;
};

export type ArchivoExportado = {
  contenido: Buffer;
  tipoMime: string;
  nombreArchivo: string;
};

export const LIMITE_EXPORTACION_PDF = 1000;

const rolesExportacion: string[] = [RolUsuario.ADMIN_CENTRAL, RolUsuario.ADMINISTRADOR];

const buscarNombres = async (filtros: FiltrosExportacion) => {
  const idsUsuarios = [filtros.usuarioId, filtros.guardiaId].filter((id): id is string =>
    Boolean(id)
  );
  const [usuarios, bicicleteros] = await Promise.all([
    historialRepositorio.buscarNombresUsuarios(idsUsuarios),
    filtros.bicicleteroId
      ? historialRepositorio.buscarNombresBicicleteros([filtros.bicicleteroId])
      : Promise.resolve([])
  ]);
  const nombreDe = (lista: Array<{ id: string; nombre: string }>, id?: string) =>
    lista.find((elemento) => elemento.id === id)?.nombre;

  return {
    generadoPor: nombreDe(usuarios, filtros.usuarioId) ?? 'Administración UBBike',
    guardia: nombreDe(usuarios, filtros.guardiaId),
    bicicletero: nombreDe(bicicleteros, filtros.bicicleteroId)
  };
};

const generarExcel = async (filtros: FiltrosExportacion) => {
  const movimientos = await listarMovimientosParaExportar(filtros);
  return { total: movimientos.length, contenido: await crearExcelMovimientos(movimientos) };
};

const generarPdf = async (filtros: FiltrosExportacion) => {
  const movimientos = await listarMovimientosParaExportar({
    ...filtros,
    limite: LIMITE_EXPORTACION_PDF + 1
  });

  if (movimientos.length > LIMITE_EXPORTACION_PDF) {
    throw new ErrorHttp(
      400,
      `El PDF admite hasta ${LIMITE_EXPORTACION_PDF.toLocaleString('es-CL')} movimientos. Acota los filtros o exporta a Excel.`
    );
  }

  const { generadoPor, guardia, bicicletero } = await buscarNombres(filtros);
  const contenido = await crearPdfMovimientos({
    movimientos,
    generadoPor,
    generadoEn: new Date(),
    resumenFiltros: resumirFiltrosReporte(filtros, { guardia, bicicletero })
  });

  return { total: movimientos.length, contenido };
};

const formatos = {
  EXCEL: { tipoMime: mimeExcel, extension: 'xlsx', generar: generarExcel },
  PDF: { tipoMime: mimePdf, extension: 'pdf', generar: generarPdf }
};

const filtrosAuditables = (filtros: FiltrosExportacion) =>
  Object.fromEntries(
    Object.entries({
      q: filtros.q,
      periodo: filtros.periodo,
      desde: filtros.desde,
      hasta: filtros.hasta,
      tipo: filtros.tipo,
      estado: filtros.estado,
      origen: filtros.origen,
      bicicleteroId: filtros.bicicleteroId,
      guardiaId: filtros.guardiaId,
      alcance: filtros.alcance
    }).filter(([, valor]) => valor !== undefined && valor !== '')
  );

export const exportarMovimientos = async ({
  formato,
  ip,
  userAgent,
  ...filtros
}: SolicitudExportacion): Promise<ArchivoExportado> => {
  if (!rolesExportacion.includes(filtros.rol)) {
    throw new ErrorHttp(403, 'Solo la administración puede exportar el historial');
  }

  const configuracion = formatos[formato];
  const { total, contenido } = await configuracion.generar(filtros);

  await registrarAuditoria({
    actorUsuarioId: filtros.usuarioId,
    accion: 'HISTORIAL_EXPORTADO',
    entidad: 'movimientos',
    ip,
    userAgent,
    datos: { formato, total, filtros: filtrosAuditables(filtros) }
  });

  return {
    contenido,
    tipoMime: configuracion.tipoMime,
    nombreArchivo: `historial-movimientos-ubbike.${configuracion.extension}`
  };
};
