import { CustomHelpers } from 'joi';

const PALABRA = "[A-Za-zÀ-ÖØ-öø-ſ]+(?:['’-][A-Za-zÀ-ÖØ-öø-ſ]+)*";

export const NOMBRE_COMPLETO = new RegExp(`^${PALABRA}(?: ${PALABRA})+$`);

export const validarNombreCompleto = (valor: string, helpers: CustomHelpers) => {
  const limpio = valor.trim().replace(/\s+/g, ' ').replace(/’/g, "'");

  if (!NOMBRE_COMPLETO.test(limpio)) {
    return helpers.error('any.invalid');
  }

  return limpio;
};
