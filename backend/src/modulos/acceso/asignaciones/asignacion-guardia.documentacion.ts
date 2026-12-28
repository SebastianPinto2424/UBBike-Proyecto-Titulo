import {
  accesos,
  listaDe,
  mensaje,
  objeto,
  referencia,
  tipos,
  type DocumentacionModulo
} from '../../../comun/documentacion/documentacion-modulo';
import { esquemaSeleccionarBicicleteroGuardia } from './asignacion-guardia.validacion';

const turnoPropio = objeto({
  asignacion: referencia('AsignacionGuardia'),
  bicicletero: referencia('Bicicletero')
});

export const documentacionAsignaciones: DocumentacionModulo = {
  etiqueta: 'Asignaciones de guardia',
  descripcion: 'Turno de los guardias en los bicicleteros',
  base: '/guardias',
  esquemas: {
    AsignacionGuardia: {
      type: 'object',
      nullable: true,
      properties: {
        id: tipos.id,
        iniciaEn: tipos.fecha,
        bicicletero: referencia('Bicicletero')
      }
    }
  },
  operaciones: [
    {
      metodo: 'get',
      ruta: '/',
      resumen: 'Consultar los guardias y su asignación vigente',
      acceso: accesos.administracion,
      exito: {
        descripcion: 'Guardias habilitados',
        contenido: objeto({
          guardias: listaDe(
            objeto({
              id: tipos.id,
              nombre: tipos.texto,
              bicicletero: referencia('BicicleteroResumido')
            })
          )
        })
      }
    },
    {
      metodo: 'get',
      ruta: '/me/bicicletero',
      resumen: 'Consultar el bicicletero del turno propio',
      acceso: accesos.guardia,
      exito: { descripcion: 'Asignación vigente o null si no hay', contenido: turnoPropio }
    },
    {
      metodo: 'patch',
      ruta: '/me/bicicletero',
      resumen: 'Tomar o cambiar el bicicletero del turno propio',
      acceso: accesos.guardia,
      cuerpo: esquemaSeleccionarBicicleteroGuardia,
      exito: { descripcion: 'Bicicletero tomado', contenido: turnoPropio },
      errores: {
        404: 'Guardia o bicicletero no encontrado o inactivo',
        409: 'Otro guardia ya gestiona el bicicletero'
      }
    },
    {
      metodo: 'delete',
      ruta: '/me/bicicletero',
      resumen: 'Liberar el bicicletero del turno propio',
      acceso: accesos.guardia,
      exito: { descripcion: 'Turno liberado', contenido: mensaje }
    }
  ]
};
