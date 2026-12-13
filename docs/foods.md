# Catálogo de alimentos de España

El archivo [foods-es.bin](../public/foods-es.bin) contiene 230.675 productos de la exportación de [Open Food Facts](https://world.openfoodfacts.org/data) del 12 de diciembre de 2026. Ocupa 4.498.815 bytes. El catálogo derivado se distribuye bajo [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/) y su contenido individual bajo [Database Contents License 1.0](https://opendatacommons.org/licenses/dbcl/1-0/). Se puede reutilizar el archivo independientemente del código de Forza. Se incluyen los datos del etiquetado sin imágenes.

[El generador](../scripts/food-catalog.py) conserva productos marcados para España con código válido, nombre, energía en kcal y los tres macronutrientes disponibles. Excluye fichas con errores de calidad señalados por la fuente y valores fuera de rango. El nombre puede estar en el idioma de la ficha original. La unidad se infiere de la ración y del envase porque la exportación agrupa los valores por 100 g y por 100 ml. Si no se conoce, se sugiere g. El usuario puede corregir la unidad y las cifras al registrar el alimento.

El archivo es texto TSV UTF-8 comprimido con gzip, sin cabecera y ordenado por código. Las columnas son el código rellenado a la izquierda hasta 13 dígitos, el nombre con la marca, la unidad, el tamaño de ración (0 si falta), las kcal y los gramos de proteínas, hidratos y grasas por 100 g o 100 ml. Las cifras se redondean a dos decimales. Las entradas del diario contienen una copia de sus valores para conservar el histórico tras actualizar el catálogo.

## Actualización opcional para desarrollo

La aplicación y la compilación normal utilizan el archivo incluido en el repositorio. Para actualizarlo manualmente, ejecuta desde la raíz con Python 3 y espacio para la exportación mundial comprimida (aproximadamente 1,6 GB).

```bash
workdir=$(mktemp -d)
curl --fail --location --user-agent 'Forza/1.0 (https://github.com/kradih/forza)' \
  https://static.openfoodfacts.org/data/en.openfoodfacts.org.products.csv.gz \
  --output "$workdir/off.csv.gz"
python3 scripts/food-catalog.py "$workdir/off.csv.gz"
npm test
npm run build
```

El SHA-256 de la exportación utilizada es `020f9174368a81cd90fa8240cc244224e867866bb55e4c2991e8d768512b86ee`. La URL ofrece la versión más reciente. Al actualizar, revisa las fichas de prueba y actualiza la fecha, el recuento y la suma de comprobación.
