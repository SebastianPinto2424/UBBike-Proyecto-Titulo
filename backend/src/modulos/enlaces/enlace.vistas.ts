import { escaparHtml } from '../../comun/utilidades/html';
import { atributosRegla, botonEnviar, campo, trazosCampo } from '../../comun/vistas/formulario';
import { correoPartible, icono, pagina, type Icono } from '../../comun/vistas/pagina';
import { detalleEliminacion } from '../privacidad/privacidad.vistas';
import type { AccionEnlace, ResultadoEnlace } from './enlace.servicio';
import { reglaConfirmacion, reglasFormulario } from './enlace.validacion';
import type { EnlaceValido, ErroresFormulario } from './formulario-enlace.servicio';

const abrirApp = 'ubbike://abrir';

const campoNombre = (valor?: string, error?: string) =>
  campo({
    nombre: 'nombre',
    etiqueta: 'Nombre completo',
    trazo: trazosCampo.persona,
    tipo: 'text',
    atributos: `autocomplete="name" autocapitalize="words" spellcheck="false" ${atributosRegla(reglasFormulario.nombre)}`,
    ayuda: reglasFormulario.nombre.ayuda,
    valor,
    error
  });

const atributosClave =
  'autocomplete="new-password" autocapitalize="none" autocorrect="off" spellcheck="false"';

const camposContrasena = (etiqueta: string, errores: ErroresFormulario) =>
  [
    campo({
      nombre: 'contrasena',
      etiqueta,
      trazo: trazosCampo.candado,
      tipo: 'password',
      atributos: `${atributosClave} ${atributosRegla(reglasFormulario.contrasena)}`,
      ayuda: reglasFormulario.contrasena.ayuda,
      error: errores.contrasena,
      alternar: 'campo-contrasena'
    }),
    campo({
      nombre: 'confirmacion',
      etiqueta: `Confirmar ${etiqueta.toLowerCase()}`,
      trazo: trazosCampo.candado,
      tipo: 'password',
      atributos: `${atributosClave} data-igual-a="campo-contrasena" data-mensaje-distinta="${escaparHtml(reglaConfirmacion.mensaje)}"`,
      ayuda: reglaConfirmacion.ayuda,
      error: errores.confirmacion,
      alternar: 'campo-confirmacion'
    })
  ].join('\n');

const usuarioOculto = (correo: string) =>
  `<input type="email" autocomplete="username" value="${escaparHtml(correo)}" hidden>`;

const avisoAceptacion =
  '<p class="nota">Al activar tu cuenta aceptas los <a href="/privacidad/terminos">Términos de uso</a> y la <a href="/privacidad">Política de privacidad</a>.</p>';

const formulario = (accion: AccionEnlace, token: string, campos: string, boton: string) =>
  `<form method="post" action="/enlaces/${accion}" novalidate data-formulario>
<input type="hidden" name="token" value="${escaparHtml(token)}">${campos ? `\n${campos}` : ''}
${boton}
</form>`;

export const paginaFormulario = (
  accion: AccionEnlace,
  token: string,
  enlace: EnlaceValido,
  errores: ErroresFormulario = {},
  nombre?: string
): string => {
  if (accion === 'verificar-correo') {
    return pagina(
      'Confirma tu correo',
      `${icono('correo')}
<h1>Confirma tu correo</h1>
<p>Toca el botón para confirmar que <strong>${correoPartible(enlace.correo)}</strong> es tu correo y activar tu cuenta UBBike.</p>
${formulario(accion, token, '', botonEnviar('Confirmar mi correo'))}`,
      { conFormulario: true }
    );
  }

  if (accion === 'eliminar-cuenta') {
    return pagina(
      'Elimina tu cuenta',
      `${icono('alerta')}
<h1>Elimina tu cuenta</h1>
<p>Vas a eliminar la cuenta UBBike de <strong>${correoPartible(enlace.correo)}</strong>. No se puede deshacer.</p>
${detalleEliminacion()}
${formulario(accion, token, '', botonEnviar('Eliminar mi cuenta', 'boton peligro'))}`,
      { conFormulario: true }
    );
  }

  if (accion === 'completar-registro') {
    const campos = [
      usuarioOculto(enlace.correo),
      campoNombre(nombre, errores.nombre),
      camposContrasena('Contraseña', errores)
    ].join('\n');

    return pagina(
      'Activa tu cuenta',
      `${icono('persona')}
<h1>Activa tu cuenta</h1>
<p>Un guardia registró tu bicicleta en UBBike. Completa tus datos para activar tu cuenta.</p>
${formulario(accion, token, campos, botonEnviar('Activar mi cuenta'))}
${avisoAceptacion}`,
      { conFormulario: true }
    );
  }

  const titulo = enlace.activacion ? 'Crea tu contraseña' : 'Restablece tu contraseña';
  const presentacion = enlace.activacion
    ? 'Te damos la bienvenida a UBBike. Crea la contraseña con la que vas a ingresar a la app.'
    : 'Crea una nueva contraseña para tu cuenta UBBike.';
  const boton = enlace.activacion ? 'Activar mi cuenta' : 'Guardar nueva contraseña';
  const aviso = enlace.activacion ? `\n${avisoAceptacion}` : '';
  const campos = [
    usuarioOculto(enlace.correo),
    camposContrasena(enlace.activacion ? 'Contraseña' : 'Nueva contraseña', errores)
  ].join('\n');

  return pagina(
    titulo,
    `${icono('candado')}
<h1>${titulo}</h1>
<p>${presentacion}</p>
${formulario(accion, token, campos, botonEnviar(boton))}${aviso}`,
    { conFormulario: true }
  );
};

const resultados: Record<
  ResultadoEnlace,
  { titulo: string; mensaje: string; icono?: Icono; abrirApp?: false }
> = {
  'correo-verificado': {
    titulo: 'Correo confirmado',
    mensaje:
      'Tu cuenta UBBike ya está activa. Abre la app e inicia sesión con tu correo y tu contraseña.'
  },
  'registro-completado': {
    titulo: 'Cuenta activada',
    mensaje:
      'Completaste tu registro. Vuelve a la app e inicia sesión con tu correo institucional y la contraseña que creaste.'
  },
  'cuenta-activada': {
    titulo: 'Cuenta activada',
    mensaje:
      'Tu cuenta quedó lista. Vuelve a la app e inicia sesión con tu correo y la contraseña que acabas de crear.'
  },
  'contrasena-actualizada': {
    titulo: 'Contraseña actualizada',
    mensaje:
      'Tu nueva contraseña ya está activa y cerramos las sesiones abiertas en otros dispositivos. Vuelve a la app e inicia sesión con ella.'
  },
  'enlace-reenviado': {
    titulo: 'Revisa tu correo',
    mensaje:
      'Te enviamos un enlace nuevo para activar tu cuenta. Vence en 24 horas. Si no lo ves, revisa la carpeta de spam.',
    icono: 'correo',
    abrirApp: false
  },
  'eliminacion-solicitada': {
    titulo: 'Revisa tu correo',
    mensaje:
      'Si hay una cuenta UBBike con ese correo, te enviamos un enlace para eliminarla. Vence en 30 minutos. Si no lo ves, revisa la carpeta de spam.',
    icono: 'correo',
    abrirApp: false
  },
  'cuenta-eliminada': {
    titulo: 'Cuenta eliminada',
    mensaje:
      'Cerramos tu cuenta UBBike y te enviamos la confirmación a tu correo. Si quieres volver a usar la app, tendrás que registrarte otra vez.',
    abrirApp: false
  }
};

export const paginaResultado = (resultado: ResultadoEnlace): string => {
  const {
    titulo,
    mensaje,
    icono: iconoResultado = 'listo',
    abrirApp: conBoton
  } = resultados[resultado];
  const accion =
    conBoton === false
      ? ''
      : `
<a class="boton" href="${abrirApp}">Ingresar a UBBike</a>
<p class="nota">¿Estás en el computador? Abre la app UBBike en tu celular.</p>`;
  return pagina(
    titulo,
    `${icono(iconoResultado)}
<h1>${titulo}</h1>
<p>${mensaje}</p>${accion}`
  );
};

const formularioReenvio = (token: string) =>
  `
<form method="post" action="/enlaces/reenviar-verificacion" data-formulario>
<input type="hidden" name="token" value="${escaparHtml(token)}">
${botonEnviar('Enviarme un enlace nuevo')}
</form>`;

export const paginaError = (titulo: string, mensaje: string, reenviarToken?: string): string =>
  pagina(
    titulo,
    `${icono('alerta')}
<h1>${escaparHtml(titulo)}</h1>
<p>${escaparHtml(mensaje)}</p>${reenviarToken ? formularioReenvio(reenviarToken) : ''}`,
    { conFormulario: Boolean(reenviarToken) }
  );
