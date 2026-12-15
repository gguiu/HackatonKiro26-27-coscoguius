// Datos de demostración: carga, restablecimiento y arranque.
// El fetch y el almacén se inyectan por el segundo parámetro `{ fetch, almacen }`
// para poder probar el módulo en Node. Si no se pasan, se usan los globales.
import { cargarEstado, estadoVacio, guardarEstado, VERSION_ESQUEMA } from './almacenamiento.js';

const esObjetoPlano = (v) => typeof v === 'object' && v !== null && !Array.isArray(v);

// Comprueba la forma mínima de data/demo.json.
function tieneFormaDemo(datos) {
  return (
    esObjetoPlano(datos) &&
    esObjetoPlano(datos.entidad) &&
    Array.isArray(datos.donantes) &&
    Array.isArray(datos.donaciones) &&
    datos.donantes.every(esObjetoPlano) &&
    datos.donaciones.every(esObjetoPlano)
  );
}

// Req 15.2, 16.7: descarga y valida la demo. No toca el almacén.
// → { ok: true, estado } | { ok: false, error: 'fetch' | 'forma', mensaje }
export async function cargarDemo(urlJson, { fetch: fetchInyectado } = {}) {
  const hacerFetch = fetchInyectado ?? globalThis.fetch;
  if (typeof hacerFetch !== 'function') {
    return { ok: false, error: 'fetch', mensaje: 'No se pudo cargar los datos de demo: fetch no disponible.' };
  }

  let datos;
  try {
    const respuesta = await hacerFetch(urlJson);
    if (!respuesta || !respuesta.ok) {
      const codigo = respuesta ? ` (HTTP ${respuesta.status})` : '';
      return { ok: false, error: 'fetch', mensaje: `No se pudo cargar los datos de demo${codigo}.` };
    }
    datos = await respuesta.json();
  } catch (e) {
    const motivo = e && e.message ? `: ${e.message}` : '.';
    return { ok: false, error: 'fetch', mensaje: `No se pudo cargar los datos de demo${motivo}` };
  }

  if (!tieneFormaDemo(datos)) {
    return { ok: false, error: 'forma', mensaje: 'Los datos de demo no tienen la forma esperada.' };
  }

  // Req 11.6, 16.3: la demo siempre arranca sin certificados ni contadores y con la marca activa.
  const estado = {
    ...estadoVacio(),
    version: VERSION_ESQUEMA,
    inicializado: true,
    indicadorDemo: true,
    entidad: datos.entidad,
    donantes: datos.donantes,
    donaciones: datos.donaciones,
    certificados: [],
    contadores: {},
  };
  return { ok: true, estado };
}

// Carga y guarda un estado de demo. Si falla algo, el almacén no cambia.
async function cargarYGuardar(urlJson, opciones = {}) {
  const carga = await cargarDemo(urlJson, opciones);
  if (!carga.ok) return carga;
  const guardado = guardarEstado(carga.estado, opciones.almacen);
  if (!guardado.ok) {
    return { ok: false, error: guardado.error, mensaje: 'No se pudo guardar el estado de demo.' };
  }
  return { ok: true, estado: carga.estado };
}

// Req 16.3, 16.4, 16.7, 21.8: sustituye todo el estado por la demo.
// Ante fallo de fetch o forma inválida conserva los datos actuales.
export async function restablecerDemo(urlJson, opciones = {}) {
  return cargarYGuardar(urlJson, opciones);
}

// Req 21.3, 21.4, 21.7: estado vacío, inicializado (no se recarga la demo) y sin marca.
export function empezarConDatosReales(opciones = {}) {
  const estado = { ...estadoVacio(), inicializado: true, indicadorDemo: false };
  const guardado = guardarEstado(estado, opciones.almacen);
  if (!guardado.ok) return { ok: false, error: guardado.error, estado };
  return { ok: true, estado };
}

// Req 15.2, 11.7: carga la demo solo si el almacén nunca se ha inicializado.
// Si el almacén está corrupto o no disponible, no escribe nada y devuelve el error.
export async function arrancar(urlJson, opciones = {}) {
  const cargado = cargarEstado(opciones.almacen);
  if (!cargado.ok) return { ok: false, error: cargado.error };
  if (cargado.estado.inicializado) return { ok: true, estado: cargado.estado, demoCargada: false };
  const resultado = await cargarYGuardar(urlJson, opciones);
  return resultado.ok ? { ...resultado, demoCargada: true } : resultado;
}
