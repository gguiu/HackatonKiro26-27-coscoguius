// Cálculos del resumen de la vista Inicio. Funciones puras: no modifican su entrada.

import { PROYECTOS, filtrarDonaciones } from './donaciones.js';

// Req 6.2, 6.3, 6.4, 6.5: año de una fecha ISO ('2026-05-05' -> 2026)
export function anioDe(iso) {
  return Number.parseInt(String(iso ?? '').slice(0, 4), 10);
}

function donacionesDelAnio(estado, anio) {
  return (estado.donaciones ?? []).filter((d) => anioDe(d.fecha) === anio);
}

// Req 6.2, 6.3, 6.4, 6.5, 6.9: total (con o sin proyecto), donaciones, donantes distintos y certificados del año
export function resumenAnual(estado, anio) {
  const delAnio = donacionesDelAnio(estado, anio);
  return {
    totalCentimos: delAnio.reduce((suma, d) => suma + d.importeCentimos, 0),
    donaciones: delAnio.length,
    donantes: new Set(delAnio.map((d) => d.idDonante)).size,
    certificados: (estado.certificados ?? []).filter((c) => c.anio === anio).length,
  };
}

// Req 6.7, 6.8, 6.9: importe y porcentaje por proyecto, en el orden de PROYECTOS; sin proyecto se excluye
export function resumenProyectos(estado, anio) {
  const delAnio = donacionesDelAnio(estado, anio);
  const importes = PROYECTOS.map((proyecto) => ({
    proyecto,
    importeCentimos: delAnio
      .filter((d) => d.proyecto === proyecto)
      .reduce((suma, d) => suma + d.importeCentimos, 0),
  }));
  const total = importes.reduce((suma, p) => suma + p.importeCentimos, 0);
  return importes.map((p) => ({
    ...p,
    porcentaje: total === 0 ? 0 : Math.round((100 * p.importeCentimos) / total),
  }));
}

// Req 7.1: las n donaciones más recientes por fecha descendente
export function ultimasDonaciones(estado, n = 5) {
  return filtrarDonaciones(estado, null).slice(0, n);
}
