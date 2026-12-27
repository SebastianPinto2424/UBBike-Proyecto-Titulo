import request from 'supertest';
import {
  crearClientePruebas,
  limpiarDatos,
  prepararBaseDatosPruebas,
  urlBaseDatosPruebas
} from './apoyo/base-datos-real';
import { prisma as apiPrisma } from '../../src/configuracion/prisma';
import { aplicacion } from '../../src/aplicacion';
import { cerrarRedis } from '../../src/configuracion/redis';
import { documentosAceptados } from '../../src/modulos/privacidad/privacidad.reglas';
import { crearTokenSesion } from '../../src/modulos/autenticacion/autenticacion.tokens';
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

const tokenDelCorreo = async (para: string, accion: string) => {
  const entregas = await prisma.entregaPendiente.findMany({
    where: { tipo: 'CORREO' },
    orderBy: { creadaEn: 'desc' }
  });
  const correo = entregas
    .map((entrega) => entrega.datos as { para: string; texto: string })
    .find((datos) => datos.para === para && datos.texto.includes(`/enlaces/${accion}?`));
  const enlace = correo?.texto.match(new RegExp(`/enlaces/${accion}\\?token=(\\S+)`));
  if (!enlace) {
    throw new Error(`No llegó el enlace ${accion} a ${para}`);
  }
  return decodeURIComponent(enlace[1]);
};

const tocarBotonDelCorreo = (accion: string, campos: Record<string, string>) =>
  request(aplicacion).post(`/enlaces/${accion}`).set('Origin', 'null').type('form').send(campos);

const iniciarSesion = (correo: string) =>
  request(aplicacion).post('/autenticacion/login').send({ correo, contrasena: clave });

const datosAuditados = async (accion: string) => {
  const eventos = await prisma.auditoriaEvento.findMany({ where: { accion } });
  return eventos.map((evento) => evento.datos);
};

const bicicletaNueva = {
  bicicletaDescripcion: 'Urbana de prueba',
  bicicletaMarca: 'Trek',
  bicicletaModelo: 'Marlin',
  bicicletaColor: 'Azul',
  bicicletaAro: '29',
  bicicletaNumeroSerie: 'PRUEBA-001',
  bicicletaFotoUrl:
    'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII='
};

const prepararGuardiaDeTurno = async () => {
  const guardia = await prisma.usuario.create({
    data: {
      nombre: 'Guardia de pruebas',
      correo: 'guardia.pruebas@ubiobio.cl',
      contrasenaHash: 'solo-pruebas',
      correoVerificado: true,
      cuentaActiva: true,
      rol: RolUsuario.GUARDIA
    }
  });
  const bicicletero = await prisma.bicicletero.create({
    data: { nombre: 'Prueba manual', ubicacion: 'Laboratorio', capacidad: 3 }
  });
  const turno = await prisma.asignacionGuardia.create({
    data: { guardiaId: guardia.id, bicicleteroId: bicicletero.id, iniciaEn: new Date() }
  });
  const sesion = `Bearer ${crearTokenSesion(guardia.id, guardia.rol, guardia.versionSesion)}`;
  return { guardia, bicicletero, turno, sesion };
};

describe('botones de los correos abiertos en el navegador del celular', () => {
  it('permite recuperar y completar un registro parcial sin mover la bicicleta dos veces', async () => {
    const { guardia, bicicletero, turno, sesion } = await prepararGuardiaDeTurno();
    const correo = 'registro.parcial@alumnos.ubiobio.cl';
    const manual = () => request(aplicacion).post('/accesos/manual').set('Authorization', sesion);
    await manual()
      .send({
        nombre: 'Ana María Rojas Soto',
        correo,
        rut: '11.111.111-1',
        tipo: 'INGRESO',
        ...bicicletaNueva
      })
      .expect(201);
    const usuario = await prisma.usuario.findUniqueOrThrow({ where: { correo } });
    expect(usuario).toMatchObject({ registroParcial: true, correoVerificado: false });
    const original = await tokenDelCorreo(correo, 'completar-registro');
    const retirar = () => manual().send({ correo, tipo: 'RETIRO' });
    await retirar().expect(409);
    const vencer = () =>
      prisma.usuario.update({
        where: { id: usuario.id },
        data: { tokenVerificacionCorreoExpiraEn: new Date(Date.now() - 1000) }
      });
    const reenviar = (usuarioId = usuario.id) =>
      request(aplicacion)
        .post('/accesos/manual/reenviar-registro')
        .set('Authorization', sesion)
        .send({ usuarioId });
    await reenviar('invalido').expect(400);
    await reenviar(guardia.id).expect(403);
    const otroBicicletero = await prisma.bicicletero.create({
      data: { nombre: 'Otro recinto', ubicacion: 'Biblioteca', capacidad: 5 }
    });
    const actualizarTurno = (activa: boolean, bicicleteroId: string) =>
      prisma.asignacionGuardia.update({ where: { id: turno.id }, data: { activa, bicicleteroId } });
    await actualizarTurno(false, bicicletero.id);
    await reenviar().expect(403);
    await actualizarTurno(true, otroBicicletero.id);
    await reenviar().expect(403);
    await actualizarTurno(true, bicicletero.id);
    await reenviar().expect(429);
    await vencer();
    const reenvios = await Promise.all([reenviar(), reenviar()]);
    expect(reenvios.map((respuesta) => respuesta.status).sort()).toEqual([200, 429]);
    const renovado = await tokenDelCorreo(correo, 'completar-registro');
    expect(renovado).not.toEqual(original);
    await vencer();
    await request(aplicacion)
      .post('/autenticacion/solicitar-cambio-contrasena')
      .send({ correo })
      .expect(200);
    const token = await tokenDelCorreo(correo, 'completar-registro');
    expect(token).not.toEqual(renovado);
    expect(await prisma.movimiento.count()).toBe(1);
    await retirar().expect(409);
    const completar = (enlace: string) =>
      tocarBotonDelCorreo('completar-registro', {
        token: enlace,
        nombre: 'Ana María Rojas Soto',
        contrasena: clave,
        confirmacion: clave
      });
    expect((await completar(renovado)).status).toBe(400);
    const resultados = await Promise.all([completar(token), completar(token)]);
    expect(resultados.map((respuesta) => respuesta.status).sort()).toEqual([303, 400]);
    expect(await datosAuditados('REGISTRO_PARCIAL_COMPLETADO')).toEqual([documentosAceptados]);
    expect((await iniciarSesion(correo)).status).toBe(200);
    await reenviar().expect(409);
    await retirar().expect(201);
    expect(await prisma.movimiento.count()).toBe(2);
  });

  it('un ingreso denegado no envía el enlace y la persona lo pide después con Recuperar', async () => {
    const { sesion } = await prepararGuardiaDeTurno();
    const correo = 'ingreso.denegado@alumnos.ubiobio.cl';
    await request(aplicacion)
      .post('/accesos/manual')
      .set('Authorization', sesion)
      .send({
        nombre: 'Ana María Rojas Soto',
        correo,
        rut: '11.111.111-1',
        tipo: 'INGRESO',
        denegar: true,
        motivo: 'No presentó su credencial',
        ...bicicletaNueva
      })
      .expect(201);
    const correosRecibidos = (await prisma.entregaPendiente.findMany({ where: { tipo: 'CORREO' } }))
      .map((entrega) => entrega.datos as { para: string; asunto: string; texto: string })
      .filter((datos) => datos.para === correo);
    expect(correosRecibidos).toHaveLength(1);
    expect(correosRecibidos[0].asunto).toMatch(/^Ingreso denegado/);
    expect(correosRecibidos[0].texto).toMatch(/^Hola:\n/);

    const registro = await request(aplicacion).post('/autenticacion/registro').send({
      nombre: 'Ana María Rojas Soto',
      rut: '11.111.111-1',
      correo,
      contrasena: clave
    });
    expect(registro.status).toBe(409);
    expect(registro.body.message).toContain('selecciona Recuperar');

    await request(aplicacion)
      .post('/autenticacion/solicitar-cambio-contrasena')
      .send({ correo })
      .expect(200);
    const boton = await tocarBotonDelCorreo('completar-registro', {
      token: await tokenDelCorreo(correo, 'completar-registro'),
      nombre: 'Ana María Rojas Soto',
      contrasena: clave,
      confirmacion: clave
    });
    expect(boton.status).toBe(303);
    expect((await iniciarSesion(correo)).status).toBe(200);
  });

  it('un estudiante se registra, confirma su correo y entra a la app', async () => {
    const correo = 'ana.rojas@alumnos.ubiobio.cl';
    const registro = await request(aplicacion).post('/autenticacion/registro').send({
      nombre: 'Ana María Rojas Soto',
      rut: '11.111.111-1',
      correo,
      contrasena: clave
    });
    expect(registro.status).toBe(201);
    expect(await datosAuditados('CUENTA_REGISTRADA')).toEqual([
      expect.objectContaining(documentosAceptados)
    ]);
    expect((await iniciarSesion(correo)).status).toBe(403);

    const token = await tokenDelCorreo(correo, 'verificar-correo');
    const pagina = await request(aplicacion).get(
      `/enlaces/verificar-correo?token=${encodeURIComponent(token)}`
    );
    expect(pagina.status).toBe(200);

    const boton = await tocarBotonDelCorreo('verificar-correo', { token });
    expect(boton.status).toBe(303);
    expect(boton.headers.location).toBe('/enlaces/resultado/correo-verificado');
    expect((await iniciarSesion(correo)).status).toBe(200);
  });

  it('administración crea un guardia, este crea su contraseña y entra a la app', async () => {
    const administrador = await prisma.usuario.create({
      data: {
        nombre: 'Administración de pruebas',
        correo: 'admin.pruebas@ubiobio.cl',
        contrasenaHash: 'hash-solo-pruebas',
        correoVerificado: true,
        cuentaActiva: true,
        rol: RolUsuario.ADMINISTRADOR
      }
    });
    const correo = 'pedro.soto@gmail.com';
    const creacion = await request(aplicacion)
      .post('/usuarios')
      .set(
        'Authorization',
        `Bearer ${crearTokenSesion(administrador.id, RolUsuario.ADMINISTRADOR, administrador.versionSesion)}`
      )
      .send({
        nombre: 'Pedro Pablo Soto Díaz',
        rut: '22.222.222-2',
        correo,
        rol: RolUsuario.GUARDIA
      });
    expect(creacion.status).toBe(201);

    const token = await tokenDelCorreo(correo, 'cambiar-contrasena');
    const boton = await tocarBotonDelCorreo('cambiar-contrasena', {
      token,
      contrasena: clave,
      confirmacion: clave
    });
    expect(boton.status).toBe(303);
    expect(boton.headers.location).toBe('/enlaces/resultado/cuenta-activada');
    expect(await datosAuditados('CONTRASENA_CAMBIADA')).toEqual([documentosAceptados]);
    expect((await iniciarSesion(correo)).status).toBe(200);
  });
});
