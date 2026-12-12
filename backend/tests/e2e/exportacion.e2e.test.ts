import request from 'supertest';
import { randomUUID } from 'node:crypto';
import ExcelJS from 'exceljs';
import {
  crearClientePruebas,
  limpiarDatos,
  prepararBaseDatosPruebas,
  urlBaseDatosPruebas
} from './apoyo/base-datos-real';
import { prisma as apiPrisma } from '../../src/configuracion/prisma';
import { aplicacion } from '../../src/aplicacion';
import { cerrarRedis } from '../../src/configuracion/redis';
import { crearTokenSesion } from '../../src/modulos/autenticacion/autenticacion.tokens';
import { TipoMovimiento } from '../../src/modulos/historial/tipo-movimiento';
import { RolUsuario } from '../../src/modulos/usuarios/rol-usuario';

const prisma = crearClientePruebas(urlBaseDatosPruebas);
beforeAll(prepararBaseDatosPruebas);
beforeEach(() => limpiarDatos(prisma));
afterAll(async () => {
  await prisma.$disconnect();
  await apiPrisma.$disconnect();
  await cerrarRedis();
});

const usuario = (rol: RolUsuario, nombre: string) =>
  prisma.usuario.create({
    data: {
      nombre,
      correo: `${randomUUID()}@ubiobio.cl`,
      contrasenaHash: 'hash-solo-pruebas',
      correoVerificado: true,
      cuentaActiva: true,
      rol
    }
  });

const escenario = async (cantidadMovimientos: number) => {
  const [central, guardia, persona] = await Promise.all([
    usuario(RolUsuario.ADMIN_CENTRAL, 'Carla Central Pruebas Exportación'),
    usuario(RolUsuario.GUARDIA, 'Gustavo Guardia Pruebas Turno'),
    usuario(RolUsuario.ESTUDIANTE, 'Elisa Estudiante Pruebas Bío')
  ]);
  const bicicletero = await prisma.bicicletero.create({
    data: { nombre: 'Bicicletero de exportación', ubicacion: 'Laboratorio aislado', capacidad: 5 }
  });
  const bicicleta = await prisma.bicicleta.create({
    data: { usuarioId: persona.id, descripcion: 'Bici de exportación \u{1F6B2}', activa: true }
  });
  await prisma.movimiento.createMany({
    data: Array.from({ length: cantidadMovimientos }, (_, indice) => ({
      bicicletaId: bicicleta.id,
      usuarioId: persona.id,
      bicicleteroId: bicicletero.id,
      validadoPorGuardiaId: guardia.id,
      tipo: indice % 2 ? TipoMovimiento.RETIRO : TipoMovimiento.INGRESO
    }))
  });
  const token = `Bearer ${crearTokenSesion(central.id, central.rol, central.versionSesion)}`;
  return { central, guardia, persona, bicicleta, bicicletero, token };
};

const descargar = (ruta: string, token: string) =>
  request(aplicacion)
    .get(ruta)
    .set('Authorization', token)
    .buffer(true)
    .parse((respuesta, terminar) => {
      const partes: Buffer[] = [];
      respuesta.on('data', (parte: Buffer) => partes.push(parte));
      respuesta.on('end', () => terminar(null, Buffer.concat(partes)));
    });

describe('exportacion del historial sobre PostgreSQL aislado', () => {
  it('central descarga el PDF solo con los movimientos del filtro y lo audita', async () => {
    const { central, guardia, persona, bicicleta, bicicletero, token } = await escenario(3);
    const [otroGuardia, otroBicicletero] = await Promise.all([
      usuario(RolUsuario.GUARDIA, 'Olga Otra Guardia Pruebas'),
      prisma.bicicletero.create({
        data: { nombre: 'Otro bicicletero', ubicacion: 'Laboratorio vecino', capacidad: 5 }
      })
    ]);
    const mismaBicicleta = {
      bicicletaId: bicicleta.id,
      usuarioId: persona.id,
      tipo: TipoMovimiento.INGRESO
    };
    await prisma.movimiento.createMany({
      data: [
        { ...mismaBicicleta, bicicleteroId: otroBicicletero.id, validadoPorGuardiaId: guardia.id },
        { ...mismaBicicleta, bicicleteroId: bicicletero.id, validadoPorGuardiaId: otroGuardia.id }
      ]
    });

    const respuesta = await descargar(
      `/historial/exportar-pdf?bicicleteroId=${bicicletero.id}&guardiaId=${guardia.id}`,
      token
    );

    expect(respuesta.status).toBe(200);
    expect(respuesta.headers['content-type']).toBe('application/pdf');
    expect((respuesta.body as Buffer).subarray(0, 5).toString()).toBe('%PDF-');
    const eventos = await prisma.auditoriaEvento.findMany({
      where: { accion: 'HISTORIAL_EXPORTADO' }
    });
    expect(eventos).toHaveLength(1);
    expect(eventos[0]).toMatchObject({
      actorUsuarioId: central.id,
      entidad: 'movimientos',
      datos: {
        formato: 'PDF',
        total: 3,
        filtros: { bicicleteroId: bicicletero.id, guardiaId: guardia.id }
      }
    });
  });

  it('sobre 1.000 movimientos el PDF pide acotar y el Excel los entrega todos', async () => {
    const { token } = await escenario(1001);

    const pdf = await request(aplicacion)
      .get('/historial/exportar-pdf')
      .set('Authorization', token);
    expect(pdf.status).toBe(400);
    expect(pdf.body.message).toBe(
      'El PDF admite hasta 1.000 movimientos. Acota los filtros o exporta a Excel.'
    );

    const excel = await descargar('/historial/exportar-excel', token);
    expect(excel.status).toBe(200);
    const libro = new ExcelJS.Workbook();
    await libro.xlsx.load(excel.body as unknown as Parameters<typeof libro.xlsx.load>[0]);
    expect(libro.getWorksheet('Movimientos')!.rowCount).toBe(1002);

    const formatos = await prisma.auditoriaEvento.findMany({
      where: { accion: 'HISTORIAL_EXPORTADO' },
      select: { datos: true }
    });
    expect(formatos).toEqual([{ datos: { formato: 'EXCEL', total: 1001, filtros: {} } }]);
  });
});
