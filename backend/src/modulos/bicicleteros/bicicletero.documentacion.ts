import {
  accesos,
  listaDe,
  mensaje,
  objeto,
  referencia,
  tipos,
  type DocumentacionModulo
} from '../../comun/documentacion/documentacion-modulo';
import { esquemaParametroId } from '../../comun/utilidades/esquemas-comunes';
import {
  esquemaActualizarBicicletero,
  esquemaAsignarGuardia,
  esquemaCrearBicicletero
} from './bicicletero.validacion';

const unBicicletero = objeto({ bicicletero: referencia('Bicicletero') });
const noEncontrado = { 404: 'Bicicletero no encontrado' };

export const documentacionBicicleteros: DocumentacionModulo = {
  etiqueta: 'Bicicleteros',
  descripcion: 'Bicicleteros, ocupación y guardia a cargo',
  base: '/bicicleteros',
  esquemas: {
    BicicleteroResumido: {
      type: 'object',
      nullable: true,
      properties: { id: tipos.id, nombre: tipos.texto }
    },
    BicicleteroUbicado: objeto({ id: tipos.id, nombre: tipos.texto, ubicacion: tipos.texto }),
    Bicicletero: {
      type: 'object',
      nullable: true,
      properties: {
        id: tipos.id,
        nombre: tipos.texto,
        ubicacion: tipos.texto,
        latitud: { type: 'number', nullable: true },
        longitud: { type: 'number', nullable: true },
        capacidad: tipos.entero,
        ocupados: tipos.entero,
        cuposDisponibles: tipos.entero,
        porcentajeUso: tipos.entero,
        guardiaActivo: {
          type: 'object',
          nullable: true,
          description: 'Solo para los perfiles que administran o validan',
          properties: { id: tipos.id, nombre: tipos.texto }
        }
      }
    }
  },
  operaciones: [
    {
      metodo: 'get',
      ruta: '/',
      resumen: 'Listar los bicicleteros con su capacidad y ocupación',
      acceso: accesos.autenticado,
      exito: {
        descripcion: 'Bicicleteros activos',
        contenido: objeto({ bicicleteros: listaDe(referencia('Bicicletero')) })
      }
    },
    {
      metodo: 'post',
      ruta: '/',
      resumen: 'Crear un bicicletero, con coordenadas opcionales',
      acceso: accesos.administrador,
      cuerpo: esquemaCrearBicicletero,
      exito: { codigo: 201, descripcion: 'Bicicletero creado', contenido: unBicicletero },
      errores: { 409: 'Ya existe un bicicletero con ese nombre' }
    },
    {
      metodo: 'patch',
      ruta: '/:id',
      resumen: 'Editar el nombre, la ubicación, las coordenadas o la capacidad',
      acceso: accesos.administrador,
      parametros: esquemaParametroId,
      cuerpo: esquemaActualizarBicicletero,
      exito: { descripcion: 'Bicicletero actualizado', contenido: unBicicletero },
      errores: { ...noEncontrado, 409: 'Nombre repetido o capacidad menor que la ocupación' }
    },
    {
      metodo: 'delete',
      ruta: '/:id',
      resumen: 'Eliminar un bicicletero sin bicicletas, solicitudes ni guardias',
      acceso: accesos.administrador,
      parametros: esquemaParametroId,
      exito: { descripcion: 'Bicicletero eliminado', contenido: mensaje },
      errores: { ...noEncontrado, 409: 'Tiene bicicletas dentro, solicitudes abiertas o guardia' }
    },
    {
      metodo: 'post',
      ruta: '/:id/guardia',
      resumen: 'Asignar o trasladar un guardia al bicicletero',
      acceso: accesos.administracion,
      parametros: esquemaParametroId,
      cuerpo: esquemaAsignarGuardia,
      exito: {
        descripcion: 'Guardia asignado',
        contenido: objeto({ asignacion: referencia('AsignacionGuardia') })
      },
      errores: {
        404: 'Guardia o bicicletero no encontrado o inactivo',
        409: 'Otro guardia ya gestiona el bicicletero'
      }
    },
    {
      metodo: 'delete',
      ruta: '/:id/guardia',
      resumen: 'Liberar al guardia del bicicletero',
      acceso: accesos.administracion,
      parametros: esquemaParametroId,
      exito: { descripcion: 'Bicicletero liberado', contenido: mensaje },
      errores: { 409: 'Nadie gestiona el bicicletero o el guardia ya lo dejó' }
    }
  ]
};
