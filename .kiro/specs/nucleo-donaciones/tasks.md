# Implementation Plan: nucleo-donaciones

## Overview

Se construye primero el dominio (funciones puras y tests de propiedades con `node:test` y `fast-check`), después los datos de demo, y por último la interfaz accesible y responsive. El código está en español, con comentarios `// Req X.Y` en las funciones clave. Los tests de propiedades se marcan como opcionales (`*`) y usan al menos 100 iteraciones con el comentario `// Feature: nucleo-donaciones, Property N: <título>`.

## Tasks

- [ ] 1. Preparar el proyecto y las herramientas de test
  - Crear `package.json` con `"type": "module"`, `fast-check` como dependencia de desarrollo y el script `test` con `node --test tests/`.
  - Crear las carpetas `src/js`, `src/css`, `src/js/vistas`, `tests/` y `docs/`, y un `.gitignore` con `node_modules/`.
  - Comprobar que el logotipo `src/assets/logo-fundacion.png` existe.
  - _Requirements: 20.7, 20.8_

- [ ] 2. Implementar validaciones y formato
  - [ ] 2.1 Crear `src/js/validaciones.js`
    - Implementar `normalizarNif`, `clasificarNif`, `esNifValido` (DNI, NIE y CIF), `esCodigoPostalValido`, `validarEntidad`, `validarDonante` y `validarDonacion`.
    - Devolver errores como `{ campo, mensaje }` en español.
    - _Requirements: 1.4, 1.5, 2.1, 2.2, 2.3, 2.4, 2.5, 3.6, 3.7, 3.8, 3.9, 3.10, 5.4, 6.5, 6.6, 6.7_
  - [ ] 2.2 Crear `src/js/formato.js`
    - Implementar `parsearImporte`, `formatearImporte` (es-ES), `isoAFechaEs`, `fechaEsAIso` y `nombreCompleto`.
    - _Requirements: 6.4, 6.5, 20.3, 20.4_
  - [ ] 2.3 Property 1: La normalización de NIF es idempotente y neutra ante el formato
    - **Property 1: La normalización de NIF es idempotente y neutra ante el formato**
    - **Validates: Requirements 2.1**
  - [ ] 2.4 Property 2: Un NIF generado con control correcto es válido y uno con control alterado no lo es
    - **Property 2: Un NIF generado con control correcto es válido y uno con control alterado no lo es**
    - **Validates: Requirements 2.2, 2.3, 2.4, 1.5, 3.7**
  - [ ] 2.5 Property 3: Una cadena fuera de los formatos DNI, NIE y CIF no es un NIF válido
    - **Property 3: Una cadena fuera de los formatos DNI, NIE y CIF no es un NIF válido**
    - **Validates: Requirements 2.5**
  - [ ]* 2.6 Property 7: Los importes hacen ida y vuelta entre texto y céntimos
    - **Property 7: Los importes hacen ida y vuelta entre texto y céntimos**
    - **Validates: Requirements 6.4, 6.5, 20.3**
  - [ ]* 2.7 Property 8: Las fechas hacen ida y vuelta y las futuras se rechazan
    - **Property 8: Las fechas hacen ida y vuelta y las futuras se rechazan**
    - **Validates: Requirements 20.4, 6.7**

- [ ] 3. Implementar el almacenamiento
  - [ ] 3.1 Crear `src/js/almacenamiento.js`
    - Implementar `estadoVacio`, `cargarEstado` y `guardarEstado` sobre la clave `donaciones-estado`, con versión de esquema y detección de almacén no disponible o corrupto, inyectando el almacenamiento para poder probarlo en Node.
    - _Requirements: 20.1, 20.2, 20.6_
  - [ ]* 3.2 Property 6: El estado se conserva al guardar y recargar
    - **Property 6: El estado se conserva al guardar y recargar**
    - **Validates: Requirements 1.2, 1.3, 3.4, 3.5, 20.1, 20.2, 10.6**

- [ ] 4. Implementar el dominio de entidad y donantes
  - [ ] 4.1 Crear `src/js/entidad.js`
    - Implementar `guardarEntidad` con validación; no modificar `indicadorDemo`.
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 11.4_
  - [ ] 4.2 Crear `src/js/donantes.js`
    - Implementar `guardarDonante` (alta y edición, consentimiento obligatorio en el alta), `borrarDonante` (bloqueo si tiene donaciones), `anonimizarDonante` y `exportarDonante`.
    - Incluir en el resultado del bloqueo el motivo legal fiscal y las alternativas de exportar y anonimizar.
    - _Requirements: 3.1, 3.4, 3.5, 3.11, 4.3, 4.4, 4.6, 4.7, 4.8, 4.9, 4.11, 5.4, 5.5_
  - [ ]* 4.3 Property 4: La validación señala exactamente los campos inválidos
    - **Property 4: La validación señala exactamente los campos inválidos**
    - **Validates: Requirements 1.4, 3.6, 5.4, 6.6, 3.1, 6.1**
  - [ ]* 4.4 Property 5: Las reglas de coherencia del donante se cumplen
    - **Property 5: Las reglas de coherencia del donante se cumplen**
    - **Validates: Requirements 3.8, 3.9, 3.10**
  - [ ]* 4.5 Property 10: Borrar un donante respeta las donaciones
    - **Property 10: Borrar un donante respeta las donaciones**
    - **Validates: Requirements 4.4, 4.6**
  - [ ]* 4.6 Property 11: Anonimizar conserva las donaciones y elimina los datos personales
    - **Property 11: Anonimizar conserva las donaciones y elimina los datos personales**
    - **Validates: Requirements 4.11**
  - [ ]* 4.7 Property 12: La exportación de un donante contiene sus datos y solo los suyos
    - **Property 12: La exportación de un donante contiene sus datos y solo los suyos**
    - **Validates: Requirements 4.9**

- [ ] 5. Implementar el dominio de donaciones
  - [ ] 5.1 Crear `src/js/donaciones.js`
    - Implementar `guardarDonacion` (alta y edición), `borrarDonacion` y `filtrarDonaciones` ordenadas por fecha descendente.
    - Bloquear edición y borrado si la donación tiene certificado emitido, devolviendo el número y el motivo legal fiscal.
    - Limitar la forma de pago y el proyecto a las opciones permitidas, sin campos de cuenta ni de tarjeta.
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.9, 7.3, 7.4, 7.7, 22.1, 22.2, 22.4, 22.6, 22.7_
  - [ ]* 5.2 Property 9: El filtro por donante devuelve exactamente sus donaciones, ordenadas
    - **Property 9: El filtro por donante devuelve exactamente sus donaciones, ordenadas**
    - **Validates: Requirements 7.3, 7.4, 7.7**
  - [ ]* 5.3 Property 22: Editar una donación sin certificado conserva los cambios y respeta las validaciones
    - **Property 22: Editar una donación sin certificado conserva los cambios y respeta las validaciones**
    - **Validates: Requirements 22.1, 22.2**
  - [ ]* 5.4 Property 23: Borrar una donación sin certificado solo elimina esa donación
    - **Property 23: Borrar una donación sin certificado solo elimina esa donación**
    - **Validates: Requirements 22.4**

- [ ] 6. Implementar el dominio de certificados
  - [ ] 6.1 Crear `src/js/certificados.js`: comprobación y emisión
    - Implementar `comprobarEmision` (régimen Ley 49/2002, datos obligatorios, NIF válidos, donante no anonimizado) con la lista de faltas y la Vista donde completarlas.
    - Implementar `emitirCertificado` con numeración `AAAA-NNNN` por año de emisión, reutilizando el certificado existente y sin consumir número si no se emite.
    - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5, 9.6, 10.1, 10.2, 10.3, 10.4, 10.5, 10.6_
  - [ ] 6.2 Implementar `construirCertificado`
    - Componer el modelo con los datos del donante y de la entidad, la mención del artículo 16, fecha e importe, carácter irrevocable, referencia al artículo 24, número, lugar y fecha de emisión, espacio de firma y sello, proyecto opcional, logotipo y Marca de demostración según `indicadorDemo`.
    - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5, 8.6, 8.7, 8.8, 8.9, 8.11, 11.1, 11.5_
  - [ ] 6.3 Property 13: El certificado contiene todo el contenido obligatorio
    - **Property 13: El certificado contiene todo el contenido obligatorio**
    - **Validates: Requirements 8.1, 8.2, 8.3, 8.4, 8.5, 8.6, 8.7**
  - [ ]* 6.4 Property 14: El proyecto aparece en el certificado solo si se pide
    - **Property 14: El proyecto aparece en el certificado solo si se pide**
    - **Validates: Requirements 8.8, 8.9**
  - [ ]* 6.5 Property 15: Si falta algún dato obligatorio no se emite y se listan exactamente los que faltan
    - **Property 15: Si falta algún dato obligatorio no se emite y se listan exactamente los que faltan**
    - **Validates: Requirements 9.1, 9.2, 9.3, 9.4, 9.5**
  - [ ] 6.6 Property 16: La numeración es correlativa por año sin repeticiones ni huecos
    - **Property 16: La numeración es correlativa por año sin repeticiones ni huecos**
    - **Validates: Requirements 10.1, 10.2, 10.4, 10.5**
  - [ ]* 6.7 Property 17: Reemitir un certificado es idempotente
    - **Property 17: Reemitir un certificado es idempotente**
    - **Validates: Requirements 10.3**
  - [ ]* 6.8 Property 18: La marca de demostración aparece si y solo si el indicador está activo
    - **Property 18: La marca de demostración aparece si y solo si el indicador está activo**
    - **Validates: Requirements 11.1, 11.4, 11.5**
  - [ ]* 6.9 Property 24: Una donación certificada es inmutable
    - **Property 24: Una donación certificada es inmutable**
    - **Validates: Requirements 22.6, 22.7**

- [ ] 7. Crear los datos de demo y su gestión
  - [ ] 7.1 Crear `data/demo.json`
    - Incluir la entidad "Fundación Lince del Somontano" (NIF con letra G y control válido, domicilio ficticio en Barbastro, CP 22300, Ley 49/2002 marcada), entre 8 y 10 donantes con NIF ficticios válidos (mayoría de Aragón, una empresa y una asociación) y donaciones de 10 € a 1.500 € en 2024, 2025 y 2026.
    - Incluir al menos 2 donantes que donan los tres años con importes iguales o crecientes y 2 con donación mensual. Registrar el consentimiento de todos como dado.
    - _Requirements: 15.1, 15.3, 15.4, 15.5, 15.6, 15.7, 15.8, 15.9_
  - [ ] 7.2 Crear `src/js/demo.js`
    - Implementar `cargarDemo`, `restablecerDemo`, `empezarConDatosReales` y `arrancar` (carga la demo solo si el almacén no está inicializado).
    - Gestionar el fallo de `fetch` o de forma inválida conservando los datos actuales.
    - _Requirements: 11.6, 11.7, 15.2, 16.3, 16.4, 16.7, 21.3, 21.4, 21.7, 21.8_
  - [ ]* 7.3 Property 19: Restablecer la demo es independiente del estado previo e idempotente
    - **Property 19: Restablecer la demo es independiente del estado previo e idempotente**
    - **Validates: Requirements 16.3, 16.4, 21.8, 11.6**
  - [ ]* 7.4 Property 20: Empezar con datos reales deja la aplicación vacía y sin marca
    - **Property 20: Empezar con datos reales deja la aplicación vacía y sin marca**
    - **Validates: Requirements 21.3, 21.4, 21.7**
  - [ ]* 7.5 Property 21: Los datos de demo cumplen las invariantes de dominio
    - **Property 21: Los datos de demo cumplen las invariantes de dominio**
    - **Validates: Requirements 15.3, 15.4, 15.5, 15.8**

- [ ] 8. Checkpoint del dominio
  - Ejecutar `npm test` y comprobar que pasan todos los tests. Consultar al usuario si surge alguna duda.

- [ ] 9. Crear la base de interfaz accesible
  - [ ] 9.1 Crear `src/js/ui.js`
    - Implementar `crearCampo`, `mostrarErrores` (con `aria-describedby`, `aria-invalid`, `role="alert"` y foco al primer error), `anunciar` (región `aria-live`), `confirmar` (`<dialog>` modal con foco y Escape) y `tablaAdaptable` (`<caption>`, `<th scope>` y `data-etiqueta`).
    - Pintar siempre con `textContent`, nunca con `innerHTML` con datos de usuario.
    - _Requirements: 17.2, 17.4, 17.5, 18.1, 18.2, 18.3, 18.4, 18.9, 20.5_
  - [ ] 9.2 Crear `src/css/base.css` y `src/css/componentes.css`
    - Aplicar mobile first con una columna a 320 px, tipografía base de 1 rem, paleta con contraste de 4,5:1, foco visible de 3 px, objetivos táctiles de 44×44 px y tablas como tarjetas apiladas por debajo de 640 px.
    - _Requirements: 17.3, 18.5, 18.6, 18.10, 19.1, 19.2, 19.3, 19.4, 19.5, 19.6_

- [ ] 10. Implementar las Vistas
  - [ ] 10.1 Vista de la entidad (`src/js/vistas/entidad.js`)
    - Formulario de la ficha con denominación, NIF, domicilio fiscal, municipio y casilla de la Ley 49/2002 sin marcar si no hay entidad guardada.
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 11.4_
  - [ ] 10.2 Vista de donantes (`src/js/vistas/donantes.js`)
    - Formulario de alta y edición con campos según el tipo, información básica de protección de datos y casilla de consentimiento sin marcar.
    - Tabla de donantes con editar y borrar, diálogo de confirmación y alerta de bloqueo con motivo legal fiscal y botones "Exportar datos" y "Anonimizar" (con su confirmación).
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.11, 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 4.8, 4.9, 4.10, 4.11, 4.12, 5.1, 5.2, 5.3, 5.4, 5.5_
  - [ ] 10.3 Vista de donaciones (`src/js/vistas/donaciones.js`)
    - Formulario de alta y edición, selector de donante con filtro, tabla con editar, borrar y emitir o ver certificado, contador anunciado en `aria-live`, mensaje sin donantes y mensajes de bloqueo para donaciones certificadas.
    - _Requirements: 6.1, 6.2, 6.3, 6.8, 7.1, 7.2, 7.3, 7.4, 7.5, 7.6, 22.1, 22.2, 22.3, 22.4, 22.5, 22.6, 22.7, 22.8_
  - [ ] 10.4 Vista del certificado (`src/js/vistas/certificado.js`)
    - Opción "Incluir el proyecto en el certificado", botón "Imprimir", documento con logotipo, un único `<h1>` y Marca de demostración, o lista de faltas con enlaces a la Vista que las completa.
    - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5, 8.6, 8.7, 8.8, 8.9, 8.10, 8.11, 9.3, 9.7, 11.1, 11.2, 11.3, 12.1, 12.2_
  - [ ] 10.5 Vista de datos de demo (`src/js/vistas/demo.js`)
    - Botones "Restablecer datos de demo" y "Empezar con datos reales", cada uno con diálogo de confirmación accesible y mensaje de resultado en `aria-live`.
    - _Requirements: 16.1, 16.2, 16.3, 16.5, 16.6, 16.7, 21.1, 21.2, 21.3, 21.4, 21.5, 21.6, 21.8_
  - [ ] 10.6 Vistas legales y textos (`src/js/vistas/legal.js`, `docs/aviso-legal.md`, `docs/politica-privacidad.md`)
    - Redactar el aviso legal y la política de privacidad como borrador orientativo con la frase "Texto orientativo, revisar con asesoría jurídica" al principio, con los contenidos exigidos.
    - _Requirements: 14.2, 14.3, 14.4, 14.5, 14.6, 14.7_

- [ ] 11. Crear la hoja de estilos de impresión
  - Crear `src/css/impresion.css` con `@media print` en A4, texto negro sobre blanco, sin navegación, pie ni botones, y con logotipo, contenido completo y Marca de demostración visibles.
  - _Requirements: 11.2, 12.3, 12.4, 12.5_

- [ ] 12. Integrar la aplicación
  - [ ] 12.1 Crear `src/js/app.js`
    - Implementar el router por hash, `document.title` por Vista, foco al `<h1>`, `aria-current="page"` en la navegación, arranque con `arrancar`, aviso de ruta desconocida y mensaje de error con opción de restablecer cuando el almacén falle.
    - _Requirements: 13.2, 13.3, 13.4, 15.2, 20.2, 20.6_
  - [ ] 12.2 Crear `src/index.html`
    - Incluir `<html lang="es">`, enlace "Saltar al contenido", `header` con logotipo (`alt="Logotipo de la Fundación Lince del Somontano"`), `nav` con Entidad, Donantes, Donaciones y Datos de demo, `main`, región `aria-live` y `footer` con "Aviso legal" y "Política de privacidad" en todas las Vistas.
    - _Requirements: 13.1, 13.5, 13.6, 13.7, 14.1, 15.10, 17.1, 17.6, 18.7, 18.8, 20.8_

- [ ] 13. Verificación y documentación
  - [ ]* 13.1 Escribir un test de DOM con `jsdom` del escapado de texto
    - Comprobar que un nombre con HTML (`<img src=x onerror=alert(1)>`) se pinta como texto en las tablas y el certificado.
    - _Requirements: 20.5_
  - [ ] 13.2 Crear `docs/checklist-accesibilidad.md`
    - Listar cada criterio de accesibilidad y responsive, cómo se cumple y cómo se comprueba (teclado, axe o Lighthouse, 320 px, impresión A4).
    - _Requirements: 17.1, 17.3, 18.1, 18.5, 19.1, 19.2_
  - [ ] 13.3 Crear `README.md` ampliado
    - Documentar el arranque desde la raíz del repositorio (`npx serve .` o `python -m http.server 8080`) y la URL `/src/`, los tests, el aviso de datos ficticios y la lista de comprobación.
    - _Requirements: 15.9, 20.7_

- [ ] 14. Checkpoint final
  - Ejecutar `npm test`, abrir la aplicación sin errores en consola y recorrer con teclado el flujo completo: entidad, donante, donación, certificado e imprimir. Consultar al usuario si surge alguna duda.

## Notes

- Son obligatorios los tests de propiedades del validador de NIF (2.3, 2.4, 2.5), del contenido obligatorio del certificado del artículo 24 (6.3) y de la numeración correlativa (6.6). El resto de tests, marcados con `*`, son opcionales.
- No se implementan mejoras ni desafío (certificado anual, PDF, periódicas, simulador IRPF, modelo 182).
- Los datos de demo deben generarse con NIF ficticios cuya validez se compruebe con `esNifValido`.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1"] },
    { "id": 1, "tasks": ["2.1", "2.2", "3.1"] },
    { "id": 2, "tasks": ["2.3", "2.4", "2.5", "2.6", "2.7", "3.2", "4.1", "4.2", "5.1"] },
    { "id": 3, "tasks": ["4.3", "4.4", "4.5", "4.6", "4.7", "5.2", "5.3", "5.4", "6.1", "7.1"] },
    { "id": 4, "tasks": ["6.2", "6.5", "6.6", "6.7", "6.9", "7.2"] },
    { "id": 5, "tasks": ["6.3", "6.4", "6.8", "7.3", "7.4", "7.5"] },
    { "id": 6, "tasks": ["8"] },
    { "id": 7, "tasks": ["9.1", "9.2", "11"] },
    { "id": 8, "tasks": ["10.1", "10.2", "10.3", "10.4", "10.5", "10.6", "12.2"] },
    { "id": 9, "tasks": ["12.1"] },
    { "id": 10, "tasks": ["13.1", "13.2", "13.3"] },
    { "id": 11, "tasks": ["14"] }
  ]
}
```
