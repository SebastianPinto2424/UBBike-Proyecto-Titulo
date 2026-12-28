import type { ObjectSchema } from 'joi';
import { convertirEsquema, convertirParametros, type EsquemaOpenApi } from './esquema-openapi';

type Metodo = 'get' | 'post' | 'patch' | 'delete';

type RespuestaExitosa = {
  codigo?: number;
  descripcion: string;
  contenido?: EsquemaOpenApi;
  formato?: string;
};

export type OperacionDocumentada = {
  metodo: Metodo;
  ruta: string;
  resumen: string;
  acceso: string;
  parametros?: ObjectSchema;
  consulta?: ObjectSchema;
  cuerpo?: ObjectSchema;
  formatoCuerpo?: string;
  cuerpoOpcional?: boolean;
  exito: RespuestaExitosa;
  errores?: Record<number, string>;
};

export type DocumentacionModulo = {
  etiqueta: string;
  descripcion: string;
  base: string;
  esquemas?: Record<string, EsquemaOpenApi>;
  operaciones: OperacionDocumentada[];
};

export const accesos = {
  publico: 'Público',
  autenticado: 'Autenticado',
  guardia: 'Guardia y administrador',
  administracion: 'Administrador central y administrador',
  administrador: 'Administrador'
} as const;

export const formatos = {
  json: 'application/json',
  formulario: 'application/x-www-form-urlencoded',
  pagina: 'text/html'
} as const;

export const referencia = (nombre: string): EsquemaOpenApi => ({
  $ref: `#/components/schemas/${nombre}`
});

export const listaDe = (elemento: EsquemaOpenApi): EsquemaOpenApi => ({
  type: 'array',
  items: elemento
});

export const objeto = (propiedades: Record<string, EsquemaOpenApi>): EsquemaOpenApi => ({
  type: 'object',
  properties: propiedades
});

export const tipos = {
  texto: { type: 'string' },
  textoOpcional: { type: 'string', nullable: true },
  id: { type: 'string', format: 'uuid' },
  correo: { type: 'string', format: 'email' },
  fecha: { type: 'string', format: 'date-time' },
  fechaOpcional: { type: 'string', format: 'date-time', nullable: true },
  entero: { type: 'integer' },
  logico: { type: 'boolean' }
} satisfies Record<string, EsquemaOpenApi>;

export const opcionesDe = (valores: Record<string, string>, ...otros: string[]) => ({
  type: 'string',
  enum: [...Object.values(valores), ...otros]
});

export const conLimite = (descripcion: string) => ({
  429: descripcion,
  503: 'Servicio de sesión o de protección no disponible'
});

export const mensaje = objeto({ message: tipos.texto });

const unirRuta = (base: string, ruta: string) =>
  `${base}${ruta === '/' ? '' : ruta}`.replace(/:(\w+)/g, '{$1}');

const describirErrores = ({ acceso, errores, ...operacion }: OperacionDocumentada) => {
  const esPagina = operacion.exito.formato === formatos.pagina;
  const recibeDatos = operacion.cuerpo ?? operacion.consulta ?? operacion.parametros;
  const exigeSesion = acceso !== accesos.publico;
  const descripciones: Record<number, string> = {};
  if (recibeDatos && !esPagina) descripciones[400] = 'Datos inválidos';
  if (exigeSesion) descripciones[401] = 'Sesión ausente, inválida o expirada';
  if (exigeSesion && acceso !== accesos.autenticado) {
    descripciones[403] = 'El perfil no tiene permiso para esta operación';
  }
  Object.assign(descripciones, errores);

  const formato = esPagina ? formatos.pagina : formatos.json;
  const schema = esPagina ? tipos.texto : referencia('Error');

  return Object.fromEntries(
    Object.entries(descripciones).map(([codigo, description]) => [
      codigo,
      { description, content: { [formato]: { schema } } }
    ])
  );
};

const describirExito = ({ codigo = 200, descripcion, contenido, formato }: RespuestaExitosa) => ({
  [codigo]: {
    description: descripcion,
    ...(contenido ? { content: { [formato ?? formatos.json]: { schema: contenido } } } : {})
  }
});

const describirOperacion = (etiqueta: string, operacion: OperacionDocumentada) => ({
  tags: [etiqueta],
  summary: operacion.resumen,
  description: `Acceso: ${operacion.acceso}.`,
  security: operacion.acceso === accesos.publico ? [] : [{ bearerAuth: [] }],
  parameters: [
    ...(operacion.parametros ? convertirParametros(operacion.parametros, 'path') : []),
    ...(operacion.consulta ? convertirParametros(operacion.consulta, 'query') : [])
  ],
  ...(operacion.cuerpo
    ? {
        requestBody: {
          required: !operacion.cuerpoOpcional,
          content: {
            [operacion.formatoCuerpo ?? formatos.json]: {
              schema: convertirEsquema(operacion.cuerpo)
            }
          }
        }
      }
    : {}),
  responses: { ...describirExito(operacion.exito), ...describirErrores(operacion) }
});

export const reunirDocumentacion = (modulos: DocumentacionModulo[]) => {
  const paths: Record<string, Record<string, unknown>> = {};

  for (const { etiqueta, base, operaciones } of modulos) {
    for (const operacion of operaciones) {
      const ruta = unirRuta(base, operacion.ruta);
      paths[ruta] = {
        ...paths[ruta],
        [operacion.metodo]: describirOperacion(etiqueta, operacion)
      };
    }
  }

  return {
    paths,
    schemas: Object.assign({}, ...modulos.map(({ esquemas }) => esquemas ?? {})),
    tags: modulos.map(({ etiqueta, descripcion }) => ({ name: etiqueta, description: descripcion }))
  };
};
