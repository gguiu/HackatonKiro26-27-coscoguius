// Dominio de la Ficha de la entidad. Función pura: no modifica su entrada.

import { normalizarNif, validarEntidad } from './validaciones.js';

const texto = (valor) => String(valor ?? '').trim();

// Req 1.1, 1.2, 1.4, 1.5, 11.4
// Devuelve { ok, estado, errores }. Con errores, `estado` es el mismo objeto recibido.
// Al guardar, conserva el resto del estado, incluido `indicadorDemo` (Req 11.4).
export function guardarEntidad(estado, datos = {}) {
  const errores = validarEntidad(datos);
  if (errores.length > 0) {
    return { ok: false, estado, errores };
  }
  const entidad = {
    denominacion: texto(datos.denominacion),
    nif: normalizarNif(datos.nif),
    domicilio: texto(datos.domicilio),
    codigoPostal: texto(datos.codigoPostal),
    municipio: texto(datos.municipio),
    provincia: texto(datos.provincia),
    acogidaLey49: datos.acogidaLey49 === true,
  };
  return { ok: true, estado: { ...estado, entidad }, errores: [] };
}
