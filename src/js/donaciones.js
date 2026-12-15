// Dominio de donaciones. Funciones puras: no modifican su entrada.
// Resultado: { ok, estado, errores } o, si hay bloqueo, { ok:false, estado, bloqueo }.

import { FORMAS_PAGO, validarDonacion } from './validaciones.js';
import { parsearImporte } from './formato.js';

// Req 6.3
export const PROYECTOS = [
  'Lince ibérico',
  'Quebrantahuesos',
  'Recuperación de riberas del Vero',
  'Educación ambiental',
  'Fondo general',
];

// Req 22.6, 22.7: motivo legal fiscal del bloqueo
export const MOTIVO_DONACION_CERTIFICADA =
  'Esta donación tiene un certificado emitido. Por la obligación legal fiscal de conservar y acreditar las donaciones certificadas (Ley 49/2002), no puede modificarse ni borrarse.';

function certificadoDe(estado, idDonacion) {
  return (estado.certificados ?? []).find((c) => c.idDonacion === idDonacion) ?? null;
}

function bloqueoPorCertificado(estado, certificado) {
  return {
    ok: false,
    estado,
    errores: [],
    bloqueo: {
      motivo: 'certificado-emitido',
      numeroCertificado: certificado.numero,
      mensaje: `${MOTIVO_DONACION_CERTIFICADA} Número de certificado: ${certificado.numero}.`,
    },
  };
}

function nuevoId() {
  return globalThis.crypto.randomUUID();
}

// Req 6.4: céntimos enteros a partir de `importeCentimos` o de `importe` (texto o número)
function aCentimos(datos) {
  if (datos.importeCentimos !== undefined && datos.importeCentimos !== null) {
    return Number.isInteger(datos.importeCentimos) ? datos.importeCentimos : null;
  }
  const texto = typeof datos.importe === 'number' ? String(datos.importe) : datos.importe;
  return parsearImporte(texto);
}

// Req 6.1, 6.2, 6.3, 6.4, 6.9, 22.1, 22.2, 22.6
// Alta si `datos.id` no existe en el estado; edición si existe. Solo se copian campos permitidos
// (sin cuenta ni tarjeta, Req 6.9).
export function guardarDonacion(estado, datos = {}, hoyIso = '') {
  const donaciones = estado.donaciones ?? [];
  const existente = datos.id ? donaciones.find((d) => d.id === datos.id) : null;

  if (existente) {
    const cert = certificadoDe(estado, existente.id);
    if (cert) return bloqueoPorCertificado(estado, cert); // Req 22.6
  }

  const errores = validarDonacion(datos, estado.donantes ?? [], hoyIso);
  const centimos = aCentimos(datos);
  if (centimos === null || centimos <= 0) {
    if (!errores.some((e) => e.campo === 'importe')) {
      errores.push({ campo: 'importe', mensaje: 'El importe debe ser un número mayor que cero con un máximo de dos decimales.' });
    }
  }
  const proyecto = datos.proyecto === undefined || datos.proyecto === null || datos.proyecto === '' ? null : datos.proyecto;
  if (proyecto !== null && !PROYECTOS.includes(proyecto)) {
    errores.push({ campo: 'proyecto', mensaje: 'Selecciona un proyecto de la lista o ninguno.' }); // Req 6.3
  }
  if (!FORMAS_PAGO.includes(datos.formaPago) && !errores.some((e) => e.campo === 'formaPago')) {
    errores.push({ campo: 'formaPago', mensaje: 'Selecciona una forma de pago.' }); // Req 6.2
  }
  if (errores.length > 0) return { ok: false, estado, errores }; // Req 22.2

  const donacion = {
    id: existente ? existente.id : nuevoId(),
    idDonante: datos.idDonante,
    fecha: datos.fecha,
    importeCentimos: centimos,
    formaPago: datos.formaPago,
    proyecto,
  };
  const nuevas = existente
    ? donaciones.map((d) => (d.id === existente.id ? donacion : d)) // Req 22.1
    : [...donaciones, donacion];
  return { ok: true, estado: { ...estado, donaciones: nuevas }, errores: [], donacion };
}

// Req 22.4, 22.7
export function borrarDonacion(estado, id) {
  const donaciones = estado.donaciones ?? [];
  if (!donaciones.some((d) => d.id === id)) {
    return { ok: false, estado, errores: [{ campo: 'id', mensaje: 'La donación no existe.' }] };
  }
  const cert = certificadoDe(estado, id);
  if (cert) return bloqueoPorCertificado(estado, cert); // Req 22.7
  return {
    ok: true,
    estado: { ...estado, donaciones: donaciones.filter((d) => d.id !== id) },
    errores: [],
  };
}

// Req 7.3, 7.4, 7.7: filtra por donante (o todas si es null/vacío), por fecha descendente
export function filtrarDonaciones(estado, idDonante = null) {
  const todas = estado.donaciones ?? [];
  const lista = idDonante ? todas.filter((d) => d.idDonante === idDonante) : [...todas];
  return lista.sort((a, b) => (a.fecha < b.fecha ? 1 : a.fecha > b.fecha ? -1 : 0));
}
