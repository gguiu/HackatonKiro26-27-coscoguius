# Requirements Document

## Introduction

Este documento define el núcleo obligatorio del gestor de donaciones con certificado fiscal. Una ONG pequeña registra los datos de su entidad, da de alta a sus donantes, registra donaciones en dinero y emite el certificado individual de cada donación con el contenido del artículo 24 de la Ley 49/2002, en versión imprimible.

La aplicación es web estática (HTML, CSS y JavaScript con módulos ES, sin servidor) y guarda los datos en el navegador. Toda la interfaz está en español de España. La demo se ambienta en la Fundación Lince del Somontano, una entidad ficticia, con datos sintéticos.

Quedan fuera de este documento: certificado anual, exportación a PDF, donaciones periódicas, histórico por donante, simulador de deducción IRPF y modelo 182. Los requisitos transversales de accesibilidad (WCAG 2.1 AA), diseño responsive y protección de datos (RGPD, LOPDGDD y LSSI) sí forman parte del núcleo.

Decisiones acordadas con el usuario:

- La ficha de la entidad incluye domicilio fiscal y municipio; el municipio es el lugar de emisión del certificado.
- La numeración del certificado es `AAAA-NNNN`, con contador independiente por año de emisión, asignada al emitir y estable al reimprimir.
- No se puede borrar un donante con donaciones. El mensaje explica la obligación legal de conservación y ofrece exportar o anonimizar sus datos.
- La casilla de consentimiento del donante es obligatoria para guardar un donante nuevo y empieza sin marcar.
- El proyecto de la donación solo aparece en el certificado si quien emite lo pide.
- La Marca de demostración no desaparece al editar la Ficha de la entidad. Solo se desactiva con el botón "Empezar con datos reales", tras confirmación, y "Restablecer datos de demo" la vuelve a activar.
- Las donaciones se pueden editar y borrar, con confirmación, solo mientras no tengan Certificado emitido.

## Glossary

- **Aplicación**: el gestor web de donaciones con certificado fiscal descrito en este documento.
- **Entidad**: la organización donataria, única en la Aplicación, cuyos datos recoge la Ficha de la entidad.
- **Ficha de la entidad**: formulario y vista con los datos de la Entidad.
- **Régimen fiscal de la Ley 49/2002**: acogida de la Entidad al Título II de la Ley 49/2002, que la incluye entre las entidades beneficiarias del mecenazgo (artículo 16).
- **Donante**: persona física o jurídica que realiza donaciones a la Entidad.
- **Donación**: aportación en dinero de un Donante a la Entidad.
- **Importe**: cantidad de una Donación, guardada como céntimos enteros.
- **Forma de pago**: una de transferencia, domiciliación bancaria, tarjeta, Bizum o efectivo.
- **Proyecto**: destino opcional de una Donación: Lince ibérico, Quebrantahuesos, Recuperación de riberas del Vero, Educación ambiental o Fondo general.
- **Certificado**: documento imprimible que acredita una Donación con el contenido del artículo 24 de la Ley 49/2002.
- **Número de certificado**: identificador correlativo con formato `AAAA-NNNN`, donde AAAA es el año de emisión y NNNN un contador de cuatro dígitos propio de ese año.
- **Datos obligatorios del certificado**: denominación y NIF de la Entidad, marca de Régimen fiscal de la Ley 49/2002, municipio de la Entidad, nombre y apellidos o razón social, NIF y domicilio fiscal del Donante, y fecha e Importe de la Donación.
- **NIF**: identificador fiscal (DNI, NIE o CIF) normalizado a mayúsculas y sin espacios ni guiones.
- **NIF válido**: NIF cuyo formato y dígito o letra de control cumplen el algoritmo oficial de DNI, NIE o CIF.
- **Datos de demo**: conjunto de datos sintéticos y ficticios de la Fundación Lince del Somontano, almacenados en la carpeta `data/`.
- **Indicador de demo**: marca interna que se activa al cargar o restablecer los Datos de demo y solo se desactiva al confirmar "Empezar con datos reales". Editar la Ficha de la entidad no la desactiva.
- **Certificado emitido**: Certificado al que ya se ha asignado un Número de certificado.
- **Marca de demostración**: texto "DOCUMENTO DE DEMOSTRACIÓN — DATOS FICTICIOS — SIN VALIDEZ FISCAL".
- **Información básica de protección de datos**: primera capa informativa con responsable, finalidad, legitimación, destinatarios, derechos y enlace a la política de privacidad.
- **Aviso legal**: texto legal orientativo de la Aplicación.
- **Política de privacidad**: texto legal orientativo sobre el tratamiento de datos personales.
- **Pie**: elemento `footer` presente en todas las vistas.
- **Vista**: cada pantalla de la Aplicación (Ficha de la entidad, donantes, donaciones, Certificado, Aviso legal y Política de privacidad).
- **Navegación principal**: elemento `nav` con enlaces a las secciones de la Aplicación.
- **Almacén local**: `localStorage` del navegador, donde la Aplicación guarda los datos.
- **WCAG 2.1 AA**: nivel AA de las Pautas de Accesibilidad para el Contenido Web 2.1.

## Requirements

### Requirement 1: Ficha de la entidad

**User Story:** Como voluntaria de una ONG, quiero registrar y editar los datos de mi entidad, para que aparezcan correctamente en los certificados.

#### Acceptance Criteria

1. THE Aplicación SHALL mantener una única Entidad con denominación, NIF, domicilio fiscal, municipio y casilla de Régimen fiscal de la Ley 49/2002.
2. WHEN la persona usuaria guarda la Ficha de la entidad con datos válidos, THE Aplicación SHALL almacenar los datos en el Almacén local y confirmar el guardado con un mensaje de texto.
3. WHEN la persona usuaria abre la Ficha de la entidad, THE Aplicación SHALL mostrar los datos guardados y permitir editarlos.
4. IF la denominación, el NIF, el domicilio fiscal o el municipio están vacíos al guardar, THEN THE Aplicación SHALL rechazar el guardado y mostrar un mensaje de error junto a cada campo afectado.
5. IF el NIF de la Entidad no es un NIF válido al guardar, THEN THE Aplicación SHALL rechazar el guardado y mostrar un mensaje que indique que el NIF no es válido.
6. THE Aplicación SHALL mostrar la casilla de Régimen fiscal de la Ley 49/2002 sin marcar cuando no exista una Entidad guardada.

### Requirement 2: Validación de NIF

**User Story:** Como voluntaria, quiero que la aplicación valide los NIF, para evitar certificados con identificadores erróneos.

#### Acceptance Criteria

1. WHEN la persona usuaria introduce un NIF, THE Aplicación SHALL normalizarlo a mayúsculas y sin espacios ni guiones antes de validarlo.
2. WHEN un NIF tiene 8 dígitos y una letra, THE Aplicación SHALL considerarlo NIF válido solo si la letra coincide con "TRWAGMYFPDXBNJZSQVHLCKE"[número módulo 23].
3. WHEN un NIF empieza por X, Y o Z seguido de 7 dígitos y una letra, THE Aplicación SHALL sustituir X por 0, Y por 1 y Z por 2, y considerarlo NIF válido solo si la letra cumple la regla del DNI.
4. WHEN un NIF empieza por una letra de tipo de entidad seguida de 7 dígitos y un carácter de control, THE Aplicación SHALL considerarlo NIF válido solo si el carácter de control cumple el algoritmo oficial del CIF.
5. IF un NIF no cumple ninguno de los formatos de DNI, NIE o CIF, THEN THE Aplicación SHALL considerarlo no válido.

### Requirement 3: Alta y edición de donantes

**User Story:** Como voluntaria, quiero dar de alta y editar donantes con sus datos fiscales, para poder emitir certificados válidos.

#### Acceptance Criteria

1. THE Aplicación SHALL solicitar para cada Donante: tipo (persona física o persona jurídica), nombre y apellidos o razón social, NIF, dirección, código postal, municipio y provincia.
2. WHILE el tipo seleccionado es persona física, THE Aplicación SHALL solicitar nombre y apellidos como campos del nombre del Donante.
3. WHILE el tipo seleccionado es persona jurídica, THE Aplicación SHALL solicitar la razón social como campo del nombre del Donante.
4. WHEN la persona usuaria guarda un Donante con datos válidos, THE Aplicación SHALL almacenarlo en el Almacén local y confirmar el guardado con un mensaje de texto.
5. WHEN la persona usuaria elige editar un Donante, THE Aplicación SHALL mostrar el formulario con los datos guardados y conservar los cambios al guardar.
6. IF algún campo obligatorio del Donante está vacío al guardar, THEN THE Aplicación SHALL rechazar el guardado y mostrar un mensaje de error junto a cada campo afectado.
7. IF el NIF del Donante no es un NIF válido al guardar, THEN THE Aplicación SHALL rechazar el guardado y mostrar un mensaje que indique que el NIF no es válido.
8. IF el tipo es persona física y el NIF es un CIF, o el tipo es persona jurídica y el NIF es un DNI o NIE, THEN THE Aplicación SHALL rechazar el guardado y mostrar un mensaje que indique la incoherencia entre tipo y NIF.
9. IF el código postal no tiene exactamente 5 dígitos, THEN THE Aplicación SHALL rechazar el guardado y mostrar un mensaje de error junto al campo.
10. IF el NIF introducido ya pertenece a otro Donante, THEN THE Aplicación SHALL rechazar el guardado y mostrar un mensaje que indique que el NIF ya existe.
11. THE Aplicación SHALL solicitar únicamente los campos indicados en el criterio 3.1 para el Donante.

### Requirement 4: Listado y borrado de donantes

**User Story:** Como voluntaria, quiero ver el listado de donantes y borrar los que no tienen donaciones, para mantener ordenados mis registros sin perder datos que la ley obliga a conservar.

#### Acceptance Criteria

1. THE Aplicación SHALL mostrar el listado de Donantes en una tabla con `<caption>`, nombre o razón social, NIF y municipio, y con acciones de editar y borrar para cada Donante.
2. WHEN no existe ningún Donante, THE Aplicación SHALL mostrar un mensaje de texto que indique que no hay donantes y un enlace o botón para dar de alta el primero.
3. WHEN la persona usuaria elige borrar un Donante sin Donaciones, THE Aplicación SHALL pedir confirmación antes de borrarlo.
4. WHEN la persona usuaria confirma el borrado de un Donante sin Donaciones, THE Aplicación SHALL eliminarlo del Almacén local y confirmarlo con un mensaje de texto.
5. WHEN la persona usuaria cancela la confirmación de borrado, THE Aplicación SHALL conservar el Donante sin cambios.
6. IF la persona usuaria elige borrar un Donante con una o más Donaciones, THEN THE Aplicación SHALL bloquear el borrado y conservar el Donante y sus Donaciones.
7. IF el borrado de un Donante se bloquea, THEN THE Aplicación SHALL mostrar un mensaje que explique que las donaciones se conservan por obligación legal fiscal (Certificados y modelo 182).
8. IF el borrado de un Donante se bloquea, THEN THE Aplicación SHALL ofrecer como alternativas exportar los datos del Donante y anonimizarlos.
9. WHEN la persona usuaria elige exportar los datos de un Donante, THE Aplicación SHALL descargar un archivo JSON con los datos del Donante y sus Donaciones.
10. WHEN la persona usuaria elige anonimizar un Donante, THE Aplicación SHALL advertir de que la acción es irreversible y de que no se podrán emitir nuevos Certificados para ese Donante, y pedir confirmación.
11. WHEN la persona usuaria confirma la anonimización de un Donante, THE Aplicación SHALL sustituir su nombre o razón social, NIF y domicilio fiscal por un valor genérico y conservar sus Donaciones.
12. THE Aplicación SHALL mostrar el mensaje de bloqueo y las alternativas en un elemento con `role="alert"` o región `aria-live`.

### Requirement 5: Protección de datos en el formulario de donante

**User Story:** Como donante, quiero conocer cómo se tratan mis datos y dar mi consentimiento, para que el tratamiento sea conforme al RGPD.

#### Acceptance Criteria

1. THE Aplicación SHALL mostrar la Información básica de protección de datos junto al formulario de alta de Donante.
2. THE Aplicación SHALL incluir en la Información básica de protección de datos el responsable, la finalidad, la legitimación, los destinatarios, los derechos y un enlace a la Política de privacidad.
3. THE Aplicación SHALL mostrar una casilla de consentimiento con su `<label>` visible, sin marcar por defecto, en el formulario de alta de Donante.
4. IF la casilla de consentimiento no está marcada al guardar un Donante nuevo, THEN THE Aplicación SHALL rechazar el guardado y mostrar un mensaje de error junto a la casilla.
5. WHEN la persona usuaria edita un Donante existente cuyo consentimiento consta como dado, THE Aplicación SHALL mostrar la casilla marcada.

### Requirement 6: Registro de donaciones

**User Story:** Como voluntaria, quiero registrar las donaciones en dinero que recibe la entidad, para poder certificarlas después.

#### Acceptance Criteria

1. THE Aplicación SHALL solicitar para cada Donación: Donante, fecha, Importe, Forma de pago y Proyecto opcional.
2. THE Aplicación SHALL ofrecer como Forma de pago únicamente transferencia, domiciliación bancaria, tarjeta, Bizum y efectivo.
3. THE Aplicación SHALL ofrecer como Proyecto las opciones Lince ibérico, Quebrantahuesos, Recuperación de riberas del Vero, Educación ambiental, Fondo general y la opción de no indicar ninguno.
4. WHEN la persona usuaria guarda una Donación con datos válidos, THE Aplicación SHALL almacenar el Importe como céntimos enteros y confirmar el guardado con un mensaje de texto.
5. IF el Importe es menor o igual que cero, no es un número o tiene más de dos decimales, THEN THE Aplicación SHALL rechazar el guardado y mostrar un mensaje de error junto al campo.
6. IF el Donante, la fecha o la Forma de pago están vacíos al guardar, THEN THE Aplicación SHALL rechazar el guardado y mostrar un mensaje de error junto a cada campo afectado.
7. IF la fecha es posterior a la fecha actual, THEN THE Aplicación SHALL rechazar el guardado y mostrar un mensaje de error junto al campo.
8. WHEN no existe ningún Donante, THE Aplicación SHALL mostrar un mensaje de texto que indique que hay que dar de alta un Donante antes de registrar una Donación.
9. THE Aplicación SHALL solicitar para la Donación únicamente los campos indicados en el criterio 6.1 y no solicitar números de cuenta ni de tarjeta.

### Requirement 7: Listado de donaciones filtrable por donante

**User Story:** Como voluntaria, quiero ver las donaciones y filtrarlas por donante, para localizar rápidamente las de una persona.

#### Acceptance Criteria

1. THE Aplicación SHALL mostrar el listado de Donaciones en una tabla con `<caption>`, fecha en formato dd/mm/aaaa, Donante, Importe en formato es-ES, Forma de pago, Proyecto y acciones para editar, borrar y emitir o ver el Certificado.
2. THE Aplicación SHALL ofrecer un selector de Donante con su `<label>` visible para filtrar el listado.
3. WHEN la persona usuaria selecciona un Donante en el filtro, THE Aplicación SHALL mostrar solo las Donaciones de ese Donante.
4. WHEN la persona usuaria selecciona la opción de todos los Donantes, THE Aplicación SHALL mostrar todas las Donaciones.
5. WHEN el filtro no devuelve ninguna Donación, THE Aplicación SHALL mostrar un mensaje de texto que lo indique.
6. WHEN cambia el resultado del filtro, THE Aplicación SHALL anunciar el número de Donaciones mostradas en una región `aria-live`.
7. THE Aplicación SHALL ordenar el listado de Donaciones por fecha descendente.

### Requirement 8: Contenido del certificado

**User Story:** Como donante, quiero un certificado con todo el contenido que exige la ley, para poder deducir mi donación en el IRPF.

#### Acceptance Criteria

1. WHEN la persona usuaria emite el Certificado de una Donación, THE Aplicación SHALL mostrar el nombre y apellidos o razón social, el NIF y el domicilio fiscal del Donante.
2. WHEN la persona usuaria emite el Certificado, THE Aplicación SHALL mostrar la denominación y el NIF de la Entidad.
3. WHEN la persona usuaria emite el Certificado, THE Aplicación SHALL mostrar una mención expresa de que la Entidad está incluida entre las entidades beneficiarias del mecenazgo reguladas en el artículo 16 de la Ley 49/2002 y acogida al régimen fiscal del Título II.
4. WHEN la persona usuaria emite el Certificado, THE Aplicación SHALL mostrar la fecha de la Donación en formato dd/mm/aaaa y el Importe en formato es-ES.
5. WHEN la persona usuaria emite el Certificado, THE Aplicación SHALL mostrar una mención expresa de que la donación tiene carácter irrevocable.
6. WHEN la persona usuaria emite el Certificado, THE Aplicación SHALL mostrar el Número de certificado, el lugar y la fecha de emisión y un espacio para la firma y el sello de la Entidad.
7. WHEN la persona usuaria emite el Certificado, THE Aplicación SHALL mostrar una referencia al artículo 24 de la Ley 49/2002 como base del documento.
8. WHERE la persona usuaria marca la opción "Incluir el proyecto en el certificado" al emitir, THE Aplicación SHALL mostrar el Proyecto de la Donación en el Certificado.
9. WHILE la opción "Incluir el proyecto en el certificado" no está marcada, THE Aplicación SHALL omitir el Proyecto en el Certificado.
10. THE Aplicación SHALL mostrar el Certificado con un único `<h1>` y encabezados jerárquicos sin saltos.
11. WHEN la persona usuaria emite el Certificado, THE Aplicación SHALL mostrar en su cabecera el logotipo de `src/assets/logo-fundacion.png` con el texto alternativo "Logotipo de la Fundación Lince del Somontano", tanto en pantalla como en la impresión.

### Requirement 9: Condiciones de emisión del certificado

**User Story:** Como voluntaria, quiero saber qué falta cuando no se puede emitir un certificado, para completarlo y evitar certificados inválidos.

#### Acceptance Criteria

1. IF la Entidad no tiene marcada la casilla de Régimen fiscal de la Ley 49/2002, THEN THE Aplicación SHALL no emitir el Certificado e indicar que la Entidad debe estar acogida a la Ley 49/2002.
2. IF falta alguno de los Datos obligatorios del certificado, THEN THE Aplicación SHALL no emitir el Certificado.
3. IF la Aplicación no emite un Certificado, THEN THE Aplicación SHALL mostrar una lista en texto con cada dato que falta y la Vista donde se puede completar.
4. IF la Aplicación no emite un Certificado, THEN THE Aplicación SHALL no consumir ningún Número de certificado.
5. IF el NIF de la Entidad o del Donante no es un NIF válido, THEN THE Aplicación SHALL no emitir el Certificado e indicar qué NIF no es válido.
6. IF el Donante ha sido anonimizado, THEN THE Aplicación SHALL no emitir un Certificado nuevo e indicar que los datos del Donante fueron anonimizados.
7. THE Aplicación SHALL mostrar el motivo de la no emisión en un elemento con `role="alert"` o región `aria-live`.

### Requirement 10: Numeración correlativa del certificado

**User Story:** Como entidad, quiero certificados numerados de forma correlativa, para poder justificar su emisión.

#### Acceptance Criteria

1. WHEN la Aplicación emite por primera vez el Certificado de una Donación, THE Aplicación SHALL asignarle el siguiente Número de certificado libre del año de emisión.
2. THE Aplicación SHALL mantener un contador independiente de Números de certificado por cada año de emisión, con el primer número `AAAA-0001`.
3. WHEN la persona usuaria vuelve a abrir o reimprime el Certificado de una Donación ya certificada, THE Aplicación SHALL mostrar el mismo Número de certificado y la misma fecha de emisión que la primera vez.
4. THE Aplicación SHALL asignar como máximo un Número de certificado a cada Donación.
5. THE Aplicación SHALL no repetir ningún Número de certificado ni dejar huecos entre los números emitidos de un año.
6. THE Aplicación SHALL guardar el Número de certificado y la fecha de emisión en el Almacén local en el momento de la primera emisión.

### Requirement 11: Marca de demostración

**User Story:** Como organizadora del hackathon, quiero que los certificados de la demo indiquen que no tienen validez, para evitar que se confundan con documentos reales.

#### Acceptance Criteria

1. WHILE el Indicador de demo está activo, THE Aplicación SHALL mostrar la Marca de demostración de forma visible en el Certificado en pantalla.
2. WHILE el Indicador de demo está activo, THE Aplicación SHALL incluir la Marca de demostración en el Certificado impreso.
3. WHILE el Indicador de demo está activo, THE Aplicación SHALL exponer la Marca de demostración como texto accesible para tecnologías de apoyo y no solo como imagen.
4. WHEN la persona usuaria guarda cambios en la Ficha de la entidad, THE Aplicación SHALL mantener el Indicador de demo sin cambios.
5. WHILE el Indicador de demo está inactivo, THE Aplicación SHALL omitir la Marca de demostración en el Certificado.
6. WHEN se cargan o restablecen los Datos de demo, THE Aplicación SHALL activar el Indicador de demo.
7. WHEN la persona usuaria confirma "Empezar con datos reales", THE Aplicación SHALL desactivar el Indicador de demo.

### Requirement 12: Versión imprimible y botón Imprimir

**User Story:** Como voluntaria, quiero imprimir el certificado en una hoja limpia, para entregarlo firmado al donante.

#### Acceptance Criteria

1. THE Aplicación SHALL mostrar un botón "Imprimir" (elemento `<button>`) en la Vista del Certificado.
2. WHEN la persona usuaria activa el botón "Imprimir", THE Aplicación SHALL abrir el diálogo de impresión del navegador.
3. WHEN se imprime el Certificado, THE Aplicación SHALL aplicar una hoja de estilos `@media print` en tamaño A4, con texto negro sobre fondo blanco.
4. WHEN se imprime el Certificado, THE Aplicación SHALL ocultar la Navegación principal, el Pie y los botones.
5. WHEN se imprime el Certificado, THE Aplicación SHALL mantener visibles todo el contenido del Certificado, el logotipo y, si procede, la Marca de demostración.

### Requirement 13: Navegación accesible

**User Story:** Como persona usuaria con teclado o lector de pantalla, quiero navegar entre las secciones con claridad, para usar la aplicación sin ayuda.

#### Acceptance Criteria

1. THE Aplicación SHALL mostrar en todas las Vistas una Navegación principal con enlaces a Entidad, Donantes, Donaciones y Datos de demo.
2. THE Aplicación SHALL marcar el enlace de la sección actual con `aria-current="page"` y con una señal visual que no dependa solo del color.
3. WHEN la persona usuaria cambia de Vista, THE Aplicación SHALL actualizar el título de la página con un texto descriptivo de esa Vista.
4. WHEN la persona usuaria cambia de Vista, THE Aplicación SHALL mover el foco al encabezado `<h1>` de la nueva Vista.
5. THE Aplicación SHALL ofrecer como primer elemento enfocable de cada Vista un enlace "Saltar al contenido" que lleve al elemento `main`.
6. THE Aplicación SHALL estructurar cada Vista con los landmarks `header`, `nav`, `main` y `footer`.
7. THE Aplicación SHALL mostrar un único `<h1>` por Vista, con jerarquía de encabezados h2 y h3 sin saltos.

### Requirement 14: Aviso legal y política de privacidad

**User Story:** Como persona usuaria y como donante, quiero acceder en cualquier momento a los textos legales, para conocer mis derechos.

#### Acceptance Criteria

1. THE Aplicación SHALL mostrar en el Pie de todas las Vistas un enlace "Aviso legal" y un enlace "Política de privacidad".
2. WHEN la persona usuaria activa el enlace "Aviso legal", THE Aplicación SHALL mostrar la Vista del Aviso legal.
3. WHEN la persona usuaria activa el enlace "Política de privacidad", THE Aplicación SHALL mostrar la Vista de la Política de privacidad.
4. THE Aplicación SHALL mostrar al principio del Aviso legal y de la Política de privacidad el texto "Texto orientativo, revisar con asesoría jurídica".
5. THE Aplicación SHALL incluir en la Política de privacidad el responsable del tratamiento, la finalidad, la legitimación, los destinatarios, el plazo de conservación, los derechos de las personas interesadas y el modo de ejercerlos.
6. THE Aplicación SHALL incluir en el Aviso legal la identificación de la Entidad titular, el objeto de la Aplicación y la condición de prototipo con datos ficticios.
7. THE Aplicación SHALL mostrar el Aviso legal y la Política de privacidad con la misma Navegación principal y el mismo Pie que el resto de las Vistas.

### Requirement 15: Datos sintéticos de demo

**User Story:** Como organizadora del hackathon, quiero datos de demo realistas y ficticios, para mostrar la aplicación sin usar datos personales reales.

#### Acceptance Criteria

1. THE Aplicación SHALL incluir en la carpeta `data/` los Datos de demo en formato JSON.
2. WHEN la Aplicación se abre por primera vez y el Almacén local está vacío, THE Aplicación SHALL cargar los Datos de demo y activar el Indicador de demo.
3. THE Aplicación SHALL incluir en los Datos de demo la Entidad "Fundación Lince del Somontano" con NIF válido de fundación (letra G), domicilio fiscal ficticio en Barbastro (Huesca), código postal 22300 y Régimen fiscal de la Ley 49/2002 marcado.
4. THE Aplicación SHALL incluir en los Datos de demo entre 8 y 10 Donantes con nombres inventados, domicilios inventados y NIF válidos ficticios, con mayoría de domicilios en Aragón, al menos una persona jurídica de tipo empresa y al menos una de tipo asociación.
5. THE Aplicación SHALL incluir en los Datos de demo Donaciones con Importes entre 10 € y 1.500 € en los años 2024, 2025 y 2026.
6. THE Aplicación SHALL incluir en los Datos de demo al menos dos Donantes que donan en los tres años con importes iguales o crecientes.
7. THE Aplicación SHALL incluir en los Datos de demo al menos dos Donantes con una Donación mensual.
8. THE Aplicación SHALL registrar en los Datos de demo como dado el consentimiento de cada Donante.
9. THE Aplicación SHALL usar en los Datos de demo únicamente datos ficticios y ningún NIF o dato personal real.
10. THE Aplicación SHALL mostrar en la cabecera de todas las Vistas el logotipo de la Fundación Lince del Somontano, servido desde `src/assets/logo-fundacion.png`, con el texto alternativo "Logotipo de la Fundación Lince del Somontano".

### Requirement 16: Restablecer datos de demo

**User Story:** Como organizadora del hackathon, quiero restablecer los datos de demo, para repetir la demostración desde un estado conocido.

#### Acceptance Criteria

1. THE Aplicación SHALL mostrar un botón "Restablecer datos de demo" (elemento `<button>`) accesible desde la Navegación principal.
2. WHEN la persona usuaria activa el botón "Restablecer datos de demo", THE Aplicación SHALL pedir confirmación indicando que se perderán los datos actuales.
3. WHEN la persona usuaria confirma el restablecimiento, THE Aplicación SHALL sustituir todos los datos del Almacén local por los Datos de demo.
4. WHEN la persona usuaria confirma el restablecimiento, THE Aplicación SHALL reiniciar los contadores de Números de certificado y eliminar los Certificados emitidos anteriormente.
5. WHEN se completa el restablecimiento, THE Aplicación SHALL mostrar un mensaje de texto de confirmación en una región `aria-live`.
6. WHEN la persona usuaria cancela la confirmación, THE Aplicación SHALL conservar todos los datos sin cambios.
7. IF la carga de los Datos de demo falla, THEN THE Aplicación SHALL conservar los datos actuales y mostrar un mensaje de error que explique el fallo.

### Requirement 17: Accesibilidad de teclado y foco (WCAG 2.1 AA)

**User Story:** Como persona que usa solo el teclado, quiero poder hacerlo todo sin ratón, para usar la aplicación con autonomía.

#### Acceptance Criteria

1. THE Aplicación SHALL permitir alcanzar todos los elementos interactivos con la tecla Tab en un orden lógico y activarlos con Enter o Espacio.
2. THE Aplicación SHALL no crear trampas de foco en ninguna Vista ni diálogo de confirmación.
3. THE Aplicación SHALL mostrar el foco con un contorno de al menos 3 px y un contraste mínimo de 3:1 frente al fondo en todos los elementos interactivos.
4. WHEN se abre un diálogo de confirmación, THE Aplicación SHALL mover el foco al diálogo y devolverlo al elemento que lo abrió al cerrarlo.
5. WHEN la persona usuaria pulsa Escape con un diálogo de confirmación abierto, THE Aplicación SHALL cerrarlo sin ejecutar la acción.
6. THE Aplicación SHALL usar elementos `<button>` para las acciones y elementos `<a>` para la navegación, sin `div` clicables.

### Requirement 18: Accesibilidad de formularios, contraste y contenido (WCAG 2.1 AA)

**User Story:** Como persona con baja visión o con lector de pantalla, quiero formularios y textos comprensibles, para completar las tareas sin errores.

#### Acceptance Criteria

1. THE Aplicación SHALL asociar cada campo de formulario con un `<label for>` visible.
2. THE Aplicación SHALL marcar los campos obligatorios con texto visible y no solo con color.
3. IF un campo del formulario no supera la validación, THEN THE Aplicación SHALL mostrar un mensaje de error en texto asociado al campo mediante `aria-describedby` y anunciado con `role="alert"` o región `aria-live`.
4. WHEN falla la validación de un formulario, THE Aplicación SHALL mover el foco al primer campo con error.
5. THE Aplicación SHALL usar un contraste mínimo de 4,5:1 en el texto normal y de 3:1 en el texto grande y en los bordes de los controles.
6. THE Aplicación SHALL no transmitir ninguna información solo con el color.
7. THE Aplicación SHALL incluir texto alternativo en todas las imágenes, con `alt=""` en las decorativas.
8. THE Aplicación SHALL declarar `<html lang="es">` en todas las Vistas.
9. THE Aplicación SHALL usar `<caption>` y `<th scope>` en todas las tablas.
10. THE Aplicación SHALL usar una tipografía base de al menos 16 px con unidades relativas (rem).

### Requirement 19: Diseño responsive desde 320 px

**User Story:** Como voluntaria que usa el móvil, quiero que la aplicación se vea y funcione bien en pantallas pequeñas, para gestionar donaciones desde cualquier dispositivo.

#### Acceptance Criteria

1. THE Aplicación SHALL mostrar todas las Vistas sin desplazamiento horizontal de la página con un ancho de ventana desde 320 px hasta escritorio.
2. THE Aplicación SHALL dar a los botones, enlaces y campos de formulario un tamaño táctil de al menos 44×44 px.
3. WHILE el ancho de ventana es inferior a 640 px, THE Aplicación SHALL mostrar las tablas como tarjetas apiladas con cada celda acompañada de su etiqueta, o dentro de un contenedor con desplazamiento propio.
4. THE Aplicación SHALL aplicar un diseño mobile first con una única columna en 320 px.
5. WHILE el ancho de ventana es inferior a 640 px, THE Aplicación SHALL mostrar la Navegación principal de forma que todos sus enlaces sean alcanzables sin desplazamiento horizontal de la página.
6. THE Aplicación SHALL mostrar el Certificado en pantalla legible desde 320 px sin desplazamiento horizontal de la página.

### Requirement 20: Almacenamiento, formato y seguridad

**User Story:** Como persona usuaria, quiero que mis datos se guarden de forma fiable y segura en el navegador, para no perderlos ni exponerlos.

#### Acceptance Criteria

1. THE Aplicación SHALL guardar la Entidad, los Donantes, las Donaciones, los Certificados emitidos y los contadores en el Almacén local.
2. WHEN la persona usuaria recarga la página, THE Aplicación SHALL mostrar los datos guardados anteriormente.
3. THE Aplicación SHALL guardar los Importes como céntimos enteros y mostrarlos con formato es-ES (por ejemplo, 1.234,56 €).
4. THE Aplicación SHALL mostrar las fechas en formato dd/mm/aaaa.
5. THE Aplicación SHALL escribir en pantalla el texto introducido por la persona usuaria usando `textContent` y no `innerHTML`.
6. IF el Almacén local no está disponible o está corrupto, THEN THE Aplicación SHALL mostrar un mensaje de error en texto que explique el problema y ofrecer restablecer los Datos de demo.
7. THE Aplicación SHALL no incluir contraseñas, secretos ni claves de API en el código ni en los datos.
8. THE Aplicación SHALL estar escrita en español de España en la interfaz, los nombres del código y los comentarios.

### Requirement 21: Empezar con datos reales

**User Story:** Como voluntaria de una ONG real, quiero vaciar los datos de demo y empezar con los míos, para dejar de ver la Marca de demostración en mis certificados.

#### Acceptance Criteria

1. THE Aplicación SHALL mostrar un botón "Empezar con datos reales" (elemento `<button>`) accesible desde la Navegación principal, en la misma sección que "Restablecer datos de demo".
2. WHEN la persona usuaria activa el botón "Empezar con datos reales", THE Aplicación SHALL abrir un diálogo de confirmación accesible que advierta de que se borrarán la Entidad, los Donantes, las Donaciones, los Certificados emitidos y los contadores.
3. WHEN la persona usuaria confirma "Empezar con datos reales", THE Aplicación SHALL eliminar del Almacén local la Entidad, los Donantes, las Donaciones, los Certificados emitidos y los contadores de Números de certificado.
4. WHEN la persona usuaria confirma "Empezar con datos reales", THE Aplicación SHALL desactivar el Indicador de demo y mostrar la Ficha de la entidad vacía.
5. WHEN se completa "Empezar con datos reales", THE Aplicación SHALL mostrar un mensaje de texto de confirmación en una región `aria-live`.
6. WHEN la persona usuaria cancela el diálogo de confirmación, THE Aplicación SHALL conservar todos los datos y el Indicador de demo sin cambios.
7. WHEN la persona usuaria recarga la página tras "Empezar con datos reales", THE Aplicación SHALL conservar el Almacén local vacío y no volver a cargar los Datos de demo.
8. WHEN la persona usuaria confirma "Restablecer datos de demo" tras "Empezar con datos reales", THE Aplicación SHALL cargar los Datos de demo y activar el Indicador de demo.

### Requirement 22: Edición y borrado de donaciones

**User Story:** Como voluntaria, quiero corregir o borrar una donación mal registrada mientras no tenga certificado, para evitar errores sin invalidar certificados ya emitidos.

#### Acceptance Criteria

1. WHEN la persona usuaria elige editar una Donación sin Certificado emitido, THE Aplicación SHALL mostrar el formulario con los datos guardados y conservar los cambios al guardar.
2. WHEN la persona usuaria guarda la edición de una Donación, THE Aplicación SHALL aplicar las mismas validaciones del Requirement 6 y confirmar el guardado con un mensaje de texto.
3. WHEN la persona usuaria elige borrar una Donación sin Certificado emitido, THE Aplicación SHALL pedir confirmación en un diálogo accesible antes de borrarla.
4. WHEN la persona usuaria confirma el borrado de una Donación, THE Aplicación SHALL eliminarla del Almacén local y confirmarlo con un mensaje de texto.
5. WHEN la persona usuaria cancela la confirmación de borrado, THE Aplicación SHALL conservar la Donación sin cambios.
6. IF la persona usuaria elige editar o borrar una Donación con Certificado emitido, THEN THE Aplicación SHALL bloquear la acción y conservar la Donación sin cambios.
7. IF se bloquea la edición o el borrado de una Donación, THEN THE Aplicación SHALL mostrar un mensaje que indique el Número de certificado y explique que las donaciones certificadas se conservan por obligación legal fiscal (Certificados y modelo 182).
8. THE Aplicación SHALL mostrar el mensaje de bloqueo en un elemento con `role="alert"` o región `aria-live`.
