import swaggerJsdoc from 'swagger-jsdoc';

type DocumentacionApi = {
  paths: Record<string, unknown>;
  schemas: Record<string, unknown>;
  tags: { name: string; description: string }[];
};

const estadoServidor = {
  type: 'object',
  properties: {
    status: { type: 'string', enum: ['ok', 'degradado'] },
    message: { type: 'string' },
    dependencias: {
      type: 'object',
      properties: { baseDatos: { type: 'boolean' }, redis: { type: 'boolean' } }
    }
  }
};

const consultarSalud = {
  get: {
    tags: ['Generales'],
    summary: 'Consultar el estado del servidor, PostgreSQL y Redis',
    description: 'Acceso: Público.',
    security: [],
    responses: {
      200: {
        description: 'Servidor operativo',
        content: { 'application/json': { schema: estadoServidor } }
      },
      503: {
        description: 'Alguna dependencia no está disponible',
        content: { 'application/json': { schema: estadoServidor } }
      }
    }
  }
};

export const crearEspecificacionSwagger = ({ paths, schemas, tags }: DocumentacionApi) =>
  swaggerJsdoc({
    definition: {
      openapi: '3.0.3',
      info: {
        title: 'UBBike API',
        version: '1.0.0',
        description:
          'API REST para el sistema de gestión de bicicleteros de la Universidad del Bío-Bío. ' +
          'Permite a estudiantes y funcionarios registrar sus bicicletas, generar códigos QR para ' +
          'ingresos y retiros, y solicitar asistencia de guardias.'
      },
      servers: [{ url: '/', description: 'Este servidor' }],
      paths: { '/salud': consultarSalud, '/health': consultarSalud, ...paths },
      components: {
        securitySchemes: {
          bearerAuth: {
            type: 'http',
            scheme: 'bearer',
            bearerFormat: 'JWT',
            description: 'Token JWT obtenido desde POST /autenticacion/login'
          }
        },
        schemas: {
          Error: {
            type: 'object',
            required: ['message'],
            properties: {
              message: { type: 'string', example: 'Descripción del error' },
              codigo: { type: 'string' },
              details: { type: 'array', items: { type: 'string' } }
            }
          },
          ...schemas
        }
      },
      security: [{ bearerAuth: [] }],
      tags: [{ name: 'Generales', description: 'Estado del servidor' }, ...tags]
    },
    apis: []
  });
