# Forza

[English](README.md)

![Inicio de Forza en español con tres rutinas y un resumen semanal de ejemplo](docs/forza-es.png)

Forza es un diario de entrenamiento de fuerza, nutrición y peso corporal en inglés y español. Al abrirlo por primera vez está en inglés. En **Settings → Language** selecciona **Español**. La aplicación recuerda el idioma en ese dispositivo.

Con la [app para Apple Watch](#apple-watch-y-salud) puedes registrar series desde la muñeca, consultar las pulsaciones y las calorías activas y guardar los entrenamientos de fuerza en Salud.

La PWA de Angular 22 y las aplicaciones para Linux, macOS, Android, iOS y iPadOS comparten la interfaz y el formato de datos. El diario se guarda en el dispositivo. La sincronización por carpeta es opcional.

## Primera sesión

1. Pulsa **Empezar entrenamiento**, elige una sugerencia o pulsa **Añadir ejercicio**. También puedes iniciar una rutina con el botón de reproducción.
2. Introduce kilos **por mancuerna**, repeticiones y, si quieres, el RIR. Pulsa **Registrar serie** al terminarla. La aplicación guarda la hora, inicia el descanso y deja preparados los valores para la siguiente serie.
3. Pulsa una serie para corregirla o eliminarla. Toca la foto para ampliar la imagen y ver la descripción. Para cambiar el nombre del entrenamiento, toca el lápiz del título.
4. Pulsa **Finalizar** y **Finalizar y guardar**. En **Historial** puedes abrir el detalle de cada sesión y repetir sus ejercicios sin duplicar las series. En **Récords**, toca una marca para ver la sesión original.

En el móvil y en el Apple Watch, toca **+** para sumar 0,5 kg o una repetición. Mantén pulsado **+** para subir el valor cada vez más rápido, hasta 10 pasos por segundo. Suelta el botón para parar.

En el móvil puedes consultar tus récords mientras entrenas, al revisar una sesión o al abrir la ficha del ejercicio. En este [ejemplo de press de banca](docs/exercise-records-es.png), la serie con más repeticiones fue de 15 con 12,5 kg por mancuerna y la de mayor peso fue de 8 con 20 kg. Si empatas en repeticiones, Forza muestra la serie de mayor peso. Si empatas en peso, muestra la de más repeticiones.

En **Ejercicios → Core** encontrarás 14 ejercicios. Para las planchas, el barco y el hollow hold, introduce los **segundos** que mantuviste la postura. En la plancha lateral anota el tiempo por lado. Para los crunches, las elevaciones de piernas, los giros rusos, los escaladores y el bird dog, anota las repeticiones.

Para medir una postura, pulsa el botón de reproducción del cronómetro. Puedes pausar, continuar o volver a cero con la flecha circular. Pulsa **Registrar serie** para guardar los segundos completos, incluso si el cronómetro sigue en marcha. También puedes escribir el tiempo a mano. El cronómetro está disponible en el reloj junto al botón de la serie.

En **Ajustes → Descanso entre series** puedes cambiar el descanso de 90 segundos, desactivarlo o elegir **Personalizado** y guardar minutos y segundos. El cambio se aplica a partir de la próxima serie. El contador conserva la hora de fin aunque cambies de pantalla. El aviso al terminar depende de que la app esté activa y el dispositivo admita vibración.

| Cronómetro en marcha | Descanso entre series |
| :---: | :---: |
| <img src="docs/stopwatch-es.png" width="310" alt="Plancha lateral con el cronómetro en 42 segundos y los botones para pausar, reiniciar y registrar la serie"> | <img src="docs/rest-es.png" width="310" alt="Serie guardada de 42 segundos por lado y cuenta atrás con las opciones de añadir 15 segundos u omitir el descanso"> |

## Apple Watch y Salud

Instala Forza en el iPhone y en el Apple Watch enlazado con watchOS 10 o posterior. Puedes empezar en cualquiera de los dos dispositivos y registrar series en ambos.

| Inicio | Registro de series | Métricas en directo |
| :---: | :---: | :---: |
| ![Inicio de un entrenamiento de fuerza en Forza](docs/watch/start-es.png) | ![Curl de bíceps martillo, 12 kg por mancuerna y 10 repeticiones para la tercera serie](docs/watch/sets-es.png) | ![Tiempo, pulsaciones, calorías activas y volumen del entrenamiento](docs/watch/metrics-es.png) |

*Capturas del simulador de Apple Watch con datos de ejemplo.*

1. Al empezar desde el iPhone, Forza intenta iniciar la misma sesión en el reloj. También puedes pulsar **Empezar** directamente en el reloj. Acepta los permisos de Salud para guardar entrenamientos y leer el pulso y la energía activa en el reloj.
2. Pulsa **Elegir ejercicio** y elige un grupo muscular y un ejercicio. Toca el peso, las repeticiones o los segundos para ajustarlos con la corona o los botones. Indica los kg de una mancuerna y, cuando corresponda, las repeticiones por lado. Si usas tu peso corporal, introduce solo el lastre.
3. Pulsa **+ Serie 1** para registrarla. El reloj mantiene los valores para la siguiente serie. Toca el lápiz y elige una serie para corregirla. **Nuevo ejercicio** abre el catálogo y la lista de ejercicios de la sesión. Desliza hacia la izquierda para consultar **tiempo, pulsaciones, calorías activas y volumen**. Entre series también verás cuánto descanso queda. Una raya indica que falta una lectura.
4. Vuelve a la primera pantalla y desplázate hasta **Finalizar**. Elige **Guardar** o **Descartar**. Puedes acabar también desde el iPhone. Si el reloj se hizo cargo de la sesión, él la guarda en Salud como [entrenamiento de fuerza tradicional](https://developer.apple.com/documentation/healthkit/hkworkoutactivitytype/traditionalstrengthtraining). En caso contrario, lo hace el iPhone con tu permiso.

Durante el descanso, pulsa **+15 s** u **Omitir** en el iPhone o en el reloj. En el reloj, los botones aparecen justo encima de las pulsaciones y las kcal. La cuenta atrás se sincroniza entre ambos dispositivos. El descanso de la próxima serie sigue siendo el que elegiste en **Ajustes** del iPhone. Sin conexión, el reloj usa el último ajuste recibido o 90 segundos si aún no se ha sincronizado.

Si el reloj tarda en conectarse al empezar, Forza lo vuelve a intentar. Si no responde, abre Forza en el reloj y pulsa **Conectar Apple Watch** en la sesión abierta del iPhone. Si saliste de la sesión, pulsa **Continuar** para volver a ella. Conservas la hora de inicio y las series.

**Si ves las calorías y una raya en el pulso**, comprueba que Forza pueda leer **Frecuencia cardiaca**. En el reloj, abre **Ajustes → Salud → Aplicaciones → Forza**. También puedes revisar los [permisos de Salud](https://support.apple.com/es-es/104997) en el iPhone, en **Salud → Resumen → perfil → Apps → Forza**. Vuelve a la sesión en curso y espera a la siguiente lectura.

Si pierdes la conexión, continúa en el dispositivo donde empezaste. Las series se combinan por identificador al recuperar el enlace. Si empiezas sesiones independientes en ambos dispositivos sin conexión, se registran por separado. El historial y **Progreso** incluyen las métricas disponibles. Las lecturas del reloj se guardan localmente y quedan fuera de la sincronización por carpeta y las copias JSON. Importar o editar el historial no crea entrenamientos en Salud. Si borras una sesión ya guardada en Salud, bórrala también allí.

**Calorías activas.** Sin datos del reloj, Forza muestra una estimación con el símbolo ≈ si has anotado un peso corporal en **Nutrición** para ese día o antes. Usa la duración de la sesión, incluidos los descansos, y el último peso disponible. Aplica [3,5 MET para fuerza general y 6 para esfuerzo intenso](https://pacompendium.com/conditioning-exercise/). Forza considera intenso un esfuerzo de 8 a 10 sobre 10. Resta 1 MET de reposo antes de [convertir a kcal](https://pacompendium.com/unite-conversions/). Es una aproximación. Si guardas desde el iPhone sin reloj, Forza puede añadir estas calorías al entrenamiento con permiso para escribir energía activa.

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

### Progreso por ejercicio

En **Progreso**, abre **Todos los ejercicios** y elige uno. También puedes pulsar **Ver progreso** en su ficha. Las gráficas muestran el peso máximo, la 1RM estimada, las repeticiones y el volumen según corresponda. En las posturas por tiempo puedes comparar la serie más larga y la duración total.

En este ejemplo de press de banca plano, el peso máximo por mancuerna subió de 12 a 18 kg en ocho semanas. Al pulsar la última barra puedes ver las cuatro series de esa semana debajo de las gráficas.

![Progreso del press de banca plano con la última semana seleccionada y el detalle de las cuatro series](docs/progress-es.png)

<details>
<summary>Ver las estadísticas de todos los ejercicios en las mismas ocho semanas</summary>

![Resumen de 24 sesiones con gráficas de volumen, esfuerzo medio y dolor medio](docs/stats-es.png)

</details>

## Aplicaciones nativas

Los binarios incluyen el resultado de compilar Angular, las imágenes y las fuentes. Se pueden abrir sin servidor y sin red desde el primer arranque. En el navegador, el service worker descarga los recursos para el uso sin conexión. Dentro de las aplicaciones se carga la versión incluida en el binario.

| Plataforma | WebView | Resultado |
| --- | --- | --- |
| Linux | Tauri 2 y WebKitGTK | `dist/forza-linux` y paquete opcional para Arch |
| macOS 14 o posterior | Tauri 2 y WKWebView | `dist/Forza.app` universal para Apple Silicon e Intel |
| Android 8 o posterior | Capacitor 9 y Android System WebView | APK de depuración en `dist/Forza-Android.apk` |
| iOS y iPadOS 16 o posterior | Capacitor 9 y WKWebView | Destino App de Xcode para ambos dispositivos |
| watchOS 10 o posterior | SwiftUI, HealthKit y Watch Connectivity | Destino ForzaWatch integrado en App |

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

Necesita GTK 3 y WebKitGTK 4.1. El paquete para Arch y Omarchy añade la entrada de menú y el icono. Para instalarlo en lugar de lanzar el ejecutable suelto, usa `sudo pacman -U ./dist/forza-bin-1.1.0-1-x86_64.pkg.tar.zst`. En distribuciones con otras versiones de las bibliotecas, recompila localmente.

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
- **Instalación personal en iPhone y iPad.** Ejecuta `npm run ios` y `npx cap open ios`. En Xcode, instala la plataforma watchOS y selecciona el mismo equipo de firma para **App** y **ForzaWatch** en **Signing & Capabilities**. Los dos requieren HealthKit. Para personalizar el identificador, cambia **FORZA_BUNDLE_ID** en los ajustes del proyecto. El del reloj añade automáticamente el sufijo `.watchkitapp`. Elige el esquema **App**. Selecciona el dispositivo y pulsa **Run**. Repite con el otro dispositivo. El proyecto incluye el selector nativo de Archivos. Consulta la [guía de Capacitor para iOS](https://capacitorjs.com/docs/ios).
- **Compilación por terminal.** Tanto `npm run apple` como `npm run ios:device` generan `dist/Forza-iOS-sin-firmar.app` si no indicas un equipo. Ese archivo no se puede instalar hasta firmarlo. Con el certificado y perfil de desarrollo ya configurados en el Mac puedes usar `FORZA_TEAM=TU_EQUIPO FORZA_BUNDLE_ID=tu.identificador npm run ios:device` para crear `dist/Forza-iOS.app`.

### Desarrollo y PWA

Ejecuta `npm start` para desarrollo web en el puerto 4200 o `npm run desktop:dev` para abrir la aplicación de escritorio con recarga en desarrollo. Para probar la PWA de producción, con Python 3 disponible, ejecuta `npm run build` y `npm run preview`. Abre [Forza en este equipo](http://127.0.0.1:4182/). En otros dispositivos puedes servir el contenido de `dist/forza/browser/` en la raíz de un sitio HTTPS. Consulta las [opciones de instalación de PWA](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable).

## Vincular una carpeta

1. Crea una carpeta privada en tu servicio de sincronización. En el escritorio tiene que estar montada o disponible mediante el sistema de archivos. En iPhone y iPad el proveedor debe permitir seleccionar una carpeta con permisos de lectura y escritura en Archivos.
2. Toca el icono de nube, pulsa **Elegir carpeta** y concede acceso. Vincula la misma carpeta en los demás dispositivos. Puedes utilizar iCloud Drive entre dispositivos Apple. Para incluir Linux, elige un proveedor que permita acceder a esa misma carpeta desde Linux.
3. Tras la primera sincronización, comprueba que la nube muestra la hora de la última operación. Si el navegador vuelve a solicitar permisos, pulsa **Sincronizar ahora**. **Desvincular carpeta** conserva los datos y archivos.

Los binarios de Linux y macOS usan un [diálogo nativo de Tauri](https://v2.tauri.app/plugin/dialog/). Rust guarda la ruta en el directorio de configuración de la aplicación y solo lee automáticamente archivos de Forza en esa carpeta. La PWA en navegadores de escritorio compatibles usa [File System Access](https://developer.mozilla.org/en-US/docs/Web/API/Window/showDirectoryPicker). Safari web tiene la alternativa manual. El proyecto para iOS usa el [selector de directorios de Apple](https://developer.apple.com/documentation/uikit/providing-access-to-directories) con permisos persistentes y lecturas y escrituras coordinadas.

Forza escribe un archivo `forza-<UUID>.json` por instalación. Combina los cambios al abrir la app, recuperar el foco o la conexión, después de cada modificación y cada minuto con la app visible. El proveedor de nube se encarga de transferir los archivos. Antes de cambiar de dispositivo deja que termine esa transferencia.

Las series con identificadores distintos se conservan. Si editas el mismo registro en varios dispositivos, prevalece la edición con la fecha de modificación más reciente. Mantén sincronizados los relojes. Las eliminaciones dejan una marca en los archivos para que las copias anteriores no recuperen series borradas. Al editar simultáneamente una rutina, prevalece una sola versión de su lista de ejercicios. El idioma y el descanso predeterminado quedan fuera de las copias. El iPhone comparte el descanso con el Apple Watch enlazado. Los registros de dolor se combinan por identificador.

**Privacidad y recuperación.** El diario usa IndexedDB y un registro temporal de escrituras pendientes en el almacenamiento local. Las copias JSON incluyen los datos en claro, incluidas las notas, el dolor, el esfuerzo, las comidas, el peso corporal y las marcas de eliminación. Guarda la carpeta en un espacio privado. **Nube → Exportar** crea una copia independiente. **Importar** valida y combina el archivo con tus datos. Exporta una copia antes de borrar los datos del navegador o desinstalar la app.

## Cómo se cuentan las marcas

- Dos mancuernas de 12 kg y 10 repeticiones se anotan como **12 kg × 10** y aportan **240 kg** de volumen. En ejercicios unilaterales indica las repeticiones por lado. El cálculo incluye ambos lados. En el curl alterno se cuenta una mancuerna por repetición de cada brazo.
- En ejercicios de peso corporal, 0 kg significa sin lastre. Solo se suma la carga externa. Las repeticiones con 0 kg tienen su propio récord.
- En las posturas isométricas, Forza guarda la mayor duración para cada lastre, incluso con 0 kg. Estas series no suman volumen ni tienen RIR.
- El RIR expresa las repeticiones que crees que aún podrías hacer. Un cero registrado se distingue de un campo vacío. El RIR no altera los récords.
- Se calculan el peso máximo por mancuerna, las mejores repeticiones a cada peso, el mayor volumen por ejercicio en una sesión y el mayor volumen de una sesión completa. Las sesiones abiertas también cuentan. El trofeo identifica una primera marca o una mejora en el momento de hacer la serie.
- Para 2–10 repeticiones con mancuernas, la [fórmula de Epley](https://pmc.ncbi.nlm.nih.gov/articles/PMC13198847/) estima la 1RM como `kg × (1 + repeticiones / 30)`. Una sola repetición cuenta por su carga real. La app omite la estimación en series más largas y ejercicios de peso corporal. El resultado es orientativo.

## Catálogo

Los 60 ejercicios se definen en [src/catalog.ts](src/catalog.ts). El buscador acepta nombres coloquiales y palabras sin tildes. Las variantes tienen marcas independientes. Para la terminología se consultaron la [biblioteca de MuscleWiki](https://musclewiki.com/es-es/exercises), los [ejercicios con mancuernas de Vitónica](https://www.vitonica.com/entrenamiento/31-ejercicios-mancuernas-para-entrenar-todo-tu-cuerpo), la [guía de pájaros](https://www.vitonica.com/musculacion/guia-para-principiantes-xxix-elevaciones-laterales-tronco-inclinado-hacia-adelante-o-pajaro), la [sentadilla a una pierna en Strength Level](https://strengthlevel.es/estandares-de-fuerza/sentadilla-a-una-pierna/lb) y [Fit Generation](https://fitgeneration.es/rutina-pierna-completa/).

Las imágenes de [public/images](public/images) son ilustraciones generadas con la herramienta integrada `image_gen`. Sirven para reconocer los movimientos y pueden contener imprecisiones de postura o agarre. Los [prompts originales](docs/imagenes.md) incluyen las diez láminas de ejercicios y las dos imágenes de portada y rutinas.

## Verificación

Con Swift instalado, `npm run test:watch` analiza la sintaxis de los dos destinos y ejecuta las pruebas del modelo compartido, el volumen y la entrega de series. `npm run ios` regenera el catálogo y sincroniza Capacitor. La compilación nativa requiere Xcode.

Para comprobar la integración en dispositivos enlazados, inicia una rutina en el iPhone y registra una serie en cada dispositivo. Verifica que coinciden el volumen y el tiempo, que se actualizan las lecturas y que al finalizar desde el reloj aparece una sola sesión en Salud. Repite empezando en el reloj y terminando en el iPhone. Comprueba también el reencuentro tras perder la conexión, el descarte de una sesión y un entrenamiento sin reloj. Si deniegas los permisos, comprueba que puedes seguir guardando series en Forza.

Con un emulador Android de pruebas en modo avión, ejecuta `npm run test:android`. Si hay varios dispositivos, indica el emulador con `ANDROID_SERIAL=emulator-5554 npm run test:android` y sustituye el identificador por el que muestre `adb devices`. Gradle instala y desinstala la app de prueba. Se comprueba el arranque sin permiso de Internet, la lectura del catálogo, el acceso al complemento de carpetas y el botón Atrás.

```bash
npm test
npm run build
npm run test:desktop
npx playwright install chromium webkit
npm run test:e2e
```

Las pruebas de Rust verifican la lectura y la sustitución de copias, la persistencia de la carpeta, la desvinculación y el rechazo de enlaces simbólicos. Las pruebas de navegador sirven la compilación en el puerto 4183. En Linux se usa el Chromium del sistema si existe. Puedes especificar otra ruta de WebKit con `WEBKIT_PATH`. La prueba de carpeta usa el sistema de archivos privado de Chromium, sustituyendo el diálogo de selección. WebKit omite esa prueba. Para comprobar iCloud en hardware, vincula una carpeta de prueba en el Mac y el iPhone, registra una serie en cada dispositivo y verifica que se ven las dos tras sincronizar. Comprueba también la restauración del permiso tras cerrar y volver a abrir la app.
