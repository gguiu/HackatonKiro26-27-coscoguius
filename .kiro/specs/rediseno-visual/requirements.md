# Requirements Document

## Introduction

Rediseño visual de la aplicación de gestión de donaciones de la Fundación Lince del Somontano. El objetivo es una interfaz bonita, cálida y fácil de entender para una voluntaria sin conocimientos técnicos, con estilo "naturaleza del Somontano". Se añade una vista de inicio con resumen del año, accesos directos y créditos, un flujo guiado entre donante, donación y certificado, y un pie común. El rediseño no cambia la lógica de dominio, el almacenamiento ni los tests existentes, y mantiene la accesibilidad (WCAG 2.1 AA, Lighthouse 100) y el certificado imprimible en una hoja A4.

Supuestos: el "año actual" es el año de `ctx.hoyIso()`. "Donantes" del resumen cuenta los donantes distintos con al menos una donación en el año actual. "Certificados emitidos" cuenta los certificados cuyo campo `anio` es el año actual. La barra de progreso de cada proyecto muestra su porcentaje sobre el total recaudado en proyectos en el año actual, porque la entidad no define objetivos económicos.

## Glossary

- **Aplicación**: la web estática de gestión de donaciones servida desde `src/index.html`.
- **Cabecera**: elemento `body > header` con logo, nombre de la fundación y navegación.
- **Navegación**: lista de enlaces `nav` con pestañas a Inicio, Entidad, Donantes, Donaciones y Datos de demo.
- **Vista_Inicio**: nueva vista en la ruta `#/inicio`, página principal de la Aplicación.
- **Tarjeta**: contenedor blanco con esquinas redondeadas de 12 px, sombra suave y relleno interior amplio.
- **Pie**: elemento `body > footer` común a todas las vistas.
- **Certificado**: documento imprimible de la vista `#/certificado/<idDonación>`.
- **Hoja_Impresion**: hoja de estilos `impresion.css`.
- **Voluntaria**: persona usuaria sin conocimientos técnicos.
- **Tarjeta_Creditos**: tarjeta discreta al final de la Vista_Inicio con los créditos del proyecto.
- **Proyecto_Fundacion**: cada valor de `PROYECTOS` (Lince ibérico, Quebrantahuesos, Riberas del Vero, Educación ambiental).
- **Paleta**: fondo crema #FAF8F2, verde bosque #233D26, ocre #B56E22 y terracota #C84B28.
- **Modo_Movimiento_Reducido**: preferencia del sistema `prefers-reduced-motion: reduce`.

## Requirements

### Requirement 1: Identidad visual y tipografía

**User Story:** Como voluntaria, quiero una interfaz cálida y con jerarquía clara, para entender de un vistazo qué es cada cosa.

#### Acceptance Criteria

1. THE Aplicación SHALL usar la Paleta con fondo crema #FAF8F2 y verde bosque #233D26 para texto de títulos, botones principales y enlaces.
2. THE Aplicación SHALL usar el ocre #B56E22 y la terracota #C84B28 solo en elementos decorativos o en texto de 24 px o mayor.
3. THE Aplicación SHALL mantener una relación de contraste mínima de 4,5:1 en todo texto normal y de 3:1 en componentes de interfaz y texto grande.
4. THE Aplicación SHALL mostrar el texto de contenido con un tamaño de entre 16 px y 17 px.
5. THE Aplicación SHALL mostrar los títulos `h1` y `h2` en negrita y con un tamaño mayor que el del texto de contenido.
6. THE Aplicación SHALL separar las secciones consecutivas con un espacio vertical de al menos 2 rem.

### Requirement 2: Cabecera y navegación

**User Story:** Como voluntaria, quiero ver siempre quién soy y dónde estoy, para no perderme entre pantallas.

#### Acceptance Criteria

1. THE Cabecera SHALL mostrar el logo `assets/logo-fundacion.png` con una altura mínima de 64 px y el texto "Fundación Lince del Somontano".
2. THE Navegación SHALL mostrar las pestañas Inicio, Entidad, Donantes, Donaciones y Datos de demo, cada una con un icono SVG inline con `aria-hidden="true"` y texto visible.
3. WHEN una vista está activa, THE Navegación SHALL marcar su pestaña con `aria-current="page"` y con un indicador visual distinto del color.
4. WHEN una pestaña recibe el foco con el teclado, THE Navegación SHALL mostrar un anillo de foco de al menos 3 px.
5. WHILE el ancho de pantalla sea de 320 px, THE Cabecera SHALL mostrar logo, nombre y pestañas sin desplazamiento horizontal.
6. THE Cabecera SHALL incluir una franja o ilustración SVG decorativa de montañas y olivos con `aria-hidden="true"`.

### Requirement 3: Tarjetas, botones, formularios y tablas

**User Story:** Como voluntaria, quiero formularios y listados ordenados y claros, para rellenar y consultar datos sin errores.

#### Acceptance Criteria

1. THE Aplicación SHALL presentar el contenido de cada vista en Tarjetas.
2. THE Aplicación SHALL mostrar el botón principal con relleno verde bosque y texto blanco, y el botón secundario con borde verde y fondo blanco, ambos con esquinas redondeadas.
3. WHEN un botón recibe el cursor o el foco, THE Aplicación SHALL mostrar un cambio visible de fondo o borde y, en el foco, un anillo de al menos 3 px.
4. THE Aplicación SHALL presentar cada formulario dentro de una Tarjeta, con los campos agrupados en secciones con título.
5. WHILE el ancho de pantalla sea de 640 px o más, THE Aplicación SHALL disponer los campos de cada sección del formulario en dos columnas.
6. WHILE el ancho de pantalla sea inferior a 640 px, THE Aplicación SHALL disponer los campos del formulario en una columna.
7. THE Aplicación SHALL mostrar las filas de las tablas con colores alternos suaves.
8. WHILE el ancho de pantalla sea inferior a 640 px, THE Aplicación SHALL mostrar cada fila de tabla como una Tarjeta con la etiqueta de cada celda.
9. THE Aplicación SHALL conservar los textos, etiquetas, identificadores y roles de los controles que usan los tests existentes.

### Requirement 4: Ilustración y movimiento

**User Story:** Como persona sensible al movimiento, quiero que las animaciones respeten mi configuración, para no marearme.

#### Acceptance Criteria

1. THE Aplicación SHALL aplicar transiciones suaves de color, sombra y desplazamiento en botones, pestañas y tarjetas interactivas.
2. WHILE el Modo_Movimiento_Reducido esté activo, THE Aplicación SHALL desactivar todas las animaciones y transiciones.
3. THE Aplicación SHALL marcar con `aria-hidden="true"` toda ilustración o icono decorativo.

### Requirement 5: Vista de inicio

**User Story:** Como voluntaria, quiero una página principal que me explique qué puedo hacer, para empezar sin ayuda.

#### Acceptance Criteria

1. THE Aplicación SHALL ofrecer la Vista_Inicio en la ruta `#/inicio`.
2. WHEN la Aplicación se abre sin hash o con el hash `#/`, THE Aplicación SHALL mostrar la Vista_Inicio.
3. THE Vista_Inicio SHALL mostrar un único `h1` con el texto de bienvenida "Gestiona las donaciones de la Fundación Lince del Somontano y emite los certificados fiscales en un clic".
4. THE Vista_Inicio SHALL mostrar tres botones grandes con los textos "Registrar donación", "Nuevo donante" y "Emitir certificado".
5. WHEN la Voluntaria activa "Registrar donación", THE Vista_Inicio SHALL navegar a `#/donaciones`.
6. WHEN la Voluntaria activa "Nuevo donante", THE Vista_Inicio SHALL navegar a `#/donantes` con el formulario de alta abierto.
7. WHEN la Voluntaria activa "Emitir certificado", THE Vista_Inicio SHALL navegar a `#/donaciones`, donde cada fila ofrece su botón de certificado.
8. IF la ruta del hash no existe, THEN THE Aplicación SHALL mostrar la Vista_Inicio con el aviso de página no encontrada.

### Requirement 6: Resumen del año y proyectos

**User Story:** Como voluntaria, quiero ver cuánto se ha recaudado este año y en qué proyectos, para informar a la fundación.

#### Acceptance Criteria

1. THE Vista_Inicio SHALL mostrar cuatro Tarjetas de resumen del año actual: total recaudado, número de donantes, donaciones registradas y certificados emitidos.
2. THE Vista_Inicio SHALL calcular el total recaudado como la suma de `importeCentimos` de las donaciones del año actual y mostrarlo con el formato de importes es-ES.
3. THE Vista_Inicio SHALL calcular las donaciones registradas como el número de donaciones del año actual.
4. THE Vista_Inicio SHALL calcular el número de donantes como el número de donantes distintos con al menos una donación del año actual.
5. THE Vista_Inicio SHALL calcular los certificados emitidos como el número de certificados con `anio` igual al año actual.
6. THE Vista_Inicio SHALL mostrar una Tarjeta por cada Proyecto_Fundacion con el importe recaudado en el año actual.
7. THE Vista_Inicio SHALL mostrar en cada Tarjeta de proyecto una barra de progreso con el porcentaje sobre el total de proyectos del año actual escrito como texto y con nombre accesible.
8. IF el total de las donaciones con proyecto del año actual es cero, THEN THE Vista_Inicio SHALL mostrar el 0 % y el importe 0,00 € en cada proyecto.
9. IF una donación no tiene proyecto, THEN THE Vista_Inicio SHALL excluirla de las Tarjetas de proyecto e incluirla en el total recaudado.

### Requirement 7: Últimas donaciones y guía de uso

**User Story:** Como voluntaria, quiero ver las donaciones recientes y los pasos a seguir, para saber qué hacer a continuación.

#### Acceptance Criteria

1. THE Vista_Inicio SHALL mostrar las cinco donaciones más recientes por fecha descendente con fecha, donante, importe y proyecto.
2. IF no hay donaciones, THEN THE Vista_Inicio SHALL mostrar el mensaje "Todavía no hay donaciones registradas." en lugar de la lista.
3. THE Vista_Inicio SHALL mostrar un bloque "¿Cómo funciona?" con una lista ordenada de tres pasos: "Da de alta al donante", "Registra su donación" y "Emite su certificado para Hacienda".
4. THE Vista_Inicio SHALL mostrar el número de cada paso como texto visible, además de la lista ordenada.

### Requirement 8: Créditos del proyecto

**User Story:** Como organizador del hackathon, quiero que se reconozca al equipo y al evento sin confundirlos con patrocinadores de la fundación.

#### Acceptance Criteria

1. THE Tarjeta_Creditos SHALL mostrar al final de la Vista_Inicio el texto "Proyecto creado por CoscoGuius" con la imagen `images/logo-equipo.png` de 64 px de alto y `alt="Logotipo de CoscoGuius"`.
2. THE Tarjeta_Creditos SHALL mostrar debajo el texto "En el marco del Hackathon Kiro AWS × Campus Digital FP × Apser".
3. THE Tarjeta_Creditos SHALL mostrar las imágenes `images/aws-logo.png`, `images/cfp-logo.png` e `images/apser-logo.png` de 40 px de alto con los `alt` "Logotipo de AWS", "Logotipo de Campus Digital FP" y "Logotipo de Apser".
4. THE Tarjeta_Creditos SHALL excluir cualquier texto que presente a AWS, Campus Digital FP o Apser como patrocinadores de la fundación.
5. THE Tarjeta_Creditos SHALL aparecer solo en la Vista_Inicio.

### Requirement 9: Flujo guiado

**User Story:** Como voluntaria, quiero que la aplicación me lleve al siguiente paso, para completar el trabajo sin buscar botones.

#### Acceptance Criteria

1. WHEN la Voluntaria guarda un donante nuevo con éxito, THE Aplicación SHALL mostrar un mensaje de confirmación con el botón "Registrar una donación de este donante".
2. WHEN la Voluntaria activa "Registrar una donación de este donante", THE Aplicación SHALL navegar a `#/donaciones` con ese donante preseleccionado en el campo Donante.
3. WHEN la Voluntaria registra una donación nueva con éxito, THE Aplicación SHALL mostrar un mensaje de confirmación con el botón "Emitir su certificado".
4. WHEN la Voluntaria activa "Emitir su certificado", THE Aplicación SHALL navegar a `#/certificado/<id de la donación guardada>`.
5. THE Aplicación SHALL mostrar un botón "Certificado" en cada fila del listado de donaciones.
6. WHEN la Voluntaria activa el botón "Certificado" de una fila, THE Aplicación SHALL navegar a `#/certificado/<id de esa donación>`.
7. THE Aplicación SHALL dar al botón "Certificado" de cada fila un nombre accesible que identifique la fecha y el donante de la donación.

### Requirement 10: Pie común

**User Story:** Como persona usuaria, quiero encontrar siempre los textos legales y saber quién creó la aplicación.

#### Acceptance Criteria

1. THE Pie SHALL aparecer en todas las vistas con los enlaces "Aviso legal" y "Política de privacidad".
2. THE Pie SHALL mostrar el texto "Desarrollado por CoscoGuius" con la imagen `images/logo-equipo.png` de 32 px de alto y `alt="Logotipo de CoscoGuius"`.

### Requirement 11: Certificado e impresión

**User Story:** Como voluntaria, quiero un certificado limpio y completo en una sola hoja, para entregarlo al donante.

#### Acceptance Criteria

1. THE Certificado SHALL mostrar solo el logo de la fundación, sin logos ni texto de CoscoGuius, AWS, Campus Digital FP ni Apser.
2. WHEN se imprime, THE Hoja_Impresion SHALL ocultar la Cabecera, la Navegación, el Pie y la Tarjeta_Creditos.
3. THE Certificado SHALL mostrar un margen interior de 12 mm entre su recuadro y su contenido al imprimir.
4. THE Certificado SHALL mostrar el logo de la fundación con unos 25 mm de alto junto al nombre de la fundación.
5. THE Certificado SHALL mostrar el título "Certificado de donación" centrado.
6. WHEN se imprime con datos de longitud máxima de la demo, THE Certificado SHALL ocupar una sola hoja A4.
7. THE Hoja_Impresion SHALL conservar `@page` con margen de 15 mm, `font-size: 11pt` y las reglas `display: none` de `body > header`, `nav` y `footer`.

### Requirement 12: Accesibilidad y no regresión

**User Story:** Como persona con discapacidad, quiero que el rediseño no empeore la accesibilidad ni rompa nada.

#### Acceptance Criteria

1. THE Aplicación SHALL resolver las rutas de las imágenes de `images/` y de `src/assets/` correctamente al servir la raíz del repositorio y abrir `/src/`.
2. THE Aplicación SHALL funcionar sin desplazamiento horizontal desde 320 px de ancho.
3. THE Aplicación SHALL permitir todas las acciones solo con teclado, con foco visible y orden de foco lógico.
4. WHEN cambia la vista, THE Aplicación SHALL mover el foco al `h1` de la nueva vista.
5. THE Aplicación SHALL conservar `<link rel="icon" href="assets/logo-fundacion.png">` en `index.html`.
6. THE Aplicación SHALL pintar todo texto de datos con `textContent` o `createElement`, sin `innerHTML`.
7. WHEN se ejecuta `npm test`, THE Aplicación SHALL pasar todos los tests existentes y los nuevos.
8. THE Aplicación SHALL obtener 100 en la categoría de accesibilidad de Lighthouse en la Vista_Inicio.
