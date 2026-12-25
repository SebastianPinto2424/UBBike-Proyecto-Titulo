import '../apoyo/configurar-entorno';

const almacen = new Map<string, string>();
const clienteRedis = {
  get: jest.fn(async (clave: string) => almacen.get(clave) ?? null),
  set: jest.fn(async (clave: string, valor: string, _opciones?: { EX: number }) => {
    almacen.set(clave, valor);
  }),
  del: jest.fn(async (clave: string) => Number(almacen.delete(clave)))
};

jest.mock('../../src/configuracion/redis', () => ({ obtenerClienteRedis: jest.fn() }));
jest.mock('../../src/modulos/auditoria/auditoria.servicio', () => ({
  registrarAuditoria: jest.fn().mockResolvedValue(undefined)
}));
jest.mock('../../src/modulos/correos/correo.servicio', () => ({
  enviarCorreo: jest.fn().mockResolvedValue(undefined)
}));
jest.mock('../../src/modulos/privacidad/eliminacion-cuenta.repositorio', () => ({
  buscarCuenta: jest.fn(),
  buscarCuentaPorCorreo: jest.fn()
}));
jest.mock('../../src/modulos/privacidad/eliminacion-cuenta.servicio', () => ({
  eliminarCuenta: jest.fn().mockResolvedValue({ message: 'ok' })
}));

import { ErrorHttp } from '../../src/comun/errores/error-http';
import { obtenerClienteRedis } from '../../src/configuracion/redis';
import { enviarCorreo } from '../../src/modulos/correos/correo.servicio';
import * as repositorio from '../../src/modulos/privacidad/eliminacion-cuenta.repositorio';
import { eliminarCuenta } from '../../src/modulos/privacidad/eliminacion-cuenta.servicio';
import {
  eliminarCuentaConEnlace,
  revisarEnlaceEliminacion,
  solicitarEnlaceEliminacion
} from '../../src/modulos/privacidad/enlace-eliminacion.servicio';

const cuenta = {
  id: 'usuario-1',
  nombre: 'Ana María Rojas Soto',
  correo: 'ana@alumnos.ubiobio.cl',
  registroParcial: false
};

const pedirEnlace = async () => {
  await solicitarEnlaceEliminacion(cuenta.correo);
  const [correo] = (enviarCorreo as jest.Mock).mock.calls.at(-1);
  return String(correo.texto).match(/\/enlaces\/eliminar-cuenta\?token=([a-f0-9]{64})/)![1];
};

beforeEach(() => {
  almacen.clear();
  (obtenerClienteRedis as jest.Mock).mockResolvedValue(clienteRedis);
  (repositorio.buscarCuenta as jest.Mock).mockResolvedValue(cuenta);
  (repositorio.buscarCuentaPorCorreo as jest.Mock).mockResolvedValue(cuenta);
});

describe('enlace para eliminar la cuenta', () => {
  it('envía un enlace de 30 minutos y guarda solo su huella', async () => {
    const token = await pedirEnlace();

    expect([...almacen.values()]).toEqual([cuenta.id]);
    expect([...almacen.keys()][0]).not.toContain(token);
    expect(clienteRedis.set).toHaveBeenCalledWith(expect.any(String), cuenta.id, { EX: 1800 });
    await expect(revisarEnlaceEliminacion(token)).resolves.toMatchObject({
      valido: true,
      correo: cuenta.correo
    });
  });

  it('si el correo no tiene cuenta no envía nada y tampoco lo revela', async () => {
    (repositorio.buscarCuentaPorCorreo as jest.Mock).mockResolvedValue(null);

    await expect(solicitarEnlaceEliminacion('nadie@ubiobio.cl')).resolves.toBeUndefined();

    expect(enviarCorreo).not.toHaveBeenCalled();
    expect(almacen.size).toBe(0);
  });

  it('sirve una sola vez', async () => {
    const token = await pedirEnlace();

    await eliminarCuentaConEnlace(token);

    expect(eliminarCuenta).toHaveBeenCalledWith(cuenta.id, 'WEB');
    await expect(eliminarCuentaConEnlace(token)).rejects.toMatchObject({ statusCode: 400 });
    await expect(revisarEnlaceEliminacion(token)).resolves.toMatchObject({ valido: false });
  });

  it('sigue vigente si la cuenta no se pudo eliminar por una bicicleta dentro', async () => {
    const token = await pedirEnlace();
    (eliminarCuenta as jest.Mock).mockRejectedValueOnce(new ErrorHttp(409, 'Bicicleta dentro'));

    await expect(eliminarCuentaConEnlace(token)).rejects.toMatchObject({ statusCode: 409 });
    await expect(revisarEnlaceEliminacion(token)).resolves.toMatchObject({ valido: true });
  });

  it.each([
    ['no está configurado', () => Promise.resolve(null)],
    ['no responde', () => Promise.reject(new Error('sin conexión'))]
  ])('si Redis %s responde 503 para cualquier correo', async (_caso, conexion) => {
    (obtenerClienteRedis as jest.Mock).mockImplementation(conexion);

    await expect(solicitarEnlaceEliminacion(cuenta.correo)).rejects.toMatchObject({
      statusCode: 503
    });
    expect(repositorio.buscarCuentaPorCorreo).not.toHaveBeenCalled();
  });
});
