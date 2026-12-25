export type ReglaCampo = {
  minimo?: number;
  maximo: number;
  patron: RegExp;
  normalizar: boolean;
  ayuda: string;
  mensajes: { obligatorio: string; maximo: string; formato: string };
};

export const mensajesCampo = ({ mensajes }: ReglaCampo) => ({
  'any.required': mensajes.obligatorio,
  'string.empty': mensajes.obligatorio,
  'string.base': mensajes.formato,
  'string.max': mensajes.maximo,
  'string.min': mensajes.formato,
  'string.pattern.base': mensajes.formato,
  'any.invalid': mensajes.formato
});
