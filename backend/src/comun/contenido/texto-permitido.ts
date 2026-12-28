import type { CustomHelpers } from 'joi';
import { expresionesProhibidas, palabrasProhibidas } from './palabras-prohibidas';

const letrasPorSigno: Record<string, string> = {
  '0': 'o',
  '1': 'i',
  '3': 'e',
  '4': 'a',
  '5': 's',
  '7': 't',
  '@': 'a',
  $: 's'
};

const aMinusculasSinTildes = (texto: string) =>
  texto
    .normalize('NFKD')
    .toLowerCase()
    .replace(/(?<!n)\u0303|[\u0300-\u0302\u0304-\u036f]/g, '')
    .normalize('NFC');

const cambiarSignosPorLetras = (texto: string) =>
  texto.replace(/[013457@$]/g, (signo) => letrasPorSigno[signo]);

const separarPalabras = (texto: string) => texto.split(/[^a-zñ]+/).filter(Boolean);

const formasDePalabra = (palabra: string) =>
  [palabra, palabra.replace(/(.)\1+/g, '$1')].flatMap((forma) => [
    forma,
    forma.replace(/s$/, ''),
    forma.replace(/es$/, '')
  ]);

const incluyeProhibidas = (palabras: string[]) => {
  const frase = ` ${palabras.join(' ')} `;

  return (
    palabras.some((palabra) =>
      formasDePalabra(palabra).some((forma) => palabrasProhibidas.has(forma))
    ) || expresionesProhibidas.some((expresion) => frase.includes(` ${expresion} `))
  );
};

export const tienePalabrasProhibidas = (texto: string) => {
  const limpio = aMinusculasSinTildes(texto);

  return [limpio, cambiarSignosPorLetras(limpio)].some((lectura) =>
    incluyeProhibidas(separarPalabras(lectura))
  );
};

export const debeTenerLetra = (valor: string, helpers: CustomHelpers) =>
  /[A-Za-zÀ-ÖØ-öø-ſ]/.test(valor) ? valor : helpers.error('any.invalid');

export const sinPalabrasProhibidas = (campo: string) => (valor: string, helpers: CustomHelpers) =>
  tienePalabrasProhibidas(valor)
    ? helpers.message({
        custom: `Hay palabras que no se permiten en ${campo}. Cámbialas para continuar.`
      })
    : valor;
