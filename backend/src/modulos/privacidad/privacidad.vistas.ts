import { atributosRegla, botonEnviar, campo, trazosCampo } from '../../comun/vistas/formulario';
import { enlaceCorreo, icono, lista, pagina } from '../../comun/vistas/pagina';
import { entorno } from '../../configuracion/entorno';
import { diasConservacionIdentidad } from './eliminacion-cuenta.reglas';
import { alcanceEliminacion } from './eliminacion-cuenta.textos';
import { fechaPolitica } from './privacidad.reglas';
import { reglaCorreo } from './privacidad.validacion';

const enlaceEliminacion = '<a href="/privacidad/eliminar-cuenta">Elimina tu cuenta</a>';

const datosUtilizados = [
  '<strong>Cuenta:</strong> nombre, RUT, correo, tipo de cuenta y contraseña. Sirven para identificarte e iniciar sesión.',
  '<strong>Bicicletas:</strong> descripción, marca, modelo, color, aro, número de serie y foto. Sirven para que el guardia compruebe que la bicicleta es tuya.',
  '<strong>Movimientos:</strong> fecha, bicicletero, tipo, resultado, guardia que lo registró y su comentario. Sirven para saber qué bicicletas están guardadas y revisar cualquier problema.',
  '<strong>Solicitudes e incidencias:</strong> el texto y las fotos que envías para pedir atención o informar un problema.',
  '<strong>Notificaciones:</strong> un identificador de tu celular para enviarte los avisos.',
  '<strong>Registro de seguridad:</strong> tus inicios de sesión y, en algunas operaciones, la dirección IP y el tipo de dispositivo. Sirven para detectar usos indebidos.'
];

const permisosCelular = [
  '<strong>Cámara:</strong> para leer códigos QR y tomar fotos de bicicletas e incidencias.',
  '<strong>Fotos:</strong> para elegir una imagen de tu galería. Solo recibimos la que eliges.',
  '<strong>Ubicación:</strong> para sugerirte el bicicletero más cercano. Se calcula en tu celular, no se envía a nuestro servidor ni se guarda. Los administradores también la usan para marcar un bicicletero en el mapa.',
  '<strong>Notificaciones:</strong> para avisarte cuando cambia una solicitud o una incidencia.'
];

const destinatarios = [
  'Los guardias y los administradores de UBBike ven los datos que necesitan para registrar movimientos, atender solicitudes y revisar incidencias.',
  'Google (Firebase Cloud Messaging) entrega las notificaciones, Cloudflare protege la conexión con el servidor y un proveedor de correo envía los mensajes.',
  'Al abrir un mapa, tu celular descarga las imágenes desde OpenStreetMap o Esri, que reciben tu dirección IP y la zona que miras.',
  'No vendemos tus datos, no mostramos publicidad y no te seguimos en otras aplicaciones ni sitios web.'
];

const plazos = [
  'Guardamos tus datos mientras tengas una cuenta.',
  `Al eliminar tu cuenta, el acceso se cierra en el momento. El historial mantiene tu nombre, tu RUT, tus bicicletas, tus solicitudes y tus incidencias durante ${diasConservacionIdentidad} días para aclarar robos o reclamos. Después se borran de forma automática. El detalle está en ${enlaceEliminacion}.`,
  `Si la administración elimina tu cuenta, ya no puedes ingresar y el historial se mantiene. También puedes pedir que se borre en ${enlaceEliminacion}.`,
  'Las copias de seguridad diarias se borran a los 14 días.'
];

const medidas = [
  'La conexión entre la app y el servidor va cifrada.',
  'Las contraseñas se guardan de forma que nadie puede leerlas, ni siquiera nosotros.',
  'Cada tipo de cuenta ve solo la información que necesita y las acciones importantes quedan registradas.'
];

export const paginaPolitica = (): string =>
  pagina(
    'Política de privacidad',
    `${icono('escudo')}
<h1>Política de privacidad de UBBike</h1>
<p class="fecha">Última actualización: ${fechaPolitica}</p>
<h2>Quiénes somos</h2>
<p>UBBike es la aplicación para registrar el ingreso y el retiro de bicicletas en los bicicleteros de la Universidad del Bío-Bío. El equipo UBBike es responsable de los datos que se describen aquí. Para cualquier consulta sobre privacidad, escríbenos a ${enlaceCorreo(entorno.correo.soporte)}.</p>
<h2>Qué datos usamos y para qué</h2>
${lista(datosUtilizados)}
<h2>Permisos del celular</h2>
<p>La app pide cada permiso cuando lo necesita y puedes quitarlo en los ajustes de tu celular.</p>
${lista(permisosCelular)}
<h2>Con quién se comparten</h2>
${lista(destinatarios)}
<h2>Cuánto tiempo se guardan</h2>
${lista(plazos)}
<h2>Cómo los protegemos</h2>
${lista(medidas)}
<h2>Tus derechos</h2>
<p>Según la Ley N.º 19.628 sobre Protección de la Vida Privada, puedes pedir acceso a tus datos, corregirlos, eliminarlos u oponerte a su uso. Escríbenos a ${enlaceCorreo(entorno.correo.soporte)} desde el correo de tu cuenta. También puedes eliminar tu cuenta sin escribirnos, desde la app o en ${enlaceEliminacion}.</p>
<h2>A quién está dirigida la app</h2>
<p>UBBike está dirigida a los estudiantes y funcionarios de la universidad. No está dirigida a niños.</p>
<h2>Cambios en esta política</h2>
<p>Si esta política cambia, publicaremos la nueva versión en esta página con su fecha.</p>`,
    { documento: true }
  );

export const detalleEliminacion = () =>
  alcanceEliminacion.map(({ titulo, datos }) => `<h2>${titulo}</h2>\n${lista(datos)}`).join('\n');

const pasosEnLaApp = [
  'Abre UBBike e inicia sesión.',
  'Entra a <strong>Perfil</strong>, o a <strong>Mi cuenta</strong> si eres guardia o administrador.',
  'En Privacidad y ayuda, toca <strong>Eliminar mi cuenta</strong>.',
  'Escribe tu contraseña y confirma.'
];

type SolicitudConError = { correo: string; error: string };

export const paginaEliminacion = (solicitud?: SolicitudConError): string =>
  pagina(
    'Elimina tu cuenta',
    `${icono('persona')}
<h1>Elimina tu cuenta de UBBike</h1>
<p>Puedes eliminar tu cuenta y tus datos personales cuando quieras, desde la app o desde esta página. Al confirmar, tu cuenta se cierra en el momento y no se puede recuperar.</p>
<p>Si tienes una bicicleta dentro de un bicicletero, registra primero su retiro.</p>
<h2>Desde la app</h2>
${lista(pasosEnLaApp, 'ol')}
<h2>Sin la app</h2>
<p>Escribe el correo de tu cuenta. Te enviaremos un enlace para confirmar la eliminación.</p>
<form method="post" action="/privacidad/eliminar-cuenta" novalidate data-formulario>
${campo({
  nombre: 'correo',
  etiqueta: 'Correo',
  trazo: trazosCampo.correo,
  tipo: 'email',
  atributos: `autocomplete="email" autocapitalize="none" autocorrect="off" spellcheck="false" ${atributosRegla(reglaCorreo)}`,
  ayuda: reglaCorreo.ayuda,
  valor: solicitud?.correo,
  error: solicitud?.error
})}
${botonEnviar('Enviarme el enlace')}
</form>
${detalleEliminacion()}`,
    { documento: true, conFormulario: true }
  );
