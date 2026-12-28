import Joi from 'joi';
import {
  convertirEsquema,
  convertirParametros
} from '../../src/comun/documentacion/esquema-openapi';
import {
  accesos,
  formatos,
  objeto,
  reunirDocumentacion,
  tipos
} from '../../src/comun/documentacion/documentacion-modulo';

describe('conversión de validaciones Joi a OpenAPI', () => {
  it('conserva tipos, límites, formatos y campos obligatorios', () => {
    const esquema = Joi.object({
      id: Joi.string().uuid().required(),
      correo: Joi.string().email().max(160),
      contrasena: Joi.string().min(12).required(),
      cantidad: Joi.number().integer().min(1).max(5).default(2),
      clave: Joi.string().pattern(/^[a-z]+$/i),
      nota: Joi.string().allow('', null),
      estado: Joi.string().valid('ABIERTA', 'CERRADA'),
      fotos: Joi.array().items(Joi.string().max(10)).max(3)
    });

    expect(convertirEsquema(esquema)).toEqual({
      type: 'object',
      required: ['id', 'contrasena'],
      properties: {
        id: { type: 'string', format: 'uuid' },
        correo: { type: 'string', format: 'email', maxLength: 160 },
        contrasena: { type: 'string', format: 'password', minLength: 12 },
        cantidad: { type: 'integer', minimum: 1, maximum: 5, default: 2 },
        clave: { type: 'string', pattern: '^[a-z]+$' },
        nota: { type: 'string', nullable: true },
        estado: { type: 'string', enum: ['ABIERTA', 'CERRADA'] },
        fotos: { type: 'array', maxItems: 3, items: { type: 'string', maxLength: 10 } }
      }
    });
  });

  it('describe las condiciones y los campos relacionados', () => {
    const esquema = Joi.object({
      denegar: Joi.boolean(),
      motivo: Joi.when('denegar', {
        is: true,
        then: Joi.string().min(3).required(),
        otherwise: Joi.string()
      }),
      correo: Joi.string(),
      rut: Joi.string(),
      latitud: Joi.number(),
      longitud: Joi.number()
    })
      .or('correo', 'rut')
      .and('latitud', 'longitud');

    expect(convertirEsquema(esquema)).toMatchObject({
      description:
        'Requiere al menos uno de estos campos: correo, rut. ' +
        'Estos campos se indican juntos: latitud, longitud.',
      properties: { motivo: { anyOf: [{ type: 'string', minLength: 3 }, { type: 'string' }] } }
    });
  });

  it('exige siempre los parámetros de la ruta y solo los obligatorios de la consulta', () => {
    const esquema = Joi.object({ id: Joi.string(), token: Joi.string().required() });

    expect(convertirParametros(esquema, 'path').map(({ required }) => required)).toEqual([
      true,
      true
    ]);
    expect(convertirParametros(esquema, 'query').map(({ required }) => required)).toEqual([
      false,
      true
    ]);
    expect(convertirParametros(Joi.object(), 'query')).toEqual([]);
  });
});

describe('documentación de un módulo', () => {
  const { paths, schemas, tags } = reunirDocumentacion([
    {
      etiqueta: 'Ejemplos',
      descripcion: 'Módulo de ejemplo',
      base: '/ejemplos',
      operaciones: [
        {
          metodo: 'get',
          ruta: '/',
          resumen: 'Ver la página',
          acceso: accesos.publico,
          exito: { descripcion: 'Página', contenido: tipos.texto, formato: formatos.pagina }
        },
        {
          metodo: 'post',
          ruta: '/',
          resumen: 'Crear',
          acceso: accesos.administrador,
          cuerpo: Joi.object({ nombre: Joi.string() }),
          exito: { codigo: 201, descripcion: 'Creado', contenido: objeto({ id: tipos.id }) },
          errores: { 409: 'Repetido' }
        }
      ]
    }
  ]);

  it('agrupa los métodos de una misma ruta', () => {
    expect(Object.keys(paths)).toEqual(['/ejemplos']);
    expect(Object.keys(paths['/ejemplos'])).toEqual(['get', 'post']);
    expect(schemas).toEqual({});
    expect(tags).toEqual([{ name: 'Ejemplos', description: 'Módulo de ejemplo' }]);
  });

  it('agrega los errores comunes según el acceso y los datos recibidos', () => {
    const { get, post } = paths['/ejemplos'] as Record<
      string,
      { security: unknown[]; responses: Record<string, unknown> }
    >;

    expect(get.security).toEqual([]);
    expect(Object.keys(get.responses)).toEqual(['200']);
    expect(post.security).toEqual([{ bearerAuth: [] }]);
    expect(Object.keys(post.responses)).toEqual(['201', '400', '401', '403', '409']);
  });
});
