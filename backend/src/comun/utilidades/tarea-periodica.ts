export const iniciarTareaPeriodica = (
  nombre: string,
  tarea: () => Promise<unknown>,
  intervaloMs: number
) => {
  let detenida = false;
  let temporizador: ReturnType<typeof setTimeout> | undefined;
  let ejecucion: Promise<void> = Promise.resolve();

  const completar = async () => {
    try {
      await tarea();
    } catch (error) {
      console.error(`[${nombre}] No se pudo completar la tarea periódica`, error);
    }
    if (!detenida) temporizador = setTimeout(ejecutar, intervaloMs);
  };

  const ejecutar = () => {
    ejecucion = completar();
  };

  ejecutar();

  return async () => {
    detenida = true;
    clearTimeout(temporizador);
    await ejecucion;
  };
};
