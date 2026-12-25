import { aplicacion } from './aplicacion';
import { cargarDatosIniciales } from './configuracion/datos-iniciales';
import { entorno } from './configuracion/entorno';
import { prisma } from './configuracion/prisma';
import { iniciarTareaPeriodica } from './comun/utilidades/tarea-periodica';
import { inicializarTiempoReal } from './tiempo-real/tiempo-real';
import { iniciarEntregas } from './modulos/entregas/entrega.procesador';
import { anonimizarCuentasVencidas } from './modulos/privacidad/anonimizacion-cuenta.servicio';
import { cerrarRedis } from './configuracion/redis';
import { asegurarAdministradorInicial } from './modulos/usuarios/administrador-inicial.servicio';

const intervaloAnonimizacionMs = 6 * 60 * 60 * 1000;

const iniciarServidor = async (): Promise<void> => {
  try {
    await prisma.$connect();
    if (entorno.datosDemo.habilitados) {
      await cargarDatosIniciales();
    }
    await asegurarAdministradorInicial();

    const servidor = aplicacion.listen(entorno.puerto, () => {
      console.log(`UBBike backend escuchando en puerto ${entorno.puerto}`);
    });
    servidor.keepAliveTimeout = 95000;
    servidor.headersTimeout = 96000;

    const tiempoReal = inicializarTiempoReal(servidor);
    const detenerEntregas = iniciarEntregas();
    const detenerAnonimizacion = iniciarTareaPeriodica(
      'privacidad',
      anonimizarCuentasVencidas,
      intervaloAnonimizacionMs
    );
    let cerrando = false;

    const cerrar = async () => {
      if (cerrando) return;
      cerrando = true;
      const limite = setTimeout(() => process.exit(1), 45000);
      limite.unref();
      await new Promise<void>((resolve) => tiempoReal.close(() => resolve()));
      await detenerEntregas();
      await detenerAnonimizacion();
      await cerrarRedis();
      await prisma.$disconnect();
      clearTimeout(limite);
      process.exit(0);
    };

    process.on('SIGINT', cerrar);
    process.on('SIGTERM', cerrar);
  } catch (error) {
    console.error('No se pudo iniciar el backend de UBBike', error);
    process.exit(1);
  }
};

void iniciarServidor();
