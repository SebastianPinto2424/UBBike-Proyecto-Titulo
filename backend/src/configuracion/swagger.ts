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

const opciones: swaggerJsdoc.Options = {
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
    servers: [
      {
        url: 'http://localhost:3000',
        description: 'Desarrollo local'
      }
    ],
    paths: {
      '/accesos/manual/reenviar-registro': {
        post: {
          tags: ['Accesos'],
          summary: 'Reenviar el enlace de registro parcial sin registrar un movimiento',
          security: [{ bearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['usuarioId'],
                  properties: { usuarioId: { type: 'string', format: 'uuid' } }
                }
              }
            }
          },
          responses: {
            200: { description: 'Enlace encolado para el correo registrado' },
            400: { description: 'Identificador inválido' },
            401: { description: 'Sesión inválida' },
            403: { description: 'Rol, turno o bicicletero no autorizado' },
            404: { description: 'Usuario inexistente' },
            409: { description: 'La cuenta no admite el reenvío' },
            429: { description: 'Debe esperar antes de reenviar' }
          }
        }
      },
      '/privacidad/cuenta': {
        delete: {
          tags: ['Privacidad'],
          summary: 'Eliminar la cuenta propia',
          security: [{ bearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['contrasena'],
                  properties: { contrasena: { type: 'string', format: 'password' } }
                }
              }
            }
          },
          responses: {
            200: {
              description:
                'Cuenta y sesiones cerradas. Los datos personales se borran a los 90 días'
            },
            400: { description: 'Contraseña ausente o incorrecta' },
            401: { description: 'Sesión inválida' },
            409: { description: 'Bicicleta dentro de un bicicletero o único administrador activo' },
            429: { description: 'Demasiados intentos fallidos' }
          }
        }
      }
    },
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
          properties: {
            message: { type: 'string', example: 'Descripcion del error' }
          }
        },
        Usuario: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            nombre: { type: 'string' },
            correo: { type: 'string', format: 'email' },
            rut: { type: 'string', nullable: true },
            rol: {
              type: 'string',
              enum: ['ESTUDIANTE', 'FUNCIONARIO', 'GUARDIA', 'ADMIN_CENTRAL', 'ADMINISTRADOR']
            },
            correoVerificado: { type: 'boolean' },
            registroParcial: { type: 'boolean' },
            cuentaActiva: { type: 'boolean' },
            creadoEn: { type: 'string', format: 'date-time' }
          }
        },
        Bicicleta: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            descripcion: { type: 'string' },
            marca: { type: 'string', nullable: true },
            modelo: { type: 'string', nullable: true },
            color: { type: 'string', nullable: true },
            aro: { type: 'string', nullable: true },
            numeroSerie: { type: 'string', nullable: true },
            fotoUrl: { type: 'string', nullable: true },
            activa: { type: 'boolean' },
            dentroBicicletero: { type: 'boolean' }
          }
        },
        Movimiento: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            tipo: { type: 'string', enum: ['INGRESO', 'RETIRO'] },
            estado: { type: 'string', enum: ['CONFIRMADO', 'DENEGADO'] },
            origen: { type: 'string', enum: ['QR', 'MANUAL'] },
            creadoEn: { type: 'string', format: 'date-time' },
            motivoDenegacion: { type: 'string', nullable: true },
            comentarioGuardia: { type: 'string', nullable: true }
          }
        },
        Notificacion: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            titulo: { type: 'string' },
            mensaje: { type: 'string' },
            tipo: { type: 'string' },
            leida: { type: 'boolean' },
            creadaEn: { type: 'string', format: 'date-time' }
          }
        },
        PaginacionCursor: {
          type: 'object',
          properties: {
            nextCursor: {
              type: 'string',
              nullable: true,
              description: 'ID para la siguiente pagina'
            }
          }
        }
      }
    },
    security: [{ bearerAuth: [] }],
    tags: [
      { name: 'Autenticacion', description: 'Registro, login, refresh token y perfil' },
      { name: 'QR', description: 'Generacion y validacion de codigos QR temporales' },
      { name: 'Accesos', description: 'Confirmacion y denegacion de movimientos' },
      { name: 'Bicicletas', description: 'Gestion de bicicletas del usuario' },
      { name: 'Bicicleteros', description: 'Consulta de bicicleteros disponibles' },
      { name: 'Historial', description: 'Historial de movimientos' },
      { name: 'Notificaciones', description: 'Notificaciones del usuario' },
      { name: 'Incidencias', description: 'Reporte y gestion de incidencias' },
      { name: 'Solicitudes Guardia', description: 'Solicitudes de asistencia de guardia' },
      { name: 'Privacidad', description: 'Eliminación de la cuenta propia' }
    ]
  },
  apis: ['./src/modulos/**/*.rutas.ts', './src/modulos/**/*.controlador.ts']
};

export const especificacionSwagger = swaggerJsdoc(opciones);
