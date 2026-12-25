import { alcancePropio, type AlcanceConsulta } from '../../comun/utilidades/esquemas-comunes';
import { correoVisible } from '../privacidad/eliminacion-cuenta.textos';
import { esAutorregistro } from './autorregistro';
import { EstadoMovimiento } from './estado-movimiento';
import type { MovimientoExportacion } from './historial.repositorio';
import { TipoMovimiento } from './tipo-movimiento';

type FiltrosResumen = {
  q?: string;
  periodo?: string;
  desde?: string;
  hasta?: string;
  tipo?: string;
  estado?: string;
  origen?: string;
  bicicleteroId?: string;
  guardiaId?: string;
  alcance?: AlcanceConsulta;
};

type NombresResumen = {
  bicicletero?: string;
  guardia?: string;
};

export const ENCABEZADOS_REPORTE = [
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
  'Método'
];

const etiquetasPeriodo: Record<string, string> = {
  DIA: 'Día',
  SEMANA: 'Semana',
  MES: 'Mes',
  ANIO: 'Año'
};

const etiquetasTipo: Record<string, string> = {
  [TipoMovimiento.INGRESO]: 'Ingresos',
  [TipoMovimiento.RETIRO]: 'Retiros'
};

const etiquetasEstado: Record<string, string> = {
  [EstadoMovimiento.CONFIRMADO]: 'Confirmados',
  [EstadoMovimiento.DENEGADO]: 'Denegados'
};

const etiquetasOrigen: Record<string, string> = {
  QR: 'QR',
  MANUAL: 'Manual',
  AUTORREGISTRO: 'Autorregistro'
};

const formatoFechaHora = new Intl.DateTimeFormat('es-CL', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
  timeZone: 'America/Santiago'
});

const partesFechaHora = (fecha: Date) => {
  const partes = Object.fromEntries(
    formatoFechaHora.formatToParts(fecha).map((parte) => [parte.type, parte.value])
  );
  return {
    fecha: `${partes.day}/${partes.month}/${partes.year}`,
    hora: `${partes.hour}:${partes.minute}`
  };
};

export const fechaReporte = (fecha: Date) => partesFechaHora(fecha).fecha;

export const horaReporte = (fecha: Date) => partesFechaHora(fecha).hora;

const fechaFiltro = (valor: string) => {
  const [anio, mes, dia] = valor.slice(0, 10).split('-');
  return `${dia}/${mes}/${anio}`;
};

const etiquetaFiltro = (etiquetas: Record<string, string>, valor?: string) =>
  !valor || valor === 'TODOS' ? 'Todos' : (etiquetas[valor] ?? valor);

export const metodoMovimiento = (movimiento: MovimientoExportacion) =>
  esAutorregistro(movimiento)
    ? etiquetasOrigen.AUTORREGISTRO
    : (etiquetasOrigen[movimiento.origen] ?? movimiento.origen);

export const detalleBicicleta = (bicicleta: MovimientoExportacion['bicicleta']) => {
  const aro = bicicleta.aro?.trim();
  const partes = [bicicleta.marca, bicicleta.modelo, bicicleta.color, aro ? `aro ${aro}` : null]
    .map((parte) => parte?.trim())
    .filter((parte): parte is string => Boolean(parte));

  return partes.length ? partes.join(' · ') : '-';
};

export const filaReporte = (movimiento: MovimientoExportacion) => {
  const { fecha, hora } = partesFechaHora(movimiento.creadoEn);

  return [
    movimiento.tipo === TipoMovimiento.INGRESO ? 'Ingreso' : 'Retiro',
    movimiento.estado === EstadoMovimiento.CONFIRMADO ? 'Confirmado' : 'Denegado',
    fecha,
    hora,
    movimiento.usuario.nombre,
    correoVisible(movimiento.usuario.correo),
    movimiento.usuario.rut || 'Sin RUT',
    movimiento.bicicleta.descripcion,
    detalleBicicleta(movimiento.bicicleta),
    movimiento.bicicleta.numeroSerie || '-',
    movimiento.bicicletero.nombre,
    movimiento.validadoPorGuardia.nombre,
    correoVisible(movimiento.validadoPorGuardia.correo),
    metodoMovimiento(movimiento)
  ];
};

export const totalMovimientos = (cantidad: number) =>
  `${cantidad.toLocaleString('es-CL')} ${cantidad === 1 ? 'movimiento' : 'movimientos'}`;

export const resumirFiltrosReporte = (filtros: FiltrosResumen, nombres: NombresResumen) => {
  const fechas = [
    filtros.periodo && !filtros.desde ? `Período: ${etiquetasPeriodo[filtros.periodo]}` : null,
    filtros.desde ? `Desde: ${fechaFiltro(filtros.desde)}` : null,
    filtros.hasta ? `Hasta: ${fechaFiltro(filtros.hasta)}` : null
  ].filter((parte): parte is string => Boolean(parte));

  const bicicletero = filtros.bicicleteroId
    ? (nombres.bicicletero ?? 'Bicicletero seleccionado')
    : 'Todos';
  const guardia = filtros.guardiaId ? (nombres.guardia ?? 'Guardia seleccionado') : 'Todos';
  const busqueda = filtros.q?.trim();

  return [
    ...(fechas.length ? fechas : ['Período: Todo el historial']),
    `Tipo: ${etiquetaFiltro(etiquetasTipo, filtros.tipo)}`,
    `Resultado: ${etiquetaFiltro(etiquetasEstado, filtros.estado)}`,
    `Método: ${etiquetaFiltro(etiquetasOrigen, filtros.origen)}`,
    `Bicicletero: ${bicicletero}`,
    filtros.alcance === alcancePropio ? 'Alcance: Solo mis movimientos' : `Guardia: ${guardia}`,
    busqueda ? `Búsqueda: "${busqueda}"` : null
  ]
    .filter((parte): parte is string => Boolean(parte))
    .join(' | ');
};
