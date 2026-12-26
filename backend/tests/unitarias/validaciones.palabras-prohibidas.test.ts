import type { ObjectSchema } from 'joi';
import {
  esquemaConfirmarQr,
  esquemaDenegarQr,
  esquemaGestionManual
} from '../../src/modulos/acceso/operaciones/acceso.validacion';
import { EstadoSolicitudGuardia } from '../../src/modulos/acceso/solicitudes/estado-solicitud-guardia';
import {
  esquemaActualizarEstadoSolicitudGuardia,
  esquemaCancelarSolicitudGuardia,
  esquemaCrearSolicitudGuardia,
  esquemaNotificarGuardiaSolicitud
} from '../../src/modulos/acceso/solicitudes/solicitud-guardia.validacion';
import {
  esquemaCompletarRegistro,
  esquemaRegistro
} from '../../src/modulos/autenticacion/autenticacion.validacion';
import {
  esquemaActualizarBicicleta,
  esquemaCrearBicicleta
} from '../../src/modulos/bicicletas/bicicleta.validacion';
import {
  esquemaActualizarBicicletero,
  esquemaCrearBicicletero
} from '../../src/modulos/bicicleteros/bicicletero.validacion';
import { esquemaFormularioRegistro } from '../../src/modulos/enlaces/enlace.validacion';
import { TipoMovimiento } from '../../src/modulos/historial/tipo-movimiento';
import { EstadoIncidencia } from '../../src/modulos/incidencias/estado-incidencia';
import {
  esquemaActualizarEstadoIncidencia,
  esquemaConsultaIncidencias,
  esquemaCrearIncidencia
} from '../../src/modulos/incidencias/incidencia.validacion';
import { RolUsuario } from '../../src/modulos/usuarios/rol-usuario';
import {
  esquemaActualizarPermisosUsuario,
  esquemaCrearUsuario
} from '../../src/modulos/usuarios/usuario.validacion';

type Datos = Record<string, unknown>;

const uuid = '11111111-1111-4111-8111-111111111111';
const permitido = 'Juan Carlos Pérez Soto';
const ofensivo = 'Juan Mierda Pérez Soto';
const contrasena = 'Abcdefg1!xyz';

const bicicleta = {
  descripcion: 'Bici urbana',
  marca: 'Oxford',
  modelo: 'MTB',
  color: 'Azul',
  aro: '29',
  numeroSerie: 'AB-1234',
  fotoUrl: 'data:image/png;base64,iVBORw0KGgo='
};
const registro = { rut: '12.345.678-5', correo: 'juan@alumnos.ubiobio.cl', contrasena };
const cuenta = { rut: '12.345.678-5', correo: 'juan@ubiobio.cl', rol: RolUsuario.GUARDIA };
const gestion = { correo: 'juan@ubiobio.cl', tipo: TipoMovimiento.INGRESO };
const bicicletero = { nombre: 'Central', ubicacion: 'Acceso principal' };

const casos: [string, string, ObjectSchema, Datos, string][] = [
  ['incidencia', 'descripcion', esquemaCrearIncidencia, { bicicleteroId: uuid }, 'la descripción'],
  [
    'cierre de una incidencia',
    'respuesta',
    esquemaActualizarEstadoIncidencia,
    { estado: EstadoIncidencia.RESUELTA },
    'la respuesta'
  ],
  [
    'avance de una incidencia',
    'respuesta',
    esquemaActualizarEstadoIncidencia,
    { estado: EstadoIncidencia.EN_REVISION },
    'la respuesta'
  ],
  ['solicitud', 'mensaje', esquemaCrearSolicitudGuardia, { bicicleteroId: uuid }, 'el mensaje'],
  ['aviso al guardia', 'mensaje', esquemaNotificarGuardiaSolicitud, {}, 'el mensaje'],
  ['cancelación de una solicitud', 'motivo', esquemaCancelarSolicitudGuardia, {}, 'el motivo'],
  [
    'cierre de una solicitud sin resolver',
    'nota',
    esquemaActualizarEstadoSolicitudGuardia,
    { estado: EstadoSolicitudGuardia.CANCELADA },
    'el motivo del cierre'
  ],
  [
    'atención de una solicitud',
    'nota',
    esquemaActualizarEstadoSolicitudGuardia,
    { estado: EstadoSolicitudGuardia.RESUELTA },
    'la nota'
  ],
  ['confirmación con QR', 'comentario', esquemaConfirmarQr, { token: 'abc' }, 'el comentario'],
  ['denegación con QR', 'motivo', esquemaDenegarQr, { token: 'abc' }, 'el motivo'],
  ['gestión manual', 'nombre', esquemaGestionManual, gestion, 'el nombre'],
  ['gestión manual', 'comentario', esquemaGestionManual, gestion, 'el comentario'],
  ['gestión manual', 'motivo', esquemaGestionManual, gestion, 'el motivo'],
  ['denegación manual', 'motivo', esquemaGestionManual, { ...gestion, denegar: true }, 'el motivo'],
  ['registro', 'nombre', esquemaRegistro, registro, 'el nombre'],
  [
    'registro completado en la app',
    'nombre',
    esquemaCompletarRegistro,
    { token: 'abc', contrasena },
    'el nombre'
  ],
  ['cuenta creada por administración', 'nombre', esquemaCrearUsuario, cuenta, 'el nombre'],
  ['edición de una cuenta', 'nombre', esquemaActualizarPermisosUsuario, {}, 'el nombre'],
  ['bicicleta nueva', 'descripcion', esquemaCrearBicicleta, bicicleta, 'la descripción'],
  ['bicicleta nueva', 'marca', esquemaCrearBicicleta, bicicleta, 'la marca'],
  ['bicicleta nueva', 'modelo', esquemaCrearBicicleta, bicicleta, 'el modelo'],
  ['bicicleta editada', 'descripcion', esquemaActualizarBicicleta, {}, 'la descripción'],
  ['bicicleta editada', 'marca', esquemaActualizarBicicleta, {}, 'la marca'],
  ['bicicleta editada', 'modelo', esquemaActualizarBicicleta, {}, 'el modelo'],
  ['bicicletero nuevo', 'nombre', esquemaCrearBicicletero, bicicletero, 'el nombre'],
  ['bicicletero nuevo', 'ubicacion', esquemaCrearBicicletero, bicicletero, 'la ubicación'],
  ['bicicletero editado', 'nombre', esquemaActualizarBicicletero, {}, 'el nombre'],
  ['bicicletero editado', 'ubicacion', esquemaActualizarBicicletero, {}, 'la ubicación']
];

const mensajes = (esquema: ObjectSchema, datos: Datos) =>
  esquema.validate(datos, { abortEarly: false }).error?.details.map((detalle) => detalle.message);

describe('palabras ofensivas en los textos que ven otras personas', () => {
  it.each(casos)(
    '%s, campo %s: la rechaza y dice dónde está',
    (_, campo, esquema, datos, donde) => {
      expect(mensajes(esquema, { ...datos, [campo]: permitido })).toBeUndefined();
      expect(mensajes(esquema, { ...datos, [campo]: ofensivo })).toEqual([
        `Hay palabras que no se permiten en ${donde}. Cámbialas para continuar.`
      ]);
    }
  );

  it('el formulario de activación lo avisa en el campo del nombre', () => {
    const { error } = esquemaFormularioRegistro.validate({
      nombre: ofensivo,
      contrasena,
      confirmacion: contrasena
    });

    expect(error?.details).toEqual([
      expect.objectContaining({
        path: ['nombre'],
        message: 'Hay palabras que no se permiten en el nombre. Cámbialas para continuar.'
      })
    ]);
  });

  it('no revisa el número de serie ni las búsquedas', () => {
    expect(mensajes(esquemaActualizarBicicleta, { numeroSerie: 'PUTA-1234' })).toBeUndefined();
    expect(mensajes(esquemaConsultaIncidencias, { q: 'mierda' })).toBeUndefined();
  });
});
