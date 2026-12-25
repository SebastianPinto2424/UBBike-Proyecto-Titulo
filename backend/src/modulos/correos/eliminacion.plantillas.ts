import { escaparHtml } from '../../comun/utilidades/html';
import {
  CORREO_SOPORTE,
  boton,
  envolverHtml,
  fechaLegible,
  pieHtml,
  pieTexto,
  saludoHtml,
  saludoTexto
} from './correo.formato';

export const crearCorreoEliminarCuenta = (
  nombre: string | undefined,
  enlace: string,
  minutosVigencia: number
) => ({
  asunto: 'Confirma la eliminación de tu cuenta UBBike',
  texto: `${saludoTexto(nombre)}

Recibimos una solicitud para eliminar tu cuenta UBBike y tus datos personales. Para revisarla y confirmarla, abre este enlace de un solo uso:
${enlace}

El enlace vence en ${minutosVigencia} minutos. Una vez confirmada, la eliminación no se puede deshacer.
Si no hiciste esta solicitud, ignora este correo. Tu cuenta seguirá igual.
${pieTexto({ antiPhishing: true })}`,
  html: envolverHtml(
    `
    <h2 style="color: #014898;">Confirma la eliminación de tu cuenta</h2>
    ${saludoHtml(nombre)}
    <p>Recibimos una solicitud para eliminar tu cuenta UBBike y tus datos personales.</p>
    ${boton(enlace, 'Revisar y eliminar mi cuenta')}
    <p>El enlace es de <strong>un solo uso</strong> y vence en <strong>${minutosVigencia} minutos</strong>. Una vez confirmada, la eliminación no se puede deshacer.</p>
    <p>Si no hiciste esta solicitud, ignora este correo. Tu cuenta seguirá igual.</p>
    ${pieHtml({ antiPhishing: true })}
  `,
    'Revisa y confirma la eliminación de tu cuenta UBBike.'
  )
});

export const crearCorreoCuentaEliminada = (
  nombre: string | undefined,
  diasConservacion: number
) => {
  const fecha = fechaLegible();
  const motivo =
    'Recibiste este correo porque esta dirección estaba asociada a una cuenta de UBBike.';
  const historial = `El historial mantiene tu nombre, tu RUT, tus bicicletas, tus solicitudes y tus incidencias durante ${diasConservacion} días para aclarar robos o reclamos. Después se borran de forma automática y solo quedan los movimientos, sin identificarte. Las copias de seguridad se borran a los 14 días.`;

  return {
    asunto: 'Eliminamos tu cuenta UBBike',
    texto: `${saludoTexto(nombre)}

Tu cuenta UBBike se eliminó el ${fecha}, como lo pediste. Ya borramos tu correo, tu contraseña, tus avisos y tus códigos QR.
${historial}

Si quieres volver a usar UBBike, regístrate otra vez en la app.
Si no pediste eliminar tu cuenta, escríbenos a ${CORREO_SOPORTE}.
${pieTexto({ motivo })}`,
    html: envolverHtml(
      `
    <h2 style="color: #014898;">Eliminamos tu cuenta</h2>
    ${saludoHtml(nombre)}
    <p>Tu cuenta UBBike se eliminó el <strong>${escaparHtml(fecha)}</strong>, como lo pediste. Ya borramos tu correo, tu contraseña, tus avisos y tus códigos QR.</p>
    <p>${historial}</p>
    <p>Si quieres volver a usar UBBike, regístrate otra vez en la app. Si no pediste eliminar tu cuenta, escríbenos a <a href="mailto:${escaparHtml(CORREO_SOPORTE)}" style="color:#014898;">${escaparHtml(CORREO_SOPORTE)}</a>.</p>
    ${pieHtml({ motivo })}
  `,
      'Tu cuenta UBBike se eliminó, como lo pediste.'
    )
  };
};
