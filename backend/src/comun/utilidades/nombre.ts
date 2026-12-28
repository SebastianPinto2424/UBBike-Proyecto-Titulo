import { CustomHelpers } from 'joi';

const LETRA = '[A-Za-zÀ-ÖØ-öø-ſ]';
const PALABRA = `${LETRA}+(?:['’-]${LETRA}+)*`;

const enMayusculaOMinuscula = (palabra: string) =>
  palabra.replace(/./g, (letra) => `[${letra.toUpperCase()}${letra}]`);

const ENLACES = ['de', 'del', 'la', 'las', 'los', 'san', 'santa', 'y'].map(enMayusculaOMinuscula);
const ENLACE_O_INICIAL = `(?:${ENLACES.join('|')}|${LETRA})`;
const PALABRA_PROPIA = `(?!${ENLACE_O_INICIAL}(?: |$))${PALABRA}`;

export const NOMBRE_COMPLETO = new RegExp(
  `^(?!${LETRA} )${PALABRA}(?: ${ENLACE_O_INICIAL})*(?: ${PALABRA_PROPIA}(?: ${ENLACE_O_INICIAL})*){2,}$`
);

export const MENSAJE_NOMBRE_COMPLETO =
  'Ingresa el nombre completo, con los dos apellidos y solo con letras';

export const validarNombreCompleto = (valor: string, helpers: CustomHelpers) => {
  const limpio = valor.trim().replace(/\s+/g, ' ').replace(/’/g, "'");

  if (!NOMBRE_COMPLETO.test(limpio)) {
    return helpers.error('any.invalid');
  }

  return limpio;
};
