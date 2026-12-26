import {
  expresionesProhibidas,
  palabrasProhibidas
} from '../../src/comun/contenido/palabras-prohibidas';
import { tienePalabrasProhibidas } from '../../src/comun/contenido/texto-permitido';

describe('tienePalabrasProhibidas', () => {
  it.each([
    'Intentaron robar mi bicicleta y me amenazaron con un arma',
    'La perra del campus mordió la rueda negra',
    'Hay un cono en la entrada desde el año pasado',
    'El vehículo pasó por el círculo y chocó un artículo',
    'La disputa por el computador llegó a la imputada',
    'Mérida roja, aro 27.5, con la pintura rajada',
    'Bicicletero de calle Concha y Toro, al lado de Gay',
    'Traje un pico y una pala por $5.000',
    ''
  ])('acepta «%s»', (texto) => {
    expect(tienePalabrasProhibidas(texto)).toBe(false);
  });

  it.each([
    ['una palabra dentro de la frase', 'El guardia es un idiota y no abre'],
    ['mayúsculas y tildes', 'ESTÚPIDO sistema, IMBÉCIL'],
    ['plurales', 'Son unos imbéciles'],
    ['signos pegados', '¡¡mierda!!'],
    ['letras repetidas', 'Mieeeerda de candado'],
    ['números y signos en lugar de letras', 'El soporte es una m13rd@'],
    ['números al lado de la palabra', 'puta123'],
    ['letras con otro formato', '\u{1D5FD}\u{1D602}\u{1D601}\u{1D5EE}'],
    ['la letra ñ', 'Coño, otra vez cerrado'],
    ['formas chilenas', 'Weón culiao'],
    ['palabras en inglés', 'What the fuck'],
    ['expresiones de varias palabras', 'La concha de tu madre']
  ])('detecta %s', (_caso, texto) => {
    expect(tienePalabrasProhibidas(texto)).toBe(true);
  });

  it('reconoce cada palabra y expresión de la lista', () => {
    const sinReconocer = [...palabrasProhibidas, ...expresionesProhibidas].filter(
      (entrada) => !tienePalabrasProhibidas(entrada)
    );

    expect(sinReconocer).toEqual([]);
  });
});
