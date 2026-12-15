// Vistas de Aviso legal y Política de privacidad (Req 14.2-14.7).
// El contenido está aquí porque una app estática no lee docs/ con facilidad.
// Debe mantenerse equivalente a docs/aviso-legal.md y docs/politica-privacidad.md.

export const TITULO_AVISO_LEGAL = 'Aviso legal';
export const TITULO_PRIVACIDAD = 'Política de privacidad';

export const AVISO_ORIENTATIVO = 'Texto orientativo, revisar con asesoría jurídica.';

// Cada sección: { titulo, parrafos?: string[], lista?: string[] }
export const SECCIONES_AVISO_LEGAL = [
  {
    titulo: '1. Identificación de la Entidad titular',
    lista: [
      'Denominación: Fundación Lince del Somontano (entidad ficticia).',
      'NIF: ficticio, el que figura en la ficha de la entidad de la Aplicación.',
      'Domicilio: Barbastro (Huesca), código postal 22300. Domicilio inventado.',
      'Correo de contacto: contacto@lince-somontano.example (ficticio).',
      'Actividad: conservación de la fauna amenazada y de su hábitat, con educación ambiental y voluntariado.',
    ],
  },
  {
    titulo: '2. Objeto de la Aplicación',
    parrafos: [
      'La Aplicación permite a una entidad sin ánimo de lucro registrar donantes y donaciones, emitir certificados de donación y preparar la información para la declaración informativa (modelo 182) conforme a la Ley 49/2002.',
    ],
  },
  {
    titulo: '3. Condición de prototipo y datos ficticios',
    lista: [
      'La Aplicación es un prototipo de demostración.',
      'Todos los datos de demostración son ficticios: no corresponden a personas, entidades ni NIF reales.',
      'Los certificados generados con datos de demostración llevan la marca "DOCUMENTO DE DEMOSTRACIÓN — DATOS FICTICIOS — SIN VALIDEZ FISCAL" y no tienen validez fiscal.',
      'Los datos se guardan únicamente en el navegador de la persona usuaria.',
    ],
  },
  {
    titulo: '4. Condiciones de uso',
    lista: [
      'La persona usuaria debe usar la Aplicación de forma lícita y con datos que tenga derecho a tratar.',
      'La Entidad titular no garantiza la disponibilidad ni la ausencia de errores del prototipo.',
      'Antes de un uso real, la entidad usuaria debe validar los resultados fiscales con su asesoría.',
    ],
  },
  {
    titulo: '5. Propiedad intelectual',
    parrafos: [
      'Los contenidos, el diseño y el código de la Aplicación pertenecen a sus autores. El logotipo y el nombre de la Fundación Lince del Somontano son ficticios y se usan solo para la demostración.',
    ],
  },
  {
    titulo: '6. Legislación aplicable',
    parrafos: ['Este aviso se rige por la normativa española, en particular la Ley 34/2002 (LSSI-CE).'],
  },
];

export const SECCIONES_PRIVACIDAD = [
  {
    titulo: '1. Responsable del tratamiento',
    lista: [
      'Fundación Lince del Somontano (entidad ficticia), Barbastro (Huesca), código postal 22300.',
      'Contacto para cuestiones de privacidad: privacidad@lince-somontano.example (ficticio).',
    ],
  },
  {
    titulo: '2. Datos que se tratan',
    parrafos: ['Solo los necesarios para el certificado fiscal:'],
    lista: [
      'Donante: nombre o razón social, NIF y domicilio fiscal.',
      'Donación: fecha, importe y forma de pago.',
    ],
    cierre: ['En la demostración todos los datos son sintéticos.'],
  },
  {
    titulo: '3. Finalidad',
    lista: [
      'Gestionar las donaciones recibidas.',
      'Emitir certificados de donación.',
      'Preparar las declaraciones fiscales que correspondan (modelo 182).',
    ],
  },
  {
    titulo: '4. Legitimación',
    lista: [
      'Consentimiento de la persona interesada (RGPD, art. 6.1.a).',
      'Cumplimiento de obligaciones legales fiscales (RGPD, art. 6.1.c; Ley 49/2002).',
    ],
  },
  {
    titulo: '5. Destinatarios',
    lista: [
      'Administración tributaria, cuando la ley lo exija.',
      'No se ceden datos a otros terceros.',
      'Los datos se guardan en el navegador de la persona usuaria y no se envían a ningún servidor.',
    ],
  },
  {
    titulo: '6. Plazo de conservación',
    parrafos: [
      'Los datos de donantes con donaciones certificadas se conservan mientras dure la obligación fiscal de acreditar las donaciones, y hasta que prescriban las responsabilidades derivadas. Pasado ese plazo se suprimen. Durante él se pueden exportar o anonimizar, pero no borrar.',
    ],
  },
  {
    titulo: '7. Derechos y modo de ejercerlos',
    lista: [
      'Derechos: acceso, rectificación, supresión, limitación, oposición y portabilidad.',
      'Ejercicio: escribiendo al correo de contacto indicando el derecho y adjuntando una prueba de identidad.',
      'En la Aplicación se pueden consultar y exportar (JSON) los datos de un donante, y borrarlos cuando no exista obligación fiscal de conservarlos.',
      'Se puede reclamar ante la Agencia Española de Protección de Datos (www.aepd.es).',
    ],
  },
  {
    titulo: '8. Revocación del consentimiento',
    parrafos: [
      'El consentimiento puede retirarse en cualquier momento, sin efecto sobre los tratamientos anteriores ni sobre los datos que deban conservarse por ley.',
    ],
  },
];

function el(etiqueta, texto) {
  const nodo = document.createElement(etiqueta);
  if (texto !== undefined) nodo.textContent = texto;
  return nodo;
}

function pintar(contenedor, titulo, secciones) {
  contenedor.replaceChildren();

  const h1 = el('h1', titulo);
  h1.tabIndex = -1;

  const aviso = el('p', AVISO_ORIENTATIVO);
  aviso.className = 'aviso-orientativo';
  const em = el('strong');
  em.textContent = AVISO_ORIENTATIVO;
  aviso.replaceChildren(em);

  const articulo = el('article');
  articulo.className = 'texto-legal';
  for (const seccion of secciones) {
    const bloque = el('section');
    bloque.appendChild(el('h2', seccion.titulo));
    for (const p of seccion.parrafos ?? []) bloque.appendChild(el('p', p));
    if (seccion.lista) {
      const ul = el('ul');
      for (const item of seccion.lista) ul.appendChild(el('li', item));
      bloque.appendChild(ul);
    }
    for (const p of seccion.cierre ?? []) bloque.appendChild(el('p', p));
    articulo.appendChild(bloque);
  }

  contenedor.append(h1, aviso, articulo);
}

// Req 14.2, 14.4, 14.5
export function renderAvisoLegal(contenedor, ctx) {
  pintar(contenedor, TITULO_AVISO_LEGAL, SECCIONES_AVISO_LEGAL);
}

// Req 14.3, 14.6, 14.7
export function renderPrivacidad(contenedor, ctx) {
  pintar(contenedor, TITULO_PRIVACIDAD, SECCIONES_PRIVACIDAD);
}
