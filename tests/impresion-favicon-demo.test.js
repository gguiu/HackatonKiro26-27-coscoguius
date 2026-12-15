import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const leer = (ruta) => readFileSync(new URL(ruta, import.meta.url), 'utf8');

const html = leer('../src/index.html');
const css = leer('../src/css/impresion.css');
const demo = JSON.parse(leer('../data/demo.json'));

// Devuelve el cuerpo de la primera regla cuyo selector contiene `selector`.
function cuerpoRegla(texto, selector) {
  texto = texto.replace(/\/\*[\s\S]*?\*\//g, '');
  const reglas = texto.matchAll(/([^{}]+)\{([^{}]*)\}/g);
  for (const [, sel, cuerpo] of reglas) {
    const lista = sel.split(',').map((s) => s.trim().replace(/\s+/g, ' '));
    if (lista.includes(selector)) return cuerpo;
  }
  return null;
}

const noVacio = (v) => typeof v === 'string' && v.trim() !== '';

test('index.html declara rel="icon" con assets/logo-fundacion.png (Req 2.1)', () => {
  const enlaces = [...html.matchAll(/<link\b[^>]*>/gi)].map((m) => m[0]);
  const icono = enlaces.find(
    (l) => /rel=["']icon["']/i.test(l) && /href=["']assets\/logo-fundacion\.png["']/i.test(l),
  );
  assert.ok(icono, 'falta <link rel="icon" href="assets/logo-fundacion.png">');
});

test('impresion.css: @page con margin 15mm (Req 2.2)', () => {
  const m = css.match(/@page\s*\{([^}]*)\}/);
  assert.ok(m, 'falta @page');
  assert.match(m[1], /margin:\s*15mm/);
});

test('impresion.css: font-size 11pt (Req 2.2)', () => {
  assert.match(css, /font-size:\s*11pt/);
});

for (const sel of ['body > header', 'nav', 'footer']) {
  test(`impresion.css oculta "${sel}" (Req 2.2)`, () => {
    const cuerpo = cuerpoRegla(css, sel);
    assert.ok(cuerpo, `no hay regla con selector "${sel}"`);
    assert.match(cuerpo, /display:\s*none/);
  });
}

test('impresion.css no contiene avoid-page (Req 2.2)', () => {
  assert.doesNotMatch(css, /avoid-page/);
});

test('demo.json: donantes con dirección completa (Req 2.6)', () => {
  assert.ok(demo.donantes.length > 0);
  for (const d of demo.donantes) {
    assert.ok(noVacio(d.direccion), `${d.id}: direccion vacía`);
    assert.match(String(d.codigoPostal ?? ''), /^\d{5}$/, `${d.id}: codigoPostal`);
    assert.ok(noVacio(d.municipio), `${d.id}: municipio vacío`);
    assert.ok(noVacio(d.provincia), `${d.id}: provincia vacía`);
  }
});

test('demo.json: entidad con domicilio completo (Req 2.8)', () => {
  const e = demo.entidad;
  assert.ok(noVacio(e.domicilio));
  assert.match(String(e.codigoPostal ?? ''), /^\d{5}$/);
  assert.ok(noVacio(e.municipio));
  assert.ok(noVacio(e.provincia));
});
