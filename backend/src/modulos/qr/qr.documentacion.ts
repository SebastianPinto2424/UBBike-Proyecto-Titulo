import {
  accesos,
  objeto,
  opcionesDe,
  referencia,
  tipos,
  type DocumentacionModulo
} from '../../comun/documentacion/documentacion-modulo';
import { esquemaParametroId } from '../../comun/utilidades/esquemas-comunes';
import { TipoMovimiento } from '../historial/tipo-movimiento';
import { EstadoQr } from './estado-qr';
import { esquemaGenerarQr, esquemaValidarQr } from './qr.validacion';

const datosCodigo = {
  token: tipos.texto,
  tipo: opcionesDe(TipoMovimiento),
  expiraEn: tipos.fecha,
  bicicleta: referencia('BicicletaResumida'),
  bicicletero: referencia('BicicleteroResumido')
};

const { ESCANEADO, CONFIRMADO, DENEGADO } = EstadoQr;

export const documentacionQr: DocumentacionModulo = {
  etiqueta: 'Códigos QR',
  descripcion: 'Generación y validación de códigos QR temporales',
  base: '/qr',
  operaciones: [
    {
      metodo: 'post',
      ruta: '/generar',
      resumen: 'Generar el código QR temporal de ingreso o retiro',
      acceso: accesos.autenticado,
      cuerpo: esquemaGenerarQr,
      exito: {
        codigo: 201,
        descripcion: 'Código de un solo uso',
        contenido: objeto({
          qr: objeto({ id: tipos.id, duracionSegundos: tipos.entero, ...datosCodigo })
        })
      },
      errores: {
        404: 'Bicicleta o bicicletero no encontrado',
        409: 'Bicicletero inactivo o bicicleta en un estado incompatible'
      }
    },
    {
      metodo: 'get',
      ruta: '/:id/estado',
      resumen: 'Consultar el estado del código QR propio',
      acceso: accesos.autenticado,
      parametros: esquemaParametroId,
      exito: {
        descripcion: 'Estado del código',
        contenido: objeto({
          qr: objeto({
            qrId: tipos.id,
            tipo: opcionesDe(TipoMovimiento),
            estado: opcionesDe({ ESCANEADO, CONFIRMADO, DENEGADO }, 'ACTIVO', 'REEMPLAZADO'),
            motivo: tipos.textoOpcional
          })
        })
      },
      errores: { 404: 'El código no es un QR válido de UBBike' }
    },
    {
      metodo: 'post',
      ruta: '/validar',
      resumen: 'Validar el código escaneado y obtener los datos de la persona y su bicicleta',
      acceso: accesos.guardia,
      cuerpo: esquemaValidarQr,
      exito: {
        descripcion: 'Código válido',
        contenido: objeto({
          qr: objeto({
            valido: tipos.logico,
            ...datosCodigo,
            usuario: objeto({
              id: tipos.id,
              nombre: tipos.texto,
              correo: tipos.correo,
              rut: tipos.textoOpcional
            })
          })
        })
      },
      errores: {
        403: 'Perfil sin permiso, bicicleta propia o bicicletero de otro turno',
        404: 'El código no es un QR válido de UBBike',
        409: 'El código ya se usó, fue reemplazado o lo revisa otro guardia',
        410: 'El código expiró'
      }
    },
    {
      metodo: 'post',
      ruta: '/liberar',
      resumen: 'Liberar un escaneo en curso',
      acceso: accesos.guardia,
      cuerpo: esquemaValidarQr,
      exito: { codigo: 204, descripcion: 'Escaneo liberado, sin contenido' }
    }
  ]
};
