import type { Description, Schema } from 'joi';

export type EsquemaOpenApi = Record<string, unknown>;

type ReglaDescrita = { name: string; args?: Record<string, unknown> };

const tiposPorJoi: Record<string, EsquemaOpenApi> = {
  string: { type: 'string' },
  boolean: { type: 'boolean' },
  number: { type: 'number' },
  array: { type: 'array' },
  object: { type: 'object' }
};

const camposConContrasena = new Set(['contrasena', 'confirmacion']);

const limitesPorTipo: Record<string, { min: string; max: string }> = {
  string: { min: 'minLength', max: 'maxLength' },
  number: { min: 'minimum', max: 'maximum' },
  array: { min: 'minItems', max: 'maxItems' },
  object: { min: 'minProperties', max: 'maxProperties' }
};

const leerPatron = (regla: ReglaDescrita) =>
  String(regla.args?.regex ?? '')
    .replace(/^\//, '')
    .replace(/\/[a-z]*$/, '');

const convertirRegla = (tipo: string, regla: ReglaDescrita): EsquemaOpenApi => {
  if (regla.name === 'min' || regla.name === 'max') {
    return { [limitesPorTipo[tipo][regla.name]]: regla.args?.limit };
  }
  if (regla.name === 'integer') return { type: 'integer' };
  if (regla.name === 'guid') return { format: 'uuid' };
  if (regla.name === 'email') return { format: 'email' };
  if (regla.name === 'pattern') return { pattern: leerPatron(regla) };
  return {};
};

const leerValoresPermitidos = (descripcion: Description): EsquemaOpenApi => {
  const valores = (descripcion.allow ?? []) as unknown[];
  const fijos = valores.filter((valor) => typeof valor === 'string' || typeof valor === 'number');
  const soloEstosValores = (descripcion.flags as { only?: boolean } | undefined)?.only;

  return {
    ...(valores.includes(null) ? { nullable: true } : {}),
    ...(soloEstosValores && fijos.length ? { enum: fijos } : {})
  };
};

const leerAlternativas = (descripcion: Description): Description[] =>
  (descripcion.whens ?? descripcion.matches ?? []).flatMap(
    (caso: { then?: Description; otherwise?: Description; schema?: Description }) =>
      [caso.then, caso.otherwise, caso.schema].filter((opcion): opcion is Description =>
        Boolean(opcion)
      )
  );

const esObligatorio = (descripcion: Description) =>
  (descripcion.flags as { presence?: string } | undefined)?.presence === 'required';

const textosDependencia: Record<string, string> = {
  or: 'Requiere al menos uno de estos campos: ',
  and: 'Estos campos se indican juntos: '
};

const leerDependencias = (descripcion: Description): EsquemaOpenApi => {
  const textos = ((descripcion.dependencies ?? []) as { rel: string; peers: string[] }[])
    .filter(({ rel }) => rel in textosDependencia)
    .map(({ rel, peers }) => `${textosDependencia[rel]}${peers.join(', ')}.`);

  return textos.length ? { description: textos.join(' ') } : {};
};

const convertirDescripcion = (descripcion: Description, campo = ''): EsquemaOpenApi => {
  const alternativas = leerAlternativas(descripcion);
  if (alternativas.length) {
    return { anyOf: alternativas.map((opcion) => convertirDescripcion(opcion, campo)) };
  }

  const tipo = descripcion.type ?? 'any';
  const claves = Object.entries((descripcion.keys ?? {}) as Record<string, Description>);
  const obligatorios = claves.filter(([, valor]) => esObligatorio(valor)).map(([clave]) => clave);
  const predeterminado = (descripcion.flags as { default?: unknown } | undefined)?.default;

  return Object.assign(
    {},
    tiposPorJoi[tipo],
    ...((descripcion.rules ?? []) as ReglaDescrita[]).map((regla) => convertirRegla(tipo, regla)),
    leerValoresPermitidos(descripcion),
    leerDependencias(descripcion),
    camposConContrasena.has(campo) ? { format: 'password' } : {},
    predeterminado !== undefined && tipo !== 'object' ? { default: predeterminado } : {},
    descripcion.items ? { items: convertirDescripcion(descripcion.items[0]) } : {},
    claves.length
      ? {
          properties: Object.fromEntries(
            claves.map(([clave, valor]) => [clave, convertirDescripcion(valor, clave)])
          )
        }
      : {},
    obligatorios.length ? { required: obligatorios } : {}
  );
};

export const convertirEsquema = (esquema: Schema): EsquemaOpenApi =>
  convertirDescripcion(esquema.describe());

export const convertirParametros = (esquema: Schema, ubicacion: 'path' | 'query') => {
  const { properties = {}, required = [] } = convertirEsquema(esquema) as {
    properties?: Record<string, EsquemaOpenApi>;
    required?: string[];
  };

  return Object.entries(properties).map(([nombre, schema]) => ({
    name: nombre,
    in: ubicacion,
    required: ubicacion === 'path' || required.includes(nombre),
    schema
  }));
};
