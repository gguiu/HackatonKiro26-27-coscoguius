// Dominio de certificados: condiciones de emisión y numeración correlativa.
// Funciones puras: nunca modifican su entrada.

import { esNifValido } from './validaciones.js';
import { nombreCompleto, formatearImporte, isoAFechaEs, domicilioCompleto } from './formato.js';

export const VISTA_ENTIDAD = '#/entidad';
export const VISTA_DONANTES = '#/donantes';
export const VISTA_DONACIONES = '#/donaciones';

const vacio = (v) => v === undefined || v === null || String(v).trim() === '';

function falta(etiqueta, vista) {
  return { etiqueta, vista };
}

// Req 9.1, 9.2, 9.3, 9.5, 9.6
export function comprobarEmision(estado, idDonacion) {
  const donacion = (estado.donaciones ?? []).find((d) => d.id === idDonacion);
  if (!donacion) {
    return { ok: false, faltas: [falta('La donación no existe', VISTA_DONACIONES)] };
  }
  const donante = (estado.donantes ?? []).find((d) => d.id === donacion.idDonante);
  const faltas = [];

  // Entidad
  const e = estado.entidad ?? null;
  if (vacio(e?.denominacion)) faltas.push(falta('Denominación de la entidad', VISTA_ENTIDAD));
  if (vacio(e?.nif)) faltas.push(falta('NIF de la entidad', VISTA_ENTIDAD));
  else if (!esNifValido(e.nif)) faltas.push(falta('El NIF de la entidad no es válido', VISTA_ENTIDAD));
  if (vacio(e?.municipio)) faltas.push(falta('Municipio de la entidad', VISTA_ENTIDAD));
  if (vacio(e?.domicilio) || vacio(e?.codigoPostal) || vacio(e?.provincia)) {
    faltas.push(falta('Domicilio fiscal de la entidad', VISTA_ENTIDAD));
  }
  if (e?.acogidaLey49 !== true) {
    faltas.push(falta('La entidad debe estar acogida al régimen fiscal de la Ley 49/2002', VISTA_ENTIDAD));
  }

  // Donante
  if (!donante) {
    faltas.push(falta('Donante de la donación', VISTA_DONANTES));
  } else if (donante.anonimizado === true) {
    faltas.push(falta('Los datos del donante fueron anonimizados: no se pueden emitir certificados nuevos', VISTA_DONANTES));
  } else {
    const sinNombre = donante.tipo === 'juridica'
      ? vacio(donante.razonSocial)
      : vacio(donante.nombre) || vacio(donante.apellidos);
    if (sinNombre || vacio(nombreCompleto(donante))) {
      faltas.push(falta(
        donante.tipo === 'juridica' ? 'Razón social del donante' : 'Nombre y apellidos del donante',
        VISTA_DONANTES,
      ));
    }
    if (vacio(donante.nif)) faltas.push(falta('NIF del donante', VISTA_DONANTES));
    else if (!esNifValido(donante.nif)) faltas.push(falta('El NIF del donante no es válido', VISTA_DONANTES));
    if (vacio(donante.direccion) || vacio(donante.codigoPostal) || vacio(donante.municipio) || vacio(donante.provincia)) faltas.push(falta('Domicilio fiscal del donante', VISTA_DONANTES));
  }

  // Donación
  if (vacio(donacion.fecha)) faltas.push(falta('Fecha de la donación', VISTA_DONACIONES));
  if (!Number.isInteger(donacion.importeCentimos) || donacion.importeCentimos <= 0) {
    faltas.push(falta('Importe de la donación', VISTA_DONACIONES));
  }

  return faltas.length === 0 ? { ok: true } : { ok: false, faltas };
}

// Req 10.1–10.6: numeración AAAA-NNNN por año de emisión
export function emitirCertificado(estado, idDonacion, hoyIso) {
  const existente = (estado.certificados ?? []).find((c) => c.idDonacion === idDonacion);
  if (existente) {
    return { ok: true, estado, certificado: existente, faltas: [] };
  }

  const comprobacion = comprobarEmision(estado, idDonacion);
  if (!comprobacion.ok) {
    return { ok: false, estado, certificado: null, faltas: comprobacion.faltas };
  }

  const anioTexto = String(hoyIso).slice(0, 4);
  const contadores = estado.contadores ?? {};
  const siguiente = (Number(contadores[anioTexto]) || 0) + 1;
  const certificado = {
    idDonacion,
    numero: `${anioTexto}-${String(siguiente).padStart(4, '0')}`,
    anio: Number(anioTexto),
    fechaEmision: hoyIso,
  };
  return {
    ok: true,
    estado: {
      ...estado,
      certificados: [...(estado.certificados ?? []), certificado],
      contadores: { ...contadores, [anioTexto]: siguiente },
    },
    certificado,
    faltas: [],
  };
}

export const MARCA_DEMO = 'DOCUMENTO DE DEMOSTRACIÓN — DATOS FICTICIOS — SIN VALIDEZ FISCAL';
export const LOGO_CERTIFICADO = {
  src: 'assets/logo-fundacion.png',
  alt: 'Logotipo de la Fundación Lince del Somontano',
};

// Req 8.1–8.9, 8.11, 11.1, 11.5: modelo de presentación con los textos ya compuestos.
// Devuelve null si la donación o su donante no existen.
export function construirCertificado(estado, idDonacion, { incluirProyecto = false } = {}) {
  const donacion = (estado.donaciones ?? []).find((d) => d.id === idDonacion);
  if (!donacion) return null;
  const donante = (estado.donantes ?? []).find((d) => d.id === donacion.idDonante);
  if (!donante) return null;
  const e = estado.entidad ?? {};
  const emitido = (estado.certificados ?? []).find((c) => c.idDonacion === idDonacion);

  const modelo = {
    logo: { ...LOGO_CERTIFICADO },
    titulo: 'Certificado de donación',
    referenciaLegal: 'Certificado emitido conforme al artículo 24 de la Ley 49/2002, de 23 de diciembre, de régimen fiscal de las entidades sin fines lucrativos y de los incentivos fiscales al mecenazgo.',
    entidad: {
      denominacion: e.denominacion ?? '',
      nif: e.nif ?? '',
      domicilio: domicilioCompleto({
        direccion: e.domicilio,
        codigoPostal: e.codigoPostal,
        municipio: e.municipio,
        provincia: e.provincia,
      }),
    },
    donante: {
      nombre: nombreCompleto(donante),
      nif: donante.nif ?? '',
      domicilio: domicilioCompleto(donante),
    },
    mencionArticulo16: 'La entidad está incluida entre las entidades beneficiarias del mecenazgo reguladas en el artículo 16 de la Ley 49/2002 y acogida al régimen fiscal del Título II de dicha ley.',
    fechaDonacion: isoAFechaEs(donacion.fecha),
    importe: formatearImporte(donacion.importeCentimos),
    caracterIrrevocable: 'La donación tiene carácter irrevocable.',
    numero: emitido?.numero ?? null,
    lugarEmision: e.municipio ?? '',
    fechaEmision: emitido ? isoAFechaEs(emitido.fechaEmision) : '',
    firmaYSello: 'Firma y sello de la entidad',
    proyecto: incluirProyecto === true && donacion.proyecto ? donacion.proyecto : null,
    marcaDemo: estado.indicadorDemo === true ? MARCA_DEMO : null,
  };
  return modelo;
}
