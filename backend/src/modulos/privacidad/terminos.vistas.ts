import { enlaceCorreo, icono, lista, pagina } from '../../comun/vistas/pagina';
import { entorno } from '../../configuracion/entorno';
import { fechaTerminos } from './privacidad.reglas';

const usoDeLaCuenta = [
  'UBBike es para los estudiantes y funcionarios de la universidad. Para registrarte necesitas tu correo institucional y tus datos verdaderos.',
  'Tu cuenta es personal. No compartas tu contraseña ni uses la cuenta de otra persona.',
  'Registra solo bicicletas que sean tuyas, con su descripción y una foto real.',
  'El código QR sirve para ingresar o retirar tu propia bicicleta. El guardia compara los datos y la foto, y puede denegar la operación si no coinciden.'
];

export const contenidoProhibido = [
  'Contenido sexual, violento, discriminatorio, ofensivo o ilegal.',
  'Amenazas, insultos o acoso a otra persona.',
  'Datos o fotos de otras personas sin su permiso.',
  'Información falsa, como informar un problema que no ocurrió o hacerte pasar por otra persona.'
];

const alcanceServicio = [
  'UBBike registra los movimientos y ayuda al guardia a comprobar de quién es cada bicicleta. No reemplaza tu candado ni es un seguro contra robos o daños.',
  'La app puede no estar disponible por mantenimiento o por una falla. En ese caso, sigue las indicaciones del guardia.'
];

export const paginaTerminos = (): string =>
  pagina(
    'Términos de uso',
    `${icono('documento')}
<h1>Términos de uso de UBBike</h1>
<p class="fecha">Última actualización: ${fechaTerminos}</p>
<p>UBBike es la aplicación para registrar el ingreso y el retiro de bicicletas en los bicicleteros de la Universidad del Bío-Bío. Al registrarte o activar tu cuenta aceptas estos términos. Si no estás de acuerdo, no uses la app.</p>
<h2>Tu cuenta y tus bicicletas</h2>
${lista(usoDeLaCuenta)}
<h2>Fotos y textos que envías</h2>
<p>Los guardias y los administradores de UBBike ven las fotos de tus bicicletas y lo que envías en solicitudes e incidencias. Está prohibido enviar:</p>
${lista(contenidoProhibido)}
<h2>Cómo informar un problema</h2>
<p>Si ves una foto, un texto o una conducta que no corresponde, infórmalo en la app como una incidencia o escríbenos a ${enlaceCorreo(entorno.correo.soporte)}.</p>
<h2>Si no se cumplen estos términos</h2>
<p>La administración de UBBike puede desactivar o eliminar la cuenta de quien no los cumpla.</p>
<h2>Alcance del servicio</h2>
${lista(alcanceServicio)}
<h2>Tus datos y el cierre de tu cuenta</h2>
<p>La <a href="/privacidad">Política de privacidad</a> explica qué datos usamos y cuánto tiempo los guardamos. Puedes eliminar tu cuenta cuando quieras, desde la app o en <a href="/privacidad/eliminar-cuenta">Elimina tu cuenta</a>.</p>
<h2>Cambios y ley aplicable</h2>
<p>Si estos términos cambian, publicaremos la nueva versión en esta página con su fecha. Se rigen por las leyes de Chile.</p>`,
    { documento: true }
  );
