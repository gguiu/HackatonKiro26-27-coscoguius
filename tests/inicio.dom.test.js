// Test de DOM con jsdom: vista de inicio (bienvenida, accesos, tarjetas, guía y créditos).
// **Validates: Requirements 5.1, 5.3, 5.4, 5.5, 5.6, 5.7, 5.8, 6.1, 6.6, 7.3, 7.4, 8.1, 8.2, 8.3, 8.4, 8.5**
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><html lang="es"><body><main id="m"></main></body></html>');
globalThis.window = dom.window;
globalThis.document = dom.window.document;

const { render, TEXTO_BIENVENIDA } = await import('../src/js/vistas/inicio.js');
const { PROYECTOS } = await import('../src/js/donaciones.js');

const BIENVENIDA =
  'Gestiona las donaciones de la Fundación Lince del Somontano y emite los certificados fiscales en un clic';

function montar(estadoParcial = {}) {
  const estado = {
    version: 1,
    inicializado: true,
    indicadorDemo: false,
    entidad: null,
    donantes: [],
    donaciones: [],
    certificados: [],
    contadores: {},
    ...estadoParcial,
  };
  const navegaciones = [];
  const ctx = {
    parametros: [],
    obtenerEstado: () => estado,
    navegar: (h) => navegaciones.push(h),
    anunciar: () => {},
    hoyIso: () => '2026-05-05',
  };
  const contenedor = document.getElementById('m');
  render(contenedor, ctx);
  return { contenedor, navegaciones };
}

test('Bienvenida: un único h1 con el texto exacto', () => {
  const { contenedor } = montar();
  const h1s = contenedor.querySelectorAll('h1');
  assert.equal(h1s.length, 1);
  assert.equal(h1s[0].textContent, BIENVENIDA);
  assert.equal(TEXTO_BIENVENIDA, BIENVENIDA);
});

test('Tres botones grandes y navegación de cada uno', () => {
  const { contenedor, navegaciones } = montar();
  const botones = [...contenedor.querySelectorAll('.inicio-acciones button')];
  assert.deepEqual(
    botones.map((b) => b.textContent),
    ['Registrar donación', 'Nuevo donante', 'Emitir certificado'],
  );
  botones.forEach((b) => b.click());
  assert.deepEqual(navegaciones, ['#/donaciones', '#/donantes/nuevo', '#/donaciones']);
});

test('Cuatro tarjetas de resumen y una por proyecto (incluye Fondo general)', () => {
  const { contenedor } = montar();
  assert.equal(contenedor.querySelectorAll('.tarjeta-resumen').length, 4);
  assert.ok(PROYECTOS.includes('Fondo general'));
  const tarjetas = contenedor.querySelectorAll('.tarjeta-proyecto');
  assert.equal(tarjetas.length, PROYECTOS.length);
  assert.equal(tarjetas.length, 5);
  for (const t of tarjetas) {
    assert.ok(t.querySelector('progress[aria-label]'));
    assert.match(t.querySelector('.proyecto-porcentaje').textContent, /^\d+ %$/);
  }
});

test('Bloque "¿Cómo funciona?": lista ordenada de tres pasos con número visible', () => {
  const { contenedor } = montar();
  const h2 = [...contenedor.querySelectorAll('h2')].find((h) => h.textContent === '¿Cómo funciona?');
  assert.ok(h2);
  const ol = h2.parentElement.querySelector('ol');
  assert.ok(ol);
  const items = [...ol.querySelectorAll('li')];
  assert.equal(items.length, 3);
  const textos = ['Da de alta al donante', 'Registra su donación', 'Emite su certificado para Hacienda'];
  items.forEach((li, i) => {
    assert.equal(li.querySelector('.paso-numero').textContent, `${i + 1}.`);
    assert.ok(li.textContent.includes(textos[i]));
  });
});

test('Créditos: textos, imágenes con src, alt y alturas, sin "patrocin"', () => {
  const { contenedor } = montar();
  const tarjeta = contenedor.querySelector('.tarjeta-creditos');
  assert.ok(tarjeta);
  assert.ok(tarjeta.textContent.includes('Proyecto creado por CoscoGuius'));
  assert.ok(
    tarjeta.textContent.includes('En el marco del Hackathon Kiro AWS × Campus Digital FP × Apser'),
  );
  const esperadas = [
    ['../images/logo-equipo.png', 'Logotipo de CoscoGuius', 64],
    ['../images/aws-logo.png', 'Logotipo de AWS', 40],
    ['../images/cfp-logo.png', 'Logotipo de Campus Digital FP', 40],
    ['../images/apser-logo.png', 'Logotipo de Apser', 40],
  ];
  const imgs = [...tarjeta.querySelectorAll('img')];
  assert.equal(imgs.length, esperadas.length);
  esperadas.forEach(([src, alt, alto], i) => {
    assert.equal(imgs[i].getAttribute('src'), src);
    assert.equal(imgs[i].getAttribute('alt'), alt);
    assert.equal(imgs[i].height, alto);
    assert.equal(imgs[i].style.height, `${alto}px`);
  });
  assert.doesNotMatch(tarjeta.textContent, /patrocin/i);
  assert.equal(contenedor.querySelectorAll('.tarjeta-creditos').length, 1);
});

test('Sin donaciones: mensaje de vacío y resumen a cero', () => {
  const { contenedor } = montar();
  assert.ok(contenedor.textContent.includes('Todavía no hay donaciones registradas.'));
  for (const t of contenedor.querySelectorAll('.tarjeta-proyecto')) {
    assert.equal(t.querySelector('.proyecto-porcentaje').textContent, '0 %');
  }
});

test('Ruta por defecto y desconocida: app.js resuelve a #/inicio', () => {
  const fuente = readFileSync(new URL('../src/js/app.js', import.meta.url), 'utf8');
  assert.match(fuente, /RUTA_POR_DEFECTO\s*=\s*'#\/inicio'/);
  assert.match(fuente, /inicio:\s*\{\s*titulo:\s*inicio\.TITULO/);
  assert.match(fuente, /nombre === ''[\s\S]*?ruta = RUTAS\.inicio/);
  assert.match(fuente, /!ruta[\s\S]*?ruta = RUTAS\.inicio[\s\S]*?desconocida = true/);
  assert.match(fuente, /La página que buscas no existe/);
});
