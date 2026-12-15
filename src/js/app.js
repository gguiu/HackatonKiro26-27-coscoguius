// app.js: arranque, router por hash y contexto compartido de las vistas.
// Req 13.2, 13.3, 13.4, 15.2, 20.2, 20.6.
import { cargarEstado, guardarEstado } from './almacenamiento.js';
import { arrancar, restablecerDemo } from './demo.js';
import { anunciar } from './ui.js';
import * as inicio from './vistas/inicio.js';
import * as entidad from './vistas/entidad.js';
import * as donantes from './vistas/donantes.js';
import * as donaciones from './vistas/donaciones.js';
import * as certificado from './vistas/certificado.js';
import * as demo from './vistas/demo.js';
import {
  renderAvisoLegal,
  renderPrivacidad,
  TITULO_AVISO_LEGAL,
  TITULO_PRIVACIDAD,
} from './vistas/legal.js';

const URL_DEMO = '../data/demo.json';
const RUTA_POR_DEFECTO = '#/inicio';
const NOMBRE_APP = 'Fundación Lince del Somontano';

const RUTAS = {
  inicio: { titulo: inicio.TITULO, render: inicio.render },
  entidad: { titulo: entidad.TITULO, render: entidad.render },
  donantes: { titulo: donantes.TITULO, render: donantes.render },
  donaciones: { titulo: donaciones.TITULO, render: donaciones.render },
  certificado: { titulo: certificado.TITULO, render: certificado.render },
  demo: { titulo: demo.TITULO, render: demo.render },
  'aviso-legal': { titulo: TITULO_AVISO_LEGAL, render: renderAvisoLegal },
  privacidad: { titulo: TITULO_PRIVACIDAD, render: renderPrivacidad },
};

let estado = null;
let errorAlmacen = null; // { error, mensaje } si el almacén no se puede usar

// Fecha local AAAA-MM-DD (no UTC).
export function hoyIso() {
  const d = new Date();
  const dos = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`;
}

// '#/certificado/abc' → { nombre: 'certificado', parametros: ['abc'] }
export function analizarHash(hash) {
  const limpio = String(hash || '').replace(/^#\/?/, '').replace(/\/+$/, '');
  if (limpio === '') return { nombre: '', parametros: [] };
  const [nombre, ...resto] = limpio.split('/');
  const parametros = resto.map((p) => {
    try {
      return decodeURIComponent(p);
    } catch {
      return p;
    }
  });
  return { nombre, parametros };
}

function navegar(hash) {
  if (window.location.hash === hash) renderizar();
  else window.location.hash = hash;
}

function recargarEstado() {
  const r = cargarEstado();
  if (!r.ok) {
    errorAlmacen = { error: r.error, mensaje: mensajeAlmacen(r.error) };
    return r;
  }
  estado = r.estado;
  errorAlmacen = null;
  return r;
}

function actualizarEstado(nuevo) {
  const r = guardarEstado(nuevo);
  if (r.ok) estado = nuevo;
  return r.ok ? { ok: true } : { ok: false, error: r.error };
}

const ctx = {
  obtenerEstado: () => estado,
  actualizarEstado,
  recargarEstado,
  navegar,
  anunciar,
  hoyIso,
  parametros: [],
};

function mensajeAlmacen(error) {
  if (error === 'corrupto') {
    return 'Los datos guardados en este navegador están dañados y no se pueden leer.';
  }
  if (error === 'no-disponible') {
    return 'Este navegador no permite guardar datos (almacenamiento no disponible). Revisa que no esté bloqueado o en modo privado.';
  }
  return 'No se pudieron cargar los datos de la aplicación.';
}

function marcarNavegacion(nombre) {
  for (const a of document.querySelectorAll('nav a')) {
    const destino = analizarHash(a.getAttribute('href')).nombre;
    if (destino === nombre) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  }
}

function enfocarH1(main) {
  const h1 = main.querySelector('h1');
  if (!h1) return;
  if (!h1.hasAttribute('tabindex')) h1.setAttribute('tabindex', '-1');
  h1.focus();
}

function pintarErrorAlmacen(main) {
  main.replaceChildren();
  document.title = `Error · ${NOMBRE_APP}`;
  marcarNavegacion(null);

  const h1 = document.createElement('h1');
  h1.textContent = 'No se pueden cargar los datos';
  const alerta = document.createElement('div');
  alerta.setAttribute('role', 'alert');
  const p = document.createElement('p');
  p.textContent = errorAlmacen.mensaje;
  alerta.appendChild(p);

  const boton = document.createElement('button');
  boton.type = 'button';
  boton.textContent = 'Restablecer datos de demo';
  boton.addEventListener('click', async () => {
    boton.disabled = true;
    const r = await restablecerDemo(URL_DEMO);
    if (r.ok) {
      recargarEstado();
      renderizar();
      anunciar('Datos de demo restablecidos.');
    } else {
      boton.disabled = false;
      const aviso = document.createElement('p');
      aviso.setAttribute('role', 'alert');
      aviso.textContent = r.mensaje || 'No se pudieron restablecer los datos de demo.';
      alerta.appendChild(aviso);
    }
  });
  main.append(h1, alerta, boton);
  enfocarH1(main);
}

function renderizar() {
  const main = document.getElementById('contenido');
  if (!main) return;
  if (errorAlmacen || !estado) {
    pintarErrorAlmacen(main);
    return;
  }

  const { nombre, parametros } = analizarHash(window.location.hash);
  let ruta = RUTAS[nombre];
  let desconocida = false;
  let activa = nombre;
  if (nombre === '') {
    ruta = RUTAS.inicio;
    activa = 'inicio';
  } else if (!ruta) {
    ruta = RUTAS.inicio;
    activa = 'inicio';
    desconocida = true;
  }

  ctx.parametros = desconocida ? [] : parametros;
  main.replaceChildren();
  ruta.render(main, ctx);

  if (desconocida) {
    const aviso = document.createElement('p');
    aviso.className = 'aviso';
    aviso.setAttribute('role', 'alert');
    aviso.textContent = 'La página que buscas no existe. Te mostramos la página de inicio.';
    main.prepend(aviso);
  }

  document.title = `${ruta.titulo} · ${NOMBRE_APP}`;
  marcarNavegacion(activa);
  enfocarH1(main);
}

async function iniciar() {
  const r = await arrancar(URL_DEMO);
  if (r.ok) {
    estado = r.estado;
    errorAlmacen = null;
  } else {
    const error = r.error === 'no-disponible' || r.error === 'corrupto' ? r.error : 'carga';
    errorAlmacen = { error, mensaje: r.mensaje || mensajeAlmacen(error) };
  }
  if (!window.location.hash) {
    history.replaceState(null, '', RUTA_POR_DEFECTO); // no dispara hashchange
  }
  renderizar();
}

window.addEventListener('hashchange', renderizar);
iniciar();
