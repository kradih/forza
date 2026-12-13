# Forza

[English](README.md)

![Pantalla de inicio de Forza con datos de ejemplo](docs/forza.png)

Forza es un diario de entrenamiento de fuerza, nutrición y peso corporal en inglés y español. Al abrirlo por primera vez está en inglés. En **Settings → Language** selecciona **Español**. La aplicación recuerda el idioma en ese dispositivo.

La PWA de Angular 22 y las aplicaciones para Linux, macOS, Android, iOS y iPadOS comparten la interfaz y el formato de datos. El diario se guarda en el dispositivo. La sincronización por carpeta es opcional.

## Primera sesión

1. Pulsa **Empezar entrenamiento**, elige una sugerencia o pulsa **Añadir ejercicio**. También puedes iniciar una rutina con el botón de reproducción.
2. Introduce kilos **por mancuerna**, repeticiones y, si quieres, el RIR. Pulsa **Registrar serie** al terminarla. La aplicación guarda la hora, inicia el descanso y deja preparada la última carga y las últimas repeticiones de ese ejercicio.
3. Pulsa una serie para corregirla o eliminarla. Toca la foto para ampliar la imagen y ver la descripción. Para cambiar el nombre del entrenamiento, toca el lápiz del título.
4. Pulsa **Finalizar** y **Finalizar y guardar**. En **Historial** puedes abrir el detalle de cada sesión y repetir sus ejercicios sin duplicar las series. En **Récords**, toca una marca para ver la sesión original.

En **Ajustes → Descanso entre series** puedes cambiar el descanso de 90 segundos, desactivarlo o elegir **Personalizado** y guardar minutos y segundos. El cambio se aplica a partir de la próxima serie. El contador conserva la hora de fin aunque cambies de pantalla. El aviso al terminar depende de que la app esté activa y el dispositivo admita vibración.

## Nutrición y peso corporal

En **Nutrición**, elige una fecha con las flechas o el calendario. Los totales de calorías, proteínas, hidratos y grasas corresponden a ese día.

- Pulsa **Escanear**, permite el uso de la cámara y centra el código en horizontal. También puedes teclear los dígitos. En **Añadir alimento** puedes buscar por nombre, marca o código y repetir platos recientes.
- Revisa los valores por 100 g o 100 ml con el envase. Elige una ración si existe o indica la cantidad consumida y pulsa **Añadir al diario**. Si falta el producto, completa la ficha a mano. Mientras conserves el registro, el siguiente escaneo recuperará los datos de tu diario.
- Usa **Estimar** para anotar un plato sin etiqueta. Introduce los valores por ración que conozcas y cuántas raciones tomaste. Puedes usar decimales. Los campos vacíos aparecen como desconocidos y el asterisco avisa de totales parciales. Toca una comida para editarla o eliminarla.
- En **Peso corporal** puedes guardar una medición en kg por día y marcarla como estimada. La gráfica muestra las últimas 30 mediciones y la diferencia entre sus extremos. El icono de historial permite revisar, editar o eliminar cualquier medición.

El lector y el [catálogo local de España](docs/foods.md) funcionan sin Internet. Las imágenes de cámara se procesan en el dispositivo y no se guardan. La PWA necesita una primera carga en HTTPS o localhost para instalarse y almacenar los recursos. Las aplicaciones nativas ya los incluyen. Los datos del catálogo proceden de [Open Food Facts](https://world.openfoodfacts.org/) bajo [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Son colaborativos, pueden contener errores y se actualizan con nuevas versiones de la app.

## Sensaciones, dolor y estadísticas

- Al finalizar, puedes valorar el esfuerzo del 1 al 10 y escribir cómo te has sentido. Para corregirlo, abre la sesión en **Historial** y pulsa **Esfuerzo percibido**.
- Pulsa **Dolor** en la barra superior en cualquier momento o **Añadir registro de dolor** al finalizar. Elige la zona, el lado si procede y la intensidad de 0 a 10. Puedes marcar una posible lesión y añadir notas. Cada entrada se guarda de forma independiente, incluso si descartas el entrenamiento.
- En **Progreso** puedes ver sesiones terminadas, volumen, esfuerzo medio y dolor medio. Elige 7 días, 8 semanas o 6 meses. Pulsa una barra para consultar las cifras de ese intervalo. Los promedios solo incluyen valoraciones registradas. El dolor de 0 cuenta. Filtra por zona y pulsa una entrada para editarla o eliminarla.

![Gráficas de ejemplo](docs/stats.png)

## Aplicaciones nativas

Los binarios incluyen el resultado de compilar Angular, las imágenes y las fuentes. Se pueden abrir sin servidor y sin red desde el primer arranque. En el navegador, el service worker descarga los recursos para el uso sin conexión. Dentro de las aplicaciones se carga la versión incluida en el binario.

| Plataforma | WebView | Resultado |
| --- | --- | --- |
| Linux | Tauri 2 y WebKitGTK | `dist/forza-linux` y paquete opcional para Arch |
| macOS 14 o posterior | Tauri 2 y WKWebView | `dist/Forza.app` universal para Apple Silicon e Intel |
| Android 8 o posterior | Capacitor 9 y Android System WebView | APK de depuración en `dist/Forza-Android.apk` |
| iOS y iPadOS 16 o posterior | Capacitor 9 y WKWebView | Un único destino de Xcode para ambos dispositivos |

**Si ya usabas la PWA**, vincula la misma carpeta en ella y en la aplicación nativa o utiliza **Nube → Exportar** y luego **Importar**. Cada aplicación, navegador y origen web usa su propio almacenamiento local.

### Omarchy y Linux

Descarga `forza-linux-x86_64.tar.gz` de la [última versión](https://github.com/kradih/forza/releases/latest). En la carpeta de descarga ejecuta lo siguiente.

```bash
tar -xzf forza-linux-x86_64.tar.gz
bash forza/scripts/install-omarchy.sh
```

El instalador copia el ejecutable a `~/.local/bin` y registra el icono y el lanzador para tu usuario. Pulsa **Super + Espacio** y busca **Forza**. Desde el código fuente también puedes usar `npm ci` y `npm run install:omarchy`.

En el equipo de compilación puedes abrir directamente el ejecutable x86-64 desde la raíz del proyecto.

```bash
./dist/forza-linux
```

Necesita GTK 3 y WebKitGTK 4.1. El paquete para Arch y Omarchy añade la entrada de menú y el icono. Para instalarlo en lugar de lanzar el ejecutable suelto, usa `sudo pacman -U ./dist/forza-bin-1.0.0-1-x86_64.pkg.tar.zst`. En distribuciones con otras versiones de las bibliotecas, recompila localmente.

Para compilar desde el código fuente utiliza Node.js 26, npm, Rust estable y las [dependencias de Tauri para Linux](https://v2.tauri.app/start/prerequisites/). En Arch, la creación del paquete también utiliza `makepkg`.

```bash
npm ci
npm run linux
# Opcional en Arch
npm run linux:arch
```

### Android

Para compilar utiliza Node.js 26, JDK 21 y el SDK de Android con la plataforma 37 y las herramientas de compilación. Configura `ANDROID_HOME` y añade `platform-tools` al `PATH`. Arranca un emulador o conecta un dispositivo con depuración USB y ejecuta estos comandos desde la raíz del proyecto.

```bash
npm ci
npm run android:apk
adb install -r dist/Forza-Android.apk
```

Para trabajar en Android Studio ejecuta `npm run android` y luego `npx cap open android`. Repite `npm run android` tras cambiar el código web o el catálogo.

El APK incluye el catálogo y funciona desde el primer arranque en modo avión. La app solicita acceso a la cámara al pulsar **Escanear**. Puedes introducir el código a mano si deniegas el permiso. Para las copias sin conexión, elige una subcarpeta local en **Documentos** mediante el selector de Android. La app no solicita permiso de Internet ni acceso general al almacenamiento. Antes de desinstalar o cambiar de móvil, usa **Sincronización → Exportar** para conservar el diario.

### macOS, iPhone y iPad

En el Mac instala Xcode con sus herramientas de línea de comandos, Node.js 26 y Rust estable mediante rustup. Desde la raíz del proyecto, prepara los dos destinos de Rust para la [aplicación universal de macOS](https://v2.tauri.app/distribute/macos-application-bundle/) y compila las tres plataformas Apple.

```bash
npm ci
rustup target add aarch64-apple-darwin x86_64-apple-darwin
npm run apple
```

- **Solo macOS.** Ejecuta `npm run macos` y abre `dist/Forza.app` o cópiala a Aplicaciones. La configuración usa firma local ad hoc para uso personal. La distribución pública requeriría su propio proceso de firma y notarización.
- **Instalación personal en iPhone y iPad.** Ejecuta `npm run ios` y `npx cap open ios`. Selecciona el destino **App** en Xcode, elige tu equipo en **Signing & Capabilities** y ajusta el identificador de aplicación si tu cuenta lo requiere. Selecciona el dispositivo y pulsa **Run**. Repite con el otro dispositivo. El proyecto incluye el selector nativo de Archivos. Consulta la [guía de Capacitor para iOS](https://capacitorjs.com/docs/ios).
- **Compilación por terminal.** Tanto `npm run apple` como `npm run ios:device` generan `dist/Forza-iOS-sin-firmar.app` si no indicas un equipo. Ese archivo no se puede instalar hasta firmarlo. Con el certificado y perfil de desarrollo ya configurados en el Mac puedes usar `FORZA_TEAM=TU_EQUIPO FORZA_BUNDLE_ID=tu.identificador npm run ios:device` para crear `dist/Forza-iOS.app`.

### Desarrollo y PWA

Ejecuta `npm start` para desarrollo web en el puerto 4200 o `npm run desktop:dev` para abrir la aplicación de escritorio con recarga en desarrollo. Para probar la PWA de producción, con Python 3 disponible, ejecuta `npm run build` y `npm run preview`. Abre [Forza en este equipo](http://127.0.0.1:4182/). En otros dispositivos puedes servir el contenido de `dist/forza/browser/` en la raíz de un sitio HTTPS. Consulta las [opciones de instalación de PWA](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable).

## Vincular una carpeta

1. Crea una carpeta privada en tu servicio de sincronización. En el escritorio tiene que estar montada o disponible mediante el sistema de archivos. En iPhone y iPad el proveedor debe permitir seleccionar una carpeta con permisos de lectura y escritura en Archivos.
2. Toca el icono de nube, pulsa **Elegir carpeta** y concede acceso. Vincula la misma carpeta en los demás dispositivos. Puedes utilizar iCloud Drive entre dispositivos Apple. Para incluir Linux, elige un proveedor que permita acceder a esa misma carpeta desde Linux.
3. Tras la primera sincronización, comprueba que la nube muestra la hora de la última operación. Si el navegador vuelve a solicitar permisos, pulsa **Sincronizar ahora**. **Desvincular carpeta** conserva los datos y archivos.

Los binarios de Linux y macOS usan un [diálogo nativo de Tauri](https://v2.tauri.app/plugin/dialog/). Rust guarda la ruta en el directorio de configuración de la aplicación y solo lee automáticamente archivos de Forza en esa carpeta. La PWA en navegadores de escritorio compatibles usa [File System Access](https://developer.mozilla.org/en-US/docs/Web/API/Window/showDirectoryPicker). Safari web tiene la alternativa manual. El proyecto para iOS usa el [selector de directorios de Apple](https://developer.apple.com/documentation/uikit/providing-access-to-directories) con permisos persistentes y lecturas y escrituras coordinadas.

Forza escribe un archivo `forza-<UUID>.json` por instalación. Combina los cambios al abrir la app, recuperar el foco o la conexión, después de cada modificación y cada minuto con la app visible. El proveedor de nube se encarga de transferir los archivos. Antes de cambiar de dispositivo deja que termine esa transferencia.

Las series con identificadores distintos se conservan. Si editas el mismo registro en varios dispositivos, prevalece la edición con la fecha de modificación más reciente. Mantén sincronizados los relojes. Las eliminaciones dejan una marca en los archivos para que las copias anteriores no recuperen series borradas. Al editar simultáneamente una rutina, prevalece una sola versión de su lista de ejercicios. El idioma y el descanso predeterminado son locales. Los registros de dolor se combinan por identificador.

**Privacidad y recuperación.** El diario usa IndexedDB y un registro temporal de escrituras pendientes en el almacenamiento local. Las copias JSON incluyen los datos en claro, incluidas las notas, el dolor, el esfuerzo, las comidas, el peso corporal y las marcas de eliminación. Guarda la carpeta en un espacio privado. **Nube → Exportar** crea una copia independiente. **Importar** valida y combina el archivo con tus datos. Exporta una copia antes de borrar los datos del navegador o desinstalar la app.

## Cómo se cuentan las marcas

- Dos mancuernas de 12 kg y 10 repeticiones se anotan como **12 kg × 10** y aportan **240 kg** de volumen. En ejercicios unilaterales indica las repeticiones por lado. El cálculo incluye ambos lados. En el curl alterno se cuenta una mancuerna por repetición de cada brazo.
- En ejercicios de peso corporal, 0 kg significa sin lastre. Solo se suma la carga externa. Las repeticiones con 0 kg tienen su propio récord.
- El RIR expresa las repeticiones que crees que aún podrías hacer. Un cero registrado se distingue de un campo vacío. El RIR no altera los récords.
- Se calculan el peso máximo por mancuerna, las mejores repeticiones a cada peso, el mayor volumen por ejercicio en una sesión y el mayor volumen de una sesión completa. Las sesiones abiertas también cuentan. El trofeo identifica una primera marca o una mejora en el momento de hacer la serie.
- Para 2–10 repeticiones con mancuernas, la [fórmula de Epley](https://pmc.ncbi.nlm.nih.gov/articles/PMC13198847/) estima la 1RM como `kg × (1 + repeticiones / 30)`. Una sola repetición cuenta por su carga real. La app omite la estimación en series más largas y ejercicios de peso corporal. El resultado es orientativo.

## Catálogo

Los 48 ejercicios se definen en [src/catalog.ts](src/catalog.ts). El buscador acepta nombres coloquiales y palabras sin tildes. Las variantes tienen marcas independientes. Para la terminología se consultaron la [biblioteca de MuscleWiki](https://musclewiki.com/es-es/exercises), los [ejercicios con mancuernas de Vitónica](https://www.vitonica.com/entrenamiento/31-ejercicios-mancuernas-para-entrenar-todo-tu-cuerpo), la [guía de pájaros](https://www.vitonica.com/musculacion/guia-para-principiantes-xxix-elevaciones-laterales-tronco-inclinado-hacia-adelante-o-pajaro), la [sentadilla a una pierna en Strength Level](https://strengthlevel.es/estandares-de-fuerza/sentadilla-a-una-pierna/lb) y [Fit Generation](https://fitgeneration.es/rutina-pierna-completa/).

Las imágenes de [public/images](public/images) son ilustraciones generadas con la herramienta integrada `image_gen`. Sirven para reconocer los movimientos y pueden contener imprecisiones de postura o agarre. Los [prompts originales](docs/imagenes.md) incluyen las ocho láminas de ejercicios y las dos imágenes de portada y rutinas.

## Verificación

Con un emulador Android de pruebas en modo avión, ejecuta `npm run test:android`. Si hay varios dispositivos, indica el emulador con `ANDROID_SERIAL=emulator-5554 npm run test:android` y sustituye el identificador por el que muestre `adb devices`. Gradle instala y desinstala la app de prueba. Se comprueba el arranque sin permiso de Internet, la lectura del catálogo, el acceso al complemento de carpetas y el botón Atrás.

```bash
npm test
npm run build
npm run test:desktop
npx playwright install chromium webkit
npm run test:e2e
```

Las pruebas de Rust verifican la lectura y la sustitución de copias, la persistencia de la carpeta, la desvinculación y el rechazo de enlaces simbólicos. Las pruebas de navegador sirven la compilación en el puerto 4183. En Linux se usa el Chromium del sistema si existe. Puedes especificar otra ruta de WebKit con `WEBKIT_PATH`. La prueba de carpeta usa el sistema de archivos privado de Chromium, sustituyendo el diálogo de selección. WebKit omite esa prueba. Para comprobar iCloud en hardware, vincula una carpeta de prueba en el Mac y el iPhone, registra una serie en cada dispositivo y verifica que se ven las dos tras sincronizar. Comprueba también la restauración del permiso tras cerrar y volver a abrir la app.
