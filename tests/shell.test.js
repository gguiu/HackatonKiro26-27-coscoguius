// Test de DOM (jsdom) del armazón de index.html: cabecera, pestañas, pie, favicon e imágenes.
// **Validates: Requirements 2.1, 2.2, 2.6, 4.3, 10.1, 10.2, 12.1, 12.5**
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';

const urlHtml = new URL('../src/index.html', import.meta.url);
const doc = new JSDOM(readFileSync(urlHtml, 'utf8')).window.document;

const texto = (el) => el.textContent.replace(/\s+/g, ' ').trim();

test('cabecera: logo de al menos 64 px y nombre de la fundación (Req 2.1)', () => {
  const logo = doc.querySelector('header img[src="assets/logo-fundacion.png"]');
  assert.ok(logo, 'falta el logo de la fundación en la cabecera');
  assert.ok(Number(logo.getAttribute('height')) >= 64);
  assert.ok(logo.getAttribute('alt'));
  assert.ok(texto(doc.querySelector('header')).includes('Fundación Lince del Somontano'));
});

test('cabecera: ilustración SVG decorativa con aria-hidden (Req 2.6, 4.3)', () => {
  const svg = doc.querySelector('header > svg');
  assert.ok(svg, 'falta la franja SVG de la cabecera');
  assert.equal(svg.getAttribute('aria-hidden'), 'true');
});

test('navegación: cinco pestañas con icono SVG aria-hidden y texto visible (Req 2.2, 4.3)', () => {
  const esperadas = [
    ['#/inicio', 'Inicio'],
    ['#/entidad', 'Entidad'],
    ['#/donantes', 'Donantes'],
    ['#/donaciones', 'Donaciones'],
    ['#/demo', 'Datos de demo'],
  ];
  const enlaces = [...doc.querySelectorAll('header nav a')];
  assert.deepEqual(
    enlaces.map((a) => [a.getAttribute('href'), texto(a)]),
    esperadas,
  );
  for (const a of enlaces) {
    const svg = a.querySelector('svg');
    assert.ok(svg, `la pestaña ${texto(a)} no tiene icono SVG`);
    assert.equal(svg.getAttribute('aria-hidden'), 'true');
  }
});

test('pie: enlaces legales y crédito de CoscoGuius (Req 10.1, 10.2)', () => {
  const pie = doc.querySelector('footer');
  assert.ok(pie);
  const enlaces = [...pie.querySelectorAll('a')].map((a) => [a.getAttribute('href'), texto(a)]);
  assert.ok(enlaces.some(([, t]) => t === 'Aviso legal'));
  assert.ok(enlaces.some(([, t]) => t === 'Política de privacidad'));
  assert.ok(texto(pie).includes('Desarrollado por CoscoGuius'));
  const img = pie.querySelector('img[src="../images/logo-equipo.png"]');
  assert.ok(img, 'falta el logo del equipo en el pie');
  assert.equal(img.getAttribute('height'), '32');
  assert.equal(img.getAttribute('alt'), 'Logotipo de CoscoGuius');
});

test('favicon: conserva rel="icon" con assets/logo-fundacion.png (Req 12.5)', () => {
  const icono = doc.querySelector('link[rel="icon"]');
  assert.ok(icono);
  assert.equal(icono.getAttribute('href'), 'assets/logo-fundacion.png');
});

test('las imágenes y el favicon referenciados existen en disco (Req 12.1)', () => {
  const rutas = [
    ...doc.querySelectorAll('img[src]'),
    ...doc.querySelectorAll('link[rel="icon"]'),
  ].map((el) => el.getAttribute('src') ?? el.getAttribute('href'));
  assert.ok(rutas.length >= 3);
  for (const ruta of rutas) {
    const archivo = fileURLToPath(new URL(ruta, urlHtml));
    assert.ok(existsSync(archivo), `no existe ${ruta} (${archivo})`);
  }
});
