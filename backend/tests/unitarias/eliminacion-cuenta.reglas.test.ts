import {
  archivarRutEliminado,
  correoCuentaEliminada,
  esCuentaEliminadaPorTitular,
  limiteConservacionIdentidad,
  nombresIdentificables
} from '../../src/modulos/privacidad/eliminacion-cuenta.reglas';
import { correoVisible } from '../../src/modulos/privacidad/eliminacion-cuenta.textos';
import { archivarCorreoEliminado } from '../../src/modulos/usuarios/usuario.reglas';

const usuarioId = '3f2b1c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d';

describe('reglas de la eliminación de cuenta', () => {
  it('reemplaza el correo por uno que no identifica a la persona ni existe', () => {
    const correo = correoCuentaEliminada(usuarioId);

    expect(correo).toBe('3f2b1c4d5e6f@eliminada.invalid');
    expect(esCuentaEliminadaPorTitular(correo)).toBe(true);
    expect(esCuentaEliminadaPorTitular('ana@alumnos.ubiobio.cl')).toBe(false);
  });

  it('una cuenta archivada por administración no cuenta como eliminada por su titular', () => {
    const archivado = archivarCorreoEliminado('ana@alumnos.ubiobio.cl', usuarioId);

    expect(archivado).toBe('ana@alumnos.ubiobio.cl.eliminado.3f2b1c4d');
    expect(esCuentaEliminadaPorTitular(archivado)).toBe(false);
  });

  it('el historial muestra que la cuenta se eliminó y no el correo interno', () => {
    expect(correoVisible(correoCuentaEliminada(usuarioId))).toBe('Cuenta eliminada');
    expect(correoVisible('ana@alumnos.ubiobio.cl')).toBe('ana@alumnos.ubiobio.cl');
  });

  it('archiva el RUT de forma legible para que la persona lo pueda usar otra vez', () => {
    const archivado = archivarRutEliminado('20.111.111-0');

    expect(archivado).toBe('20.111.111-0 (baja)');
    expect(archivado.length).toBeLessThanOrEqual(20);
  });

  it('conserva la identidad en el historial durante 90 días', () => {
    expect(limiteConservacionIdentidad(new Date('2026-12-25T15:00:00Z'))).toEqual(
      new Date('2026-09-26T15:00:00Z')
    );
  });

  it('solo busca en los avisos nombres completos y no el de un registro pendiente', () => {
    expect(
      nombresIdentificables([
        { nombre: ' Ana María Rojas Soto ', registroParcial: false },
        { nombre: 'Registro pendiente', registroParcial: true },
        { nombre: 'Ana', registroParcial: false }
      ])
    ).toEqual(['Ana María Rojas Soto']);
  });
});
