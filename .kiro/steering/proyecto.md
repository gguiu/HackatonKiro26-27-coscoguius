---
inclusion: always
---
# Proyecto: gestor de donaciones con certificado fiscal

## Qué construimos
Prototipo web para que una ONG registre las donaciones en dinero que recibe y emita certificados válidos (art. 24 Ley 49/2002) para que las personas donantes se deduzcan la donación en el IRPF.
Usuario principal: personal o voluntariado de una ONG pequeña, sin conocimientos técnicos.

## Prioridades (en este orden)
1. Núcleo obligatorio funcionando: ficha de la entidad, alta de donantes, registro de donaciones y certificado individual imprimible.
2. Accesibilidad WCAG 2.1 AA y diseño responsive (ver accesibilidad.md) en TODAS las pantallas.
3. Protección de datos (ver proteccion-datos.md) en todas las páginas y formularios.
4. Mejoras: certificado anual, exportación a PDF, donaciones periódicas e histórico por donante.
5. Desafío: simulador de deducción IRPF con detección de recurrentes y exportación para el modelo 182.
No empieces mejoras ni desafío hasta que el núcleo funcione y esté probado.

## Stack y estructura
- Web estática: HTML5, CSS y JavaScript moderno (módulos ES), sin frameworks ni servidor. Datos en localStorage.
- Arranque en local con `npx serve src` o `python -m http.server --directory src 8080`.
- Estructura:
  - `src/` código de la app (index.html, css/, js/ con un módulo por responsabilidad: almacenamiento, entidad, donantes, donaciones, certificados, validaciones, ui).
  - `data/` datos sintéticos de la demo en JSON.
  - `docs/` README ampliado, checklist de accesibilidad y responsive, textos legales.
  - `.kiro/` especificaciones, steering y hooks.
- Código limpio y modular: funciones pequeñas con nombres claros en español, comentarios breves, sin código duplicado.
- Seguridad: nunca contraseñas, secrets ni API keys en el código. Escapar siempre el texto que introduce el usuario antes de pintarlo (usar textContent, nunca innerHTML con datos del usuario). Validar todos los formularios.

## Idioma y formato
- Toda la interfaz, el código (nombres), los comentarios y la documentación en español de España.
- `<html lang="es">`. Importes con formato es-ES (1.234,56 €) y fechas dd/mm/aaaa.
- Importes guardados como céntimos enteros para evitar errores de redondeo.

## Datos
- Todos los datos son SINTÉTICOS y ficticios: nombres inventados, NIF ficticios con formato y letra de control válidos pero que no correspondan a personas reales, domicilios inventados.
- Precarga datos de demo desde `data/` la primera vez y ofrece un botón "Restablecer datos de demo".

## Forma de trabajar
- Pregunta antes de suponer decisiones importantes.
- Cada requisito de la spec debe poder rastrearse hasta el código: en tasks.md indica qué requisito cubre cada tarea, y en el código comenta `// Req X.Y` en las funciones clave.
- Al terminar cada tarea: comprueba que la app arranca sin errores en consola y explica en 2-3 frases qué ha cambiado.
- No añadas funcionalidades que no estén en la spec.