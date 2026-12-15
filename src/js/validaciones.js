// Validaciones de dominio: NIF, código postal, entidad, donante y donación.
// Funciones puras. Los errores son { campo, mensaje }, con `campo` igual al `name` del control.

const LETRAS_DNI = 'TRWAGMYFPDXBNJZSQVHLCKE';
const LETRAS_CONTROL_CIF = 'JABCDEFGHI';
const TIPOS_CIF_LETRA = 'PQRSWN'; // control siempre letra
const TIPOS_CIF_DIGITO = 'ABEH'; // control siempre dígito
const TIPOS_CIF = 'ABCDEFGHJNPQRSUVW';

export const FORMAS_PAGO = ['transferencia', 'domiciliacion', 'tarjeta', 'bizum', 'efectivo'];

// Req 2.1
export function normalizarNif(texto) {
  return String(texto ?? '').toUpperCase().replace(/[\s-]/g, '');
}

// Req 2.2, 2.3, 2.4, 2.5: clasifica por formato, sin comprobar el control
export function clasificarNif(nif) {
  const n = normalizarNif(nif);
  if (/^\d{8}[A-Z]$/.test(n)) return 'DNI';
  if (/^[XYZ]\d{7}[A-Z]$/.test(n)) return 'NIE';
  if (new RegExp(`^[${TIPOS_CIF}]\\d{7}[0-9A-Z]$`).test(n)) return 'CIF';
  return null;
}

function letraDni(numero) {
  return LETRAS_DNI[numero % 23];
}

// Req 2.4: algoritmo oficial del CIF
function cifValido(n) {
  const tipo = n[0];
  const digitos = n.slice(1, 8);
  const control = n[8];
  let suma = 0;
  for (let i = 0; i < 7; i++) {
    const d = Number(digitos[i]);
    if (i % 2 === 0) {
      const doble = d * 2;
      suma += Math.floor(doble / 10) + (doble % 10);
    } else {
      suma += d;
    }
  }
  const valor = (10 - (suma % 10)) % 10;
  const esLetra = control === LETRAS_CONTROL_CIF[valor];
  const esDigito = control === String(valor);
  if (TIPOS_CIF_LETRA.includes(tipo)) return esLetra;
  if (TIPOS_CIF_DIGITO.includes(tipo)) return esDigito;
  return esLetra || esDigito;
}

// Req 2.2, 2.3, 2.4, 2.5
export function esNifValido(texto) {
  const n = normalizarNif(texto);
  switch (clasificarNif(n)) {
    case 'DNI': // Req 2.2
      return n[8] === letraDni(Number(n.slice(0, 8)));
    case 'NIE': { // Req 2.3
      const numero = Number('XYZ'.indexOf(n[0]) + n.slice(1, 8));
      return n[8] === letraDni(numero);
    }
    case 'CIF': // Req 2.4
      return cifValido(n);
    default: // Req 2.5
      return false;
  }
}

// Req 3.9
export function esCodigoPostalValido(texto) {
  return /^\d{5}$/.test(String(texto ?? ''));
}

function vacio(valor) {
  return valor === undefined || valor === null || String(valor).trim() === '';
}

// Req 1.4, 1.5
export function validarEntidad(datos = {}) {
  const errores = [];
  const obligatorios = [
    ['denominacion', 'La denominación es obligatoria.'],
    ['nif', 'El NIF es obligatorio.'],
    ['domicilio', 'El domicilio fiscal es obligatorio.'],
    ['municipio', 'El municipio es obligatorio.'],
  ];
  for (const [campo, mensaje] of obligatorios) {
    if (vacio(datos[campo])) errores.push({ campo, mensaje });
  }
  if (!vacio(datos.nif) && !esNifValido(datos.nif)) {
    errores.push({ campo: 'nif', mensaje: 'El NIF no es válido.' }); // Req 1.5
  }
  // Req 2.10, 2.11: un único error por campo
  if (vacio(datos.codigoPostal)) {
    errores.push({ campo: 'codigoPostal', mensaje: 'El código postal es obligatorio.' });
  } else if (!esCodigoPostalValido(String(datos.codigoPostal).trim())) {
    errores.push({ campo: 'codigoPostal', mensaje: 'El código postal debe tener exactamente 5 dígitos.' });
  }
  if (vacio(datos.provincia)) {
    errores.push({ campo: 'provincia', mensaje: 'La provincia es obligatoria.' });
  }
  return errores;
}

// Req 3.6, 3.7, 3.8, 3.9, 3.10, 5.4
export function validarDonante(datos = {}, donantes = [], idPropio = null) {
  const errores = [];
  const obligatorio = (campo, mensaje) => {
    if (vacio(datos[campo])) errores.push({ campo, mensaje });
  };

  const tipoValido = datos.tipo === 'fisica' || datos.tipo === 'juridica';
  if (!tipoValido) {
    errores.push({ campo: 'tipo', mensaje: 'Selecciona si es persona física o jurídica.' });
  } else if (datos.tipo === 'fisica') {
    obligatorio('nombre', 'El nombre es obligatorio.');
    obligatorio('apellidos', 'Los apellidos son obligatorios.');
  } else {
    obligatorio('razonSocial', 'La razón social es obligatoria.');
  }

  // Req 3.6, 3.7, 3.8, 3.10: un único error por el campo NIF
  if (vacio(datos.nif)) {
    errores.push({ campo: 'nif', mensaje: 'El NIF es obligatorio.' });
  } else if (!esNifValido(datos.nif)) {
    errores.push({ campo: 'nif', mensaje: 'El NIF no es válido.' });
  } else {
    const clase = clasificarNif(datos.nif);
    if (tipoValido && datos.tipo === 'fisica' && clase === 'CIF') {
      errores.push({ campo: 'nif', mensaje: 'Incoherencia entre tipo y NIF: una persona física no puede tener un CIF.' });
    } else if (tipoValido && datos.tipo === 'juridica' && (clase === 'DNI' || clase === 'NIE')) {
      errores.push({ campo: 'nif', mensaje: 'Incoherencia entre tipo y NIF: una persona jurídica no puede tener un DNI o NIE.' });
    } else {
      const nif = normalizarNif(datos.nif);
      const repetido = donantes.some(
        (d) => !d.anonimizado && d.id !== idPropio && normalizarNif(d.nif) === nif,
      );
      if (repetido) errores.push({ campo: 'nif', mensaje: 'El NIF ya existe en otro donante.' });
    }
  }

  obligatorio('direccion', 'La dirección es obligatoria.');
  // Req 3.9
  if (vacio(datos.codigoPostal)) {
    errores.push({ campo: 'codigoPostal', mensaje: 'El código postal es obligatorio.' });
  } else if (!esCodigoPostalValido(datos.codigoPostal)) {
    errores.push({ campo: 'codigoPostal', mensaje: 'El código postal debe tener exactamente 5 dígitos.' });
  }
  obligatorio('municipio', 'El municipio es obligatorio.');
  obligatorio('provincia', 'La provincia es obligatoria.');

  // Req 5.4: el consentimiento es obligatorio solo en el alta
  if (!idPropio && datos.consentimiento !== true) {
    errores.push({ campo: 'consentimiento', mensaje: 'Debes marcar el consentimiento para guardar el donante.' });
  }
  return errores;
}

// Importe en texto ('1.234,56', '1234.56') o número; true si es > 0 con como máximo 2 decimales
function importeValido(valor) {
  if (typeof valor === 'number') {
    return Number.isFinite(valor) && valor > 0 && Math.abs(valor * 100 - Math.round(valor * 100)) < 1e-9;
  }
  if (typeof valor !== 'string') return false;
  const t = valor.trim().replace(/\s|€/g, '');
  let normal;
  if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(t)) normal = t.replace(/\./g, '').replace(',', '.');
  else if (/^\d+(,\d+)?$/.test(t)) normal = t.replace(',', '.');
  else if (/^\d+(\.\d+)?$/.test(t)) normal = t;
  else return false;
  const [, dec = ''] = normal.split('.');
  return dec.length <= 2 && Number(normal) > 0;
}

// Req 6.5, 6.6, 6.7. Acepta `importeCentimos` (entero) o `importe` (texto o número).
export function validarDonacion(datos = {}, donantes = [], hoyIso = '') {
  const errores = [];
  if (vacio(datos.idDonante) || !donantes.some((d) => d.id === datos.idDonante)) {
    errores.push({ campo: 'idDonante', mensaje: 'Selecciona un donante.' }); // Req 6.6
  }
  if (vacio(datos.fecha)) {
    errores.push({ campo: 'fecha', mensaje: 'La fecha es obligatoria.' }); // Req 6.6
  } else if (!/^\d{4}-\d{2}-\d{2}$/.test(datos.fecha) || Number.isNaN(Date.parse(datos.fecha))) {
    errores.push({ campo: 'fecha', mensaje: 'La fecha no es válida.' });
  } else if (hoyIso && datos.fecha > hoyIso) {
    errores.push({ campo: 'fecha', mensaje: 'La fecha no puede ser posterior a hoy.' }); // Req 6.7
  }
  // Req 6.5
  const hayCentimos = datos.importeCentimos !== undefined && datos.importeCentimos !== null;
  const okImporte = hayCentimos
    ? Number.isInteger(datos.importeCentimos) && datos.importeCentimos > 0
    : importeValido(datos.importe);
  if (!okImporte) {
    errores.push({ campo: 'importe', mensaje: 'El importe debe ser un número mayor que cero con un máximo de dos decimales.' });
  }
  if (vacio(datos.formaPago) || !FORMAS_PAGO.includes(datos.formaPago)) {
    errores.push({ campo: 'formaPago', mensaje: 'Selecciona una forma de pago.' }); // Req 6.6
  }
  return errores;
}
