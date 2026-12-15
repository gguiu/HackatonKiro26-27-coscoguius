# Documento de corrección de fallos: impresión del certificado, domicilios y favicon

## Introduction

El certificado de donación se imprime en 3 páginas A4 y la primera solo contiene el logotipo de la cabecera de la aplicación. El certificado muestra del donante únicamente la dirección, no el domicilio fiscal completo, y no muestra el domicilio de la entidad. Además, el navegador solicita `favicon.ico` y recibe un 404 en la consola.

## Bug Analysis

### Current Behavior (Defect)

1.1 WHEN el usuario imprime un certificado THEN the system imprime la cabecera de la aplicación (logotipo) y deja la primera página con solo ese logotipo.
1.2 WHEN el usuario imprime un certificado THEN the system reparte el contenido en 3 páginas A4 con márgenes de 20 mm y texto de 12 pt con interlineado 1,4.
1.3 WHEN se muestra el certificado de un donante THEN the system muestra en "Domicilio" solo el campo dirección, sin código postal, municipio ni provincia.
1.4 WHEN la entidad tiene domicilio fiscal registrado THEN the system no lo muestra en el certificado bajo el NIF de la entidad.
1.5 WHEN el navegador carga `index.html` THEN the system provoca una petición a `favicon.ico` que devuelve 404 en la consola.
1.6 WHEN se emite un certificado de un donante sin código postal, municipio o provincia THEN the system permite la emisión con un domicilio incompleto.
1.7 WHEN el usuario rellena la ficha de la entidad THEN the system no ofrece campos de código postal ni de provincia, y al guardar descarta los que ya existieran.
1.8 WHEN se emite un certificado de una entidad sin código postal o sin provincia THEN the system permite la emisión con un domicilio de entidad incompleto.

### Expected Behavior (Correct)

2.1 WHEN el usuario imprime un certificado THEN the system SHALL ocultar la cabecera, la navegación y el pie de la aplicación, de modo que la hoja no contenga nada ajeno al certificado.
2.2 WHEN el usuario imprime un certificado THEN the system SHALL imprimirlo en una única hoja A4 con márgenes de @page de 15 mm, tipografía de 11 a 12 pt y sin saltos de página dentro del certificado.
2.3 WHEN el usuario imprime un certificado THEN the system SHALL mostrar los datos en formato compacto "Etiqueta: valor" o en dos columnas.
2.4 WHEN se muestra el certificado de un donante THEN the system SHALL mostrar el domicilio fiscal completo con dirección, código postal, municipio y provincia.
2.5 WHEN se muestra el certificado THEN the system SHALL mostrar el domicilio fiscal completo de la entidad (domicilio, código postal, municipio y provincia) inmediatamente después de su NIF.
2.6 WHEN el navegador carga `index.html` THEN the system SHALL declarar un favicon basado en `assets/logo-fundacion.png`, de modo que no se solicite `favicon.ico`.
2.7 WHEN se emite un certificado de un donante sin dirección, código postal, municipio o provincia THEN the system SHALL rechazar la emisión e indicar el dato "Domicilio fiscal del donante" con enlace a la vista de donantes.
2.8 WHEN se cargan los datos de demo THEN the system SHALL disponer de dirección, código postal, municipio y provincia en todos los donantes, y de domicilio, código postal, municipio y provincia en la entidad.
2.9 WHEN el usuario abre la ficha de la entidad THEN the system SHALL mostrar los campos obligatorios "Código postal" y "Provincia", cada uno con su etiqueta asociada, tras "Domicilio fiscal" y "Municipio" respectivamente, y con el mismo tratamiento accesible que el resto de campos.
2.10 WHEN el usuario guarda la ficha de la entidad con código postal vacío, con un código postal que no tiene exactamente 5 dígitos, o con provincia vacía THEN the system SHALL rechazar el guardado y mostrar un error asociado al campo correspondiente.
2.11 WHEN el usuario guarda la ficha de la entidad con datos válidos THEN the system SHALL conservar código postal y provincia en el estado de la entidad.
2.12 WHEN se emite un certificado de una entidad sin código postal o sin provincia THEN the system SHALL rechazar la emisión e indicar el dato "Domicilio fiscal de la entidad" con enlace a la vista de la entidad.

### Unchanged Behavior (Regression Prevention)

3.1 WHEN el estado tiene el indicador de demo activo THEN the system SHALL CONTINUE TO mostrar la marca de demostración en el certificado en pantalla y en impresión.
3.2 WHEN se muestra el certificado THEN the system SHALL CONTINUE TO mostrar el logotipo de la fundación en el certificado, también en impresión.
3.3 WHEN se imprime cualquier vista distinta del certificado THEN the system SHALL CONTINUE TO ocultar navegación, pie, botones y diálogos, y mostrar texto negro sobre fondo blanco.
3.4 WHEN se construye el certificado THEN the system SHALL CONTINUE TO incluir nombre o razón social, NIF, denominación de la entidad, mención del artículo 16, fecha e importe, carácter irrevocable, número, lugar y fecha de emisión, referencia al artículo 24, y firma y sello.
3.5 WHEN el usuario marca "Incluir el proyecto" THEN the system SHALL CONTINUE TO añadir el proyecto al certificado, y sin marcar SHALL CONTINUE TO omitirlo.
3.6 WHEN faltan datos de la entidad, el NIF es inválido, el donante está anonimizado o falta la fecha o el importe THEN the system SHALL CONTINUE TO rechazar la emisión con la falta correspondiente.
3.7 WHEN se emite un certificado ya emitido para la misma donación THEN the system SHALL CONTINUE TO devolver el mismo número sin generar uno nuevo.
3.8 WHEN el texto de datos del usuario contiene HTML THEN the system SHALL CONTINUE TO escaparlo al mostrarlo en el certificado.
3.9 WHEN el usuario guarda la ficha de la entidad con denominación, NIF, domicilio y municipio válidos y con el indicador de la Ley 49/2002 THEN the system SHALL CONTINUE TO validarlos y guardarlos como hasta ahora, conservando el indicador de demo.
