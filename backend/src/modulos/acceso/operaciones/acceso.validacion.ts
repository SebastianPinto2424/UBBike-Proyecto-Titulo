import Joi from 'joi';
import { TipoMovimiento } from '../../historial/tipo-movimiento';
import {
  esquemaAroBicicleta,
  esquemaColorBicicleta,
  esquemaDescripcionBicicleta,
  esquemaFotoBicicleta,
  esquemaMarcaBicicleta,
  esquemaModeloBicicleta,
  esquemaNumeroSerieBicicleta
} from '../../bicicletas/bicicleta.validacion';
import { validarRutChileno } from '../../../comun/utilidades/rut';
import { sinPalabrasProhibidas } from '../../../comun/contenido/texto-permitido';
import { esquemaTokenQr } from '../../qr/qr.validacion';

const esquemaCorreoGestionManual = Joi.string().trim().lowercase().email().max(160).messages({
  'string.email': 'Ingresa un correo válido',
  'string.max': 'El correo no puede superar 160 caracteres'
});

const esquemaComentario = Joi.string()
  .trim()
  .max(600)
  .custom(sinPalabrasProhibidas('el comentario'))
  .allow('', null);

const esquemaMotivo = Joi.string().trim().max(600).custom(sinPalabrasProhibidas('el motivo'));

export const esquemaConfirmarQr = Joi.object({
  token: esquemaTokenQr.required(),
  bicicleteroId: Joi.string().uuid().optional(),
  comentario: esquemaComentario.optional()
});

export const esquemaDenegarQr = Joi.object({
  token: esquemaTokenQr.required(),
  motivo: esquemaMotivo.min(3).required(),
  bicicleteroId: Joi.string().uuid().optional()
});

export const esquemaMovimientoPropio = Joi.object({
  bicicletaId: Joi.string().uuid().required().messages({
    'any.required': 'Debes indicar tu bicicleta',
    'string.guid': 'La bicicleta indicada no es válida'
  })
});

export const esquemaBuscarGestionManual = Joi.object({
  correo: Joi.string().trim().lowercase().max(160),
  rut: Joi.string().trim().max(20)
})
  .or('correo', 'rut')
  .messages({ 'object.missing': 'Debes indicar correo o RUT para buscar coincidencias' });

export const esquemaReenvioRegistroManual = Joi.object({
  usuarioId: Joi.string().uuid().required()
});

export const esquemaGestionManual = Joi.object({
  nombre: Joi.string().trim().min(3).max(120).custom(sinPalabrasProhibidas('el nombre')).optional(),
  correo: esquemaCorreoGestionManual.optional(),
  rut: Joi.string().trim().max(20).custom(validarRutChileno).optional().messages({
    'any.invalid': 'RUT inválido. Usa el formato con guion: xx.xxx.xxx-x'
  }),
  bicicletaId: Joi.string().uuid().optional(),
  bicicletaDescripcion: esquemaDescripcionBicicleta.optional(),
  bicicletaMarca: esquemaMarcaBicicleta.optional(),
  bicicletaModelo: esquemaModeloBicicleta.optional(),
  bicicletaColor: esquemaColorBicicleta.optional(),
  bicicletaAro: esquemaAroBicicleta.optional(),
  bicicletaNumeroSerie: esquemaNumeroSerieBicicleta.optional(),
  bicicletaFotoUrl: esquemaFotoBicicleta.optional(),
  crearBicicletaNueva: Joi.boolean().default(false),
  bicicleteroId: Joi.string().uuid().optional(),
  tipo: Joi.string()
    .valid(...Object.values(TipoMovimiento))
    .required(),
  denegar: Joi.boolean().default(false),
  comentario: esquemaComentario.optional(),
  motivo: Joi.when('denegar', {
    is: true,
    then: esquemaMotivo.min(3).required(),
    otherwise: esquemaMotivo.allow('', null)
  })
}).or('correo', 'rut');
