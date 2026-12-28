import {
  accesos,
  listaDe,
  objeto,
  opcionesDe,
  referencia,
  tipos,
  type DocumentacionModulo
} from '../../comun/documentacion/documentacion-modulo';
import { EstadoMovimiento } from './estado-movimiento';
import { esquemaConsultaHistorial } from './historial.validacion';
import { TipoMovimiento } from './tipo-movimiento';

const archivo = { type: 'string', format: 'binary' };
const conteoPorNombre = { type: 'object', additionalProperties: tipos.entero };

const personaMovimiento = objeto({
  id: tipos.id,
  nombre: tipos.texto,
  correo: tipos.textoOpcional,
  rut: tipos.textoOpcional,
  registroParcial: {
    ...tipos.logico,
    description: 'Solo en la respuesta de las operaciones de ingreso y retiro'
  }
});

export const documentacionHistorial: DocumentacionModulo = {
  etiqueta: 'Historial',
  descripcion: 'Consulta, resumen y exportación de los movimientos',
  base: '/historial',
  esquemas: {
    Movimiento: objeto({
      id: tipos.id,
      tipo: opcionesDe(TipoMovimiento),
      estado: opcionesDe(EstadoMovimiento),
      motivoDenegacion: tipos.textoOpcional,
      comentarioGuardia: tipos.textoOpcional,
      origen: { type: 'string', enum: ['QR', 'MANUAL'] },
      autorregistro: tipos.logico,
      creadoEn: tipos.fecha,
      usuario: personaMovimiento,
      bicicleta: referencia('BicicletaResumida'),
      bicicletero: referencia('BicicleteroResumido'),
      guardia: objeto({ id: tipos.id, nombre: tipos.texto, correo: tipos.textoOpcional })
    })
  },
  operaciones: [
    {
      metodo: 'get',
      ruta: '/',
      resumen: 'Listar movimientos con búsqueda y filtros',
      acceso: accesos.autenticado,
      consulta: esquemaConsultaHistorial,
      exito: {
        descripcion: 'Página de movimientos según el perfil',
        contenido: objeto({
          datos: listaDe(referencia('Movimiento')),
          metadatos: objeto({
            total: tipos.entero,
            pagina: tipos.entero,
            limite: tipos.entero,
            totalPaginas: tipos.entero
          })
        })
      }
    },
    {
      metodo: 'get',
      ruta: '/opciones',
      resumen: 'Obtener las opciones de los filtros centrales',
      acceso: accesos.administracion,
      exito: {
        descripcion: 'Bicicleteros y guardias disponibles',
        contenido: objeto({
          bicicleteros: listaDe(referencia('BicicleteroResumido')),
          guardias: listaDe(referencia('Usuario'))
        })
      }
    },
    {
      metodo: 'get',
      ruta: '/resumen',
      resumen: 'Obtener el resumen de movimientos del período',
      acceso: accesos.administracion,
      consulta: esquemaConsultaHistorial,
      exito: {
        descripcion: 'Conteos del período y pendientes operativos',
        contenido: objeto({
          resumen: objeto({
            totalMovimientos: tipos.entero,
            ingresos: tipos.entero,
            retiros: tipos.entero,
            confirmados: tipos.entero,
            denegados: tipos.entero,
            manuales: tipos.entero,
            qr: tipos.entero,
            incidenciasAbiertas: tipos.entero,
            solicitudesAbiertas: tipos.entero,
            usuariosActivos: tipos.entero,
            usuariosInactivos: tipos.entero,
            usuariosSinVerificar: tipos.entero,
            operacionesPorGuardia: conteoPorNombre,
            operacionesPorBicicletero: conteoPorNombre
          })
        })
      }
    },
    {
      metodo: 'get',
      ruta: '/exportar-excel',
      resumen: 'Exportar el historial filtrado a una planilla Excel',
      acceso: accesos.administracion,
      consulta: esquemaConsultaHistorial,
      exito: {
        descripcion: 'Planilla Excel',
        contenido: archivo,
        formato: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      }
    },
    {
      metodo: 'get',
      ruta: '/exportar-pdf',
      resumen: 'Exportar el historial filtrado a un reporte PDF de hasta 1.000 movimientos',
      acceso: accesos.administracion,
      consulta: esquemaConsultaHistorial,
      exito: { descripcion: 'Reporte PDF', contenido: archivo, formato: 'application/pdf' },
      errores: { 400: 'Filtros inválidos o más movimientos que los que admite el PDF' }
    }
  ]
};
