import type { Express, Router } from 'express';
import request from 'supertest';
import { aplicacion } from '../../src/aplicacion';
import { crearEspecificacionSwagger } from '../../src/configuracion/swagger';
import { documentacionModulos } from '../../src/modulos/documentacion';

type Capa = {
  regexp: RegExp;
  route?: { path: string | string[]; methods: Record<string, boolean> };
  handle: { stack?: Capa[] };
};

type Especificacion = {
  paths: Record<string, Record<string, Record<string, unknown>>>;
  components: { schemas: Record<string, unknown> };
  tags: { name: string }[];
};

const especificacion = crearEspecificacionSwagger(documentacionModulos) as Especificacion;

const leerPrefijo = (capa: Capa) =>
  capa.regexp.source.replace('^\\/', '/').replace('\\/?(?=\\/|$)', '').replace(/\\/g, '');

const leerRutas = (capas: Capa[], prefijo = ''): string[] =>
  capas.flatMap((capa) => {
    if (capa.route) {
      const { path, methods } = capa.route;
      return [path].flat().flatMap((ruta) =>
        Object.keys(methods).map((metodo) => {
          const completa = `${prefijo}${ruta === '/' && prefijo ? '' : ruta}`;
          return `${metodo.toUpperCase()} ${completa.replace(/:(\w+)/g, '{$1}')}`;
        })
      );
    }
    return capa.handle.stack ? leerRutas(capa.handle.stack, prefijo + leerPrefijo(capa)) : [];
  });

const rutasReales = leerRutas((aplicacion as Express & { _router: Router })._router.stack as never)
  .filter((ruta) => !ruta.includes('/docs'))
  .sort();

const operaciones = Object.entries(especificacion.paths).flatMap(([ruta, metodos]) =>
  Object.entries(metodos).map(([metodo, detalle]) => ({
    nombre: `${metodo.toUpperCase()} ${ruta}`,
    ruta,
    detalle
  }))
);

const buscarReferencias = (valor: unknown): string[] => {
  if (!valor || typeof valor !== 'object') return [];
  return Object.entries(valor).flatMap(([clave, contenido]) =>
    clave === '$ref' ? [String(contenido)] : buscarReferencias(contenido)
  );
};

describe('documentación de la API', () => {
  it('describe exactamente las rutas que expone el servidor', () => {
    expect(rutasReales.length).toBeGreaterThan(70);
    expect(operaciones.map(({ nombre }) => nombre).sort()).toEqual(rutasReales);
  });

  it('cada operación tiene resumen, acceso, grupo conocido y una respuesta exitosa', () => {
    const grupos = especificacion.tags.map(({ name }) => name);

    for (const { detalle } of operaciones) {
      expect(detalle.summary).toEqual(expect.any(String));
      expect(detalle.description).toMatch(/^Acceso: .+\.$/);
      expect(grupos).toContain((detalle.tags as string[])[0]);
      expect(Object.keys(detalle.responses as object).some((codigo) => /^[23]/.test(codigo))).toBe(
        true
      );
    }
  });

  it('declara todos los parámetros de cada ruta', () => {
    for (const { ruta, detalle } of operaciones) {
      const esperados = [...ruta.matchAll(/\{(\w+)\}/g)].map(([, nombre]) => nombre);
      const declarados = ((detalle.parameters ?? []) as { name: string; in: string }[])
        .filter((parametro) => parametro.in === 'path')
        .map((parametro) => parametro.name);

      expect(declarados).toEqual(esperados);
    }
  });

  it('solo usa esquemas definidos', () => {
    const definidos = Object.keys(especificacion.components.schemas).map(
      (nombre) => `#/components/schemas/${nombre}`
    );
    const sinDefinir = buscarReferencias(especificacion).filter(
      (referencia) => !definidos.includes(referencia)
    );

    expect(sinDefinir).toEqual([]);
  });

  it('exige sesión en las mismas rutas que el servidor', async () => {
    const protegidas = operaciones.filter(({ detalle }) => (detalle.security as []).length > 0);
    const identificador = '3f0a5a0e-6a5b-4c8e-9a53-0d1f0a7b1c11';

    for (const { nombre, detalle } of protegidas) {
      const [metodo, ruta] = nombre.split(' ');
      const respuesta = await request(aplicacion)[
        metodo.toLowerCase() as 'get' | 'post' | 'patch' | 'delete'
      ](ruta.replace(/\{\w+\}/g, identificador));

      expect(`${nombre} ${respuesta.status}`).toBe(`${nombre} 401`);
      expect(detalle.responses).toHaveProperty('401');
    }
    expect(protegidas.length).toBeGreaterThan(50);
  });

  it('toma los campos y límites de las validaciones del servidor', () => {
    const { requestBody } = especificacion.paths['/autenticacion/registro'].post as {
      requestBody: { content: Record<string, { schema: Record<string, unknown> }> };
    };

    expect(requestBody.content['application/json'].schema).toMatchObject({
      type: 'object',
      required: ['nombre', 'rut', 'correo', 'contrasena'],
      properties: {
        correo: { type: 'string', format: 'email', maxLength: 160 },
        contrasena: { type: 'string', format: 'password', minLength: 12, maxLength: 72 }
      }
    });
  });

  it('publica la especificación en /docs.json', async () => {
    const respuesta = await request(aplicacion).get('/docs.json');

    expect(respuesta.status).toBe(200);
    expect(Object.keys(respuesta.body.paths)).toHaveLength(
      Object.keys(especificacion.paths).length
    );
  });
});
