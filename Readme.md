<p align="center">
  <img src="images/aws-logo.png" alt="Logotipo de AWS" height="60">
  &nbsp;&nbsp;&nbsp;&nbsp;
  <img src="images/cfp-logo.png" alt="Logotipo de Campus Digital FP" height="60">
  &nbsp;&nbsp;&nbsp;&nbsp;
  <img src="images/apser-logo.png" alt="Logotipo de Apser" height="60">
</p>

# Fundación Lince del Somontano · Gestor de donaciones y certificados fiscales

> Ayudamos a las ONG pequeñas a registrar sus donaciones y a emitir en un clic los certificados fiscales que sus donantes necesitan para Hacienda.

## 1. El problema y  a quién ayuda

Las ONG pequeñas viven del voluntariado y de recursos muy ajustados. Cada enero, alguien del equipo (a menudo una persona voluntaria sin formación técnica) prepara a mano los certificados de donación que los donantes necesitan para deducirse el donativo en el IRPF.

Hacerlo a mano tiene riesgos:

- Un NIF mal escrito o una frase obligatoria que falta puede invalidar el certificado, y el donante pierde su deducción.
- Los certificados se numeran, se firman y se archivan sin un método común.
- Los datos personales de los donantes acaban repartidos en hojas de cálculo sin control.

**Impacto social:** el tiempo que la entidad ahorra en papeleo se dedica a su misión. En la demo, esa misión es la conservación del lince ibérico y de otras especies del Somontano de Barbastro (Huesca). Los donantes, por su parte, reciben un certificado correcto a la primera.

La demo se ambienta en una fundación ficticia y en Marta, una voluntaria ficticia que gestiona las donaciones y emite los certificados a final de año.

## 2. Funcionalidades

- **Entidad:** ficha con denominación, NIF, domicilio fiscal y acogida al régimen fiscal de la Ley 49/2002.
- **Donantes:** alta, edición y borrado de personas físicas y jurídicas (nombre y apellidos o razón social, NIF y domicilio fiscal).
- **Donaciones:** registro de donaciones en dinero (fecha, importe, forma de pago y proyecto opcional), con filtro por donante.
- **Certificado del art. 24 de la Ley 49/2002**, imprimible en una hoja A4, con los cinco datos obligatorios:
  1. NIF e identificación del donante.
  2. NIF y denominación de la entidad.
  3. Mención de que la entidad es beneficiaria del mecenazgo.
  4. Fecha e importe del donativo.
  5. Carácter irrevocable de la donación.
- **Vista Inicio:** resumen del año (total recaudado y contadores), reparto por proyectos, últimas donaciones y guía de uso.
- **Flujo guiado:** tres pasos (dar de alta al donante, registrar su donación, emitir su certificado) con accesos directos desde Inicio.
- **Exportación a PDF:** el botón de imprimir abre el diálogo del navegador. Elige "Guardar como PDF" como impresora.
- **Validación de NIF, NIE y CIF** con el algoritmo de control oficial, en la entidad y en los donantes.
- **Numeración correlativa** de certificados por año (`AAAA-NNNN`). Reemitir un certificado conserva su número.
- **Marca de demostración** ("DOCUMENTO DE DEMOSTRACIÓN — DATOS FICTICIOS — SIN VALIDEZ FISCAL") en cada certificado mientras estén cargados los datos de demo.
- **Datos de demo** con botón "Restablecer datos de demo" y opción de empezar con datos reales.

Si falta algún dato obligatorio, el certificado no se emite y la aplicación indica exactamente qué falta.

## 3. Cómo arrancarlo

1. Instala [Node.js LTS](https://nodejs.org/).
2. Instala las dependencias de desarrollo:

   ```bash
   npm install
   ```

3. Sirve la raíz del repositorio:

   ```bash
   npx http-server . -p 8080
   ```

4. Abre <http://localhost:8080/src/>.

Sirve la raíz y no `src/`: la aplicación carga `data/demo.json` y los textos de `docs/`, que están fuera de `src/`.

**Tests:**

```bash
npm test
```

`npm test` ejecuta `node --test` y lanza las **119 pruebas** del proyecto.

## 4. Estructura de carpetas

```text
.
├── src/        Aplicación (index.html, css/, js/ con un módulo por responsabilidad, js/vistas/, assets/)
├── data/       Datos sintéticos de la demo (demo.json)
├── docs/       Aviso legal, política de privacidad, checklist de accesibilidad y pitch
├── tests/      Pruebas con node:test, fast-check y jsdom
├── images/     Logotipos de AWS, Campus Digital FP, Apser y del equipo
└── .kiro/      Steering y specs de Kiro
```

## 5. Cómo lo construimos con Kiro

Seguimos un desarrollo guiado por especificaciones: primero requisitos, después diseño, después tareas y por último código y tests.

**Steering (5 ficheros en `.kiro/steering/`)**

| Fichero | Qué fija |
|---|---|
| `proyecto.md` | Objetivo, prioridades, stack, idioma y forma de trabajar (incluye la trazabilidad `// Req X.Y`) |
| `accesibilidad.md` | WCAG 2.1 AA y responsive desde 320 px en todas las pantallas |
| `proteccion-datos.md` | RGPD, LOPDGDD y LSSI: avisos, consentimiento y minimización |
| `dominio-fiscal.md` | Contenido del certificado del art. 24, reglas de NIF y deducciones |
| `entidad.md` | La fundación ficticia, la marca de demostración y los datos de la demo |

**Specs (3 carpetas en `.kiro/specs/`)**

| Spec | Contenido |
|---|---|
| `nucleo-donaciones` | Requisitos en formato EARS, diseño con 20 propiedades de corrección y plan de tareas |
| `rediseno-visual` | Requisitos, diseño con 6 propiedades y tareas: identidad visual, Inicio y flujo guiado |
| `certificado-impresion-domicilio` | Corrección de errores: impresión, domicilio y favicon |

**Trazabilidad.** Cada tarea de `tasks.md` indica los requisitos que cubre. En el código, las funciones clave llevan comentarios `// Req X.Y` que apuntan al requisito correspondiente.

**Hooks.** Hay dos hooks en `.kiro/hooks`, ambos con el disparador `PostFileSave`: `tests-al-guardar` ejecuta `npm test` al guardar un `.js` de `src/` o `tests/`, y `docs-al-guardar-spec` pide al agente que revise `README.md` y `docs/checklist-accesibilidad.md` al guardar un archivo de `.kiro/specs/`.

**Tests.** 119 pruebas ejecutadas con `node --test`. Las pruebas de propiedades usan [fast-check](https://fast-check.dev/) y cada una se corresponde con una propiedad del diseño. Las de interfaz usan jsdom. Resultado actual: 119 correctas, 0 fallos.

## 6. Accesibilidad y responsive

Detalle de cada criterio, cómo se cumple y cómo se comprueba: [docs/checklist-accesibilidad.md](docs/checklist-accesibilidad.md).

- [x] Lighthouse de Accesibilidad: 100
- [x] Uso completo con teclado y foco visible (contorno de 3 px) y enlace "Saltar al contenido"
- [x] Contraste de 4,5:1 en texto normal y 3:1 en bordes de controles
- [x] Todos los campos con `<label for>` y errores asociados con `aria-describedby` y `role="alert"`
- [x] Texto alternativo en todas las imágenes (`alt=""` en las decorativas)
- [x] Encabezados correctos (un `<h1>` por vista) y landmarks `header`, `nav`, `main` y `footer`
- [x] `<html lang="es">` y título que cambia con cada vista
- [x] Funciona desde 320 px sin desplazamiento horizontal (tablas como tarjetas apiladas)
- [x] Objetivos táctiles de al menos 44×44 px
- [x] `prefers-reduced-motion` respetado
- [x] Impresión del certificado en una hoja A4, sin navegación ni botones

## 7. Protección de datos

Los textos legales son orientativos y deben revisarse con asesoría jurídica antes de un uso real: [Aviso legal](docs/aviso-legal.md) y [Política de privacidad](docs/politica-privacidad.md).

- **Aviso legal y privacidad** enlazados en el pie de todas las vistas.
- **Información básica** de protección de datos junto al formulario de donantes.
- **Consentimiento** con casilla sin marcar por defecto.
- **Minimización:** solo se piden los datos necesarios para el certificado. No se guardan números de cuenta ni de tarjeta.
- **Borrado protegido:** un donante con donaciones no se puede borrar. La aplicación ofrece exportar sus datos o anonimizarlos, y la anonimización conserva las donaciones.
- **Datos solo en el navegador** (`localStorage`). No hay servidor ni cuentas.

**Límites de este enfoque:** los datos viven en el navegador de un solo equipo. No hay copia de seguridad, ni varios usuarios, ni control de acceso. Si se borra el almacenamiento del navegador, se pierden. Es adecuado para un prototipo, no para guardar datos reales de donantes sin más medidas.

## 8. Datos sintéticos

Todos los datos de la demo son ficticios: la entidad, 10 donantes, 75 donaciones, domicilios e importes. Los NIF están inventados con formato y letra de control válidos, y no corresponden a personas reales. Cada certificado de demo lleva la marca de demostración.

## 9. Próximos pasos

- Acceso con contraseña, con hash de la contraseña (Web Crypto).
- Base de datos en la nube con AWS, en lugar de `localStorage`.
- Portal del donante para consultar y descargar sus certificados.
- Certificado anual que agrupe las donaciones de un ejercicio.
- Exportación de datos para el modelo 182.

## 10. Pitch

Guion del pitch de 3 minutos para dos personas: [docs/pitch.md](docs/pitch.md).

## 11. Créditos

<p>
  <img src="images/logo-equipo.png" alt="Logotipo del equipo CoscoGuius" width="120">
</p>

Equipo **CoscoGuius**. Proyecto del **Hackathon Kiro AWS × Campus Digital FP × Apser**.
