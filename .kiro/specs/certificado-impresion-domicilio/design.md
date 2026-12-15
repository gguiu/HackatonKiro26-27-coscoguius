# Diseño de la corrección: impresión del certificado, domicilios y favicon

## Overview

La corrección toca cuatro puntos y no cambia la arquitectura de la aplicación (HTML, CSS y módulos JS sin dependencias de ejecución).

Decisiones clave:

- El formato del domicilio es `Dirección, CP Municipio (Provincia)`, por ejemplo `Calle del Cinca 12, 2º A, 22300 Barbastro (Huesca)`. Se compone en una sola función pura para que la vista y los tests usen el mismo texto.
- La emisión se rechaza si falta cualquiera de los cuatro campos del donante (2.7). El formulario de donantes ya los exige, así que solo afecta a datos antiguos incompletos. Se mantiene una única falta, "Domicilio fiscal del donante", con enlace a `#/donantes`.
- Los datos de demo (`data/demo.json`) ya traen los cuatro campos en los 10 donantes (d-001 a d-010). No se modifican. Se añade un test que lo garantiza (2.8).
- La ficha de la entidad se amplía con `codigoPostal` y `provincia` obligatorios. `validarEntidad` reutiliza `esCodigoPostalValido` (5 dígitos), y `guardarEntidad` conserva ambos campos. Los campos usan `crearCampo` y `mostrarErrores`, igual que el resto del formulario, para heredar etiqueta asociada, marca de obligatorio y errores accesibles.
- El domicilio de la entidad en el certificado se compone con `domicilioCompleto` a partir de `domicilio`, `codigoPostal`, `municipio` y `provincia`. La emisión se rechaza si falta cualquiera de `domicilio`, `codigoPostal` o `provincia` de la entidad, con una falta "Domicilio fiscal de la entidad" enlazada a `#/entidad`. La falta existente "Municipio de la entidad" se mantiene.
- Una entidad guardada antes de este cambio no tiene código postal ni provincia. Hasta que el usuario edite la ficha, el certificado no se emite y se muestra la falta con el enlace a la ficha. Los datos de demo ya traen ambos campos.

## Glossary

- **Certificado**: documento imprimible `article.certificado` generado por `vistas/certificado.js`.
- **Cabecera de la app**: `<header>` hijo de `<body>` con logotipo y navegación.
- **Cabecera del certificado**: `<header>` interno del certificado con logotipo, marca de demo y título.
- **Domicilio fiscal completo**: dirección, código postal, municipio y provincia.

## Bug Details

### Bug Condition

El fallo se produce al imprimir un certificado (1.1, 1.2), al mostrar un certificado (1.3, 1.4), al emitir con un domicilio incompleto (1.6) y al cargar `index.html` (1.5).

```pascal
FUNCTION isBugCondition(X)
  INPUT: X de tipo Accion (imprimir certificado | mostrar certificado | emitir certificado | cargar index.html)
  OUTPUT: boolean
  RETURN X.tipo = imprimir
      OR (X.tipo = mostrar AND (X.donante tiene codigoPostal, municipio o provincia
                                 OR X.entidad tiene domicilio))
      OR (X.tipo = emitir AND (donante sin codigoPostal, municipio o provincia
                                OR entidad sin codigoPostal o provincia))
      OR X.tipo = guardar_entidad
      OR X.tipo = cargar_index
END FUNCTION
```

### Examples

- Imprimir el certificado de d-001: salen 3 hojas, la primera con solo el logotipo de la app.
- Certificado de d-001: "Domicilio: Calle del Cinca 12, 2º A", sin `22300 Barbastro (Huesca)`.
- Certificado: tras el NIF `G22000012` no aparece `Calle del Lince 1`.
- Ficha de la entidad: no hay campos de código postal ni provincia, y al guardar se descartan los que venían en la demo.
- Consola: `GET /favicon.ico 404`.

## Expected Behavior

Ver los criterios 2.1 a 2.8 de `bugfix.md`. En resumen: una sola hoja A4 con márgenes de 15 mm y 11 pt, sin elementos de la app, datos compactos, domicilios completos del donante y de la entidad, emisión bloqueada con domicilio incompleto, favicon declarado y demo con domicilios completos.

```pascal
// Propiedad de fix checking
FOR ALL X WHERE isBugCondition(X) DO
  resultado <- F'(X)
  ASSERT expectedBehavior(resultado)
END FOR

// Propiedad de preservation checking
FOR ALL X WHERE NOT isBugCondition(X) DO
  ASSERT F(X) = F'(X)
END FOR
```

## Hypothesized Root Cause

| Fallo | Causa |
| --- | --- |
| 1.1 | `impresion.css` fuerza `header { display: block !important }` y `img { display: block !important }`. La cabecera de la app se imprime con su logotipo. |
| 1.2 | `.certificado` usa `break-inside: avoid-page`, márgenes de 20 mm, 12 pt con interlineado 1,4 y listas `dt`/`dd` apiladas. El bloque no cabe y salta de hoja. |
| 1.3, 1.6 | `construirCertificado` asigna `donante.direccion` a `domicilio`. `comprobarEmision` solo exige `direccion`. |
| 1.4 | El modelo no contiene `entidad.domicilio` y la vista no lo pinta. |
| 1.7 | `vistas/entidad.js` no tiene campos de código postal ni provincia, y `guardarEntidad` construye la entidad solo con cinco campos, por lo que descarta el resto. |
| 1.8 | `comprobarEmision` solo comprueba denominación, NIF, municipio y Ley 49/2002 de la entidad. |
| 1.5 | `index.html` no declara `<link rel="icon">`, y el navegador pide `/favicon.ico`. |

## Fix Implementation

```mermaid
flowchart LR
    Estado[(Estado)] --> CC[construirCertificado]
    CC --> DC[domicilioCompleto]
    CC --> Modelo[Modelo de certificado]
    Modelo --> Vista[vistas/certificado.js]
    Vista --> CSS[impresion.css @media print]
    CSS --> A4[Una hoja A4]
    Estado --> CE[comprobarEmision] --> Faltas[Faltas con enlace]
```

### `src/js/formato.js`

```js
// Devuelve "Dirección, CP Municipio (Provincia)" omitiendo las partes vacías.
export function domicilioCompleto({ direccion, codigoPostal, municipio, provincia }): string
```

Se recortan los espacios de cada parte. La localidad es `"CP Municipio"` con las partes presentes, seguida de ` (Provincia)` si hay provincia. El resultado une dirección y localidad con `, `. Si todo está vacío devuelve `''`. Los `undefined` y `null` cuentan como vacíos.

### `src/js/certificados.js`

- `comprobarEmision`: para un donante no anonimizado, añade `falta('Domicilio fiscal del donante', VISTA_DONANTES)` si falta `direccion`, `codigoPostal`, `municipio` o `provincia` (una sola falta).
- `construirCertificado`:
  - `entidad: { denominacion, nif, domicilio: domicilioCompleto({ direccion: e.domicilio, codigoPostal: e.codigoPostal, municipio: e.municipio, provincia: e.provincia }) }`
  - `donante.domicilio: domicilioCompleto(donante)`
- `comprobarEmision` (entidad): añade `falta('Domicilio fiscal de la entidad', VISTA_ENTIDAD)` si falta `domicilio`, `codigoPostal` o `provincia`, una sola vez.

### `src/js/validaciones.js` y `src/js/entidad.js`

- `validarEntidad` añade `provincia` a los obligatorios ("La provincia es obligatoria."), y valida `codigoPostal` como el donante: "El código postal es obligatorio." si está vacío y "El código postal debe tener exactamente 5 dígitos." si no cumple `esCodigoPostalValido`. Un único error por campo.
- `guardarEntidad` guarda además `codigoPostal` y `provincia` recortados.

### `src/js/vistas/entidad.js`

- Orden de campos: Denominación, NIF, Domicilio fiscal, Código postal, Municipio, Provincia, casilla de la Ley 49/2002.
- Los campos nuevos usan `crearCampo({ id: 'codigoPostal', etiqueta: 'Código postal', obligatorio: true, ... })` y `crearCampo({ id: 'provincia', etiqueta: 'Provincia', obligatorio: true, ... })`. Los errores se muestran con `mostrarErrores`, que ya enlaza el mensaje al campo.
- El envío lee `codigoPostal` y `provincia` del formulario y los pasa a `guardarEntidad`.

### `src/js/vistas/certificado.js`

- Sección Entidad: filas `Denominación`, `NIF`, `Domicilio fiscal`, en ese orden.
- Sección Donante: filas `Nombre o razón social`, `NIF`, `Domicilio fiscal`.
- Se mantiene `<dl>` con `<dt>`/`<dd>`; el CSS los presenta como "Etiqueta: valor".
- Se añade la clase `certificado-cabecera` a la cabecera interna, para no depender de un selector `header` genérico.

### `src/css/impresion.css`

`@page { size: A4; margin: 15mm; }` y, dentro de `@media print`:

1. Ocultar `body > header`, `nav`, `footer`, `#region-aria-live` y `.saltar`. Eliminar `header { display: block !important }`.
2. Mostrar `.certificado-cabecera` con el logotipo (`max-height: 18mm`) y la marca de demostración.
3. Tipografía: `font-size: 11pt; line-height: 1.3`. `h1` a 16pt y `h2` a 12pt con márgenes pequeños.
4. `dl` como rejilla de dos columnas (`grid-template-columns: max-content 1fr`) con `dt::after { content: ": " }`.
5. `.certificado, .certificado section { break-inside: avoid; page-break-inside: avoid; }`. Se elimina `avoid-page`.
6. Espaciado compacto entre secciones y unos 20 mm reservados para la firma.
7. Se conservan: texto negro sobre blanco, ocultación de botones, diálogos y `.no-imprimir`, y el borde de la marca de demostración.

### `src/index.html`

```html
<link rel="icon" type="image/png" href="assets/logo-fundacion.png">
```

### Data Models

Sin cambios de esquema. El modelo de presentación añade `entidad.domicilio` y `donante.domicilio` pasa a ser el domicilio completo.

### Error Handling

- Donante con domicilio incompleto: `comprobarEmision` devuelve `{ ok: false, faltas: [{ etiqueta: 'Domicilio fiscal del donante', vista: '#/donantes' }] }` y la vista muestra el aviso existente.
- Entidad con domicilio incompleto (por ejemplo, guardada antes de este cambio): `comprobarEmision` devuelve la falta "Domicilio fiscal de la entidad" enlazada a `#/entidad`.
- Ficha de la entidad con código postal vacío o con formato inválido, o con provincia vacía: `guardarEntidad` devuelve `ok: false` con los errores por campo y no modifica el estado.
- Los textos se insertan con `textContent`, así que se mantiene el escapado.

## Testing Strategy

Biblioteca de propiedades: `fast-check` (ya en el proyecto) con `node:test`, 100 iteraciones como mínimo.

Orden de trabajo: primero tests de exploración que fallan con el código actual, después tests de preservación que pasan con el código actual, después la corrección y por último regresión.

| Criterio | Tipo | Prueba |
| --- | --- | --- |
| 2.4, 3.4 | PROPERTY | Propiedad 1 en `tests/certificado-contenido.propiedades.test.js` (se actualiza el test existente) |
| 2.5 | PROPERTY | Propiedad 2 en el mismo archivo |
| 2.7, 3.6 | PROPERTY | Propiedad 3 en `tests/emision-faltas.propiedades.test.js` |
| 2.4, 2.5 | PROPERTY | Propiedad 4 en `tests/domicilio.propiedades.test.js` |
| 2.8 | EXAMPLE | Test que lee `data/demo.json` y comprueba los cuatro campos en cada donante y en la entidad |
| 2.9 | EXAMPLE | Test jsdom de `vistas/entidad.js`: existen `#codigoPostal` y `#provincia` con `label`, obligatorios y en el orden indicado |
| 2.10, 2.11, 3.9 | PROPERTY | Propiedad 5 en `tests/validacion-campos.propiedades.test.js` y `tests/entidad.propiedades.test.js` (si existe, se amplía) |
| 2.12 | PROPERTY | Propiedad 6 en `tests/emision-faltas.propiedades.test.js` |
| 2.3, 2.5 (orden) | EXAMPLE | Test jsdom: tras el NIF de la entidad aparece "Domicilio fiscal" y las filas usan `dt`/`dd` |
| 2.6 | SMOKE | Test que comprueba `rel="icon"` con `assets/logo-fundacion.png` en `index.html` |
| 2.1, 2.2, 3.3 | SMOKE | Test que lee `impresion.css`: `@page` con 15mm, `11pt`, ocultación de `body > header`, `nav` y `footer`, y ausencia de `avoid-page` |
| 2.1, 2.2, 3.1, 3.2 | Manual | Vista previa de impresión en Chrome o Edge con un certificado normal, otro con proyecto y otro con marca de demo y domicilio largo: una hoja y sin logotipo suelto de la app |
| 3.1, 3.2, 3.5 a 3.8 | Regresión | Tests existentes (`marca-demo`, `certificado-proyecto`, `reemision`, `escapado.dom`, `emision-faltas`, `numeracion`) |

Los fixtures de tests que emiten certificados (`numeracion`, `emision-faltas`, `certificado-contenido`, `certificado-proyecto`, `reemision`, `marca-demo`, `escapado.dom`) deben incluir `codigoPostal`, `municipio` y `provincia` en el donante, y `codigoPostal` y `provincia` en la entidad. Los fixtures de entidad de `validacion-campos` y `almacenamiento` se ajustan a los nuevos campos obligatorios.

## Correctness Properties

### Property 1: El domicilio del donante contiene los cuatro componentes

*Para cualquier* donante con dirección, código postal, municipio y provincia no vacíos, el domicilio del modelo del certificado SHALL contener los cuatro valores, con la dirección antes que el código postal, el código postal antes que el municipio y el municipio antes que la provincia.

**Validates: Requirements 2.4, 3.4**

### Property 2: El domicilio de la entidad figura en el modelo

*Para cualquier* entidad con domicilio, código postal, municipio y provincia no vacíos, el domicilio de entidad del modelo del certificado SHALL contener los cuatro valores, en ese orden.

**Validates: Requirements 2.5**

### Property 3: La emisión exige el domicilio fiscal completo

*Para cualquier* donante al que le falte (vacío o solo espacios) al menos uno de dirección, código postal, municipio o provincia, `comprobarEmision` SHALL devolver `ok: false` con la falta "Domicilio fiscal del donante" enlazada a `#/donantes`. *Para cualquier* donante con los cuatro campos informados y el resto de datos válidos, SHALL devolver `ok: true`.

**Validates: Requirements 2.7, 3.6**

### Property 4: El domicilio compuesto no pierde ni inventa texto

*Para cualquier* combinación de partes opcionales, `domicilioCompleto` SHALL incluir exactamente las partes no vacías (recortadas), SHALL NOT contener "undefined" ni "null", y SHALL devolver cadena vacía cuando todas las partes estén vacías.

**Validates: Requirements 2.4, 2.5**

### Property 5: La ficha de la entidad valida y conserva código postal y provincia

*Para cualquier* datos de entidad válidos (denominación, NIF, domicilio y municipio válidos, código postal de exactamente 5 dígitos y provincia no vacía), `guardarEntidad` SHALL devolver `ok: true` y conservar `codigoPostal` y `provincia` recortados. *Para cualquier* datos con código postal vacío, con un código postal que no son exactamente 5 dígitos, o con provincia vacía, SHALL devolver `ok: false` con un error para cada campo inválido y sin modificar el estado.

**Validates: Requirements 2.10, 2.11, 3.9**

### Property 6: La emisión exige el domicilio fiscal completo de la entidad

*Para cualquier* entidad a la que le falte (vacío o solo espacios) `domicilio`, `codigoPostal` o `provincia`, `comprobarEmision` SHALL devolver `ok: false` con la falta "Domicilio fiscal de la entidad" enlazada a `#/entidad`. *Para cualquier* entidad con los cuatro campos informados y el resto de datos válidos, SHALL devolver `ok: true`.

**Validates: Requirements 2.12, 3.6**
