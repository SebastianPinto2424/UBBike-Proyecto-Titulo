import { reunirDocumentacion } from '../comun/documentacion/documentacion-modulo';
import { documentacionAsignaciones } from './acceso/asignaciones/asignacion-guardia.documentacion';
import { documentacionAccesos } from './acceso/operaciones/acceso.documentacion';
import { documentacionSolicitudes } from './acceso/solicitudes/solicitud-guardia.documentacion';
import { documentacionAutenticacion } from './autenticacion/autenticacion.documentacion';
import { documentacionBicicletas } from './bicicletas/bicicleta.documentacion';
import { documentacionBicicleteros } from './bicicleteros/bicicletero.documentacion';
import { documentacionEnlaces } from './enlaces/enlace.documentacion';
import { documentacionHistorial } from './historial/historial.documentacion';
import { documentacionIncidencias } from './incidencias/incidencia.documentacion';
import { documentacionNotificaciones } from './notificaciones/notificacion.documentacion';
import { documentacionPrivacidad } from './privacidad/privacidad.documentacion';
import { documentacionQr } from './qr/qr.documentacion';
import { documentacionSoporte } from './soporte/soporte.documentacion';
import { documentacionUsuarios } from './usuarios/usuario.documentacion';

export const documentacionModulos = reunirDocumentacion([
  documentacionAutenticacion,
  documentacionEnlaces,
  documentacionPrivacidad,
  documentacionSoporte,
  documentacionBicicletas,
  documentacionBicicleteros,
  documentacionQr,
  documentacionAccesos,
  documentacionAsignaciones,
  documentacionSolicitudes,
  documentacionHistorial,
  documentacionIncidencias,
  documentacionNotificaciones,
  documentacionUsuarios
]);
