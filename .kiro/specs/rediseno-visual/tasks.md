# Implementation Plan: rediseno-visual

## Overview

Rediseño visual con vista de inicio, flujo guiado y certificado ajustado, en JavaScript (módulos ES) y CSS, sin cambiar la lógica de dominio. Al terminar cada tarea se ejecuta `npm test` y deben pasar todos los tests.

## Tasks

- [x] 1. Base visual: paleta, cabecera, navegación y pie
  - [x] 1.1 Actualizar `base.css` y `componentes.css` con la paleta, la tipografía de 16-17 px con títulos en negrita, el espaciado entre secciones, las tarjetas de 12 px, los botones primario y secundario con hover y foco, las filas alternas de tablas y las transiciones con `prefers-reduced-motion`
    - Mantener los nombres de clase, `id` y roles que usan los tests existentes
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 3.1, 3.2, 3.3, 3.7, 3.8, 3.9, 4.1, 4.2_
  - [x] 1.2 Rehacer `index.html` con la cabecera (logo ≥ 64 px, nombre, franja SVG de montañas y olivos), las cinco pestañas con iconos SVG `aria-hidden` incluida "Inicio" (`#/inicio`), y el pie con "Aviso legal", "Política de privacidad" y "Desarrollado por CoscoGuius" (`../images/logo-equipo.png`, 32 px, alt "Logotipo de CoscoGuius")
    - Conservar `<link rel="icon" href="assets/logo-fundacion.png">`, el enlace "Saltar al contenido" y la región `aria-live`
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 4.3, 10.1, 10.2, 12.1, 12.5_
  - [x] 1.3 Escribir `tests/shell.test.js` (jsdom) que compruebe cabecera, pestañas con SVG `aria-hidden`, pie, favicon y existencia en disco de las imágenes referenciadas
    - _Requirements: 2.1, 2.2, 2.6, 4.3, 10.1, 10.2, 12.1, 12.5_
  - [x] 1.4 Ejecutar `npm test` y corregir cualquier fallo antes de continuar
    - _Requirements: 12.7_

- [x] 2. Cálculos del resumen anual
  - [x] 2.1 Crear `src/js/resumen.js` con `anioDe`, `resumenAnual`, `resumenProyectos` y `ultimasDonaciones`, comentando `// Req X.Y` en cada función
    - _Requirements: 6.2, 6.3, 6.4, 6.5, 6.7, 6.8, 6.9, 7.1_
  - [x] 2.2 Escribir test de propiedad: el total recaudado es la suma de importes del año
    - **Property 1: El total recaudado es la suma de importes del año**
    - **Validates: Requirements 6.2**
  - [x] 2.3 Escribir test de propiedad: los contadores anuales coinciden con el modelo de referencia
    - **Property 2: Los contadores anuales coinciden con el modelo de referencia**
    - **Validates: Requirements 6.3, 6.4, 6.5**
  - [x] 2.4 Escribir test de propiedad: los proyectos reparten el total con proyecto
    - **Property 3: Los proyectos reparten el total con proyecto**
    - **Validates: Requirements 6.7, 6.9**
  - [x] 2.5 Escribir test de propiedad: las últimas donaciones son un prefijo ordenado
    - **Property 4: Las últimas donaciones son un prefijo ordenado**
    - **Validates: Requirements 7.1**
  - [x] 2.6 Escribir test de ejemplo para el estado sin donaciones (totales a 0, 0 % en cada proyecto) y ejecutar `npm test`
    - _Requirements: 6.8, 7.2, 12.7_

- [x] 3. Vista Inicio y router
  - [x] 3.1 Crear `src/js/vistas/inicio.js` y `src/css/inicio.css` con bienvenida, tres botones de acción, cuatro tarjetas de resumen, tarjetas de proyecto con `<progress>` y porcentaje en texto, últimas 5 donaciones, bloque "¿Cómo funciona?" con `ol` de 3 pasos y Tarjeta_Creditos (imágenes de 64 px y 40 px con sus `alt`)
    - Enlazar `inicio.css` en `index.html`
    - _Requirements: 5.3, 5.4, 6.1, 6.6, 6.7, 7.2, 7.3, 7.4, 8.1, 8.2, 8.3, 8.4, 8.5, 12.6_
  - [x] 3.2 Modificar `app.js`: añadir la ruta `inicio`, usar `#/inicio` por defecto y para rutas desconocidas (con aviso), y abrir el formulario de alta en `#/donantes/nuevo`; los botones de acción navegan a `#/donaciones`, `#/donantes/nuevo` y `#/donaciones`
    - _Requirements: 5.1, 5.2, 5.5, 5.6, 5.7, 5.8, 12.4_
  - [x] 3.3 Escribir `tests/inicio.dom.test.js` (jsdom) con bienvenida, botones, tarjetas, "¿Cómo funciona?", créditos (`src`, `alt`, alturas, sin "patrocin"), navegación de botones, ruta por defecto y vacío
    - _Requirements: 5.1, 5.3, 5.4, 5.5, 5.6, 5.7, 5.8, 6.1, 6.6, 7.3, 7.4, 8.1, 8.2, 8.3, 8.4, 8.5_
  - [x] 3.4 Ejecutar `npm test` y corregir cualquier fallo antes de continuar
    - _Requirements: 12.7_

- [x] 4. Formularios agrupados y flujo guiado
  - [x] 4.1 Agrupar los campos de los formularios de donantes, donaciones y entidad en `fieldset` con `legend` y en dos columnas desde 640 px, sin cambiar `id`, `name` ni etiquetas
    - _Requirements: 3.4, 3.5, 3.6, 3.9_
  - [x] 4.2 En `donantes.js`, mostrar tras un alta correcta la alerta con el botón "Registrar una donación de este donante" hacia `#/donaciones/<idDonante>`
    - _Requirements: 9.1, 9.2_
  - [x] 4.3 En `donaciones.js`, preseleccionar el donante desde `ctx.parametros[0]`, mostrar tras un alta correcta el botón "Emitir su certificado" hacia `#/certificado/<id>` y sustituir el botón de cada fila por "Certificado" con nombre accesible
    - _Requirements: 9.2, 9.3, 9.4, 9.5, 9.6, 9.7_
  - [x] 4.4 Escribir test de propiedad: cada fila del listado tiene su botón Certificado
    - **Property 5: Cada fila del listado tiene su botón Certificado**
    - **Validates: Requirements 9.5, 9.6, 9.7**
  - [x] 4.5 Escribir test de ejemplo del flujo donante → donación → certificado y ejecutar `npm test`
    - _Requirements: 9.1, 9.2, 9.3, 9.4, 12.7_

- [x] 5. Certificado e impresión
  - [x] 5.1 En `vistas/certificado.js`, colocar el logo junto al nombre de la fundación en la cabecera del documento y centrar el título "Certificado de donación", sin cambiar los textos legales
    - _Requirements: 11.1, 11.4, 11.5_
  - [x] 5.2 En `impresion.css`, añadir `padding: 12mm` al recuadro, logo de 25 mm de alto, título centrado, ocultar `.tarjeta-creditos` y ajustar espacios para una hoja A4, conservando `@page` 15mm, `11pt` y las reglas `display: none` de `body > header`, `nav` y `footer`
    - _Requirements: 11.2, 11.3, 11.4, 11.5, 11.6, 11.7_
  - [x] 5.3 Escribir test de propiedad: el certificado no contiene logos de terceros
    - **Property 6: El certificado no contiene logos de terceros**
    - **Validates: Requirements 11.1**
  - [x] 5.4 Escribir test de ejemplo de las reglas de `impresion.css` (12 mm, 25 mm, centrado, ocultos) y ejecutar `npm test`
    - _Requirements: 11.2, 11.3, 11.4, 11.5, 11.7, 12.7_

- [x] 6. Contraste, accesibilidad y verificación final
  - [x] 6.1 Escribir `tests/contraste.test.js` que calcule el contraste de los pares texto/fondo de las variables CSS (≥ 4,5:1) y compruebe que ocre y terracota no se usan como color de texto normal
    - _Requirements: 1.2, 1.3_
  - [x] 6.2 Escribir test de ejemplo que compruebe `prefers-reduced-motion` en el CSS y que todo SVG decorativo tiene `aria-hidden="true"`
    - _Requirements: 4.2, 4.3_
  - [x] 6.3 Ejecutar `npm test` completo y documentar en `docs/checklist-accesibilidad.md` la verificación manual: Lighthouse 100 en Inicio, teclado y foco, 320 px, vista previa de impresión del certificado en una hoja A4
    - _Requirements: 2.4, 2.5, 3.3, 11.6, 12.2, 12.3, 12.7, 12.8_

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "2.1"] },
    { "id": 1, "tasks": ["1.2", "2.2", "2.3", "2.4", "2.5", "2.6"] },
    { "id": 2, "tasks": ["1.3", "3.1"] },
    { "id": 3, "tasks": ["1.4", "3.2"] },
    { "id": 4, "tasks": ["3.3", "4.1", "5.1"] },
    { "id": 5, "tasks": ["3.4", "4.2", "4.3", "5.2"] },
    { "id": 6, "tasks": ["4.4", "4.5", "5.3", "5.4"] },
    { "id": 7, "tasks": ["6.1", "6.2"] },
    { "id": 8, "tasks": ["6.3"] }
  ]
}
```
