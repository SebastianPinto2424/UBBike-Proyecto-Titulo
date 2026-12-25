import { Router } from 'express';
import { prepararPagina } from '../../comun/middlewares/pagina.middleware';
import { mostrarSoporte } from './soporte.controlador';

const rutasSoporte = Router();

rutasSoporte.get('/', prepararPagina, mostrarSoporte);

export { rutasSoporte };
