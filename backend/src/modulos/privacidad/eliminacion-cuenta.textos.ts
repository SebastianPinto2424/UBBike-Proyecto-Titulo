import {
  diasConservacionIdentidad,
  esCuentaEliminadaPorTitular
} from './eliminacion-cuenta.reglas';

export const nombreCuentaEliminada = 'Cuenta eliminada';
export const descripcionBicicletaEliminada = 'Bicicleta eliminada';
export const contenidoEliminado = 'Contenido eliminado junto con la cuenta';

export const correoVisible = (correo: string) =>
  esCuentaEliminadaPorTitular(correo) ? nombreCuentaEliminada : correo;

export const alcanceEliminacion = [
  {
    titulo: 'Qué se borra al momento',
    datos: [
      'Tu correo, tu contraseña y tus sesiones abiertas.',
      'Tus avisos, tus códigos QR y el registro de tu celular para recibir notificaciones.'
    ]
  },
  {
    titulo: `Qué se borra a los ${diasConservacionIdentidad} días`,
    datos: [
      'Tu nombre, tu RUT y el registro de seguridad de tu cuenta.',
      'Tus bicicletas, con sus datos y fotos.',
      'El texto de tus solicitudes al guardia y el texto y las fotos de tus incidencias.',
      'Durante ese plazo, los guardias y los administradores los ven en el historial para aclarar robos o reclamos.'
    ]
  },
  {
    titulo: 'Qué se conserva',
    datos: [
      'La fecha, el tipo y el bicicletero de cada ingreso y retiro, sin tus datos personales. Se usan en los reportes y las estadísticas de los bicicleteros.',
      'Las copias de seguridad diarias, que se borran a los 14 días.'
    ]
  }
];
