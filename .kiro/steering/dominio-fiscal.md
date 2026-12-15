---
inclusion: auto
name: dominio-fiscal
description: Reglas fiscales de donativos (Ley 49/2002, certificado art. 24, deducción IRPF, recurrencia, modelo 182, validación de NIF). Usar al trabajar en certificados, donaciones, simulador de deducción, exportaciones o validaciones de NIF.
---
# Dominio fiscal: donativos y certificados

Todo lo calculado es orientativo para la demo; mostrar siempre el aviso "Cálculo orientativo, consulte la normativa vigente".

## Certificado individual (art. 24 Ley 49/2002) — debe contener SIEMPRE
1. NIF y datos de identificación de la persona donante (nombre y apellidos o razón social, domicilio fiscal).
2. NIF y denominación de la entidad donataria.
3. Mención expresa de que la entidad está incluida entre las entidades beneficiarias del mecenazgo reguladas en el artículo 16 de la Ley 49/2002 (acogida al régimen fiscal del Título II).
4. Fecha e importe del donativo (si es dinerario).
5. Mención expresa del carácter irrevocable de la donación.
Además: número de certificado correlativo, lugar y fecha de emisión, y espacio de firma/sello de la entidad.
El certificado solo puede emitirse si la entidad tiene marcado "acogida a la Ley 49/2002" y el donante y la donación tienen todos los datos obligatorios; si falta algo, explicar qué falta.
Versión imprimible: hoja de estilos `@media print` limpia (A4, sin navegación ni botones, texto negro sobre blanco).

## Certificado anual
Agrupa todas las donaciones de un donante en un ejercicio (año natural): lista de fechas e importes, total del ejercicio y las mismas menciones obligatorias.

## Deducción IRPF (persona física, entidades de la Ley 49/2002, art. 19)
- Primeros 250 € del total donado en el ejercicio a todas las entidades: 80 %.
- Resto: 40 %.
- Resto al 45 % si es donante recurrente: ha donado a la MISMA entidad en los dos ejercicios anteriores importes iguales o superiores, año a año, al del ejercicio anterior.
- La base de deducción no puede superar el 10 % de la base liquidable del contribuyente (pedirla como dato opcional en el simulador).
- Ejemplo de prueba: 500 € donante nuevo → 250×0,80 + 250×0,40 = 300 €. Recurrente → 200 + 112,50 = 312,50 €.
- Personas jurídicas (Impuesto sobre Sociedades) tienen otro régimen: el simulador puede limitarse a personas físicas indicándolo.

## Modelo 182 (declaración informativa de donativos)
Exportación simplificada en CSV (separador `;`, UTF-8 con BOM) con una fila por donante y ejercicio: NIF del declarado, apellidos y nombre o razón social, código de provincia (2 primeros dígitos del código postal), clave (A = donativos art. 17 Ley 49/2002), porcentaje de deducción aplicable, importe total del ejercicio, indicador de recurrencia, naturaleza (F física / J jurídica). Indicar que el formato oficial de presentación es otro (registro de longitud fija) y que este CSV es una ayuda para prepararlo.

## Validación de NIF (para formularios y datos sintéticos)
- DNI: 8 dígitos + letra. Letra = "TRWAGMYFPDXBNJZSQVHLCKE"[número % 23].
- NIE: X/Y/Z + 7 dígitos + letra; sustituir X→0, Y→1, Z→2 y aplicar la regla del DNI.
- CIF/NIF de entidades: letra de tipo (A, B, G, etc.; las asociaciones suelen ser G) + 7 dígitos + control (dígito o letra) calculado con el algoritmo oficial.
- Normalizar a mayúsculas y sin espacios ni guiones antes de validar.

## Formas de pago
Transferencia, domiciliación bancaria, tarjeta, Bizum, efectivo. (No pedir ni guardar números de cuenta ni de tarjeta: no son necesarios para el certificado.)