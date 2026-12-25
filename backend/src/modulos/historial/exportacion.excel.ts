import ExcelJS from 'exceljs';
import { correoVisible } from '../privacidad/eliminacion-cuenta.textos';
import { esAutorregistro } from './autorregistro';
import type { MovimientoExportacion } from './historial.repositorio';

export const mimeExcel = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

const columnasHistorial: Array<{ header: string; key: string; width: number }> = [
  { header: 'ID Movimiento', key: 'id', width: 38 },
  { header: 'Tipo', key: 'tipo', width: 12 },
  { header: 'Estado', key: 'estado', width: 14 },
  { header: 'Origen', key: 'origen', width: 12 },
  { header: 'Autorregistro', key: 'autorregistro', width: 14 },
  { header: 'Fecha Movimiento', key: 'creadoEn', width: 20 },

  { header: 'Usuario Nombre', key: 'usuarioNombre', width: 28 },
  { header: 'Usuario Correo', key: 'usuarioCorreo', width: 34 },
  { header: 'Usuario RUT', key: 'usuarioRut', width: 16 },
  { header: 'Usuario Rol', key: 'usuarioRol', width: 16 },
  { header: 'Correo Verificado', key: 'usuarioCorreoVerificado', width: 18 },
  { header: 'Cuenta Activa', key: 'usuarioCuentaActiva', width: 15 },
  { header: 'Usuario Registrado El', key: 'usuarioCreadoEn', width: 20 },

  { header: 'Bicicleta Descripcion', key: 'bicicletaDescripcion', width: 30 },
  { header: 'Bicicleta Marca', key: 'bicicletaMarca', width: 18 },
  { header: 'Bicicleta Modelo', key: 'bicicletaModelo', width: 18 },
  { header: 'Bicicleta Color', key: 'bicicletaColor', width: 16 },
  { header: 'Bicicleta Aro', key: 'bicicletaAro', width: 12 },
  { header: 'Bicicleta N Serie', key: 'bicicletaNumeroSerie', width: 24 },
  { header: 'Bicicleta Activa', key: 'bicicletaActiva', width: 15 },
  { header: 'Bicicleta Dentro', key: 'bicicletaDentro', width: 15 },
  { header: 'Bicicleta Registrada El', key: 'bicicletaCreadoEn', width: 20 },

  { header: 'Bicicletero', key: 'bicicleteroNombre', width: 30 },
  { header: 'Bicicletero Ubicacion', key: 'bicicleteroUbicacion', width: 34 },

  { header: 'Guardia Validador', key: 'guardiaNombre', width: 28 },
  { header: 'Guardia Correo', key: 'guardiaCorreo', width: 34 },
  { header: 'Guardia RUT', key: 'guardiaRut', width: 16 },

  { header: 'Motivo Denegacion', key: 'motivoDenegacion', width: 30 },
  { header: 'Comentario Guardia', key: 'comentarioGuardia', width: 34 }
];

const siNo = (valor: boolean) => (valor ? 'Si' : 'No');

const filaExcel = (movimiento: MovimientoExportacion) => ({
  id: movimiento.id,
  tipo: movimiento.tipo,
  estado: movimiento.estado,
  origen: movimiento.origen,
  autorregistro: siNo(esAutorregistro(movimiento)),
  creadoEn: movimiento.creadoEn,

  usuarioNombre: movimiento.usuario.nombre,
  usuarioCorreo: correoVisible(movimiento.usuario.correo),
  usuarioRut: movimiento.usuario.rut || '-',
  usuarioRol: movimiento.usuario.rol,
  usuarioCorreoVerificado: siNo(movimiento.usuario.correoVerificado),
  usuarioCuentaActiva: siNo(movimiento.usuario.cuentaActiva),
  usuarioCreadoEn: movimiento.usuario.creadoEn,

  bicicletaDescripcion: movimiento.bicicleta.descripcion,
  bicicletaMarca: movimiento.bicicleta.marca || '-',
  bicicletaModelo: movimiento.bicicleta.modelo || '-',
  bicicletaColor: movimiento.bicicleta.color || '-',
  bicicletaAro: movimiento.bicicleta.aro || '-',
  bicicletaNumeroSerie: movimiento.bicicleta.numeroSerie || '-',
  bicicletaActiva: siNo(movimiento.bicicleta.activa),
  bicicletaDentro: siNo(movimiento.bicicleta.dentroBicicletero),
  bicicletaCreadoEn: movimiento.bicicleta.creadoEn,

  bicicleteroNombre: movimiento.bicicletero.nombre,
  bicicleteroUbicacion: movimiento.bicicletero.ubicacion,

  guardiaNombre: movimiento.validadoPorGuardia.nombre,
  guardiaCorreo: correoVisible(movimiento.validadoPorGuardia.correo),
  guardiaRut: movimiento.validadoPorGuardia.rut || '-',

  motivoDenegacion: movimiento.motivoDenegacion || '-',
  comentarioGuardia: movimiento.comentarioGuardia || '-'
});

export const crearExcelMovimientos = async (movimientos: MovimientoExportacion[]) => {
  const libro = new ExcelJS.Workbook();
  libro.creator = 'UBBike';
  libro.created = new Date();

  const hoja = libro.addWorksheet('Movimientos', {
    views: [{ state: 'frozen', ySplit: 1 }]
  });
  hoja.columns = columnasHistorial;

  const encabezado = hoja.getRow(1);
  encabezado.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  encabezado.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF014898' } };

  for (const movimiento of movimientos) {
    hoja.addRow(filaExcel(movimiento));
  }

  for (const columna of ['creadoEn', 'usuarioCreadoEn', 'bicicletaCreadoEn']) {
    hoja.getColumn(columna).numFmt = 'dd-mm-yyyy hh:mm';
  }
  hoja.autoFilter = {
    from: { row: 1, column: 1 },
    to: { row: 1, column: columnasHistorial.length }
  };

  return Buffer.from(await libro.xlsx.writeBuffer());
};
