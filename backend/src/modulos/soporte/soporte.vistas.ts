import { enlaceCorreo, icono, pagina } from '../../comun/vistas/pagina';
import { entorno } from '../../configuracion/entorno';

const preguntasFrecuentes = [
  {
    pregunta: 'No me llegó el correo para activar mi cuenta',
    respuesta:
      'Revisa la carpeta de spam. Si no está, inicia sesión en la app con tu correo y tu contraseña, y pide un enlace nuevo.'
  },
  {
    pregunta: 'Olvidé mi contraseña',
    respuesta:
      'En el inicio de sesión, toca <strong>Recuperar</strong> y escribe tu correo. El enlace que te enviaremos vence en 30 minutos.'
  },
  {
    pregunta: 'El guardia no puede leer mi código QR',
    respuesta:
      'El código dura pocos segundos. Genera uno nuevo y sube el brillo de la pantalla. Si el problema sigue, el guardia puede registrar el movimiento de forma manual.'
  },
  {
    pregunta: 'Necesito ayuda en un bicicletero',
    respuesta:
      'En la app, entra a <strong>Soporte</strong> para pedir atención al guardia o informar una incidencia.'
  },
  {
    pregunta: 'Quiero informar una foto, un texto o una conducta inapropiada',
    respuesta:
      'Registra una incidencia en la app o escríbenos. Los <a href="/privacidad/terminos">Términos de uso</a> explican qué no se permite.'
  },
  {
    pregunta: 'Quiero eliminar mi cuenta',
    respuesta:
      'Puedes hacerlo desde la app o en <a href="/privacidad/eliminar-cuenta">Elimina tu cuenta</a>.'
  },
  {
    pregunta: 'Quiero saber cómo usan mis datos',
    respuesta: 'Está explicado en la <a href="/privacidad">Política de privacidad</a>.'
  }
];

export const paginaSoporte = (): string =>
  pagina(
    'Ayuda',
    `${icono('ayuda')}
<h1>Ayuda de UBBike</h1>
<p>UBBike registra el ingreso y el retiro de bicicletas en los bicicleteros de la Universidad del Bío-Bío.</p>
<h2>Escríbenos</h2>
<p>Envía un correo a ${enlaceCorreo(entorno.correo.soporte)}. Cuéntanos qué estabas haciendo y, si apareció un error, qué decía. No incluyas tu contraseña.</p>
<h2>Preguntas frecuentes</h2>
${preguntasFrecuentes
  .map(({ pregunta, respuesta }) => `<h3>${pregunta}</h3>\n<p>${respuesta}</p>`)
  .join('\n')}`,
    { documento: true }
  );
