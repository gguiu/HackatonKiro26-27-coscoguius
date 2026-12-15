// Almacenamiento del estado en localStorage (o en un almacén inyectado).
// El estado completo se guarda como un único JSON bajo una clave.

export const CLAVE_ESTADO = 'donaciones-estado';
export const VERSION_ESQUEMA = 1;

// Devuelve el almacén inyectado o localStorage. Devuelve null si no hay ninguno utilizable.
function obtenerAlmacen(almacen) {
  if (almacen) return almacen;
  try {
    return globalThis.localStorage ?? null;
  } catch {
    // El acceso a localStorage puede lanzar (p. ej. cookies bloqueadas).
    return null;
  }
}

// Estado inicial de un almacén nunca usado: inicializado=false permite a arrancar() cargar la demo.
export function estadoVacio() {
  return {
    version: VERSION_ESQUEMA,
    inicializado: false,
    indicadorDemo: false,
    entidad: null,
    donantes: [],
    donaciones: [],
    certificados: [],
    contadores: {},
  };
}

function esObjetoPlano(valor) {
  return typeof valor === 'object' && valor !== null && !Array.isArray(valor);
}

// Comprueba la forma mínima del estado para detectar datos corruptos.
function tieneFormaValida(estado) {
  return (
    esObjetoPlano(estado) &&
    estado.version === VERSION_ESQUEMA &&
    typeof estado.inicializado === 'boolean' &&
    typeof estado.indicadorDemo === 'boolean' &&
    (estado.entidad === null || esObjetoPlano(estado.entidad)) &&
    Array.isArray(estado.donantes) &&
    Array.isArray(estado.donaciones) &&
    Array.isArray(estado.certificados) &&
    esObjetoPlano(estado.contadores)
  );
}

// Req 20.2, 20.6: carga el estado guardado.
// Sin clave guardada devuelve el estado vacío (no inicializado).
// → { ok: true, estado } | { ok: false, error: 'no-disponible' | 'corrupto' }
export function cargarEstado(almacen) {
  const lugar = obtenerAlmacen(almacen);
  if (!lugar) return { ok: false, error: 'no-disponible' };

  let texto;
  try {
    texto = lugar.getItem(CLAVE_ESTADO);
  } catch {
    return { ok: false, error: 'no-disponible' };
  }
  if (texto === null || texto === undefined) {
    return { ok: true, estado: estadoVacio() };
  }

  let estado;
  try {
    estado = JSON.parse(texto);
  } catch {
    return { ok: false, error: 'corrupto' };
  }
  if (!tieneFormaValida(estado)) return { ok: false, error: 'corrupto' };
  return { ok: true, estado };
}

// Req 20.1, 20.6: guarda el estado completo de una vez.
// → { ok: true } | { ok: false, error: 'no-disponible' | 'cuota' | 'invalido' }
export function guardarEstado(estado, almacen) {
  const lugar = obtenerAlmacen(almacen);
  if (!lugar) return { ok: false, error: 'no-disponible' };
  if (!tieneFormaValida(estado)) return { ok: false, error: 'invalido' };

  try {
    lugar.setItem(CLAVE_ESTADO, JSON.stringify(estado));
  } catch (e) {
    const cuota = e && (e.name === 'QuotaExceededError' || e.name === 'NS_ERROR_DOM_QUOTA_REACHED');
    return { ok: false, error: cuota ? 'cuota' : 'no-disponible' };
  }
  return { ok: true };
}
