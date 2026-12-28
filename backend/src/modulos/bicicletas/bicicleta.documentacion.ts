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
import { esquemaActualizarBicicleta, esquemaCrearBicicleta } from './bicicleta.validacion';

const datosBicicleta = {
  id: tipos.id,
  descripcion: tipos.texto,
  marca: tipos.textoOpcional,
  modelo: tipos.textoOpcional,
  color: tipos.textoOpcional,
  aro: tipos.textoOpcional,
  numeroSerie: tipos.textoOpcional
};

const unaBicicleta = objeto({ bicicleta: referencia('Bicicleta') });
const noEncontrada = { 404: 'Bicicleta no encontrada' };

export const documentacionBicicletas: DocumentacionModulo = {
  etiqueta: 'Bicicletas',
  descripcion: 'Bicicletas de la persona autenticada',
  base: '/bicicletas',
  esquemas: {
    BicicletaResumida: objeto({ ...datosBicicleta, fotoUrl: tipos.textoOpcional }),
    Bicicleta: {
      type: 'object',
      nullable: true,
      properties: {
        ...datosBicicleta,
        fotoUrl: tipos.textoOpcional,
        fotoNombreArchivo: tipos.textoOpcional,
        fotoMimeType: tipos.textoOpcional,
        fotoTamanoBytes: { type: 'integer', nullable: true },
        fotoActualizadaEn: tipos.fechaOpcional,
        activa: tipos.logico,
        dentroBicicletero: tipos.logico,
        bicicleteroActual: referencia('BicicleteroResumido'),
        creadoEn: tipos.fecha,
        actualizadoEn: tipos.fecha
      }
    }
  },
  operaciones: [
    {
      metodo: 'get',
      ruta: '/',
      resumen: 'Listar las bicicletas propias',
      acceso: accesos.autenticado,
      exito: {
        descripcion: 'Bicicletas registradas',
        contenido: objeto({ bicicletas: listaDe(referencia('Bicicleta')) })
      }
    },
    {
      metodo: 'get',
      ruta: '/activa',
      resumen: 'Obtener la bicicleta activa',
      acceso: accesos.autenticado,
      exito: { descripcion: 'Bicicleta activa o null si no hay', contenido: unaBicicleta }
    },
    {
      metodo: 'post',
      ruta: '/',
      resumen: 'Registrar una bicicleta con sus características y fotografía',
      acceso: accesos.autenticado,
      cuerpo: esquemaCrearBicicleta,
      exito: { codigo: 201, descripcion: 'Bicicleta registrada', contenido: unaBicicleta }
    },
    {
      metodo: 'patch',
      ruta: '/:id',
      resumen: 'Editar los datos o la fotografía de la bicicleta',
      acceso: accesos.autenticado,
      parametros: esquemaParametroId,
      cuerpo: esquemaActualizarBicicleta,
      exito: { descripcion: 'Bicicleta actualizada', contenido: unaBicicleta },
      errores: noEncontrada
    },
    {
      metodo: 'delete',
      ruta: '/:id',
      resumen: 'Eliminar una bicicleta y conservar su historial',
      acceso: accesos.autenticado,
      parametros: esquemaParametroId,
      exito: { descripcion: 'Bicicleta eliminada', contenido: mensaje },
      errores: { ...noEncontrada, 409: 'La bicicleta está dentro de un bicicletero' }
    },
    {
      metodo: 'patch',
      ruta: '/:id/activar',
      resumen: 'Marcar la bicicleta como activa',
      acceso: accesos.autenticado,
      parametros: esquemaParametroId,
      exito: { descripcion: 'Bicicleta activada', contenido: unaBicicleta },
      errores: noEncontrada
    },
    {
      metodo: 'patch',
      ruta: '/:id/desactivar',
      resumen: 'Quitar la condición de activa',
      acceso: accesos.autenticado,
      parametros: esquemaParametroId,
      exito: { descripcion: 'Bicicleta desactivada', contenido: unaBicicleta },
      errores: noEncontrada
    }
  ]
};
