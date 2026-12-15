# Pitch de 3 minutos · Gestor de donaciones y certificados fiscales

Equipo CoscoGuius. Dos personas: **Persona 1** (P1) y **Persona 2** (P2).

Antes de empezar: la app abierta en `http://localhost:8080/src/` con los datos de demo cargados y el navegador en escritorio. Ten la vista móvil (DevTools a 320 px) preparada en otra pestaña.

## 0:00-0:30 · Gancho (P1)

**En pantalla:** Inicio de la app, sin tocar nada.

**Decir:**

- "Os presento a Marta."
- "Marta es voluntaria de la Fundación Lince del Somontano, en Barbastro. Es un personaje ficticio, pero su problema es real."
- "Cada enero pasa días haciendo a mano los certificados de donación para Hacienda."
- "Si se equivoca en un NIF, el certificado no vale."
- "Si falta una frase obligatoria, tampoco."
- "Y el donante pierde su deducción."

## 0:30-0:45 · Solución (P1)

**En pantalla:** P1 señala el título de la app.

**Decir:**

- "Nosotros lo hemos resuelto."
- "Marta registra las donaciones."
- "Y emite en un clic el certificado válido del artículo 24 de la Ley 49/2002."

## 0:45-2:00 · Demo (P2)

Sigue este orden en pantalla.

| Tiempo | En pantalla | Decir |
|---|---|---|
| 0:45-1:00 | **Inicio:** resumen del año y reparto por proyectos | "Esto es Inicio. Arriba, lo recaudado este año. Debajo, el reparto por proyectos." |
| 1:00-1:20 | **Donantes > Nuevo donante.** Escribe un NIF con la letra mal. Aparece el error y el foco va al campo. Corrige el NIF y guarda | "Doy de alta a un donante. Pongo mal el NIF. La app lo detecta y me lo explica. Lo corrijo y se guarda." |
| 1:20-1:35 | **Donaciones > Nueva donación:** donante recién creado, 300 €, proyecto Lince ibérico | "Registro una donación de 300 euros para el lince ibérico." |
| 1:35-1:50 | **Emitir certificado.** Señala los 5 datos obligatorios y la marca de demostración | "Un clic y sale el certificado. Aquí están los cinco datos obligatorios. La marca avisa de que la demo no tiene validez fiscal." |
| 1:50-2:00 | **Ctrl+P:** vista previa A4, una hoja. Elige "Guardar como PDF". Después, pestaña móvil a 320 px. Recorre un control con Tab para mostrar el foco | "Cabe en una hoja y se guarda en PDF. En el móvil se ve bien. Y todo se maneja con el teclado." |

Si vas justo de tiempo, recorta la vista móvil y el teclado a una frase cada una.

## 2:00-2:35 · Cómo lo hicimos con Kiro (P2)

**En pantalla:** carpeta `.kiro` abierta en el IDE, con `steering` y `specs`. Después, la terminal con `npm test`.

**Decir:**

- "Hemos trabajado con desarrollo guiado por especificaciones."
- "Tres steering fijan las reglas: accesibilidad, protección de datos y normativa fiscal."
- "Hay otros dos para el proyecto y para la entidad, cinco en total."
- "Tenemos tres specs, con requisitos, diseño y tareas."
- "Cada tarea dice qué requisito cubre. Y el código lo cita en comentarios."
- "Hemos escrito 119 tests, con pruebas de propiedades con fast-check. Pasan los 119."
- "Y Lighthouse da 100 en accesibilidad."

## 2:35-3:00 · Impacto y cierre (P1)

**En pantalla:** vuelve a Inicio.

**Decir:**

- "Para una ONG pequeña, esto son días de trabajo menos cada enero."
- "Y los donantes reciben un certificado correcto a la primera."
- "Con él recuperan hasta el 80 % de los primeros 250 euros que donan."
- "Menos papeleo, más tiempo para el lince."
- "Somos CoscoGuius. Gracias."

## Preguntas probables del jurado

| Pregunta | Respuesta corta y honesta |
|---|---|
| ¿Cómo habéis usado la IA? | Kiro ha generado requisitos, diseño, tareas, código y tests a partir de nuestros steering y specs. Nosotros fijamos las reglas, revisamos cada resultado y comprobamos que los 119 tests pasan. Los textos legales son un borrador generado con IA y están marcados como orientativos. |
| ¿Dónde se guardan los datos? | Solo en el navegador, en `localStorage`. No hay servidor ni cuentas. Por eso es un prototipo: no hay copia de seguridad ni varios usuarios, y si se borra el almacenamiento del navegador, se pierden. |
| ¿Es válido el certificado? | Incluye los cinco datos que exige el artículo 24 de la Ley 49/2002 y no se emite si falta alguno. Lleva numeración correlativa y espacio de firma y sello. Los de la demo llevan una marca de "sin validez fiscal" porque los datos son ficticios. Una entidad real debería comprobar con su asesoría que cumple todos los requisitos. |
| ¿Cómo protegéis los datos personales? | Aviso legal y política de privacidad en todas las vistas, información básica y consentimiento sin marcar en el formulario del donante, y solo los datos necesarios para el certificado. Un donante con donaciones no se borra: se puede exportar o anonimizar. Los textos legales son orientativos. |
| ¿Es accesible? | Sí. Teclado con foco visible, contraste de 4,5:1, etiquetas, textos alternativos, encabezados, `lang="es"`, 320 px sin scroll horizontal, `prefers-reduced-motion` e impresión A4. Lighthouse da 100. Los detalles están en `docs/checklist-accesibilidad.md`. |
| ¿Qué haríais con más tiempo? | Acceso con contraseña, base de datos en AWS en lugar de `localStorage`, portal del donante, certificado anual y exportación para el modelo 182. También añadiríamos hooks de Kiro: ahora mismo no tenemos ninguno. |
