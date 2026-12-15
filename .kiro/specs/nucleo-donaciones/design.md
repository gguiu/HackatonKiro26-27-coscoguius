# Design Document

## Overview

La Aplicación es una web estática (HTML5, CSS y JavaScript con módulos ES) sin servidor ni framework. Guarda todo el estado en `localStorage` y se compone de una capa de dominio con funciones puras, fáciles de probar con tests de propiedades, y una capa de interfaz que pinta vistas y gestiona eventos.

### Decisiones clave

| Decisión | Elección | Motivo |
|---|---|---|
| Estado | Un único objeto JSON con versión, guardado bajo una clave de `localStorage` | Escritura atómica. Restablecer y vaciar son una sola operación. |
| Dominio | Funciones puras `(estado, entrada) → { ok, estado, errores }` | Testeable sin DOM. No hay efectos laterales dentro de las reglas fiscales. |
| Navegación | Router por hash (`#/entidad`, `#/donantes`, `#/donaciones`, `#/certificado/<id>`, `#/demo`, `#/aviso-legal`, `#/privacidad`) | Funciona en servidor estático sin configuración. |
| Importes | Céntimos enteros; conversión solo en `formato.js` | Evita errores de redondeo (Req 20.3). |
| Pintado | `document.createElement` y `textContent`; nunca `innerHTML` con datos de usuario | Req 20.5. |
| Diálogos | Elemento `<dialog>` con `showModal()` | Gestiona el foco y Escape de forma nativa (Req 17.4, 17.5). |
| Servidor local | Se sirve la raíz del repositorio y se abre `/src/` | `data/demo.json` está fuera de `src/` y `npx serve src` no podría leerlo (ver nota). |
| Tests | `node:test` + `fast-check` (solo en desarrollo) | Sin paso de compilación. Los módulos de dominio se importan directamente en Node. |

Nota sobre el arranque: `proyecto.md` propone `npx serve src`. Con ese comando la Aplicación no alcanzaría `../data/demo.json`. El README documentará `npx serve .` o `python -m http.server 8080` desde la raíz y la URL `http://localhost:8080/src/`. Si falla la carga, la Aplicación muestra el error de los requisitos 16.7 y 20.6.

## Architecture

```mermaid
flowchart TD
  HTML[index.html: header, nav, main, footer] --> APP[app.js: arranque y router]
  APP --> VIS[vistas/*: entidad, donantes, donaciones, certificado, demo, legal]
  VIS --> UI[ui.js: formularios, tablas, dialogos, avisos aria-live]
  VIS --> DOM_E[entidad.js]
  VIS --> DOM_D[donantes.js]
  VIS --> DOM_N[donaciones.js]
  VIS --> DOM_C[certificados.js]
  VIS --> DEMO[demo.js]
  DOM_E & DOM_D & DOM_N & DOM_C --> VAL[validaciones.js]
  DOM_N & DOM_C & VIS --> FMT[formato.js]
  DOM_E & DOM_D & DOM_N & DOM_C & DEMO --> ALM[almacenamiento.js]
  ALM --> LS[(localStorage)]
  DEMO --> JSON[data/demo.json]
```

### Estructura de ficheros

```
src/
  index.html
  css/ base.css, componentes.css, impresion.css
  assets/ logo-fundacion.png   (copia de images/logo-empresa.png, ya creada)
  js/
    app.js            router, arranque, foco y título por vista
    almacenamiento.js cargar, guardar, estado inicial, migración de versión
    validaciones.js   NIF, código postal, campos obligatorios
    formato.js        importes, fechas, nombre completo
    entidad.js        guardarEntidad
    donantes.js       alta, edición, borrado, anonimizar, exportar
    donaciones.js     alta, edición, borrado, filtrar, ordenar
    certificados.js   comprobarEmision, emitir, construirCertificado
    demo.js           cargarDemo, restablecerDemo, empezarConDatosReales
    ui.js             helpers de DOM accesibles
    vistas/           una función de render por Vista
data/demo.json
docs/ checklist-accesibilidad.md, aviso-legal.md, politica-privacidad.md
tests/ pruebas de dominio y de propiedades
```

## Components and Interfaces

Todas las funciones de dominio devuelven un resultado sin modificar su entrada. Los errores se devuelven como `{ campo, mensaje }` con `campo` igual al `name` del control.

### validaciones.js (Req 2, 3.6–3.9, 1.4–1.5)

```js
normalizarNif(texto)            // string → string en mayúsculas sin espacios ni guiones
clasificarNif(nif)              // → 'DNI' | 'NIE' | 'CIF' | null
esNifValido(texto)              // → boolean
esCodigoPostalValido(texto)     // → /^\d{5}$/
validarEntidad(datos)           // → errores[]
validarDonante(datos, donantes, idPropio) // → errores[] (obligatorios, NIF, coherencia tipo/NIF, CP, duplicado)
validarDonacion(datos, donantes, hoyIso)  // → errores[] (donante, fecha no futura, importe, forma de pago)
```

El CIF usa el algoritmo oficial: se suman los dígitos de las posiciones pares y la suma de los dígitos del doble de cada posición impar; el control es `(10 - suma % 10) % 10`. Es letra `JABCDEFGHI[control]` para tipos P, Q, R, S, W, N y dígito para los tipos A, B, E, H. Para el resto se aceptan ambos.

### formato.js (Req 20.3, 20.4, 6.4)

```js
parsearImporte(texto)           // '1.234,56' | '1234.56' → 123456 | null (más de 2 decimales, ≤ 0, no numérico)
formatearImporte(centimos)      // 123456 → '1.234,56 €'
isoAFechaEs(iso)  fechaEsAIso(texto)   // 'AAAA-MM-DD' ↔ 'dd/mm/aaaa'
nombreCompleto(donante)         // física: 'Nombre Apellidos'; jurídica: razón social
```

### entidad.js, donantes.js, donaciones.js

```js
guardarEntidad(estado, datos)                       // Req 1
guardarDonante(estado, datos)                       // Req 3, 5.4 (alta y edición según datos.id)
borrarDonante(estado, id)                           // Req 4.3–4.7; devuelve { ok:false, motivo:'tiene-donaciones' } si procede
anonimizarDonante(estado, id)                       // Req 4.11
exportarDonante(estado, id)                         // Req 4.9 → objeto serializable { donante, donaciones }
guardarDonacion(estado, datos, hoyIso)              // Req 6, 22.1–22.2
borrarDonacion(estado, id)                          // Req 22.3–22.7; bloquea si hay certificado
filtrarDonaciones(estado, idDonante | null)         // Req 7.3–7.4, 7.7 → ordenadas por fecha descendente
```

### certificados.js (Req 8, 9, 10)

```js
comprobarEmision(estado, idDonacion)                // → { ok:true } | { ok:false, faltas:[{ etiqueta, vista }] }
emitirCertificado(estado, idDonacion, hoyIso)       // → { ok, estado, certificado } ; reutiliza el existente si ya hay uno
construirCertificado(estado, idDonacion, { incluirProyecto }) // → modelo de datos de presentación
```

`construirCertificado` devuelve un objeto con todos los textos legales ya compuestos (donante, entidad, mención del artículo 16, fecha, importe, carácter irrevocable, número, lugar y fecha de emisión, marca de demostración si procede). La Vista solo lo pinta. Así los requisitos 8 y 11 se verifican sin DOM.

`emitirCertificado` asigna el número con `anio = hoyIso.slice(0,4)` y `contadores[anio] + 1`, formateado `AAAA-NNNN`. Solo escribe estado si `comprobarEmision` es correcto y la donación no tiene ya certificado.

### demo.js (Req 15, 16, 21)

```js
cargarDemo(urlJson)                  // fetch + validación de forma → estado nuevo (async)
restablecerDemo(urlJson)             // sustituye el estado entero; indicadorDemo = true
empezarConDatosReales()              // estado vacío con inicializado=true, indicadorDemo=false
arrancar(urlJson)                    // si no hay estado guardado → cargarDemo; si hay → lo usa
```

`inicializado` distingue un almacén nunca usado (carga la demo, Req 15.2) de uno vaciado a propósito (no recarga, Req 21.7).

### almacenamiento.js (Req 20)

```js
cargarEstado()   // → { ok, estado } | { ok:false, error:'no-disponible'|'corrupto' }
guardarEstado(estado)   // → { ok } | { ok:false, error }
```

### ui.js y Vistas

- `crearCampo({ id, etiqueta, tipo, obligatorio, ayuda })` crea `label for` y control, con "(obligatorio)" en texto.
- `mostrarErrores(formulario, errores)` escribe cada mensaje en un `<p id="error-<campo>" role="alert">`, añade `aria-describedby` y `aria-invalid`, y enfoca el primer campo con error (Req 18.3, 18.4).
- `anunciar(texto)` escribe en una región `aria-live="polite"` única de `main`.
- `confirmar({ titulo, texto, textoBoton })` abre un `<dialog>` modal y devuelve una promesa booleana. Devuelve el foco al disparador al cerrar (Req 17.4, 17.5).
- `tablaAdaptable({ caption, columnas, filas })` crea `<table>` con `<caption>` y `<th scope>`. Cada `<td>` lleva `data-etiqueta`; en menos de 640 px el CSS la muestra como tarjetas apiladas (Req 19.3).

| Vista | Ruta | Contenido principal |
|---|---|---|
| Entidad | `#/entidad` | Formulario de la ficha (Req 1) |
| Donantes | `#/donantes` | Tabla, formulario de alta/edición con información básica y consentimiento, bloqueo de borrado con exportar/anonimizar (Req 3–5) |
| Donaciones | `#/donaciones` | Formulario, filtro por donante, tabla con editar, borrar y certificado (Req 6, 7, 22) |
| Certificado | `#/certificado/<id>` | Opción de proyecto, botón Imprimir, documento o lista de faltas (Req 8–12) |
| Datos de demo | `#/demo` | Botones "Restablecer datos de demo" y "Empezar con datos reales" (Req 16, 21) |
| Aviso legal y Privacidad | `#/aviso-legal`, `#/privacidad` | Textos orientativos (Req 14) |

`app.js` en cada cambio de ruta: pinta la Vista, actualiza `document.title`, enfoca el `<h1>` (con `tabindex="-1"`) y marca `aria-current="page"` en el enlace activo (Req 13.2–13.4). `index.html` incluye el enlace "Saltar al contenido", `header`, `nav`, `main`, `footer` con los enlaces legales y la región `aria-live`.

### Estilos

- `base.css`: mobile first, 1 columna a 320 px, `font-size` base 1rem, variables de paleta (verde bosque `#1f4d2b`, ocre `#8a5a14` sobre fondo claro `#faf6ec`, acento cálido). Los pares de color se verifican con ≥ 4,5:1.
- `:focus-visible { outline: 3px solid #0b3d91; outline-offset: 2px }` y borde de controles con ≥ 3:1.
- Botones, enlaces de navegación y controles con `min-height: 44px; min-width: 44px`.
- Logotipo: `<img src="assets/logo-fundacion.png" alt="Logotipo de la Fundación Lince del Somontano">` en el `header` de `index.html` y en la cabecera del documento del certificado (`certificado.logo` en el modelo). Se escala con `max-width: 100%` y altura acotada para no desbordar a 320 px. En impresión se conserva con `print-color-adjust: exact`.
- `impresion.css` (`@media print`): `@page { size: A4 }`, oculta `nav`, `footer`, botones y el enlace de saltar; texto negro sobre blanco; mantiene la Marca de demostración, que además se pinta como texto (no imagen) y se repite en cabecera del documento.
- La señal de la sección activa en la navegación combina subrayado grueso y `aria-current` (no solo color).

## Data Models

### Estado persistido (`localStorage`, clave `donaciones-estado`)

```json
{
  "version": 1,
  "inicializado": true,
  "indicadorDemo": true,
  "entidad": {
    "denominacion": "Fundación Lince del Somontano",
    "nif": "G22000000",
    "domicilio": "Calle Ficticia 1",
    "municipio": "Barbastro",
    "acogidaLey49": true
  },
  "donantes": [
    {
      "id": "uuid",
      "tipo": "fisica",
      "nombre": "Ana", "apellidos": "Ficticia Lopez",
      "nif": "…",
      "direccion": "…", "codigoPostal": "22300", "municipio": "…", "provincia": "…",
      "consentimiento": true,
      "anonimizado": false
    }
  ],
  "donaciones": [
    { "id": "uuid", "idDonante": "uuid", "fecha": "2025-03-14", "importeCentimos": 5000,
      "formaPago": "transferencia", "proyecto": "Lince ibérico" }
  ],
  "certificados": [
    { "idDonacion": "uuid", "numero": "2026-0001", "anio": 2026, "fechaEmision": "2026-12-15" }
  ],
  "contadores": { "2026": 1 }
}
```

Reglas del modelo:

- `tipo` ∈ `fisica`, `juridica`. Si es `fisica`, usa `nombre` y `apellidos`. Si es `juridica`, usa `razonSocial`.
- `formaPago` ∈ `transferencia`, `domiciliacion`, `tarjeta`, `bizum`, `efectivo`.
- `proyecto` es una de las cinco opciones o `null`.
- `entidad` es `null` si no se ha guardado ninguna. Con la entidad ausente, la comprobación de emisión informa de todos los datos de la entidad que faltan.
- No se guardan números de cuenta ni de tarjeta (Req 6.9).
- `data/demo.json` tiene la misma forma, con `indicadorDemo` implícito. Contiene una entidad, 8 a 10 donantes y sus donaciones de 2024 a 2026, sin certificados y con contadores vacíos. Los NIF son ficticios y válidos.

### Anonimización

`anonimizarDonante` sustituye `nombre`, `apellidos` o `razonSocial` por "Donante anonimizado", `nif` por "ANONIMIZADO", `direccion`, `codigoPostal`, `municipio` y `provincia` por "—", y pone `anonimizado: true`. Conserva `id`, `tipo`, `consentimiento` y todas las donaciones con sus importes y fechas. Los donantes anonimizados no cuentan para la detección de NIF duplicado. `comprobarEmision` rechaza donantes anonimizados (Req 9.6).

### Exportación del donante

JSON con `{ donante, donaciones, certificados }` de ese donante, descargado con `Blob` y un enlace `download`.

## Error Handling

| Situación | Respuesta | Req |
|---|---|---|
| Campo obligatorio vacío o inválido | Mensaje en texto bajo el campo, `aria-describedby`, `role="alert"`, foco al primer error | 1.4, 3.6–3.10, 6.5–6.7, 18.3, 18.4 |
| Borrar donante con donaciones | Alerta con motivo legal fiscal y botones "Exportar datos" y "Anonimizar" | 4.6–4.8, 4.12 |
| Editar o borrar donación certificada | Alerta con el número de certificado y el motivo legal fiscal | 22.6–22.8 |
| Emisión no posible | Lista de datos que faltan con enlace a la Vista que los completa; no se consume número | 9.1–9.7 |
| `localStorage` no disponible o JSON corrupto | Mensaje de error con botón "Restablecer datos de demo"; la Aplicación no escribe sobre el contenido corrupto hasta que la persona usuaria lo acepte | 20.6 |
| Fallo de `fetch` de `data/demo.json` o forma inválida | Se conservan los datos actuales y se muestra el error con el motivo | 16.7 |
| Cuota de `localStorage` excedida al guardar | `guardarEstado` devuelve error; la Vista conserva el formulario y avisa de que no se guardó | 20.1 |
| Ruta desconocida | Se muestra la Vista de donantes con aviso de que la página no existe | 13.3 |

Cada operación que modifica el estado hace `guardarEstado` antes de confirmar. Si falla, no se anuncia éxito.

## Testing Strategy

### Tests de propiedades

Librería: `fast-check` con `node:test`. Cada propiedad se ejecuta con al menos 100 iteraciones (`numRuns: 100`) y lleva el comentario `// Feature: nucleo-donaciones, Property N: <título>`. Un test por propiedad. Los generadores producen estados válidos (entidad, donantes con NIF válido generado, donaciones con importes en céntimos y fechas) y variantes con datos eliminados o alterados.

### Tests de ejemplo y casos límite

`node:test` sobre los módulos de dominio para: lista vacía de donantes, sin donantes al registrar una donación, filtro sin resultados, fallo de carga de demo, almacén corrupto, recarga tras "Empezar con datos reales", ejemplo de CIF y NIE conocidos.

### Verificación de interfaz (manual y automatizada)

Los criterios de teclado, foco, contraste, `<label>`, encabezados, landmarks, `lang`, responsive, impresión y diálogos no se prueban con propiedades. Se verifican con:

- Revisión manual con teclado (Tab, Enter, Espacio, Escape) en cada Vista.
- `axe-core` (extensión o CLI) y Lighthouse de accesibilidad en cada Vista.
- Comprobación a 320 px y a escritorio sin desplazamiento horizontal.
- Vista previa de impresión A4 del Certificado, con y sin Marca de demostración.
- Un test de DOM con `jsdom` que verifica que un nombre como `<img src=x onerror=alert(1)>` se pinta como texto (Req 20.5).
- Registro de resultados en `docs/checklist-accesibilidad.md`.

### Pruebas de humo

Existencia de `data/demo.json`, de `src/assets/logo-fundacion.png` y de su uso con `alt="Logotipo de la Fundación Lince del Somontano"` en la cabecera y en el certificado, de los textos legales con la frase "Texto orientativo, revisar con asesoría jurídica", y ausencia de secretos en el repositorio.

## Correctness Properties

*Una propiedad es una característica que debe cumplirse en todas las ejecuciones válidas del sistema. Cada propiedad es una afirmación universal que enlaza los requisitos con la verificación automática.*

### Property 1: La normalización de NIF es idempotente y neutra ante el formato

*For any* cadena de NIF con cualquier combinación de mayúsculas, minúsculas, espacios y guiones, `normalizarNif` produce una cadena en mayúsculas sin espacios ni guiones, y aplicarla dos veces da el mismo resultado que aplicarla una.

**Validates: Requirements 2.1**

### Property 2: Un NIF generado con control correcto es válido y uno con control alterado no lo es

*For any* DNI, NIE o CIF generado con su dígito o letra de control correcto, `esNifValido` devuelve verdadero (incluso con formato sucio de espacios, guiones y minúsculas). *For any* variante con un control distinto del correcto, devuelve falso.

**Validates: Requirements 2.2, 2.3, 2.4, 1.5, 3.7**

### Property 3: Una cadena fuera de los formatos DNI, NIE y CIF no es un NIF válido

*For any* cadena que no cumple ninguno de los formatos de DNI, NIE o CIF, `esNifValido` devuelve falso.

**Validates: Requirements 2.5**

### Property 4: La validación señala exactamente los campos inválidos

*For any* formulario de entidad, donante o donación con un subconjunto de campos obligatorios vacíos o en blanco, la validación devuelve errores para exactamente ese subconjunto y el guardado no modifica el estado. *For any* formulario completo y válido, no devuelve errores.

**Validates: Requirements 1.4, 3.6, 5.4, 6.6, 3.1, 6.1**

### Property 5: Las reglas de coherencia del donante se cumplen

*For any* donante, la validación rechaza un código postal que no tiene exactamente 5 dígitos, un tipo persona física con NIF de CIF y un tipo persona jurídica con NIF de DNI o NIE, y un NIF igual al de otro donante no anonimizado.

**Validates: Requirements 3.8, 3.9, 3.10**

### Property 6: El estado se conserva al guardar y recargar

*For any* estado válido (entidad, donantes, donaciones, certificados y contadores), `guardarEstado` seguido de `cargarEstado` devuelve un estado igual al original.

**Validates: Requirements 1.2, 1.3, 3.4, 3.5, 20.1, 20.2, 10.6**

### Property 7: Los importes hacen ida y vuelta entre texto y céntimos

*For any* entero de céntimos positivo, `parsearImporte(formatearImporteSinSimbolo(c))` devuelve `c`. *For any* texto con importe cero, negativo, no numérico o con más de dos decimales, `parsearImporte` devuelve `null`.

**Validates: Requirements 6.4, 6.5, 20.3**

### Property 8: Las fechas hacen ida y vuelta y las futuras se rechazan

*For any* fecha válida, `fechaEsAIso(isoAFechaEs(iso))` es igual a `iso` y el texto tiene el formato dd/mm/aaaa. *For any* fecha posterior a la fecha actual, `validarDonacion` devuelve un error en el campo de fecha.

**Validates: Requirements 20.4, 6.7**

### Property 9: El filtro por donante devuelve exactamente sus donaciones, ordenadas

*For any* conjunto de donaciones y cualquier donante, `filtrarDonaciones` devuelve todas las donaciones de ese donante y ninguna de otro. Con el filtro vacío devuelve todas. En ambos casos el resultado está ordenado por fecha descendente.

**Validates: Requirements 7.3, 7.4, 7.7**

### Property 10: Borrar un donante respeta las donaciones

*For any* estado y donante, si tiene una o más donaciones `borrarDonante` devuelve un bloqueo y el estado queda idéntico. Si no tiene ninguna, el estado resultante es el original sin ese donante.

**Validates: Requirements 4.4, 4.6**

### Property 11: Anonimizar conserva las donaciones y elimina los datos personales

*For any* estado y donante, tras `anonimizarDonante` las donaciones del donante son idénticas (id, fecha, importe, forma de pago, proyecto), y su nombre, razón social, NIF y domicilio ya no contienen los valores originales.

**Validates: Requirements 4.11**

### Property 12: La exportación de un donante contiene sus datos y solo los suyos

*For any* estado y donante, el JSON exportado se interpreta de nuevo como un objeto que contiene los datos del donante y exactamente sus donaciones.

**Validates: Requirements 4.9**

### Property 13: El certificado contiene todo el contenido obligatorio

*For any* estado en que `comprobarEmision` es correcto, el modelo de `construirCertificado` contiene el NIF, el nombre o razón social y el domicilio del donante, la denominación y el NIF de la entidad, la mención del artículo 16, la fecha y el importe formateados, la mención de carácter irrevocable, el número, el lugar y la fecha de emisión, la referencia al artículo 24 y el espacio de firma y sello.

**Validates: Requirements 8.1, 8.2, 8.3, 8.4, 8.5, 8.6, 8.7**

### Property 14: El proyecto aparece en el certificado solo si se pide

*For any* donación con proyecto, el certificado incluye el proyecto si y solo si `incluirProyecto` es verdadero.

**Validates: Requirements 8.8, 8.9**

### Property 15: Si falta algún dato obligatorio no se emite y se listan exactamente los que faltan

*For any* estado al que se ha quitado o invalidado un subconjunto de los Datos obligatorios del certificado (incluido el régimen de la Ley 49/2002 o un NIF no válido), `emitirCertificado` no emite, devuelve la lista de exactamente esas faltas y el estado queda idéntico, sin consumir número.

**Validates: Requirements 9.1, 9.2, 9.3, 9.4, 9.5**

### Property 16: La numeración es correlativa por año sin repeticiones ni huecos

*For any* secuencia de emisiones sobre donaciones distintas, los números de cada año de emisión son `AAAA-0001`, `AAAA-0002`, … sin repeticiones ni huecos, los contadores de años distintos son independientes y cada donación recibe como máximo un número.

**Validates: Requirements 10.1, 10.2, 10.4, 10.5**

### Property 17: Reemitir un certificado es idempotente

*For any* donación ya certificada y cualquier fecha posterior, emitir de nuevo devuelve el mismo número y la misma fecha de emisión, y el estado no cambia.

**Validates: Requirements 10.3**

### Property 18: La marca de demostración aparece si y solo si el indicador está activo

*For any* estado con certificado emitible, el modelo del certificado incluye la Marca de demostración si y solo si `indicadorDemo` es verdadero. Guardar cualquier cambio válido en la entidad deja `indicadorDemo` igual que antes.

**Validates: Requirements 11.1, 11.4, 11.5**

### Property 19: Restablecer la demo es independiente del estado previo e idempotente

*For any* estado previo, `restablecerDemo` produce el mismo estado: los datos de demo, `indicadorDemo` activo, sin certificados y con contadores vacíos. Aplicarlo dos veces equivale a aplicarlo una.

**Validates: Requirements 16.3, 16.4, 21.8, 11.6**

### Property 20: Empezar con datos reales deja la aplicación vacía y sin marca

*For any* estado previo, `empezarConDatosReales` devuelve un estado sin entidad, donantes, donaciones, certificados ni contadores, con `indicadorDemo` inactivo e `inicializado` verdadero; y `arrancar` sobre ese estado no vuelve a cargar los Datos de demo.

**Validates: Requirements 21.3, 21.4, 21.7**

### Property 21: Los datos de demo cumplen las invariantes de dominio

*For any* donante, donación y la entidad de `data/demo.json`, los NIF son válidos, el tipo es coherente con el NIF, los importes están entre 1.000 y 150.000 céntimos, las fechas están entre 2024 y 2026, el consentimiento consta como dado y el número de donantes está entre 8 y 10.

**Validates: Requirements 15.3, 15.4, 15.5, 15.8**

### Property 22: Editar una donación sin certificado conserva los cambios y respeta las validaciones

*For any* donación sin certificado y datos válidos, `guardarDonacion` con su id actualiza solo esa donación. *For any* datos inválidos rechaza el guardado y deja el estado idéntico.

**Validates: Requirements 22.1, 22.2**

### Property 23: Borrar una donación sin certificado solo elimina esa donación

*For any* estado y donación sin certificado, `borrarDonacion` devuelve un estado idéntico al original sin esa donación.

**Validates: Requirements 22.4**

### Property 24: Una donación certificada es inmutable

*For any* estado y donación con certificado emitido, `guardarDonacion` (edición) y `borrarDonacion` devuelven un bloqueo con el número de certificado y dejan el estado idéntico.

**Validates: Requirements 22.6, 22.7**
