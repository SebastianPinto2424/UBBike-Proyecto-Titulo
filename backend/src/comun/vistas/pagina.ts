import { entorno } from '../../configuracion/entorno';
import { escaparHtml } from '../utilidades/html';
import { logoPagina, scriptFormulario } from './recursos';

export type Icono =
  'correo' | 'candado' | 'persona' | 'listo' | 'alerta' | 'escudo' | 'documento' | 'ayuda';

type OpcionesPagina = {
  conFormulario?: boolean;
  documento?: boolean;
};

const trazosIcono: Record<Icono, string> = {
  correo:
    'M20 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4-8 5-8-5V6l8 5 8-5v2z',
  candado:
    'M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2z',
  persona:
    'M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z',
  listo:
    'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z',
  alerta:
    'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z',
  escudo:
    'M12 1 3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm-2 16-4-4 1.41-1.41L10 14.17l6.59-6.59L18 9l-8 8z',
  documento:
    'M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z',
  ayuda:
    'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 17h-2v-2h2v2zm2.07-7.75-.9.92C13.45 12.9 13 13.5 13 15h-2v-.5c0-1.1.45-2.1 1.17-2.83l1.24-1.26c.37-.36.59-.86.59-1.41 0-1.1-.9-2-2-2s-2 .9-2 2H8c0-2.21 1.79-4 4-4s4 1.79 4 4c0 .88-.36 1.68-.93 2.25z'
};

const tonoIcono: Record<Icono, 'info' | 'exito' | 'peligro'> = {
  correo: 'info',
  candado: 'info',
  persona: 'info',
  listo: 'exito',
  alerta: 'peligro',
  escudo: 'info',
  documento: 'info',
  ayuda: 'info'
};

const estilos = `
*{box-sizing:border-box}
[hidden]{display:none!important}
body{margin:0;min-height:100vh;background:#F3F7FB;color:#0B2F4A;font-family:Roboto,"Segoe UI",system-ui,-apple-system,sans-serif;-webkit-text-size-adjust:100%}
main{max-width:460px;margin:0 auto;padding:32px 20px 24px;overflow-wrap:anywhere}
.marca{text-align:center;margin-bottom:22px}
.marca img{display:block;height:68px;width:auto;margin:0 auto}
.tarjeta{background:#FFFFFF;border:1px solid #D7E4EF;border-radius:8px;box-shadow:0 1px 3px rgba(11,47,74,.08);padding:28px 22px}
.icono{width:64px;height:64px;margin:0 auto 14px;border-radius:50%;display:flex;align-items:center;justify-content:center}
.icono svg{width:34px;height:34px;fill:currentColor}
.icono.info{background:#EAF5FF;color:#0B83BD}
.icono.exito{background:#E3F4EE;color:#008866}
.icono.peligro{background:#FDE8E8;color:#E41B1A}
h1{margin:0 0 10px;text-align:center;font-size:24px;font-weight:900;color:#0B2F4A}
p{margin:0 0 16px;line-height:1.5;color:#35506A;text-align:center}
a{color:#0B6FA1}
strong{color:#0B2F4A}
.grupo{margin-top:24px}
.campo{position:relative}
.campo input{display:block;width:100%;height:48px;margin:0;padding:0 19px 0 51px;border:1px solid #0B2F4A;border-radius:15px;background:#FFFFFF;color:#0B2F4A;font:inherit;font-size:16px;outline:0;-webkit-appearance:none;appearance:none}
.campo.con-alternar input{padding-right:51px}
.campo input::-ms-reveal,.campo input::-ms-clear{display:none}
.campo input:focus{box-shadow:inset 0 0 0 1px #0B2F4A}
.campo input:-webkit-autofill{-webkit-box-shadow:inset 0 0 0 48px #FFFFFF;-webkit-text-fill-color:#0B2F4A}
.campo label{position:absolute;top:24px;left:52px;max-width:calc(100% - 104px);padding:0;transform:translateY(-50%);color:#9E9E9E;font-size:16px;line-height:16px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;pointer-events:none;transition:top .167s,left .167s,padding .167s,font-size .167s,color .167s}
.campo input:focus+label,.campo input:not(:placeholder-shown)+label{top:0;left:20px;max-width:calc(100% - 40px);padding:0 4px;background:#FFFFFF;color:#0B83BD;font-size:12px;line-height:12px;font-weight:800}
.prefijo{position:absolute;top:12px;left:12px;width:24px;height:24px;fill:#0B83BD;pointer-events:none}
.alternar{position:absolute;top:0;right:0;width:48px;height:48px;padding:12px;border:0;border-radius:50%;background:transparent;color:#0B2F4A;cursor:pointer}
.alternar svg{display:block;width:24px;height:24px;fill:currentColor}
.alternar:focus-visible{outline:2px solid #0B83BD;outline-offset:-6px}
.ayuda,.error{margin:4px 0 0;padding:0 24px;font-size:12px;line-height:16px;text-align:left}
.ayuda{display:none;color:#35506A}
.grupo:focus-within .ayuda{display:block}
.grupo.invalido .ayuda{display:none}
.error{color:#E41B1A}
.grupo.invalido input{border-color:#E41B1A}
.grupo.invalido input:focus{box-shadow:inset 0 0 0 1px #E41B1A}
.grupo.invalido .alternar{color:#E41B1A}
.boton{display:block;width:100%;margin-top:26px;padding:15px 40px;border:0;border-radius:15px;background:#0B83BD;color:#FFFFFF;font:inherit;font-size:16px;font-weight:700;line-height:20px;text-align:center;text-decoration:none;cursor:pointer}
.boton:disabled{background:#9E9E9E;cursor:default}
.boton:focus-visible{outline:3px solid #0E2236;outline-offset:2px}
.boton.peligro{background:#C81816}
.girando{display:none;width:18px;height:18px;margin:1px auto;border:2px solid rgba(255,255,255,.35);border-top-color:#FFFFFF;border-radius:50%;animation:girar .8s linear infinite}
.cargando .texto{display:none}
.cargando .girando{display:block}
@keyframes girar{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion:reduce){.campo label{transition:none}}
.nota{margin:14px 0 0;font-size:13px}
footer{margin-top:20px;text-align:center;font-size:12px;line-height:1.6;color:#35506A}
ul,ol{margin:0 0 16px;padding-left:22px;line-height:1.5;color:#35506A;text-align:left}
li{margin:0 0 8px}
.documento{max-width:760px}
h2{margin:28px 0 10px;font-size:18px;font-weight:800;line-height:1.3;color:#0B2F4A}
.documento h3{margin:18px 0 6px;font-size:15px;font-weight:700;line-height:1.4;color:#0B2F4A}
.documento p{text-align:left}
.documento .fecha{text-align:center;font-size:13px}
`;

export const correoPartible = (correo: string) => escaparHtml(correo).replace('@', '@<wbr>');

export const enlaceCorreo = (correo: string) =>
  `<a href="mailto:${escaparHtml(correo)}">${correoPartible(correo)}</a>`;

export const lista = (elementos: readonly string[], etiqueta: 'ul' | 'ol' = 'ul') =>
  `<${etiqueta}>
${elementos.map((elemento) => `<li>${elemento}</li>`).join('\n')}
</${etiqueta}>`;

export const icono = (nombre: Icono) =>
  `<div class="icono ${tonoIcono[nombre]}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${trazosIcono[nombre]}"/></svg></div>`;

const robots = (documento: boolean) =>
  documento ? '' : '\n<meta name="robots" content="noindex, nofollow">';

export const pagina = (
  titulo: string,
  contenido: string,
  { conFormulario = false, documento = false }: OpcionesPagina = {}
): string => `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">${robots(documento)}
<meta name="theme-color" content="#F3F7FB">
<title>${escaparHtml(titulo)} · UBBike</title>
<style>${estilos}</style>${conFormulario ? `\n<script src="${scriptFormulario}" defer></script>` : ''}
</head>
<body>
<main${documento ? ' class="documento"' : ''}>
<div class="marca"><img src="${logoPagina}" alt="UBBike" width="198" height="68"></div>
<section class="tarjeta">
${contenido}
</section>
<footer>¿Necesitas ayuda? Escríbenos a ${correoPartible(entorno.correo.soporte)}<br><a href="/privacidad/terminos">Términos de uso</a> · <a href="/privacidad">Política de privacidad</a> · <a href="/soporte">Ayuda</a></footer>
</main>
</body>
</html>`;

export const paginaAviso = (titulo: string, mensaje: string): string =>
  pagina(
    titulo,
    `${icono('alerta')}
<h1>${escaparHtml(titulo)}</h1>
<p>${escaparHtml(mensaje)}</p>`
  );
