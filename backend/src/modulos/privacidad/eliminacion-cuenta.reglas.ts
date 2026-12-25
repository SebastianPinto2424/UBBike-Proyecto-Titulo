import type { Usuario } from '../../generated/prisma/client';

export const dominioCuentaEliminada = '@eliminada.invalid';
export const diasConservacionIdentidad = 90;

const milisegundosPorDia = 24 * 60 * 60 * 1000;

type CuentaConNombre = Pick<Usuario, 'nombre' | 'registroParcial'>;

export const correoCuentaEliminada = (usuarioId: string) =>
  `${usuarioId.replace(/-/g, '').slice(0, 12)}${dominioCuentaEliminada}`;

export const esCuentaEliminadaPorTitular = (correo: string) =>
  correo.endsWith(dominioCuentaEliminada);

export const archivarRutEliminado = (rut: string) => `${rut} (baja)`;

export const limiteConservacionIdentidad = (ahora: Date) =>
  new Date(ahora.getTime() - diasConservacionIdentidad * milisegundosPorDia);

export const nombresIdentificables = (cuentas: CuentaConNombre[]) =>
  cuentas
    .filter((cuenta) => !cuenta.registroParcial && cuenta.nombre.trim().includes(' '))
    .map((cuenta) => cuenta.nombre.trim());
