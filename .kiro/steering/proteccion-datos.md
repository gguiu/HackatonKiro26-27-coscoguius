---
inclusion: always
---
# Protección de datos (RGPD, LOPDGDD y LSSI)

## Obligatorio
- Enlaces a "Aviso legal" y "Política de privacidad" en el pie de TODAS las páginas/vistas.
- Los textos legales son un borrador orientativo generado con ayuda de IA: indicarlo claramente al principio de cada uno ("Texto orientativo, revisar con asesoría jurídica").
- En cada formulario que recoja datos personales:
  - Información básica de protección de datos junto al formulario (primera capa): responsable, finalidad, legitimación, destinatarios, derechos y enlace a la política completa.
  - Casilla de consentimiento SIN marcar por defecto, obligatoria cuando proceda, con su `<label>`.
- Minimización: pedir solo los datos necesarios para el certificado fiscal (nombre o razón social, NIF y domicilio fiscal del donante; fecha, importe y forma de pago de la donación). Nada de campos extra.

## Extras que suman puntos
- Registrar la versión de la política aceptada y la fecha/hora del consentimiento en cada donante.
- Derechos del interesado: consultar, exportar (JSON) y borrar todos los datos de un donante.
- Datos ocultos parcialmente en los listados (p. ej. NIF `***4567*` y domicilio abreviado); completos solo en la ficha y en el certificado.
- Si hay acceso con contraseña, nunca guardarla en claro: hash con Web Crypto (SHA-256 con sal como mínimo; idealmente PBKDF2).

## Datos de la demo
Solo datos sintéticos. Prohibido usar NIF o datos personales reales.