import { escaparHtml } from '../utilidades/html';
import type { ReglaCampo } from '../utilidades/regla-campo';

export const trazosCampo = {
  persona:
    'M12 5.9c1.16 0 2.1.94 2.1 2.1s-.94 2.1-2.1 2.1S9.9 9.16 9.9 8s.94-2.1 2.1-2.1m0 9c2.97 0 6.1 1.46 6.1 2.1v1.1H5.9V17c0-.64 3.13-2.1 6.1-2.1M12 4C9.79 4 8 5.79 8 8s1.79 4 4 4 4-1.79 4-4-1.79-4-4-4zm0 9c-2.67 0-8 1.34-8 4v3h16v-3c0-2.66-5.33-4-8-4z',
  candado:
    'M12 17c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm6-9h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zM8.9 6c0-1.71 1.39-3.1 3.1-3.1s3.1 1.39 3.1 3.1v2H8.9V6zM18 20H6V10h12v10z',
  correo:
    'M22 6c0-1.1-.9-2-2-2H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6zm-2 0-8 5-8-5h16zm0 12H4V8l8 5 8-5v10z',
  ver: 'M12 6c3.79 0 7.17 2.13 8.82 5.5C19.17 14.87 15.79 17 12 17s-7.17-2.13-8.82-5.5C4.83 8.13 8.21 6 12 6m0-2C7 4 2.73 7.11 1 11.5 2.73 15.89 7 19 12 19s9.27-3.11 11-7.5C21.27 7.11 17 4 12 4zm0 5c1.38 0 2.5 1.12 2.5 2.5S13.38 14 12 14s-2.5-1.12-2.5-2.5S10.62 9 12 9m0-2c-2.48 0-4.5 2.02-4.5 4.5S9.52 16 12 16s4.5-2.02 4.5-4.5S14.48 7 12 7z',
  ocultar:
    'M12 6c3.79 0 7.17 2.13 8.82 5.5-.59 1.22-1.42 2.27-2.41 3.12l1.41 1.41c1.39-1.23 2.49-2.77 3.18-4.53C21.27 7.11 17 4 12 4c-1.27 0-2.49.2-3.64.57l1.65 1.65C10.66 6.09 11.32 6 12 6zm-1.07 1.14L13 9.21c.57.25 1.03.71 1.28 1.28l2.07 2.07c.08-.34.14-.7.14-1.07C16.5 9.01 14.48 7 12 7c-.37 0-.72.05-1.07.14zM2.01 3.87l2.68 2.68C3.06 7.83 1.77 9.53 1 11.5 2.73 15.89 7 19 12 19c1.52 0 2.98-.29 4.32-.82l3.42 3.42 1.41-1.41L3.42 2.45 2.01 3.87zm7.5 7.5 2.61 2.61c-.04.01-.08.02-.12.02-1.38 0-2.5-1.12-2.5-2.5 0-.05.01-.08.01-.13zm-3.4-3.4 1.75 1.75c-.23.55-.36 1.15-.36 1.78 0 2.48 2.02 4.5 4.5 4.5.63 0 1.23-.13 1.77-.36l.98.98c-.88.24-1.8.38-2.75.38-3.79 0-7.17-2.13-8.82-5.5.7-1.43 1.72-2.61 2.93-3.53z'
};

const svg = (trazo: string, clase?: string, oculto = false) =>
  `<svg${clase ? ` class="${clase}"` : ''} viewBox="0 0 24 24" aria-hidden="true" focusable="false"${oculto ? ' hidden' : ''}><path d="${trazo}"/></svg>`;

export const atributosRegla = (regla: ReglaCampo) =>
  [
    `data-obligatorio="${escaparHtml(regla.mensajes.obligatorio)}"`,
    `data-maximo="${regla.maximo}"`,
    `data-mensaje-maximo="${escaparHtml(regla.mensajes.maximo)}"`,
    regla.minimo ? `data-minimo="${regla.minimo}"` : '',
    `data-patron="${escaparHtml(regla.patron.source)}"`,
    `data-mensaje-formato="${escaparHtml(regla.mensajes.formato)}"`,
    regla.normalizar ? 'data-normalizar' : ''
  ]
    .filter(Boolean)
    .join(' ');

const botonAlternar = (controla: string) =>
  `<button class="alternar" type="button" data-alternar aria-controls="${controla}" aria-label="Mostrar contraseña" title="Mostrar contraseña" hidden>${svg(trazosCampo.ver)}${svg(trazosCampo.ocultar, undefined, true)}</button>`;

type DatosCampo = {
  nombre: string;
  etiqueta: string;
  trazo: string;
  tipo: 'text' | 'password' | 'email';
  atributos: string;
  ayuda: string;
  valor?: string;
  error?: string;
  alternar?: string;
};

export const campo = ({
  nombre,
  etiqueta,
  trazo,
  tipo,
  atributos,
  ayuda,
  valor,
  error,
  alternar
}: DatosCampo) => {
  const id = `campo-${nombre}`;

  return `<div class="grupo${error ? ' invalido' : ''}">
<div class="campo${alternar ? ' con-alternar' : ''}">
${svg(trazo, 'prefijo')}
<input id="${id}" name="${nombre}" type="${tipo}" placeholder=" " required ${atributos} aria-describedby="${id}-ayuda ${id}-error"${error ? ' aria-invalid="true"' : ''}${valor ? ` value="${escaparHtml(valor)}"` : ''}>
<label for="${id}">${etiqueta}</label>${alternar ? `\n${botonAlternar(alternar)}` : ''}
</div>
<p class="ayuda" id="${id}-ayuda">${escaparHtml(ayuda)}</p>
<p class="error" id="${id}-error" role="alert"${error ? '' : ' hidden'}>${error ? escaparHtml(error) : ''}</p>
</div>`;
};

export const botonEnviar = (texto: string, clase = 'boton') =>
  `<button class="${clase}" type="submit"><span class="texto">${texto}</span><span class="girando" aria-hidden="true"></span></button>`;
