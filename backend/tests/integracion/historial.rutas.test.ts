import '../apoyo/configurar-entorno';

jest.mock('../../src/configuracion/redis', () => ({
  obtenerClienteRedis: jest.fn().mockResolvedValue(null)
}));

jest.mock('../../src/configuracion/prisma', () => ({
  prisma: {
    $queryRaw: jest.fn().mockResolvedValue([{ '?column?': 1 }]),
    usuario: { findUnique: jest.fn() }
  }
}));

jest.mock('../../src/modulos/historial/historial.servicio', () => ({
  listarMovimientos: jest.fn(),
  listarMovimientosParaExportar: jest.fn().mockResolvedValue([]),
  opcionesHistorial: jest.fn(),
  resumenHistorial: jest.fn()
}));

jest.mock('../../src/modulos/historial/historial.repositorio', () => ({
  buscarNombresUsuarios: jest.fn().mockResolvedValue([{ id: 'u1', nombre: 'Carla Central' }]),
  buscarNombresBicicleteros: jest.fn().mockResolvedValue([])
}));

jest.mock('../../src/modulos/auditoria/auditoria.servicio', () => ({
  registrarAuditoria: jest.fn()
}));

import request from 'supertest';
import { aplicacion } from '../../src/aplicacion';
import { prisma } from '../../src/configuracion/prisma';
import { crearTokenSesion } from '../../src/modulos/autenticacion/autenticacion.tokens';
import { listarMovimientosParaExportar } from '../../src/modulos/historial/historial.servicio';
import { RolUsuario } from '../../src/modulos/usuarios/rol-usuario';

const buscarUsuario = prisma.usuario.findUnique as jest.Mock;

const autenticar = (rol: RolUsuario) => {
  buscarUsuario.mockResolvedValue({
    id: 'u1',
    rol,
    versionSesion: 1,
    cuentaActiva: true,
    correoVerificado: true,
    debeCambiarContrasena: false
  });
  return `Bearer ${crearTokenSesion('u1', rol, 1)}`;
};

const descargar = (ruta: string, token?: string) => {
  const peticion = request(aplicacion)
    .get(ruta)
    .buffer(true)
    .parse((respuesta, terminar) => {
      const partes: Buffer[] = [];
      respuesta.on('data', (parte: Buffer) => partes.push(parte));
      respuesta.on('end', () => terminar(null, Buffer.concat(partes)));
    });
  return token ? peticion.set('Authorization', token) : peticion;
};

describe('rutas de exportacion del historial', () => {
  it('sin token responde 401 y no consulta movimientos', async () => {
    const res = await request(aplicacion).get('/historial/exportar-pdf');

    expect(res.status).toBe(401);
    expect(listarMovimientosParaExportar).not.toHaveBeenCalled();
  });

  it('entrega el pdf como adjunto que no se guarda en cache', async () => {
    const res = await descargar(
      '/historial/exportar-pdf?periodo=MES',
      autenticar(RolUsuario.ADMIN_CENTRAL)
    );

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toBe('application/pdf');
    expect(res.headers['content-disposition']).toBe(
      'attachment; filename="historial-movimientos-ubbike.pdf"'
    );
    expect(res.headers['cache-control']).toBe('no-store');
    expect((res.body as Buffer).subarray(0, 5).toString()).toBe('%PDF-');
    expect(listarMovimientosParaExportar).toHaveBeenCalledWith(
      expect.objectContaining({ usuarioId: 'u1', periodo: 'MES', limite: 1001 })
    );
  });

  it('mantiene la exportacion a excel en su ruta', async () => {
    const res = await descargar('/historial/exportar-excel', autenticar(RolUsuario.ADMINISTRADOR));

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toBe(
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    expect(res.headers['cache-control']).toBe('no-store');
    expect((res.body as Buffer).subarray(0, 2).toString()).toBe('PK');
  });

  it('un filtro desconocido responde 400 sin consultar', async () => {
    const res = await request(aplicacion)
      .get('/historial/exportar-pdf?periodo=SIGLO')
      .set('Authorization', autenticar(RolUsuario.ADMIN_CENTRAL));

    expect(res.status).toBe(400);
    expect(listarMovimientosParaExportar).not.toHaveBeenCalled();
  });

  it('un guardia recibe 403 con el motivo', async () => {
    const res = await request(aplicacion)
      .get('/historial/exportar-pdf')
      .set('Authorization', autenticar(RolUsuario.GUARDIA));

    expect(res.status).toBe(403);
    expect(res.body.message).toBe('Solo la administración puede exportar el historial');
  });
});
