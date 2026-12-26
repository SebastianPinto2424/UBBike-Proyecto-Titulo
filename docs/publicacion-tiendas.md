# Publicación en Google Play y App Store

Guía para publicar UBBike en ambas tiendas. El backend debe estar en producción (ver [`despliegue.md`](despliegue.md)) antes de enviar la app a revisión.

## Direcciones que piden las tiendas

| Dato | Dirección |
| --- | --- |
| Política de privacidad | `https://SUBDOMINIO/privacidad` |
| Términos de uso | `https://SUBDOMINIO/privacidad/terminos` |
| Eliminación de la cuenta | `https://SUBDOMINIO/privacidad/eliminar-cuenta` |
| Soporte | `https://SUBDOMINIO/soporte` |

Las cuatro muestran el correo de `CORREO_SOPORTE`. Alguien debe revisar ese buzón, porque ahí llegan las consultas sobre datos personales.

Si cambia la forma en que la app usa los datos, hay que actualizar a la vez:

- la política (`backend/src/modulos/privacidad/privacidad.vistas.ts`) y su fecha (`backend/src/modulos/privacidad/privacidad.reglas.ts`);
- el manifiesto de privacidad de iOS (`mobile/ios/Runner/PrivacyInfo.xcprivacy`);
- los formularios de ambas tiendas.

En UBBike las personas envían fotos y textos que ven los guardias y los administradores. Por eso se aplica la [política de contenido generado por usuarios](https://support.google.com/googleplay/android-developer/answer/9876937) de Google Play, que incluye a las apps de una institución. La app la cumple así:

- El registro y las páginas que activan una cuenta avisan, junto al botón, que se aceptan los términos de uso y la política de privacidad. La auditoría guarda la fecha de cada versión aceptada.
- Los términos dicen qué contenido se prohíbe y qué pasa si no se cumplen (`backend/src/modulos/privacidad/terminos.vistas.ts`, con su fecha en `privacidad.reglas.ts`).
- El servidor rechaza los textos con palabras ofensivas y la app indica qué campo corregir (`backend/src/comun/contenido/`). La lista no detecta todo y no revisa las fotos.
- Cualquier persona puede informar un contenido o una conducta con una incidencia en la app o por correo, y la administración puede desactivar o eliminar la cuenta.

La App Store pide lo mismo en la [guía 1.2](https://developer.apple.com/app-store/review/guidelines/): un filtro de contenido, una forma de denunciar, el bloqueo de quien abusa y un contacto publicado. No exige un contrato propio: si no se entrega uno, se aplica la licencia estándar de Apple.

La app usa el nombre de la Universidad del Bío-Bío. Antes de publicarla, pide su autorización por escrito: ambas tiendas pueden exigirla durante la revisión.

## Datos que se declaran

| Dato | Google Play, Seguridad de los datos | App Store, Privacidad de la app |
| --- | --- | --- |
| Nombre | Información personal: nombre | Información de contacto: nombre |
| Correo | Información personal: dirección de correo electrónico | Información de contacto: correo electrónico |
| RUT | Información personal: otra información | Otros datos |
| Identificador de la cuenta | Información personal: ID de usuario | Identificadores: ID de usuario |
| Fotos de bicicletas e incidencias | Fotos y videos: fotos | Contenido del usuario: fotos o videos |
| Textos de solicitudes e incidencias | Actividad en la app: otro contenido generado por el usuario | Contenido del usuario: otro contenido |
| Ingresos y retiros | Actividad en la app: otras acciones | Otros datos |
| Identificador para notificaciones | ID de dispositivo u otros ID | Identificadores: ID del dispositivo |

Para todos los datos:

- La finalidad es el funcionamiento de la app y la administración de la cuenta.
- Quedan vinculados a la identidad de la persona.
- No se usan para publicidad ni para seguimiento.
- No se comparten con terceros. Google, Cloudflare y el servicio de correo son proveedores que procesan los datos por encargo de UBBike.
- Viajan cifrados y la persona puede pedir que se eliminen.
- Al eliminar la cuenta, el acceso se cierra en el momento y la identidad se conserva 90 días en el historial por seguridad. Después se borra de forma automática. La política lo informa, como piden ambas tiendas. El plazo es `diasConservacionIdentidad` (`backend/src/modulos/privacidad/eliminacion-cuenta.reglas.ts`) y, si cambia, hay que ajustar también los textos de `pantalla_eliminar_cuenta.dart`.

La ubicación no se declara como dato recopilado: la distancia a los bicicleteros se calcula en el celular y no se envía al servidor.

## Cuentas para la revisión

El registro exige un correo de la universidad, así que ambas tiendas necesitan cuentas de prueba para revisar la app. Se entregan en el formulario de acceso de cada consola, nunca en la descripción ni en este repositorio.

- Una cuenta de estudiante con una bicicleta registrada y otra de guardia permiten probar el flujo completo.
- Otra cuenta de estudiante sirve para probar la eliminación. Al eliminarla, hay que registrarla de nuevo antes de la siguiente revisión.

## Google Play

1. Crea la cuenta en Google Play Console.
2. Sube el número después del `+` en `version` de `mobile/pubspec.yaml`. Google Play no acepta dos paquetes con el mismo número.
3. Compila el paquete con la llave de firma propia y `google-services.json` (pasos 4 y 7 de `despliegue.md`):

   ```bash
   cd mobile
   flutter build appbundle --release --dart-define=API_BASE_URL=https://SUBDOMINIO
   ```

   El archivo queda en `mobile/build/app/outputs/bundle/release/app-release.aab`.
4. Crea la app en la consola y acepta la firma de apps de Google Play. La llave propia pasa a ser la llave de carga.
5. Completa **Contenido de la app**: política de privacidad, acceso a la app, anuncios (no tiene), clasificación (declara que las personas envían fotos y textos), público objetivo (mayores de 18 años), seguridad de los datos y la dirección para eliminar la cuenta.
6. Completa la ficha con los textos, el ícono, el gráfico y las capturas.
7. Publica primero en una prueba. Una cuenta personal creada después del 13 de noviembre de 2023 necesita una prueba cerrada con al menos 12 personas durante 14 días antes de pasar a producción.

La app ya cumple los requisitos técnicos: apunta a Android 16 (API 36), incluye código de 64 bits, solo acepta conexiones HTTPS en la versión release y pide únicamente los permisos de cámara, ubicación y notificaciones.

## App Store

1. Contrata el Apple Developer Program.
2. En un Mac con Xcode 26 o posterior, abre `mobile/ios/Runner.xcworkspace` y elige el equipo en **Signing & Capabilities**.
3. Activa las notificaciones:
   1. Agrega las capacidades **Push Notifications** y **Background Modes > Remote notifications**.
   2. Crea una llave APNs y cárgala en Firebase.
   3. Agrega `GoogleService-Info.plist` a `Runner` desde Xcode.
4. Compila y sube el paquete con Transporter o Xcode:

   ```bash
   cd mobile
   flutter build ipa --release --dart-define=API_BASE_URL=https://SUBDOMINIO
   ```

5. En App Store Connect completa la ficha, la privacidad de la app, la dirección de soporte y las notas para la revisión.
6. Prueba la app con TestFlight antes de enviarla a revisión.

Si la universidad prefiere que la app no aparezca en las búsquedas, puede pedir a Apple la distribución no listada, que se instala con un enlace directo.

El proyecto ya incluye lo que Apple revisa al subir el paquete: manifiesto de privacidad, declaración de cifrado, ícono sin transparencia, textos de los permisos e idioma español. La app se publica solo para iPhone. El flujo `.github/workflows/ios-tienda.yml` compila la versión release con Xcode 26 y comprueba esos puntos en cada cambio de iOS.
