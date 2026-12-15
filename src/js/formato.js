// Formato de importes, fechas y nombres. Funciones puras, sin DOM.
// Los importes se manejan siempre como céntimos enteros (Req 20.3).

const RE_AGRUPADO = /^\d{1,3}(\.\d{3})+$/;

/**
 * Convierte texto a céntimos enteros.
 * Acepta '1.234,56' (es-ES) y '1234.56'. Devuelve null si el texto no es
 * numérico, tiene más de 2 decimales o el importe es ≤ 0.
 */
// Req 6.4, 6.5, 20.3
export function parsearImporte(texto) {
  if (typeof texto !== 'string') return null;
  let t = texto.trim().replace(/\s*€$/, '').trim();
  if (t === '') return null;

  let parteEntera;
  let parteDecimal = '';

  if (t.includes(',')) {
    // Formato es-ES: el punto agrupa miles y la coma separa decimales.
    const partes = t.split(',');
    if (partes.length !== 2) return null;
    parteEntera = partes[0];
    parteDecimal = partes[1];
    if (parteEntera.includes('.')) {
      if (!RE_AGRUPADO.test(parteEntera)) return null;
      parteEntera = parteEntera.replace(/\./g, '');
    }
  } else if (RE_AGRUPADO.test(t)) {
    // '1.234' o '1.234.567': miles es-ES sin decimales.
    parteEntera = t.replace(/\./g, '');
  } else {
    // '1234' o '1234.56': punto como separador decimal.
    const partes = t.split('.');
    if (partes.length > 2) return null;
    parteEntera = partes[0];
    parteDecimal = partes[1] ?? '';
  }

  if (!/^\d+$/.test(parteEntera)) return null;
  if (parteDecimal !== '' && !/^\d+$/.test(parteDecimal)) return null;
  if (parteDecimal.length > 2) return null; // Req 6.5

  const centimos = Number(parteEntera) * 100 + Number(parteDecimal.padEnd(2, '0'));
  if (!Number.isSafeInteger(centimos) || centimos <= 0) return null; // Req 6.5
  return centimos;
}

/**
 * 123456 → '1.234,56' (sin símbolo; apto para ida y vuelta con parsearImporte).
 */
// Req 20.3
export function formatearImporteSinSimbolo(centimos) {
  const negativo = centimos < 0;
  const abs = Math.abs(Math.trunc(centimos));
  const euros = Math.floor(abs / 100);
  const cents = String(abs % 100).padStart(2, '0');
  const eurosAgrupados = String(euros).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${negativo ? '-' : ''}${eurosAgrupados},${cents}`;
}

/**
 * 123456 → '1.234,56 €'
 */
// Req 20.3
export function formatearImporte(centimos) {
  return `${formatearImporteSinSimbolo(centimos)} €`;
}

function fechaValida(a, m, d) {
  const f = new Date(Date.UTC(a, m - 1, d));
  return f.getUTCFullYear() === a && f.getUTCMonth() === m - 1 && f.getUTCDate() === d;
}

/**
 * 'AAAA-MM-DD' → 'dd/mm/aaaa'. Devuelve '' si la entrada no es una fecha válida.
 */
// Req 20.4
export function isoAFechaEs(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(typeof iso === 'string' ? iso : '');
  if (!m || !fechaValida(+m[1], +m[2], +m[3])) return '';
  return `${m[3]}/${m[2]}/${m[1]}`;
}

/**
 * 'dd/mm/aaaa' → 'AAAA-MM-DD'. Devuelve null si el texto no es una fecha válida.
 */
// Req 20.4
export function fechaEsAIso(texto) {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(typeof texto === 'string' ? texto.trim() : '');
  if (!m || !fechaValida(+m[3], +m[2], +m[1])) return null;
  return `${m[3]}-${m[2]}-${m[1]}`;
}

/**
 * Física: 'Nombre Apellidos'. Jurídica: razón social.
 */
// Req 6.4
export function nombreCompleto(donante) {
  if (!donante) return '';
  if (donante.tipo === 'juridica') return (donante.razonSocial ?? '').trim();
  return [donante.nombre, donante.apellidos]
    .map((p) => (p ?? '').trim())
    .filter(Boolean)
    .join(' ');
}

/**
 * 'Dirección, CP Municipio (Provincia)'. Recorta cada parte, omite las vacías
 * y trata undefined/null como vacías. Devuelve '' si todas están vacías.
 */
// Req 2.4, 2.5
export function domicilioCompleto({ direccion, codigoPostal, municipio, provincia } = {}) {
  const limpia = (v) => (typeof v === 'string' ? v.trim() : v == null ? '' : String(v).trim());
  const dir = limpia(direccion);
  const cp = limpia(codigoPostal);
  const mun = limpia(municipio);
  const prov = limpia(provincia);
  const localidad = [cp, mun, prov ? `(${prov})` : ''].filter(Boolean).join(' ');
  return [dir, localidad].filter(Boolean).join(', ');
}
