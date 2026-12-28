import {
  accesos,
  listaDe,
  mensaje,
  objeto,
  referencia,
  type DocumentacionModulo
} from '../../../comun/documentacion/documentacion-modulo';
import {
  esquemaBuscarGestionManual,
  esquemaConfirmarQr,
  esquemaDenegarQr,
  esquemaGestionManual,
  esquemaMovimientoPropio,
  esquemaReenvioRegistroManual
} from './acceso.validacion';

const unMovimiento = objeto({ movimiento: referencia('Movimiento') });

const erroresQr = {
  403: 'Perfil sin permiso, bicicleta propia o bicicletero de otro turno',
  404: 'El código no es un QR válido de UBBike',
  409: 'El código ya se usó o la bicicleta cambió de estado',
  410: 'El código expiró'
};

export const documentacionAccesos: DocumentacionModulo = {
  etiqueta: 'Operaciones de acceso',
  descripcion: 'Confirmación, denegación y gestión manual de ingresos y retiros',
  base: '/accesos',
  operaciones: [
    {
      metodo: 'post',
      ruta: '/qr/confirmar',
      resumen: 'Confirmar el movimiento tras la verificación visual',
      acceso: accesos.guardia,
      cuerpo: esquemaConfirmarQr,
      exito: { codigo: 201, descripcion: 'Movimiento confirmado', contenido: unMovimiento },
      errores: erroresQr
    },
    {
      metodo: 'post',
      ruta: '/qr/denegar',
      resumen: 'Denegar el movimiento registrando el motivo',
      acceso: accesos.guardia,
      cuerpo: esquemaDenegarQr,
      exito: { codigo: 201, descripcion: 'Denegación registrada', contenido: unMovimiento },
      errores: erroresQr
    },
    {
      metodo: 'get',
      ruta: '/manual/buscar',
      resumen: 'Buscar a una persona por correo, RUT o ambos',
      acceso: accesos.guardia,
      consulta: esquemaBuscarGestionManual,
      exito: {
        descripcion: 'Cuenta y bicicletas, o null si no hay coincidencia',
        contenido: objeto({
          coincidencia: {
            type: 'object',
            nullable: true,
            properties: {
              usuario: referencia('Usuario'),
              bicicletas: listaDe(referencia('Bicicleta'))
            }
          }
        })
      },
      errores: { 409: 'El correo y el RUT no calzan o la cuenta no está habilitada' }
    },
    {
      metodo: 'post',
      ruta: '/manual/reenviar-registro',
      resumen: 'Reenviar el enlace de un registro parcial sin registrar otro movimiento',
      acceso: accesos.guardia,
      cuerpo: esquemaReenvioRegistroManual,
      exito: { descripcion: 'Enlace reenviado al correo registrado', contenido: mensaje },
      errores: {
        403: 'Perfil, turno o bicicletero no autorizado',
        404: 'Usuario no encontrado',
        409: 'La cuenta no tiene un registro parcial activo',
        429: 'Debe esperar un minuto antes de reenviar'
      }
    },
    {
      metodo: 'post',
      ruta: '/manual',
      resumen:
        'Registrar o denegar un ingreso o retiro manual, con registro parcial si corresponde',
      acceso: accesos.guardia,
      cuerpo: esquemaGestionManual,
      exito: { codigo: 201, descripcion: 'Movimiento registrado', contenido: unMovimiento },
      errores: {
        403: 'Perfil sin permiso, bicicleta propia o bicicletero de otro turno',
        404: 'Usuario, bicicleta o bicicletero no encontrado',
        409: 'Los datos no calzan, no hay cupos o la bicicleta cambió de estado'
      }
    },
    {
      metodo: 'post',
      ruta: '/propio',
      resumen: 'Registrar el ingreso o retiro de la bicicleta propia del guardia en su turno',
      acceso: 'Guardia con turno vigente',
      cuerpo: esquemaMovimientoPropio,
      exito: { codigo: 201, descripcion: 'Autorregistro realizado', contenido: unMovimiento },
      errores: {
        404: 'La bicicleta no está registrada a nombre del guardia',
        409: 'Sin turno iniciado, sin cupos o la bicicleta está en otro bicicletero'
      }
    }
  ]
};
