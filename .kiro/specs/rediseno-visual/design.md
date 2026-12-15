# Design Document

## Overview

El rediseño se hace sobre la base existente (HTML estático, CSS con variables, JavaScript en módulos ES, router por hash) sin tocar la lógica de dominio. Decisiones clave:

- **Nueva vista `inicio`** en `src/js/vistas/inicio.js`, con la lógica de cálculo aislada en `src/js/resumen.js` (funciones puras, testeables sin DOM). La ruta por defecto pasa de `#/donantes` a `#/inicio`.
- **CSS por capas, sin framework**: `base.css` (variables, tipografía, cabecera, pie, formularios), `componentes.css` (tarjetas, botones, tablas, alertas, certificado en pantalla), `inicio.css` nuevo (vista de inicio) e `impresion.css` (impresión). Se conservan los selectores que usan los tests (`body > header`, `nav`, `footer`).
- **Cabecera e iconos** en `index.html` como HTML estático con SVG inline `aria-hidden="true"`. La pestaña Inicio se añade a la navegación existente.
- **Flujo guiado** mediante un parámetro de ruta opcional: `#/donaciones/<idDonante>` preselecciona el donante. Las vistas reciben `ctx.parametros`, que ya existe. La acción "Nuevo donante" del Inicio usa `#/donantes/nuevo`.
- **Rutas de imágenes**: se sirve la raíz del repositorio y se abre `/src/`, así que `index.html` y las vistas usan `assets/…` (relativo a `src/`) e `../images/…` (relativo a `src/`).
- **Barra de progreso**: elemento `<progress>` con `max=100`, `aria-label` y el porcentaje escrito como texto visible. El porcentaje es la cuota del proyecto sobre el total del año de las donaciones con proyecto, porque no existen objetivos económicos.
- **Certificado**: solo se modifica CSS (pantalla e impresión) y el orden del DOM de su cabecera (logo junto al nombre de la fundación, título centrado). `construirCertificado` y los textos legales no cambian.

## Architecture

```mermaid
flowchart TD
  H[index.html: cabecera, nav, main, pie] --> A[app.js router]
  A --> VI[vistas/inicio.js]
  A --> VD[vistas/donantes.js]
  A --> VN[vistas/donaciones.js]
  A --> VC[vistas/certificado.js]
  VI --> R[resumen.js funciones puras]
  R --> F[formato.js]
  VI --> E[(estado en localStorage)]
  VD -- "guardar donante: botón registrar donación" --> VN
  VN -- "guardar donación: botón emitir certificado" --> VC
  CSS[base.css, componentes.css, inicio.css, impresion.css] --> H
```

## Components and Interfaces

### `src/js/resumen.js` (nuevo, puro)

```js
// Req 6.2-6.5, 6.7-6.9, 7.1
export function anioDe(iso)                          // '2026-05-05' -> 2026
export function resumenAnual(estado, anio)           // { totalCentimos, donaciones, donantes, certificados }
export function resumenProyectos(estado, anio)       // [{ proyecto, importeCentimos, porcentaje }] en el orden de PROYECTOS
export function ultimasDonaciones(estado, n = 5)     // donaciones por fecha descendente, máximo n
```

- `resumenAnual.totalCentimos` suma `importeCentimos` de todas las donaciones del año (con o sin proyecto).
- `resumenAnual.donantes` es el número de `idDonante` distintos del año.
- `resumenAnual.certificados` cuenta certificados con `anio === anio`.
- `resumenProyectos` calcula `porcentaje = round(100 * importe / totalConProyecto)`, o 0 si el total con proyecto es 0.
- `ultimasDonaciones` reutiliza `filtrarDonaciones(estado, null)` y hace `slice(0, n)`.

### `src/js/vistas/inicio.js` (nuevo)

`export const TITULO = 'Inicio'; export function render(contenedor, ctx)`. Pinta con `createElement`/`textContent`, en este orden: bienvenida (`h1`) con ilustración decorativa, tres botones de acción, tarjetas de resumen, tarjetas de proyecto, últimas 5 donaciones (`tablaAdaptable`), bloque "¿Cómo funciona?" (`ol`) y Tarjeta_Creditos. El año sale de `ctx.hoyIso()`.

### `src/js/app.js` (modificado)

- Añade `inicio` a `RUTAS`; `RUTA_POR_DEFECTO = '#/inicio'`; la ruta vacía y las desconocidas renderizan `inicio` (el aviso de página no encontrada se mantiene).
- `marcarNavegacion` no cambia: sigue usando `aria-current="page"`.

### `src/js/vistas/donantes.js` y `donaciones.js` (modificados)

- Donantes: tras un alta correcta se muestra una alerta ok con el botón "Registrar una donación de este donante" que navega a `#/donaciones/<idDonante>`. Si `ctx.parametros[0] === 'nuevo'`, abre el formulario de alta.
- Donaciones: `ctx.parametros[0]` preselecciona el campo Donante si existe. Tras un alta correcta se muestra una alerta ok con el botón "Emitir su certificado" hacia `#/certificado/<idDonación>`. Cada fila añade el botón "Certificado" (reemplaza al actual "Ver/Emitir certificado") con `aria-label` "Certificado de la donación del <fecha> de <donante>".
- `guardarDonacion` y `guardarDonante` no cambian. El id de la donación guardada se obtiene comparando los ids antes y después del guardado.
- Los formularios se agrupan en `<fieldset>` con `<legend>` y la clase `.rejilla` de dos columnas desde 640 px. Los `id`, `name` y etiquetas de los campos no cambian.

### HTML y CSS

- `index.html`: cabecera con logo (≥ 64 px de alto), nombre, nav con 5 pestañas con SVG inline, SVG decorativo de montañas y olivos, y pie con enlaces y "Desarrollado por CoscoGuius" (`../images/logo-equipo.png`, 32 px).
- Tarjeta: `border-radius: 12px`, `box-shadow` suave, `padding: 1.5rem`.
- Botones: `.boton`/`button` primario verde relleno; `.secundario` con borde; transiciones de 150 ms que `prefers-reduced-motion` anula (regla ya existente).
- Tablas: `tbody tr:nth-child(even)` con fondo crema suave; por debajo de 640 px se mantienen como tarjetas con `data-etiqueta`.
- Impresión: se mantienen `@page { margin: 15mm }`, `font-size: 11pt` y las reglas `display: none` de `body > header`, `nav`, `footer`; se añade `.tarjeta-creditos` a la lista oculta. El `.certificado` impreso tiene `padding: 12mm`, el logo `height: 25mm`, el título `text-align: center` y tamaños ajustados para que quepa en A4 (área útil de 180 × 267 mm).

## Data Models

No hay cambios en el estado persistido. Modelos derivados (solo en memoria):

```js
ResumenAnual   = { totalCentimos: number, donaciones: number, donantes: number, certificados: number }
ResumenProyecto = { proyecto: string, importeCentimos: number, porcentaje: number /* 0-100 */ }
```

## Error Handling

- Si el almacén falla, `app.js` sigue mostrando la pantalla de error existente, con el nuevo estilo.
- Si `#/donaciones/<idDonante>` recibe un id inexistente, se ignora la preselección y se muestra el formulario vacío.
- Si una donación no tiene proyecto, no aparece en las tarjetas de proyecto, pero sí en el total (Req 6.9).
- Si falta una imagen, el `alt` descriptivo sigue visible para lectores de pantalla.
- Si no hay donaciones, el Inicio muestra el mensaje de vacío y los contadores a 0.

## Correctness Properties

*Una propiedad es una característica que debe cumplirse en todas las ejecuciones válidas del sistema: una afirmación formal sobre lo que el sistema debe hacer.*

### Property 1: El total recaudado es la suma de importes del año

*Para cualquier* estado y año, `resumenAnual(estado, anio).totalCentimos` es igual a la suma de `importeCentimos` de las donaciones cuya fecha empieza por ese año.

**Validates: Requirements 6.2**

### Property 2: Los contadores anuales coinciden con el modelo de referencia

*Para cualquier* estado y año, `donaciones` es el número de donaciones del año, `donantes` es el número de `idDonante` distintos de esas donaciones y `certificados` es el número de certificados con ese `anio`; además `donantes <= donaciones`.

**Validates: Requirements 6.3, 6.4, 6.5**

### Property 3: Los proyectos reparten el total con proyecto

*Para cualquier* estado y año, la suma de `importeCentimos` de `resumenProyectos` es igual al total de las donaciones del año con proyecto, es menor o igual que `totalCentimos`, y cada `porcentaje` es un entero entre 0 y 100.

**Validates: Requirements 6.7, 6.9**

### Property 4: Las últimas donaciones son un prefijo ordenado

*Para cualquier* lista de donaciones, `ultimasDonaciones(estado, 5)` tiene `min(5, n)` elementos, está ordenada por fecha descendente y ninguna donación excluida tiene una fecha posterior a la última incluida.

**Validates: Requirements 7.1**

### Property 5: Cada fila del listado tiene su botón Certificado

*Para cualquier* conjunto de donaciones con donantes válidos, la vista de donaciones muestra exactamente un botón "Certificado" por fila, cuyo destino es `#/certificado/<id de esa donación>` y cuyo nombre accesible contiene el nombre del donante.

**Validates: Requirements 9.5, 9.6, 9.7**

### Property 6: El certificado no contiene logos de terceros

*Para cualquier* estado válido y donación certificable, el documento del certificado contiene como única imagen el logo de la fundación y ningún texto "CoscoGuius", "AWS", "Campus Digital FP" ni "Apser".

**Validates: Requirements 11.1**

## Testing Strategy

- **Propiedades** (`fast-check`, ≥ 100 iteraciones, etiqueta `// Feature: rediseno-visual, Property N`): una prueba por propiedad, en `tests/resumen.propiedades.test.js` (1 a 4) y `tests/inicio-flujo.propiedades.test.js` (5 y 6, con jsdom). Se generan estados con donantes, donaciones, proyectos y certificados aleatorios.
- **Ejemplos y casos límite** (`node:test` + jsdom): estructura de `index.html` (cabecera, pestañas con SVG `aria-hidden`, pie, favicon); Vista_Inicio (bienvenida, tres botones, tarjetas, "¿Cómo funciona?", créditos con `src`, `alt` y alturas); estado vacío (6.8, 7.2); ruta por defecto y desconocida (5.2, 5.8); flujo guiado (9.1 a 9.4); reglas de `impresion.css` (11.2, 11.3 a 11.5, 11.7); `prefers-reduced-motion` (4.2); existencia en disco de cada ruta de imagen (12.1).
- **Contraste**: test que calcula la relación de contraste de los pares texto/fondo declarados como variables CSS y exige ≥ 4,5:1 para texto normal (1.3).
- **Manual**: Lighthouse accesibilidad 100 (12.8), teclado y foco (2.4, 3.3, 12.3), 320 px (2.5, 12.2), vista previa de impresión en una hoja A4 (11.6) y aspecto visual de tarjetas, formularios y tablas (3.x).
- **Regresión**: `npm test` completo tras cada tarea (12.7).
