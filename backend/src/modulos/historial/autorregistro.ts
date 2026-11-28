type MovimientoConParticipantes = {
  usuarioId: string;
  validadoPorGuardiaId: string;
};

export const esAutorregistro = (movimiento: MovimientoConParticipantes) =>
  movimiento.usuarioId === movimiento.validadoPorGuardiaId;
