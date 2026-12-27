import { existsSync } from 'node:fs';
import path from 'node:path';
import bcrypt from 'bcrypt';
import request from 'supertest';
import {
  crearClientePruebas,
  limpiarDatos,
  prepararBaseDatosPruebas,
  urlBaseDatosPruebas
} from './apoyo/base-datos-real';
import { aplicacion } from '../../src/aplicacion';
import { entorno } from '../../src/configuracion/entorno';
import { prisma as apiPrisma } from '../../src/configuracion/prisma';
import { cerrarRedis } from '../../src/configuracion/redis';
import { crearTokenSesion } from '../../src/modulos/autenticacion/autenticacion.tokens';
import { anonimizarCuentasVencidas } from '../../src/modulos/privacidad/anonimizacion-cuenta.servicio';
import { RolUsuario } from '../../src/modulos/usuarios/rol-usuario';

const prisma = crearClientePruebas(urlBaseDatosPruebas);
beforeAll(prepararBaseDatosPruebas);
beforeEach(() => limpiarDatos(prisma));
afterAll(async () => {
  await prisma.$disconnect();
  await apiPrisma.$disconnect();
  await cerrarRedis();
});

const clave = 'Bicicleta#2026ubb';
const contrasenaHash = bcrypt.hashSync(clave, 4);
const foto =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';

const ana = {
  nombre: 'Ana María Rojas Soto',
  correo: 'ana.rojas@alumnos.ubiobio.cl',
  rut: '11.111.111-1'
};
const berta = {
  nombre: 'Berta Elena Díaz Vera',
  correo: 'berta.diaz@alumnos.ubiobio.cl',
  rut: '22.222.222-2'
};
const pedro = {
  nombre: 'Pedro Pablo Soto Lagos',
  correo: 'pedro.soto@ubiobio.cl',
  rut: '12.345.678-5'
};
const carla = {
  nombre: 'Carla Inés Mora Paz',
  correo: 'carla.mora@ubiobio.cl',
  rut: '16.222.222-2'
};

const serieDe = (persona: typeof ana) => `SERIE-${persona.rut.replace(/\D/g, '')}`;

const crearCuenta = async (
  datos: typeof ana,
  rol: RolUsuario = RolUsuario.ESTUDIANTE,
  cambios: { registroParcial?: boolean; correoVerificado?: boolean } = {}
) => {
  const usuario = await prisma.usuario.create({
    data: { ...datos, rol, contrasenaHash, correoVerificado: true, ...cambios }
  });
  const sesion = `Bearer ${crearTokenSesion(usuario.id, usuario.rol, usuario.versionSesion)}`;
  return { id: usuario.id, sesion };
};

const enviar = (metodo: 'post' | 'delete' | 'get', ruta: string, sesion: string, cuerpo = {}) =>
  request(aplicacion)[metodo](ruta).set('Authorization', sesion).send(cuerpo);

const eliminarDesdeLaApp = (sesion: string, contrasena = clave) =>
  enviar('delete', '/privacidad/cuenta', sesion, { contrasena });

const registrarBicicleta = async (sesion: string, numeroSerie: string) => {
  const res = await enviar('post', '/bicicletas', sesion, {
    descripcion: `Urbana ${numeroSerie}`,
    marca: 'Trek',
    modelo: 'Marlin',
    color: 'Azul',
    aro: '29',
    numeroSerie,
    fotoUrl: foto
  });
  expect(res.status).toBe(201);
  return res.body.bicicleta ?? res.body;
};

const prepararTurno = async (guardiaId: string, nombre = 'Bicicletero Biblioteca') => {
  const bicicletero = await prisma.bicicletero.create({
    data: { nombre, ubicacion: 'Biblioteca', capacidad: 10 }
  });
  await prisma.asignacionGuardia.create({
    data: { guardiaId, bicicleteroId: bicicletero.id, iniciaEn: new Date() }
  });
  return bicicletero;
};

const mover = (sesionGuardia: string, correo: string, tipo: 'INGRESO' | 'RETIRO') =>
  enviar('post', '/accesos/manual', sesionGuardia, {
    correo,
    tipo,
    comentario: `Comentario sobre ${correo}`
  });

const ingresarPersonaNueva = (sesionGuardia: string, persona: typeof ana) =>
  enviar('post', '/accesos/manual', sesionGuardia, {
    ...persona,
    tipo: 'INGRESO',
    crearBicicletaNueva: true,
    bicicletaDescripcion: 'Urbana negra',
    bicicletaMarca: 'Trek',
    bicicletaModelo: 'Marlin',
    bicicletaColor: 'Negro',
    bicicletaAro: '29',
    bicicletaNumeroSerie: 'PRUEBA-002',
    bicicletaFotoUrl: foto
  });

const contenidoDeLaBase = async () => {
  const tablas = await prisma.$queryRaw<Array<{ tabla: string }>>`
    SELECT table_name::text AS tabla FROM information_schema.tables
    WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
      AND table_name NOT IN ('_prisma_migrations', 'entregas_pendientes')`;
  const filas = await Promise.all(
    tablas.map(({ tabla }) =>
      prisma.$queryRawUnsafe<Array<{ fila: string }>>(
        `SELECT to_jsonb(t)::text AS fila FROM "${tabla}" t`
      )
    )
  );
  return filas
    .flat()
    .map(({ fila }) => fila)
    .join('\n');
};

const pasarDias = (dias: number) =>
  prisma.usuario.updateMany({
    where: { eliminadoEn: { not: null } },
    data: { eliminadoEn: new Date(Date.now() - dias * 24 * 60 * 60 * 1000) }
  });

const vencerPlazo = async () => {
  await pasarDias(91);
  await anonimizarCuentasVencidas();
};

const archivoExiste = (carpeta: string, nombre: string) =>
  existsSync(path.join(entorno.archivos.directorioUploads, carpeta, nombre));

const usarConHistorial = async (
  persona: typeof ana,
  sesion: string,
  sesionGuardia: string,
  bicicleteroId: string
) => {
  const bicicleta = await registrarBicicleta(sesion, serieDe(persona));
  await mover(sesionGuardia, persona.correo, 'INGRESO').expect(201);
  await mover(sesionGuardia, persona.correo, 'RETIRO').expect(201);
  await enviar('post', '/solicitudes-guardia', sesion, {
    bicicleteroId,
    mensaje: `Necesito ayuda, soy ${persona.nombre}`
  }).expect(201);
  await enviar('post', '/incidencias', sesion, {
    bicicleteroId,
    bicicletaId: bicicleta.id,
    tipo: 'DANO_BICICLETA',
    descripcion: `Mi teléfono es el de ${persona.nombre}`,
    fotos: [foto]
  }).expect(201);
  await enviar('post', '/notificaciones/dispositivos', sesion, {
    token: `dispositivo-${persona.rut}-${'x'.repeat(40)}`,
    plataforma: 'android'
  });
  await enviar('post', '/qr/generar', sesion, { bicicletaId: bicicleta.id, bicicleteroId });
  return bicicleta;
};

const correosPara = async (para: string) =>
  (
    await prisma.entregaPendiente.findMany({
      where: { tipo: 'CORREO' },
      orderBy: { creadaEn: 'asc' }
    })
  )
    .map((entrega) => entrega.datos as { para: string; asunto: string; texto: string })
    .filter((datos) => datos.para === para);

describe('eliminación de la cuenta por su titular', () => {
  it('cierra la cuenta al momento y a los 90 días borra sus datos en todas las tablas', async () => {
    const guardia = await crearCuenta(pedro, RolUsuario.GUARDIA);
    const administrador = await crearCuenta(carla, RolUsuario.ADMINISTRADOR);
    const titular = await crearCuenta(ana);
    const otra = await crearCuenta(berta);
    const bicicletero = await prepararTurno(guardia.id);
    await usarConHistorial(ana, titular.sesion, guardia.sesion, bicicletero.id);
    await usarConHistorial(berta, otra.sesion, guardia.sesion, bicicletero.id);
    await request(aplicacion)
      .post('/autenticacion/login')
      .send({ correo: ana.correo, contrasena: 'Incorrecta#2026' })
      .expect(401);

    const fotoBicicleta = await prisma.bicicleta.findFirstOrThrow({
      where: { usuarioId: titular.id }
    });
    const fotoIncidencia = await prisma.incidenciaFoto.findFirstOrThrow({
      where: { incidencia: { reportadaPorUsuarioId: titular.id } }
    });
    expect(archivoExiste('bicicletas', fotoBicicleta.fotoNombreArchivo!)).toBe(true);
    expect(archivoExiste('incidencias', fotoIncidencia.nombreArchivo)).toBe(true);
    const movimientosAntes = await prisma.movimiento.findMany({
      where: { usuarioId: titular.id },
      orderBy: { creadoEn: 'asc' }
    });
    expect(movimientosAntes).toHaveLength(2);
    expect(await contenidoDeLaBase()).toContain(ana.nombre);

    await eliminarDesdeLaApp(titular.sesion, 'Incorrecta#2026').expect(400);
    await enviar('get', '/autenticacion/perfil', titular.sesion).expect(200);
    await eliminarDesdeLaApp(titular.sesion).expect(200);

    expect(await prisma.usuario.count({ where: { correo: ana.correo } })).toBe(0);
    expect(await prisma.notificacion.count({ where: { usuarioId: titular.id } })).toBe(0);
    expect(await prisma.dispositivoToken.count({ where: { usuarioId: titular.id } })).toBe(0);
    expect(await prisma.codigoQrTemporal.count({ where: { usuarioId: titular.id } })).toBe(0);
    await pasarDias(89);
    await anonimizarCuentasVencidas();
    const { body: historial } = await enviar(
      'get',
      `/historial?q=${ana.rut}`,
      administrador.sesion
    ).expect(200);
    expect(historial.datos).toHaveLength(2);
    expect(historial.datos[0]).toMatchObject({
      usuario: { nombre: ana.nombre, correo: 'Cuenta eliminada', rut: `${ana.rut} (baja)` },
      bicicleta: { numeroSerie: serieDe(ana) }
    });
    expect(archivoExiste('bicicletas', fotoBicicleta.fotoNombreArchivo!)).toBe(true);
    expect(
      await prisma.notificacion.count({
        where: { usuarioId: guardia.id, titulo: 'Solicitud cancelada' }
      })
    ).toBe(1);

    await vencerPlazo();

    const contenido = await contenidoDeLaBase();
    for (const dato of [
      ana.nombre,
      ana.correo,
      ana.rut,
      serieDe(ana),
      fotoBicicleta.fotoNombreArchivo!,
      fotoIncidencia.nombreArchivo
    ]) {
      expect(contenido).not.toContain(dato);
    }
    expect(archivoExiste('bicicletas', fotoBicicleta.fotoNombreArchivo!)).toBe(false);
    expect(archivoExiste('incidencias', fotoIncidencia.nombreArchivo)).toBe(false);

    const cuenta = await prisma.usuario.findUniqueOrThrow({ where: { id: titular.id } });
    expect(cuenta).toMatchObject({ nombre: 'Cuenta eliminada', rut: null, cuentaActiva: false });
    const movimientos = await prisma.movimiento.findMany({
      where: { usuarioId: titular.id },
      orderBy: { creadoEn: 'asc' }
    });
    expect(movimientos.map(({ id, tipo, creadoEn }) => ({ id, tipo, creadoEn }))).toEqual(
      movimientosAntes.map(({ id, tipo, creadoEn }) => ({ id, tipo, creadoEn }))
    );
    expect(await prisma.solicitudGuardia.findMany()).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          solicitadaPorUsuarioId: titular.id,
          estado: 'CANCELADA',
          mensaje: null
        }),
        expect.objectContaining({ solicitadaPorUsuarioId: otra.id, estado: 'NOTIFICADA' })
      ])
    );
    expect(
      await prisma.incidencia.findFirstOrThrow({ where: { reportadaPorUsuarioId: titular.id } })
    ).toMatchObject({
      estado: 'DESCARTADA',
      descripcion: 'Contenido eliminado junto con la cuenta'
    });

    expect(contenido).toContain(berta.nombre);
    expect(contenido).toContain(serieDe(berta));
    expect(contenido).toContain(`Comentario sobre ${berta.correo}`);
    expect(contenido).toContain(`Necesito ayuda, soy ${berta.nombre}`);
    expect(await prisma.dispositivoToken.count({ where: { usuarioId: otra.id } })).toBe(1);

    await enviar('get', '/autenticacion/perfil', titular.sesion).expect(401);
    await request(aplicacion)
      .post('/autenticacion/login')
      .send({ correo: ana.correo, contrasena: clave })
      .expect(401);
    const correos = await correosPara(ana.correo);
    expect(correos.at(-1)?.asunto).toBe('Eliminamos tu cuenta UBBike');
  });

  it('con la bicicleta dentro no elimina nada hasta registrar el retiro', async () => {
    const guardia = await crearCuenta(pedro, RolUsuario.GUARDIA);
    const administrador = await crearCuenta(carla, RolUsuario.ADMINISTRADOR);
    const titular = await crearCuenta(ana);
    const bicicletero = await prepararTurno(guardia.id);
    const bicicleta = await registrarBicicleta(titular.sesion, 'SERIE-DENTRO');
    await enviar('post', '/qr/generar', titular.sesion, {
      bicicletaId: bicicleta.id,
      bicicleteroId: bicicletero.id
    });
    await mover(guardia.sesion, ana.correo, 'INGRESO').expect(201);

    const rechazo = await eliminarDesdeLaApp(titular.sesion);
    expect(rechazo.status).toBe(409);
    expect(rechazo.body.message).toContain('Registra su retiro');
    await enviar('delete', `/usuarios/${titular.id}`, administrador.sesion).expect(409);
    expect(await prisma.usuario.findUniqueOrThrow({ where: { id: titular.id } })).toMatchObject({
      nombre: ana.nombre,
      cuentaActiva: true
    });
    expect(await prisma.codigoQrTemporal.count({ where: { usuarioId: titular.id } })).toBe(1);

    await mover(guardia.sesion, ana.correo, 'RETIRO').expect(201);
    await eliminarDesdeLaApp(titular.sesion).expect(200);
  });

  it('la persona se puede registrar otra vez con el mismo correo y RUT', async () => {
    const titular = await crearCuenta(ana);
    await eliminarDesdeLaApp(titular.sesion).expect(200);

    await request(aplicacion)
      .post('/autenticacion/registro')
      .send({ ...ana, contrasena: clave })
      .expect(201);

    const nueva = await prisma.usuario.findUniqueOrThrow({ where: { correo: ana.correo } });
    expect(nueva.id).not.toBe(titular.id);

    await prisma.usuario.update({ where: { id: nueva.id }, data: { correoVerificado: true } });
    await eliminarDesdeLaApp(
      `Bearer ${crearTokenSesion(nueva.id, nueva.rol, nueva.versionSesion)}`
    ).expect(200);
    const cuentas = await prisma.usuario.findMany({ orderBy: { creadoEn: 'asc' } });
    expect(cuentas.map(({ nombre, rut }) => ({ nombre, rut }))).toEqual([
      { nombre: ana.nombre, rut: null },
      { nombre: ana.nombre, rut: `${ana.rut} (baja)` }
    ]);
  });

  it('administración y el guardia pueden volver a usar el RUT de una cuenta eliminada', async () => {
    const administrador = await crearCuenta(carla, RolUsuario.ADMINISTRADOR);
    const guardia = await crearCuenta(pedro, RolUsuario.GUARDIA);
    await prepararTurno(guardia.id);
    const primera = await crearCuenta(ana);
    const segunda = await crearCuenta(berta);
    await eliminarDesdeLaApp(primera.sesion).expect(200);
    await eliminarDesdeLaApp(segunda.sesion).expect(200);

    await enviar('post', '/usuarios', administrador.sesion, {
      ...ana,
      rol: RolUsuario.ESTUDIANTE
    }).expect(201);
    await ingresarPersonaNueva(guardia.sesion, berta).expect(201);

    for (const [persona, anterior] of [
      [ana, primera.id],
      [berta, segunda.id]
    ] as const) {
      const vigente = await prisma.usuario.findUniqueOrThrow({ where: { rut: persona.rut } });
      expect(vigente.id).not.toBe(anterior);
      expect(await prisma.usuario.findUniqueOrThrow({ where: { id: anterior } })).toMatchObject({
        nombre: persona.nombre,
        cuentaActiva: false
      });
    }
  });

  it('el guardia registra otra vez a quien administración eliminó, aunque traiga otro RUT', async () => {
    const administrador = await crearCuenta(carla, RolUsuario.ADMINISTRADOR);
    const guardia = await crearCuenta(pedro, RolUsuario.GUARDIA);
    await prepararTurno(guardia.id);
    const anterior = await crearCuenta(ana);
    const conOtroRut = { ...ana, rut: berta.rut };
    const buscar = () =>
      enviar('get', '/accesos/manual/buscar', guardia.sesion).query({
        correo: conOtroRut.correo,
        rut: conOtroRut.rut
      });

    const conCuentaVigente = await buscar();
    expect(conCuentaVigente.status).toBe(409);
    expect(conCuentaVigente.body.message).toBe(
      'El correo ya está registrado, pero el RUT no coincide. Revisa los datos.'
    );

    await enviar('delete', `/usuarios/${anterior.id}`, administrador.sesion).expect(200);
    const conCuentaEliminada = await buscar();
    expect(conCuentaEliminada.status).toBe(200);
    expect(conCuentaEliminada.body.coincidencia).toBeNull();
    await ingresarPersonaNueva(guardia.sesion, conOtroRut).expect(201);

    const nueva = await prisma.usuario.findUniqueOrThrow({ where: { correo: ana.correo } });
    expect(nueva.id).not.toBe(anterior.id);
    expect(nueva).toMatchObject({ rut: berta.rut, registroParcial: true, cuentaActiva: true });
    expect(await prisma.usuario.findUniqueOrThrow({ where: { id: anterior.id } })).toMatchObject({
      nombre: ana.nombre,
      rut: null,
      cuentaActiva: false
    });
  });

  it('borra también la cuenta anterior que administración había eliminado', async () => {
    const administrador = await crearCuenta(carla, RolUsuario.ADMINISTRADOR);
    const anterior = await crearCuenta(ana);
    await registrarBicicleta(anterior.sesion, 'SERIE-ANTERIOR');
    await enviar('delete', `/usuarios/${anterior.id}`, administrador.sesion).expect(200);
    await request(aplicacion)
      .post('/autenticacion/registro')
      .send({ ...ana, contrasena: clave })
      .expect(201);
    const actual = await prisma.usuario.update({
      where: { correo: ana.correo },
      data: { correoVerificado: true }
    });

    await eliminarDesdeLaApp(
      `Bearer ${crearTokenSesion(actual.id, actual.rol, actual.versionSesion)}`
    ).expect(200);
    await vencerPlazo();

    const contenido = await contenidoDeLaBase();
    expect(contenido).not.toContain(ana.nombre);
    expect(contenido).not.toContain(ana.correo);
    expect(contenido).not.toContain('SERIE-ANTERIOR');
  });

  it('un guardia deja libre su bicicletero y el único administrador no se puede eliminar', async () => {
    const guardia = await crearCuenta(pedro, RolUsuario.GUARDIA);
    const administrador = await crearCuenta(carla, RolUsuario.ADMINISTRADOR);
    const solicitante = await crearCuenta(berta);
    const bicicletero = await prepararTurno(guardia.id);
    await enviar('post', '/solicitudes-guardia', solicitante.sesion, {
      bicicleteroId: bicicletero.id
    }).expect(201);

    await eliminarDesdeLaApp(guardia.sesion).expect(200);

    expect(await prisma.asignacionGuardia.count({ where: { activa: true } })).toBe(0);
    const aviso = await prisma.notificacion.findFirstOrThrow({
      where: { usuarioId: administrador.id, titulo: 'Solicitudes sin guardia' }
    });
    expect(aviso.mensaje).toMatch(/^El guardia dejó de gestionar Bicicletero Biblioteca/);
    await vencerPlazo();
    expect(await contenidoDeLaBase()).not.toContain(pedro.nombre);

    const rechazo = await eliminarDesdeLaApp(administrador.sesion);
    expect(rechazo.status).toBe(409);
    expect(rechazo.body.message).toContain('único administrador');
  });

  it('dos solicitudes simultáneas eliminan la cuenta una sola vez', async () => {
    const titular = await crearCuenta(ana);

    const respuestas = await Promise.all([
      eliminarDesdeLaApp(titular.sesion),
      eliminarDesdeLaApp(titular.sesion)
    ]);

    const estados = respuestas.map((respuesta) => respuesta.status).sort();
    expect(estados[0]).toBe(200);
    expect([400, 401, 404]).toContain(estados[1]);
    expect(
      await prisma.auditoriaEvento.count({ where: { accion: 'CUENTA_ELIMINADA_POR_TITULAR' } })
    ).toBe(1);
  });

  it('eliminar mientras el guardia confirma un QR deja un solo resultado coherente', async () => {
    const guardia = await crearCuenta(pedro, RolUsuario.GUARDIA);
    const bicicletero = await prepararTurno(guardia.id);

    for (let vuelta = 0; vuelta < 5; vuelta += 1) {
      const persona = {
        nombre: ana.nombre,
        correo: `vuelta${vuelta}@alumnos.ubiobio.cl`,
        rut: `9.000.00${vuelta}-0`
      };
      const titular = await crearCuenta(persona);
      const bicicleta = await registrarBicicleta(titular.sesion, `SERIE-${vuelta}`);
      const { body: qr } = await enviar('post', '/qr/generar', titular.sesion, {
        bicicletaId: bicicleta.id,
        bicicleteroId: bicicletero.id
      });
      const token = qr.token ?? qr.qr?.token;
      await enviar('post', '/qr/validar', guardia.sesion, { token }).expect(200);

      const [confirmacion, eliminacion] = await Promise.all([
        enviar('post', '/accesos/qr/confirmar', guardia.sesion, {
          token,
          bicicleteroId: bicicletero.id
        }),
        eliminarDesdeLaApp(titular.sesion)
      ]);

      const cuenta = await prisma.usuario.findUniqueOrThrow({ where: { id: titular.id } });
      const dentro = await prisma.bicicleta.count({
        where: { usuarioId: titular.id, dentroBicicletero: true }
      });
      expect([200, 409]).toContain(eliminacion.status);
      expect(confirmacion.status < 300).toBe(eliminacion.status === 409);
      expect(cuenta.cuentaActiva).toBe(eliminacion.status === 409);
      expect(dentro).toBe(eliminacion.status === 409 ? 1 : 0);
    }
  });
});

describe('eliminación de la cuenta desde la página web', () => {
  const pedir = (correo: string) =>
    request(aplicacion)
      .post('/privacidad/eliminar-cuenta')
      .set('Origin', 'null')
      .type('form')
      .send({ correo });
  const confirmar = (token: string) =>
    request(aplicacion)
      .post('/enlaces/eliminar-cuenta')
      .set('Origin', 'null')
      .type('form')
      .send({ token });
  const tokenRecibido = async (para: string) =>
    (await correosPara(para))
      .map(({ texto }) => texto.match(/\/enlaces\/eliminar-cuenta\?token=(\S+)/)?.[1])
      .filter(Boolean)
      .at(-1)!;

  beforeAll(() => {
    if (!process.env.TEST_REDIS_URL) {
      throw new Error('Configura TEST_REDIS_URL aislado para esta prueba');
    }
  });

  it('una persona sin la app elimina su cuenta con el enlace del correo', async () => {
    const persona = { ...ana, correo: 'ana.web@alumnos.ubiobio.cl' };
    const titular = await crearCuenta(persona);
    await pedir(persona.correo).expect(303);
    const token = await tokenRecibido(persona.correo);

    const pagina = await request(aplicacion).get(`/enlaces/eliminar-cuenta?token=${token}`);
    expect(pagina.status).toBe(200);
    expect(pagina.text).toContain('ana.web@<wbr>alumnos.ubiobio.cl');

    const respuesta = await confirmar(token);
    expect(respuesta.headers.location).toBe('/enlaces/resultado/cuenta-eliminada');
    expect(await prisma.usuario.findUniqueOrThrow({ where: { id: titular.id } })).toMatchObject({
      cuentaActiva: false,
      eliminadoEn: expect.any(Date)
    });
    expect(await contenidoDeLaBase()).not.toContain(persona.correo);
    await confirmar(token).expect(400);
  });

  it('con un correo sin cuenta responde igual y no envía nada', async () => {
    await pedir('nadie@ubiobio.cl').expect(303);

    expect(await prisma.entregaPendiente.count()).toBe(0);
  });

  it('una persona puede pedir el borrado de la cuenta que administración eliminó', async () => {
    const administrador = await crearCuenta(carla, RolUsuario.ADMINISTRADOR);
    const persona = { ...berta, correo: 'berta.web@alumnos.ubiobio.cl' };
    const titular = await crearCuenta(persona);
    await enviar('delete', `/usuarios/${titular.id}`, administrador.sesion).expect(200);

    await pedir(persona.correo).expect(303);
    await confirmar(await tokenRecibido(persona.correo)).expect(303);
    await vencerPlazo();

    const contenido = await contenidoDeLaBase();
    expect(contenido).not.toContain(persona.nombre);
    expect(contenido).not.toContain(persona.correo);
  });

  it('sirve para un registro parcial que nunca se completó', async () => {
    const persona = { ...ana, correo: 'ana.parcial@alumnos.ubiobio.cl' };
    await crearCuenta(persona, RolUsuario.ESTUDIANTE, {
      registroParcial: true,
      correoVerificado: false
    });
    await pedir(persona.correo).expect(303);

    await confirmar(await tokenRecibido(persona.correo)).expect(303);
    await vencerPlazo();

    const contenido = await contenidoDeLaBase();
    expect(contenido).not.toContain(persona.correo);
    expect(contenido).not.toContain(persona.rut);
  });

  it('con la bicicleta dentro explica qué hacer y el enlace sigue sirviendo después', async () => {
    const persona = { ...ana, correo: 'ana.dentro@alumnos.ubiobio.cl' };
    const guardia = await crearCuenta(pedro, RolUsuario.GUARDIA);
    const titular = await crearCuenta(persona);
    await prepararTurno(guardia.id);
    await registrarBicicleta(titular.sesion, 'SERIE-WEB');
    await mover(guardia.sesion, persona.correo, 'INGRESO').expect(201);
    await pedir(persona.correo).expect(303);
    const token = await tokenRecibido(persona.correo);

    const rechazo = await confirmar(token);
    expect(rechazo.status).toBe(409);
    expect(rechazo.text).toContain('Registra su retiro antes de eliminar tu cuenta.');

    await mover(guardia.sesion, persona.correo, 'RETIRO').expect(201);
    await confirmar(token).expect(303);
  });
});
