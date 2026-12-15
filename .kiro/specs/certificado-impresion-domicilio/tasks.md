# Implementation Plan: impresión del certificado, domicilios y favicon

## Overview

Las tareas siguen el orden de corrección de fallos: exploración (falla), preservación (pasa), corrección y regresión. Se ejecutan en secuencia.

## Tasks

- [x] 1. Escribir tests de exploración que fallan con el código sin corregir
  - [x] 1.1 Ampliar `tests/certificado-contenido.propiedades.test.js` con la propiedad 1: el domicilio del donante contiene dirección, código postal, municipio y provincia en ese orden
    - Los fixtures generan `codigoPostal` (5 dígitos), `municipio` y `provincia` del donante
    - Debe fallar con el código actual, que solo devuelve la dirección
    - **Property 1: El domicilio del donante contiene los cuatro componentes**
    - **Validates: Requirements 2.4, 3.4**
  - [x] 1.2 Ampliar el mismo archivo con la propiedad 2: `modelo.entidad.domicilio` contiene domicilio, código postal, municipio y provincia en ese orden
    - Los fixtures de entidad generan `codigoPostal` (5 dígitos) y `provincia`
    - Debe fallar con el código actual, que no expone `entidad.domicilio`
    - **Property 2: El domicilio de la entidad figura en el modelo**
    - **Validates: Requirements 2.5**
  - [x] 1.3 Ampliar `tests/emision-faltas.propiedades.test.js` con la propiedad 3: falta de `codigoPostal`, `municipio` o `provincia` del donante (vacío o solo espacios) rechaza la emisión con "Domicilio fiscal del donante" enlazada a `#/donantes`
    - Debe fallar con el código actual, que solo exige `direccion`
    - **Property 3: La emisión exige el domicilio fiscal completo**
    - **Validates: Requirements 2.7, 3.6**
  - [x] 1.4 Crear `tests/impresion-favicon-demo.test.js` con tests de ejemplo y smoke
    - `index.html` declara `rel="icon"` con `assets/logo-fundacion.png`
    - `impresion.css` contiene `@page` con `margin: 15mm`, `font-size: 11pt`, oculta `body > header`, `nav` y `footer`, y no contiene `avoid-page`
    - Todos los donantes de `data/demo.json` tienen `direccion`, `codigoPostal` (5 dígitos), `municipio` y `provincia` no vacíos, y la entidad tiene `domicilio`, `codigoPostal` (5 dígitos), `municipio` y `provincia`
    - Los tests de favicon y CSS deben fallar con el código actual; el de demo debe pasar
    - _Requirements: 2.1, 2.2, 2.6, 2.8_
  - [x] 1.5 Ampliar `tests/emision-faltas.propiedades.test.js` con la propiedad 6: falta de `domicilio`, `codigoPostal` o `provincia` de la entidad rechaza la emisión con "Domicilio fiscal de la entidad" enlazada a `#/entidad`
    - Debe fallar con el código actual, que no comprueba esos campos
    - **Property 6: La emisión exige el domicilio fiscal completo de la entidad**
    - **Validates: Requirements 2.12, 3.6**
  - [x] 1.6 Ampliar `tests/validacion-campos.propiedades.test.js` con la propiedad 5 y crear `tests/entidad-formulario.dom.test.js` con el test de ejemplo de la vista
    - Propiedad 5 para `validarEntidad` y `guardarEntidad`: código postal vacío o distinto de 5 dígitos y provincia vacía se rechazan; datos válidos se guardan recortados
    - Ejemplo jsdom: `#codigoPostal` y `#provincia` existen con `label` asociado, marca de obligatorio y orden Denominación, NIF, Domicilio fiscal, Código postal, Municipio, Provincia, y un error por campo al guardar con datos inválidos
    - Deben fallar con el código actual
    - **Property 5: La ficha de la entidad valida y conserva código postal y provincia**
    - **Validates: Requirements 2.9, 2.10, 2.11, 3.9**

- [x] 2. Escribir tests de preservación que pasan con el código sin corregir
  - [x] 2.1 Ejecutar `npm test` antes de corregir y anotar los tests que pasan (`marca-demo`, `certificado-proyecto`, `reemision`, `escapado.dom`, `numeracion`, `validacion-campos`, `almacenamiento` y `emision-faltas`, salvo las propiedades nuevas). Añadir un test de ejemplo en `tests/escapado.dom.test.js` que compruebe que el logotipo de la fundación y la marca de demo siguen en el DOM del certificado
    - _Requirements: 3.1, 3.2, 3.4, 3.5, 3.6, 3.7, 3.8, 3.9_

- [x] 3. Implementar la corrección
  - [x] 3.1 Añadir `domicilioCompleto` en `src/js/formato.js` y crear `tests/domicilio.propiedades.test.js` con la propiedad 4
    - Formato `Dirección, CP Municipio (Provincia)`, omitiendo partes vacías y sin escribir "undefined" ni "null"
    - **Property 4: El domicilio compuesto no pierde ni inventa texto**
    - **Validates: Requirements 2.4, 2.5**
  - [x] 3.2 Actualizar `src/js/certificados.js`
    - `comprobarEmision` exige `direccion`, `codigoPostal`, `municipio` y `provincia` del donante con una única falta "Domicilio fiscal del donante"
    - `comprobarEmision` exige `domicilio`, `codigoPostal` y `provincia` de la entidad con una única falta "Domicilio fiscal de la entidad" enlazada a `#/entidad`
    - `construirCertificado` usa `domicilioCompleto` para `donante.domicilio` y añade `entidad.domicilio`
    - _Requirements: 2.4, 2.5, 2.7, 2.12, 3.4, 3.6_
  - [x] 3.3 Actualizar `src/js/vistas/certificado.js`
    - Fila "Domicilio fiscal" tras el NIF en Entidad y en Donante
    - Clase `certificado-cabecera` en la cabecera interna
    - _Requirements: 2.3, 2.4, 2.5_
  - [x] 3.4 Reescribir las reglas de `src/css/impresion.css`
    - `@page` con `margin: 15mm`, texto de 11pt, `dl` en dos columnas con "Etiqueta: valor"
    - Ocultar `body > header`, `nav`, `footer`, `#region-aria-live` y `.saltar`; mostrar solo `.certificado-cabecera`
    - Sin saltos de página dentro del certificado y sin `avoid-page`
    - Conservar texto negro, ocultación de botones y diálogos, y borde de la marca de demo
    - _Requirements: 2.1, 2.2, 2.3, 3.1, 3.2, 3.3_
  - [x] 3.5 Añadir `<link rel="icon" type="image/png" href="assets/logo-fundacion.png">` en `src/index.html`
    - _Requirements: 2.6_
  - [x] 3.6 Actualizar `src/js/validaciones.js` y `src/js/entidad.js`
    - `validarEntidad` exige `provincia` y `codigoPostal` de 5 dígitos con un único error por campo, reutilizando `esCodigoPostalValido` y los mensajes del donante
    - `guardarEntidad` guarda `codigoPostal` y `provincia` recortados
    - _Requirements: 2.10, 2.11, 3.9_
  - [x] 3.7 Actualizar `src/js/vistas/entidad.js`
    - Añadir los campos "Código postal" y "Provincia" con `crearCampo` (obligatorios, etiqueta asociada) en el orden Denominación, NIF, Domicilio fiscal, Código postal, Municipio, Provincia, Ley 49/2002
    - Leer ambos valores al enviar y pasarlos a `guardarEntidad`; mostrar errores con `mostrarErrores`
    - _Requirements: 2.9, 2.10, 2.11_
  - [x] 3.8 Actualizar los fixtures de los tests existentes
    - Donante con `codigoPostal`, `municipio` y `provincia`, y entidad con `codigoPostal` y `provincia`, en `numeracion`, `emision-faltas`, `certificado-contenido`, `certificado-proyecto`, `reemision`, `marca-demo` y `escapado.dom`
    - Entidad con los campos nuevos en `validacion-campos` y `almacenamiento`
    - Se hace después de 3.2 y 3.6 para no ocultar los fallos de exploración
    - _Requirements: 2.7, 2.10, 2.12, 3.6, 3.7, 3.9_

- [x] 4. Checkpoint: verificar la corrección y la regresión
  - Ejecutar `npm test` y confirmar que pasan los tests de exploración, de preservación y el resto
  - Abrir la vista previa de impresión en Chrome o Edge con tres certificados (normal, con proyecto, con marca de demo y domicilios largos) y confirmar una sola hoja A4 sin logotipo suelto de la app
  - Recargar la app con la consola abierta y confirmar que no hay 404 de `favicon.ico`
  - En la ficha de la entidad, comprobar con teclado y lector de pantalla que los campos nuevos se anuncian con su etiqueta y sus errores, y que el certificado muestra el domicilio completo de la entidad tras guardar
  - _Requirements: 2.1, 2.2, 2.5, 2.6, 2.9, 3.1, 3.2, 3.3_

## Notes

- Si un test de exploración (1.1 a 1.6) pasa con el código actual, el fallo no se reproduce y hay que revisar el test.
- Una entidad guardada antes de este cambio no tiene código postal ni provincia: el certificado no se emite hasta que el usuario edite la ficha. La demo ya los incluye.
