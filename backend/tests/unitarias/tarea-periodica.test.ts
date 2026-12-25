import { iniciarTareaPeriodica } from '../../src/comun/utilidades/tarea-periodica';

const intervalo = 60_000;

describe('tarea periódica', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('se ejecuta al iniciar y se repite después de cada intervalo', async () => {
    const tarea = jest.fn().mockResolvedValue(undefined);
    const detener = iniciarTareaPeriodica('prueba', tarea, intervalo);

    expect(tarea).toHaveBeenCalledTimes(1);
    await jest.advanceTimersByTimeAsync(intervalo - 1);
    expect(tarea).toHaveBeenCalledTimes(1);
    await jest.advanceTimersByTimeAsync(1);
    expect(tarea).toHaveBeenCalledTimes(2);

    await detener();
  });

  it('un error queda registrado y no impide la siguiente ejecución', async () => {
    const registro = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    const tarea = jest
      .fn()
      .mockRejectedValueOnce(new Error('sin base'))
      .mockResolvedValue(undefined);
    const detener = iniciarTareaPeriodica('prueba', tarea, intervalo);

    await jest.advanceTimersByTimeAsync(intervalo);

    expect(tarea).toHaveBeenCalledTimes(2);
    expect(registro).toHaveBeenCalledWith(
      '[prueba] No se pudo completar la tarea periódica',
      expect.any(Error)
    );
    registro.mockRestore();
    await detener();
  });

  it('al detenerla espera la ejecución en curso y no programa otra', async () => {
    let terminar = () => undefined as void;
    const tarea = jest.fn(() => new Promise<void>((resolver) => (terminar = resolver)));
    const detener = iniciarTareaPeriodica('prueba', tarea, intervalo);
    let detenida = false;

    const cierre = detener().then(() => (detenida = true));
    await jest.advanceTimersByTimeAsync(intervalo);
    expect(detenida).toBe(false);

    terminar();
    await cierre;
    await jest.advanceTimersByTimeAsync(intervalo);
    expect(tarea).toHaveBeenCalledTimes(1);
  });
});
