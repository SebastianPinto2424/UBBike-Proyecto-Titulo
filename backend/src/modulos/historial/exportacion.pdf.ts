import PdfPrinter from 'pdfmake';
import type { Content, TDocumentDefinitions } from 'pdfmake/interfaces';
import {
  ENCABEZADOS_REPORTE,
  fechaReporte,
  filaReporte,
  horaReporte,
  totalMovimientos
} from './exportacion.formato';
import type { MovimientoExportacion } from './historial.repositorio';

type DatosReportePdf = {
  movimientos: MovimientoExportacion[];
  resumenFiltros: string;
  generadoPor: string;
  generadoEn: Date;
};

export const mimePdf = 'application/pdf';

const TITULO_REPORTE = 'Reporte de movimientos UBBike';
const COLOR_INSTITUCIONAL = '#014898';
const COLOR_SECUNDARIO = '#5f6b7a';
const COLOR_FRANJA = '#f3f6fa';
const COLOR_LINEA = '#c9d3df';
const RELLENO_CELDA = 2.5;
const PROPORCIONES_COLUMNAS = [28, 40, 39, 23, 67, 104, 45, 67, 67, 55, 66, 67, 82, 43];
const CARACTERES_WIN_ANSI = '€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ';

const impresora = new PdfPrinter({
  Helvetica: {
    normal: 'Helvetica',
    bold: 'Helvetica-Bold',
    italics: 'Helvetica-Oblique',
    bolditalics: 'Helvetica-BoldOblique'
  }
});

const esDibujable = (caracter: string) => {
  const codigo = caracter.codePointAt(0) ?? 0;
  return (
    (codigo >= 0x20 && codigo <= 0x7e) ||
    (codigo >= 0xa0 && codigo <= 0xff) ||
    CARACTERES_WIN_ANSI.includes(caracter)
  );
};

export const textoDibujable = (texto: string) =>
  Array.from(texto.normalize('NFC'), (caracter) => {
    if (esDibujable(caracter)) return caracter;
    if (/\s/u.test(caracter)) return ' ';
    if (/[\p{M}\p{Cf}]/u.test(caracter)) return '';
    const base = caracter.normalize('NFD').replace(/\p{M}/gu, '');
    return Array.from(base).every(esDibujable) ? base : '?';
  }).join('');

const anchosColumnas = () => {
  const total = PROPORCIONES_COLUMNAS.reduce((suma, valor) => suma + valor, 0);
  return PROPORCIONES_COLUMNAS.map((valor) => `${Math.floor((valor / total) * 100000) / 1000}%`);
};

const colorFila = (fila: number) => {
  if (fila === 0) return COLOR_INSTITUCIONAL;
  return fila % 2 === 0 ? COLOR_FRANJA : null;
};

const tablaMovimientos = (movimientos: MovimientoExportacion[]): Content => {
  if (!movimientos.length) {
    return {
      text: 'No hay movimientos para los filtros seleccionados.',
      italics: true,
      fontSize: 8
    };
  }

  return {
    table: {
      headerRows: 1,
      dontBreakRows: true,
      widths: anchosColumnas(),
      body: [
        ENCABEZADOS_REPORTE.map((titulo) => ({
          text: titulo,
          bold: true,
          color: '#ffffff',
          fontSize: 7
        })),
        ...movimientos.map((movimiento) => filaReporte(movimiento).map(textoDibujable))
      ]
    },
    layout: {
      fillColor: colorFila,
      hLineWidth: () => 0.5,
      vLineWidth: () => 0.5,
      hLineColor: () => COLOR_LINEA,
      vLineColor: () => COLOR_LINEA,
      paddingLeft: () => RELLENO_CELDA,
      paddingRight: () => RELLENO_CELDA,
      paddingTop: () => RELLENO_CELDA,
      paddingBottom: () => RELLENO_CELDA
    }
  };
};

export const crearDefinicionPdf = (datos: DatosReportePdf): TDocumentDefinitions => {
  const generado = `Generado el ${fechaReporte(datos.generadoEn)} a las ${horaReporte(datos.generadoEn)} por ${datos.generadoPor}`;

  return {
    pageSize: 'A4',
    pageOrientation: 'landscape',
    pageMargins: [24, 28, 24, 32],
    info: { title: TITULO_REPORTE, author: 'UBBike', creator: 'UBBike' },
    defaultStyle: { font: 'Helvetica', fontSize: 6.5 },
    footer: (paginaActual, totalPaginas) => ({
      margin: [24, 10, 24, 0],
      fontSize: 7,
      color: COLOR_SECUNDARIO,
      columns: [
        { text: 'UBBike · Universidad del Bío-Bío' },
        { text: `Página ${paginaActual} de ${totalPaginas}`, alignment: 'right' }
      ]
    }),
    content: [
      { text: TITULO_REPORTE, fontSize: 14, bold: true, color: COLOR_INSTITUCIONAL },
      { text: textoDibujable(generado), fontSize: 8, margin: [0, 4, 0, 0] },
      {
        text: [{ text: 'Filtros: ', bold: true }, textoDibujable(datos.resumenFiltros)],
        fontSize: 8,
        margin: [0, 2, 0, 0]
      },
      {
        text: [{ text: 'Total: ', bold: true }, totalMovimientos(datos.movimientos.length)],
        fontSize: 8,
        margin: [0, 2, 0, 8]
      },
      tablaMovimientos(datos.movimientos)
    ]
  };
};

export const crearPdfMovimientos = (datos: DatosReportePdf) =>
  new Promise<Buffer>((resolver, rechazar) => {
    const documento = impresora.createPdfKitDocument(crearDefinicionPdf(datos));
    const partes: Buffer[] = [];

    documento.on('data', (parte: Buffer) => partes.push(parte));
    documento.on('end', () => resolver(Buffer.concat(partes)));
    documento.on('error', rechazar);
    documento.end();
  });
