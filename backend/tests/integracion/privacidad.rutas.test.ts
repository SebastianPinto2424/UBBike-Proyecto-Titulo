import '../apoyo/configurar-entorno';

jest.mock('../../src/configuracion/redis', () => ({
  obtenerClienteRedis: jest.fn().mockResolvedValue(null)
}));
jest.mock('../../src/configuracion/prisma', () => ({ prisma: {} }));
jest.mock('../../src/modulos/autenticacion/autenticacion.repositorio', () => ({
  buscarPorId: jest.fn()
}));
jest.mock('../../src/modulos/privacidad/enlace-eliminacion.servicio', () => ({
  solicitarEnlaceEliminacion: jest.fn().mockResolvedValue(undefined),
  revisarEnlaceEliminacion: jest.fn(),
  eliminarCuentaConEnlace: jest.fn().mockResolvedValue(undefined)
}));
jest.mock('../../src/modulos/privacidad/eliminacion-cuenta.servicio', () => ({
  eliminarCuentaConContrasena: jest.fn().mockResolvedValue({ message: 'ok' })
}));

import request from 'supertest';
import { aplicacion } from '../../src/aplicacion';
import { ErrorHttp } from '../../src/comun/errores/error-http';
import { entorno } from '../../src/configuracion/entorno';
import { buscarPorId } from '../../src/modulos/autenticacion/autenticacion.repositorio';
import { crearTokenSesion } from '../../src/modulos/autenticacion/autenticacion.tokens';
import { eliminarCuentaConContrasena } from '../../src/modulos/privacidad/eliminacion-cuenta.servicio';
import { alcanceEliminacion } from '../../src/modulos/privacidad/eliminacion-cuenta.textos';
import {
  eliminarCuentaConEnlace,
  revisarEnlaceEliminacion,
  solicitarEnlaceEliminacion
} from '../../src/modulos/privacidad/enlace-eliminacion.servicio';
import { contenidoProhibido } from '../../src/modulos/privacidad/terminos.vistas';
import { RolUsuario } from '../../src/modulos/usuarios/rol-usuario';

const token = 'd'.repeat(64);

const iniciarSesion = (usuarioId: string) => {
  (buscarPorId as jest.Mock).mockResolvedValue({
    id: usuarioId,
    rol: RolUsuario.ESTUDIANTE,
    cuentaActiva: true,
    correoVerificado: true,
    versionSesion: 0
  });
  return `Bearer ${crearTokenSesion(usuarioId, RolUsuario.ESTUDIANTE, 0)}`;
};

const pedirEliminacion = (correo: string) =>
  request(aplicacion)
    .post('/privacidad/eliminar-cuenta')
    .set('Origin', 'null')
    .type('form')
    .send({ correo });

describe('páginas públicas que piden las tiendas', () => {
  it.each(['/privacidad', '/privacidad/terminos', '/privacidad/eliminar-cuenta', '/soporte'])(
    '%s se abre sin iniciar sesión y los buscadores la pueden leer',
    async (ruta) => {
      const res = await request(aplicacion).get(ruta);

      expect(res.status).toBe(200);
      expect(res.headers['content-type']).toContain('text/html');
      expect(res.headers['content-security-policy']).toContain("default-src 'none'");
      expect(res.text).toContain('UBBike');
      expect(res.text).toContain(entorno.correo.soporte.replace('@', '@<wbr>'));
      expect(res.text).not.toContain('noindex');
    }
  );

  it('la política nombra la app, los datos, los permisos, los plazos y los derechos', async () => {
    const { text } = await request(aplicacion).get('/privacidad');

    for (const seccion of [
      'Política de privacidad de UBBike',
      'Qué datos usamos y para qué',
      'Permisos del celular',
      'Con quién se comparten',
      'Cuánto tiempo se guardan',
      'Cómo los protegemos',
      'Tus derechos'
    ]) {
      expect(text).toContain(seccion);
    }
    expect(text).toContain('Firebase Cloud Messaging');
    expect(text).toContain('Ley N.º 19.628');
    expect(text).toContain('href="/privacidad/eliminar-cuenta"');
    expect(text).toContain('durante 90 días para aclarar robos o reclamos');
  });

  it('los términos dicen qué se prohíbe, cómo informarlo y qué pasa si no se cumplen', async () => {
    const { text } = await request(aplicacion).get('/privacidad/terminos');

    expect(text).toContain('Términos de uso de UBBike');
    contenidoProhibido.forEach((regla) => expect(text).toContain(regla));
    expect(text).toContain('infórmalo en la app como una incidencia');
    expect(text).toContain('puede desactivar o eliminar la cuenta de quien no los cumpla');
    expect(text).toContain('<a href="/privacidad">Política de privacidad</a>');
  });

  it('la página de eliminación explica los pasos, qué se borra, cuándo y qué se conserva', async () => {
    const { text } = await request(aplicacion).get('/privacidad/eliminar-cuenta');

    expect(text).toContain('Eliminar mi cuenta');
    expect(text).toContain('Qué se borra a los 90 días');
    for (const { titulo, datos } of alcanceEliminacion) {
      expect(text).toContain(`<h2>${titulo}</h2>`);
      datos.forEach((dato) => expect(text).toContain(dato));
    }
    expect(text).toContain('<form method="post" action="/privacidad/eliminar-cuenta"');
    expect(text).toContain('<label for="campo-correo">Correo</label>');
  });
});

describe('solicitar la eliminación sin la app', () => {
  it('responde lo mismo exista o no la cuenta', async () => {
    const res = await pedirEliminacion(' Ana@Alumnos.UBiobio.cl ');

    expect(res.status).toBe(303);
    expect(res.headers.location).toBe('/enlaces/resultado/eliminacion-solicitada');
    expect(solicitarEnlaceEliminacion).toHaveBeenCalledWith('ana@alumnos.ubiobio.cl');

    const resultado = await request(aplicacion).get(res.headers.location);
    expect(resultado.text).toContain('Si hay una cuenta UBBike con ese correo');
    expect(resultado.text).not.toContain('ubbike://abrir');
  });

  it('con un correo mal escrito vuelve al formulario con el error', async () => {
    const res = await pedirEliminacion('<ana>');

    expect(res.status).toBe(400);
    expect(res.text).toContain('Ingresa un correo válido.');
    expect(res.text).toContain('value="&lt;ana&gt;"');
    expect(solicitarEnlaceEliminacion).not.toHaveBeenCalled();
  });

  it('si el servicio no está disponible lo explica en la página', async () => {
    (solicitarEnlaceEliminacion as jest.Mock).mockRejectedValueOnce(
      new ErrorHttp(503, 'No podemos atender la solicitud en este momento.')
    );

    const res = await pedirEliminacion('otra@ubiobio.cl');

    expect(res.status).toBe(503);
    expect(res.text).toContain('No podemos atender la solicitud en este momento.');
  });

  it('limita las solicitudes repetidas para un mismo correo', async () => {
    const estados: number[] = [];
    for (let intento = 0; intento < 6; intento += 1) {
      estados.push((await pedirEliminacion('repetido@ubiobio.cl')).status);
    }

    expect(estados).toEqual([303, 303, 303, 303, 303, 429]);
  });
});

describe('confirmar la eliminación con el enlace', () => {
  it('muestra la cuenta y lo que se borra antes de confirmar', async () => {
    (revisarEnlaceEliminacion as jest.Mock).mockResolvedValue({
      valido: true,
      correo: 'ana@alumnos.ubiobio.cl',
      activacion: false
    });

    const res = await request(aplicacion).get(`/enlaces/eliminar-cuenta?token=${token}`);

    expect(res.status).toBe(200);
    expect(res.headers['cache-control']).toBe('no-store');
    expect(res.text).toContain('ana@<wbr>alumnos.ubiobio.cl');
    expect(res.text).toContain(alcanceEliminacion[0].titulo);
    expect(res.text).toContain('class="boton peligro"');
    expect(res.text).toContain('noindex');

    const confirmacion = await request(aplicacion)
      .post('/enlaces/eliminar-cuenta')
      .type('form')
      .send({ token });
    expect(confirmacion.status).toBe(303);
    expect(confirmacion.headers.location).toBe('/enlaces/resultado/cuenta-eliminada');
    expect(eliminarCuentaConEnlace).toHaveBeenCalledWith(token);
  });

  it('un enlace usado no vuelve a eliminar', async () => {
    (revisarEnlaceEliminacion as jest.Mock).mockResolvedValue({
      valido: false,
      titulo: 'Enlace no válido',
      mensaje: 'Este enlace ya se usó o venció.'
    });

    const res = await request(aplicacion)
      .post('/enlaces/eliminar-cuenta')
      .type('form')
      .send({ token });

    expect(res.status).toBe(400);
    expect(res.text).toContain('Este enlace ya se usó o venció.');
    expect(eliminarCuentaConEnlace).not.toHaveBeenCalled();
  });
});

describe('eliminar la cuenta desde la app', () => {
  it('exige una sesión', async () => {
    const res = await request(aplicacion).delete('/privacidad/cuenta').send({ contrasena: 'x' });

    expect(res.status).toBe(401);
    expect(eliminarCuentaConContrasena).not.toHaveBeenCalled();
  });

  it('exige la contraseña', async () => {
    const res = await request(aplicacion)
      .delete('/privacidad/cuenta')
      .set('Authorization', iniciarSesion('sin-contrasena'))
      .send({});

    expect(res.status).toBe(400);
    expect(res.body.details).toEqual(['Escribe tu contraseña']);
  });

  it('elimina la cuenta de la sesión y no otra', async () => {
    const res = await request(aplicacion)
      .delete('/privacidad/cuenta')
      .set('Authorization', iniciarSesion('titular'))
      .send({ contrasena: 'Bicicleta#2026ubb', usuarioId: 'otra-persona' });

    expect(res.status).toBe(200);
    expect(eliminarCuentaConContrasena).toHaveBeenCalledWith('titular', 'Bicicleta#2026ubb');
  });

  it('bloquea después de cinco contraseñas incorrectas', async () => {
    (eliminarCuentaConContrasena as jest.Mock).mockRejectedValue(
      new ErrorHttp(400, 'La contraseña no es correcta', 'CONTRASENA_INCORRECTA')
    );
    const sesion = iniciarSesion('intentos');
    const estados: number[] = [];
    for (let intento = 0; intento < 6; intento += 1) {
      const res = await request(aplicacion)
        .delete('/privacidad/cuenta')
        .set('Authorization', sesion)
        .send({ contrasena: 'incorrecta' });
      estados.push(res.status);
    }

    expect(estados).toEqual([400, 400, 400, 400, 400, 429]);
  });
});
