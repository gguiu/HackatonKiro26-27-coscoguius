# Checklist de accesibilidad y responsive

Revisión manual de los requisitos 17, 18 y 19 (WCAG 2.1 AA y diseño responsive desde 320 px). Las casillas se marcan al revisar cada Vista. Las que siguen sin marcar no se han comprobado todavía.

## Cómo usar este documento

- **Vistas a revisar:** Entidad (`#/entidad`), Donantes (`#/donantes`), Donaciones (`#/donaciones`), Certificado (`#/certificado/<id>`), Datos de demo (`#/demo`), Aviso legal (`#/aviso-legal`) y Privacidad (`#/privacidad`).
- **Teclado:** Tab, Mayús+Tab, Enter, Espacio y Escape, sin usar el ratón.
- **axe / Lighthouse:** extensión axe DevTools (o `axe-core` por CLI) y la auditoría de Accesibilidad de Lighthouse en cada Vista. Objetivo: 0 incidencias de axe y puntuación de Lighthouse de 100 (o incidencias justificadas).
- **320 px:** DevTools en modo dispositivo con ancho de 320 px, y también a 640 px y en escritorio. Comprobar que no aparece barra de desplazamiento horizontal en la página.
- **Impresión A4:** vista previa de impresión del navegador con papel A4, con y sin Marca de demostración.

## Requisito 17: Teclado y foco

| Criterio | Cómo se cumple en la implementación | Cómo se comprueba | Revisado |
|---|---|---|---|
| 17.1 Todo alcanzable con Tab en orden lógico y activable con Enter o Espacio | Elementos nativos `<button>`, `<a>`, `<input>`, `<select>`; sin `tabindex` positivo; orden del DOM igual al visual; enlace "Saltar al contenido" al inicio | Teclado: recorrer con Tab cada Vista y activar cada control con Enter o Espacio | [x] |
| 17.2 Sin trampas de foco | Los diálogos de confirmación permiten salir con Escape o con sus botones; no se interceptan Tab ni Mayús+Tab fuera del diálogo | Teclado: entrar y salir de cada Vista y de cada diálogo solo con el teclado | [ ] |
| 17.3 Foco visible: contorno ≥ 3 px y contraste ≥ 3:1 | `:focus-visible { outline: 3px solid #0b3d91; outline-offset: 2px }` en `base.css` | Teclado: ver el contorno en cada tipo de control. Medir el contraste con axe o con DevTools (selector de color) frente al fondo `#faf6ec` | [x] |
| 17.4 El diálogo recibe el foco y lo devuelve al cerrarse | `ui.js` mueve el foco al diálogo al abrirlo y lo restaura en el elemento que lo abrió | Teclado: abrir un diálogo de borrado, comprobar el foco, cerrarlo y comprobar que vuelve al botón de origen | [ ] |
| 17.5 Escape cierra el diálogo sin ejecutar la acción | Controlador de `keydown` Escape en el diálogo que lo cierra sin llamar a la acción | Teclado: abrir un diálogo, pulsar Escape y comprobar que el registro no se ha borrado ni modificado | [ ] |
| 17.6 `<button>` para acciones y `<a>` para navegación, sin `div` clicables | Helpers de `ui.js` crean `<button>` y `<a href="#/...">`; no hay `onclick` en `div` ni `span` | axe (reglas de rol y nombre). Inspeccionar el DOM y buscar `div` o `span` con manejadores de clic | [ ] |

## Requisito 18: Formularios, contraste y contenido

| Criterio | Cómo se cumple en la implementación | Cómo se comprueba | Revisado |
|---|---|---|---|
| 18.1 Cada campo con `<label for>` visible | Helper de campo de `ui.js` crea `<label for>` y `<input id>` emparejados | axe (regla `label`). Teclado: comprobar que al pulsar la etiqueta se enfoca el campo | [ ] |
| 18.2 Obligatorios marcados con texto visible, no solo con color | Texto "(obligatorio)" en la etiqueta | Inspección visual en escala de grises y con captura sin color | [ ] |
| 18.3 Error en texto asociado con `aria-describedby` y anunciado con `role="alert"` o `aria-live` | El mensaje de error tiene `id`, el campo apunta a él con `aria-describedby` y `aria-invalid="true"`; el mensaje usa `role="alert"` | Enviar cada formulario vacío o inválido; inspeccionar el DOM; opcional: lector de pantalla (NVDA o VoiceOver) | [x] |
| 18.4 Foco al primer campo con error | Tras la validación fallida, `ui.js` enfoca el primer campo con error | Teclado: enviar un formulario con varios errores y comprobar que el foco va al primero | [ ] |
| 18.5 Contraste ≥ 4,5:1 en texto normal y ≥ 3:1 en texto grande y bordes de controles | Paleta en variables CSS de `base.css` (verde `#1f4d2b`, ocre `#8a5a14`, fondo `#faf6ec`); bordes de controles ≥ 3:1 | axe y Lighthouse (contraste de color). Medir con DevTools los bordes de campos y botones | [ ] |
| 18.6 Ninguna información solo con color | Estados con texto o icono además del color; sección activa con subrayado grueso y `aria-current="page"` | Revisión en escala de grises; comprobar errores, estados y navegación activa | [ ] |
| 18.7 Todas las imágenes con `alt` (`alt=""` en decorativas) | Logotipo con `alt="Logotipo de la Fundación Lince del Somontano"`; imágenes decorativas con `alt=""` | axe (regla `image-alt`). Inspeccionar el DOM de la cabecera y del Certificado | [ ] |
| 18.8 `<html lang="es">` en todas las Vistas | `index.html` declara `lang="es"`; las Vistas se pintan en el mismo documento | axe (regla `html-has-lang`). Inspeccionar `<html>` | [ ] |
| 18.9 `<caption>` y `<th scope>` en todas las tablas | `tablaAdaptable` genera `<caption>` y `<th scope>` | axe. Inspeccionar cada tabla de Donantes, Donaciones y Certificado | [ ] |
| 18.10 Tipografía base ≥ 16 px con unidades rem | `font-size: 1rem` en `base.css`; medidas en `rem` | DevTools: tamaño calculado del `body` ≥ 16 px. Cambiar el tamaño de fuente del navegador y comprobar que el texto escala | [ ] |

## Requisito 19: Responsive desde 320 px

| Criterio | Cómo se cumple en la implementación | Cómo se comprueba | Revisado |
|---|---|---|---|
| 19.1 Sin desplazamiento horizontal de 320 px a escritorio | Mobile first, una columna, `max-width: 100%` en imágenes, texto largo con salto de línea | 320 px: recorrer todas las Vistas (también con datos largos) y comprobar que no hay barra horizontal. Repetir a 640 px y en escritorio | [ ] |
| 19.2 Botones, enlaces y campos ≥ 44×44 px | `min-height: 44px; min-width: 44px` en controles y enlaces de navegación | DevTools: medir los tamaños de botones, enlaces y campos. Lighthouse (tamaño de objetivos táctiles) | [ ] |
| 19.3 Tablas como tarjetas apiladas con etiqueta, o con desplazamiento propio, bajo 640 px | `tablaAdaptable` pone `data-etiqueta` en cada `<td>`; el CSS las muestra apiladas en menos de 640 px | 320 px: abrir Donantes y Donaciones y comprobar que cada celda muestra su etiqueta | [ ] |
| 19.4 Mobile first con una columna a 320 px | Estilos base sin `@media` para una columna; `min-width` para ampliar | 320 px: comprobar una sola columna. Revisar que `base.css` usa `min-width` | [ ] |
| 19.5 Navegación principal alcanzable sin desplazamiento horizontal bajo 640 px | La navegación se apila o se ajusta en varias líneas (`flex-wrap`) | 320 px: comprobar que todos los enlaces son visibles y alcanzables con Tab | [ ] |
| 19.6 Certificado legible en pantalla desde 320 px | Documento del Certificado con una columna y logotipo escalado | 320 px: abrir un Certificado y comprobar que se lee sin desplazamiento horizontal | [ ] |

## Impresión A4 del Certificado

| Comprobación | Cómo se cumple en la implementación | Cómo se comprueba | Revisado |
|---|---|---|---|
| Página A4 | `@page { size: A4 }` en `impresion.css` | Vista previa de impresión: papel A4 | [x] |
| Solo el documento | `impresion.css` oculta `nav`, `footer`, botones y enlace de saltar | Vista previa: no aparecen navegación, pie ni botones | [ ] |
| Texto negro sobre blanco y logotipo conservado | Colores de impresión y `print-color-adjust: exact` | Vista previa: legibilidad y logotipo presente | [ ] |
| Marca de demostración (con datos de demo) | Texto repetido en cabecera del documento, no imagen | Vista previa con datos de demo: la marca aparece | [ ] |
| Sin marca con datos reales | La marca no se pinta tras "Empezar con datos reales" | Vista previa con datos reales: no aparece la marca | [ ] |
| Documento en una o dos páginas, sin cortes feos | Estilos de salto de página en bloques | Vista previa con datos largos | [ ] |

## Registro de resultados

| Fecha | Persona revisora | Herramienta o método | Vistas revisadas | Resultado e incidencias |
|---|---|---|---|---|
| 15/12/2026 | Guillermo Guiu y Bruno Coscojuela | Chrome: Lighthouse, teclado, DevTools 320 px, formulario con NIF inválido, vista previa de impresión A4 | App completa (Lighthouse y teclado); formulario con NIF inválido; certificado (impresión) | Lighthouse Accesibilidad 100. Navegación completa con teclado y foco visible. Error de NIF inválido accesible. 320 px sin scroll horizontal. Certificado en una hoja A4. Sin comprobar: lector de pantalla (NVDA o VoiceOver), foco al primer error, diálogos con teclado, 640 px y escritorio, tamaños táctiles, escala de grises, y la marca de demostración en impresión |

## Verificación del rediseño visual (tarea 6.3)

Requisitos del spec `rediseno-visual`: 2.4, 2.5, 3.3, 11.6, 12.2, 12.3, 12.7 y 12.8. Las casillas manuales se marcan cuando una persona las revisa en el navegador.

### Pruebas automáticas

| Comprobación | Resultado |
|---|---|
| `npm test` completo | 119 pruebas, 119 correctas, 0 fallos, 0 canceladas, 0 omitidas |

### Verificación manual

| Comprobación | Requisitos | Cómo se comprueba | Revisado |
|---|---|---|---|
| Lighthouse: Accesibilidad 100 en Inicio (`#/`) | 2.4, 2.5, 12.2 | DevTools > Lighthouse > Accesibilidad, en escritorio y en móvil. Registrar la puntuación y justificar cualquier incidencia | [x] |
| Teclado y foco | 3.3, 12.3 | Recorrer Inicio y el resto de Vistas con Tab y Mayús+Tab. Comprobar el orden lógico, el contorno de foco visible en cada control y el enlace "Saltar al contenido" | [x] |
| Ancho de 320 px | 11.6, 12.7 | DevTools en modo dispositivo a 320 px. Comprobar que no hay barra de desplazamiento horizontal en Inicio ni en las demás Vistas, y que cabecera, navegación y pie se leen bien | [x] |
| Vista previa de impresión del Certificado en una hoja A4 | 12.8 | Abrir un Certificado, imprimir (Ctrl+P), papel A4. Comprobar que cabe en una hoja, que no aparecen navegación, pie ni botones, y que el logotipo y el texto se ven correctamente | [x] |

### Registro

| Fecha | Persona revisora | Herramienta o método | Vistas revisadas | Resultado e incidencias |
|---|---|---|---|---|
|  |  | Lighthouse, teclado, DevTools 320 px, vista previa de impresión A4 | Chrome | Lighthouse Accesibilidad 100 en la app; teclado con foco visible; 320 px sin scroll horizontal; Certificado en una hoja A4 |
