import {
  accesos,
  formatos,
  tipos,
  type DocumentacionModulo
} from '../../comun/documentacion/documentacion-modulo';

export const documentacionSoporte: DocumentacionModulo = {
  etiqueta: 'Soporte',
  descripcion: 'Página pública de ayuda',
  base: '/soporte',
  operaciones: [
    {
      metodo: 'get',
      ruta: '/',
      resumen: 'Mostrar las preguntas frecuentes y el correo de contacto',
      acceso: accesos.publico,
      exito: {
        descripcion: 'Página de soporte',
        contenido: tipos.texto,
        formato: formatos.pagina
      }
    }
  ]
};
