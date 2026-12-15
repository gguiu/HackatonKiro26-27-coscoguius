// Dominio de donantes: alta, edición, borrado, anonimización y exportación.
// Funciones puras: (estado, entrada) → { ok, estado, errores }. Nunca modifican su entrada.

import { normalizarNif, validarDonante } from './validaciones.js';

export const MOTIVO_LEGAL_FISCAL =
  'No se puede borrar un donante con donaciones: sus datos y donaciones se conservan por obligación legal fiscal (certificados de donación y modelo 182).';
export const ALTERNATIVAS_BLOQUEO = ['exportar', 'anonimizar'];
export const TEXTO_ANONIMIZADO = 'Donante anonimizado';
export const NIF_ANONIMIZADO = 'ANONIMIZADO';
export const VALOR_GENERICO = '—';

const CAMPOS_TEXTO = ['direccion', 'codigoPostal', 'municipio', 'provincia'];

function generarId() {
  return globalThis.crypto.randomUUID();
}

function fallo(estado, errores, extra = {}) {
  return { ok: false, estado, errores, ...extra };
}

function noEncontrado(estado) {
  return fallo(estado, [{ campo: 'id', mensaje: 'El donante no existe.' }]);
}

// Req 3.1, 3.11: construye el donante solo con los campos permitidos
function construirDonante(datos, id, previo) {
  const t = (v) => String(v ?? '').trim();
  const donante = { id, tipo: datos.tipo };
  if (datos.tipo === 'fisica') {
    donante.nombre = t(datos.nombre);
    donante.apellidos = t(datos.apellidos);
  } else {
    donante.razonSocial = t(datos.razonSocial);
  }
  donante.nif = normalizarNif(datos.nif);
  for (const campo of CAMPOS_TEXTO) donante[campo] = t(datos[campo]);
  // Req 5.5: en edición se conserva el consentimiento existente salvo que se indique otro
  donante.consentimiento = previo
    ? (typeof datos.consentimiento === 'boolean' ? datos.consentimiento : previo.consentimiento === true)
    : datos.consentimiento === true;
  donante.anonimizado = false;
  return donante;
}

// Req 3.4, 3.5, 5.4: alta (sin datos.id) y edición (con datos.id)
export function guardarDonante(estado, datos = {}) {
  const donantes = estado.donantes ?? [];
  const idPropio = datos.id ?? null;
  const previo = idPropio ? donantes.find((d) => d.id === idPropio) : null;
  if (idPropio && !previo) return noEncontrado(estado);
  if (previo?.anonimizado) {
    return fallo(estado, [{ campo: 'id', mensaje: 'Un donante anonimizado no se puede editar.' }]);
  }

  const errores = validarDonante(datos, donantes, idPropio);
  if (errores.length > 0) return fallo(estado, errores);

  const donante = construirDonante(datos, idPropio ?? generarId(), previo);
  const nuevos = previo
    ? donantes.map((d) => (d.id === idPropio ? donante : d))
    : [...donantes, donante];
  return { ok: true, estado: { ...estado, donantes: nuevos }, errores: [], donante };
}

// Req 4.3, 4.4, 4.6, 4.7, 4.8: el borrado se bloquea si el donante tiene donaciones
export function borrarDonante(estado, id) {
  const donantes = estado.donantes ?? [];
  if (!donantes.some((d) => d.id === id)) return noEncontrado(estado);
  if ((estado.donaciones ?? []).some((d) => d.idDonante === id)) {
    return fallo(
      estado,
      [{ campo: 'id', mensaje: MOTIVO_LEGAL_FISCAL }],
      { motivo: 'tiene-donaciones', mensaje: MOTIVO_LEGAL_FISCAL, alternativas: [...ALTERNATIVAS_BLOQUEO] },
    );
  }
  return { ok: true, estado: { ...estado, donantes: donantes.filter((d) => d.id !== id) }, errores: [] };
}

// Req 4.11: sustituye los datos personales y conserva las donaciones
export function anonimizarDonante(estado, id) {
  const donantes = estado.donantes ?? [];
  const previo = donantes.find((d) => d.id === id);
  if (!previo) return noEncontrado(estado);

  const anonimo = {
    id: previo.id,
    tipo: previo.tipo,
    nif: NIF_ANONIMIZADO,
    consentimiento: previo.consentimiento,
    anonimizado: true,
  };
  if (previo.tipo === 'fisica') {
    anonimo.nombre = TEXTO_ANONIMIZADO;
    anonimo.apellidos = TEXTO_ANONIMIZADO;
  } else {
    anonimo.razonSocial = TEXTO_ANONIMIZADO;
  }
  for (const campo of CAMPOS_TEXTO) anonimo[campo] = VALOR_GENERICO;

  return {
    ok: true,
    estado: { ...estado, donantes: donantes.map((d) => (d.id === id ? anonimo : d)) },
    errores: [],
  };
}

// Req 4.9: objeto serializable con el donante, sus donaciones y sus certificados
export function exportarDonante(estado, id) {
  const donante = (estado.donantes ?? []).find((d) => d.id === id);
  if (!donante) return noEncontrado(estado);
  const donaciones = (estado.donaciones ?? []).filter((d) => d.idDonante === id);
  const ids = new Set(donaciones.map((d) => d.id));
  const certificados = (estado.certificados ?? []).filter((c) => ids.has(c.idDonacion));
  const datos = structuredClone({ donante, donaciones, certificados });
  return { ok: true, estado, errores: [], datos, json: JSON.stringify(datos, null, 2) };
}
