// Vista de inicio: bienvenida, accesos, resumen del año, proyectos, últimas donaciones,
// guía de uso y créditos. Req 5.3, 5.4, 6.1, 6.6, 6.7, 7.2-7.4, 8.1-8.5, 12.6.
// Todo el texto se pinta con createElement/textContent (Req 12.6).

import { resumenAnual, resumenProyectos, ultimasDonaciones, anioDe } from '../resumen.js';
import { formatearImporte, isoAFechaEs, nombreCompleto } from '../formato.js';
import { tablaAdaptable } from '../ui.js';

export const TITULO = 'Inicio';

export const TEXTO_BIENVENIDA =
  'Gestiona las donaciones de la Fundación Lince del Somontano y emite los certificados fiscales en un clic';

const PASOS = ['Da de alta al donante', 'Registra su donación', 'Emite su certificado para Hacienda'];

function el(etiqueta, clase, texto) {
  const e = document.createElement(etiqueta);
  if (clase) e.className = clase;
  if (texto !== undefined) e.textContent = texto;
  return e;
}

function seccion(idTitulo, textoTitulo, clase) {
  const s = el('section', clase);
  s.setAttribute('aria-labelledby', idTitulo);
  const h2 = el('h2', null, textoTitulo);
  h2.id = idTitulo;
  s.appendChild(h2);
  return s;
}

function imagen(src, alt, alto) {
  const img = document.createElement('img');
  img.src = src;
  img.alt = alt;
  img.height = alto;
  img.style.height = `${alto}px`;
  img.style.width = 'auto';
  return img;
}

function pintarBienvenida(contenedor) {
  const s = el('section', 'inicio-bienvenida');
  s.appendChild(el('h1', null, TEXTO_BIENVENIDA));
  contenedor.appendChild(s);
}

function pintarAcciones(contenedor, ctx) {
  const s = el('section', 'inicio-acciones');
  s.setAttribute('aria-label', 'Acciones principales');
  const acciones = [
    ['Registrar donación', '#/donaciones', false],
    ['Nuevo donante', '#/donantes/nuevo', true],
    ['Emitir certificado', '#/donaciones', true],
  ];
  for (const [texto, destino, secundario] of acciones) {
    const b = el('button', secundario ? 'secundario boton-grande' : 'boton-grande', texto);
    b.type = 'button';
    b.addEventListener('click', () => ctx.navegar(destino));
    s.appendChild(b);
  }
  contenedor.appendChild(s);
}

function pintarResumen(contenedor, resumen, anio) {
  const s = seccion('inicio-resumen-titulo', `Resumen de ${anio}`, 'inicio-resumen');
  const lista = el('ul', 'tarjetas-resumen');
  const datos = [
    ['Total recaudado', formatearImporte(resumen.totalCentimos)],
    ['Donantes', String(resumen.donantes)],
    ['Donaciones registradas', String(resumen.donaciones)],
    ['Certificados emitidos', String(resumen.certificados)],
  ];
  for (const [etiqueta, valor] of datos) {
    const li = el('li', 'tarjeta tarjeta-resumen');
    li.append(el('span', 'resumen-valor', valor), el('span', 'resumen-etiqueta', etiqueta));
    lista.appendChild(li);
  }
  s.appendChild(lista);
  contenedor.appendChild(s);
}

function pintarProyectos(contenedor, proyectos, anio) {
  const s = seccion('inicio-proyectos-titulo', `Proyectos de ${anio}`, 'inicio-proyectos');
  const lista = el('ul', 'tarjetas-proyecto');
  proyectos.forEach((p, i) => {
    const li = el('li', 'tarjeta tarjeta-proyecto');
    const idProgreso = `progreso-proyecto-${i}`;
    const nombre = el('h3', null, p.proyecto);
    const importe = el('p', 'proyecto-importe', formatearImporte(p.importeCentimos));
    const progreso = document.createElement('progress');
    progreso.id = idProgreso;
    progreso.max = 100;
    progreso.value = p.porcentaje;
    progreso.setAttribute('aria-label', `Porcentaje del proyecto ${p.proyecto}`);
    progreso.textContent = `${p.porcentaje} %`;
    const porcentaje = el('p', 'proyecto-porcentaje', `${p.porcentaje} %`);
    li.append(nombre, importe, progreso, porcentaje);
    lista.appendChild(li);
  });
  s.appendChild(lista);
  contenedor.appendChild(s);
}

function pintarUltimas(contenedor, estado) {
  const s = seccion('inicio-ultimas-titulo', 'Últimas donaciones', 'inicio-ultimas');
  const ultimas = ultimasDonaciones(estado, 5);
  if (ultimas.length === 0) {
    s.appendChild(el('p', null, 'Todavía no hay donaciones registradas.'));
  } else {
    const porId = new Map((estado.donantes ?? []).map((d) => [d.id, d]));
    s.appendChild(
      tablaAdaptable({
        caption: 'Las cinco donaciones más recientes',
        columnas: [
          { clave: 'fecha', titulo: 'Fecha' },
          { clave: 'donante', titulo: 'Donante' },
          { clave: 'importe', titulo: 'Importe' },
          { clave: 'proyecto', titulo: 'Proyecto' },
        ],
        filas: ultimas.map((d) => ({
          fecha: isoAFechaEs(d.fecha),
          donante: nombreCompleto(porId.get(d.idDonante)),
          importe: formatearImporte(d.importeCentimos),
          proyecto: d.proyecto || 'Ninguno',
        })),
      }),
    );
  }
  contenedor.appendChild(s);
}

function pintarComoFunciona(contenedor) {
  const s = seccion('inicio-como-titulo', '¿Cómo funciona?', 'inicio-como');
  const ol = el('ol', 'pasos');
  PASOS.forEach((texto, i) => {
    const li = el('li');
    li.append(el('span', 'paso-numero', `${i + 1}.`), document.createTextNode(` ${texto}`));
    ol.appendChild(li);
  });
  s.appendChild(ol);
  contenedor.appendChild(s);
}

function pintarCreditos(contenedor) {
  const s = el('section', 'tarjeta-creditos');
  s.setAttribute('aria-label', 'Créditos del proyecto');
  const equipo = el('div', 'creditos-equipo');
  equipo.append(
    imagen('../images/logo-equipo.png', 'Logotipo de CoscoGuius', 64),
    el('p', null, 'Proyecto creado por CoscoGuius'),
  );
  const marco = el('p', null, 'En el marco del Hackathon Kiro AWS × Campus Digital FP × Apser');
  const logos = el('div', 'creditos-logos');
  logos.append(
    imagen('../images/aws-logo.png', 'Logotipo de AWS', 40),
    imagen('../images/cfp-logo.png', 'Logotipo de Campus Digital FP', 40),
    imagen('../images/apser-logo.png', 'Logotipo de Apser', 40),
  );
  s.append(equipo, marco, logos);
  contenedor.appendChild(s);
}

export function render(contenedor, ctx) {
  contenedor.textContent = '';
  const estado = ctx.obtenerEstado();
  const anio = anioDe(ctx.hoyIso());

  pintarBienvenida(contenedor);
  pintarAcciones(contenedor, ctx);
  pintarResumen(contenedor, resumenAnual(estado, anio), anio);
  pintarProyectos(contenedor, resumenProyectos(estado, anio), anio);
  pintarUltimas(contenedor, estado);
  pintarComoFunciona(contenedor);
  pintarCreditos(contenedor);
}
