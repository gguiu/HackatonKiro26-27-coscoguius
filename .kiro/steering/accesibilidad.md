---
inclusion: always
---
# Accesibilidad (WCAG 2.1 AA) y diseño responsive — OBLIGATORIO en cada pantalla

## Mínimo obligatorio (cumplir siempre, sin excepción)
- Uso completo con teclado: todo se alcanza con Tab en orden lógico, se activa con Enter/Espacio, y no hay trampas de foco. Enlace "Saltar al contenido" al principio.
- Foco visible y claro en todos los elementos interactivos (outline de al menos 3 px con buen contraste; nunca `outline: none` sin sustituto).
- Contraste mínimo 4,5:1 en texto normal y 3:1 en texto grande y en bordes de controles.
- Todos los campos de formulario con `<label for>` visible. Campos obligatorios marcados en texto, no solo con color. Errores explicados en texto, asociados con `aria-describedby`, y anunciados con `role="alert"` o región `aria-live`.
- Texto alternativo en todas las imágenes (`alt=""` si son decorativas).
- Encabezados correctos: un único `<h1>` por vista y jerarquía h2/h3 sin saltos. Landmarks: `header`, `nav`, `main`, `footer`.
- `<html lang="es">`. Título de página descriptivo que cambie con cada vista.
- Botones reales (`<button>`) para acciones y enlaces (`<a>`) para navegar. Nunca `div` clicables.
- Tablas con `<caption>` y `<th scope>`.
- No transmitir información solo con color.

## Responsive mínimo
- Mobile first. Correcto desde 320 px de ancho hasta escritorio, SIN desplazamiento horizontal.
- Objetivos táctiles de al menos 44×44 px.
- En móvil las tablas se convierten en tarjetas apiladas (cada celda con su etiqueta) o se desplazan dentro de su contenedor.
- Tipografía base de 16 px como mínimo; unidades relativas (rem).

## Extras que suman puntos (añadir cuando el núcleo funcione)
- Respetar `prefers-reduced-motion` (sin animaciones si el usuario lo pide).
- Funciona con ampliación al 200 % sin perder contenido.
- Modo alto contraste conmutable y respetar `prefers-contrast`.
- Botón "Leer en voz alta" con `speechSynthesis` del navegador (voz es-ES) en el certificado y las ayudas.
- Versión de "lectura fácil" de las explicaciones (frases cortas, vocabulario sencillo).
- Vista para tableta (breakpoint intermedio).

## Comprobación
Mantén actualizado `docs/checklist-accesibilidad.md` con cada criterio, cómo se cumple y cómo se ha comprobado (teclado, Lighthouse/axe, lector de pantalla, 320 px, 200 %).