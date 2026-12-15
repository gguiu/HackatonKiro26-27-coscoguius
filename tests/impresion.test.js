import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Reglas de impresion.css del certificado (Req 11.2-11.5, 11.7).
// @page 15mm, 11pt y ocultar header/nav/footer ya los cubre impresion-favicon-demo.test.js.

const css = readFileSync(new URL('../src/css/impresion.css', import.meta.url), 'utf8').replace(
  /\/\*[\s\S]*?\*\//g,
  '',
);

// Cuerpos de las reglas cuyo selector (lista separada por comas) incluye `selector`.
function cuerpos(selector) {
  const res = [];
  for (const [, sel, cuerpo] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const lista = sel.split(',').map((s) => s.trim().replace(/\s+/g, ' '));
    if (lista.includes(selector)) res.push(cuerpo);
  }
  return res;
}

const alguno = (selector, patron) => cuerpos(selector).some((c) => patron.test(c));

test('impresion.css: .certificado con padding 12mm (Req 11.2)', () => {
  assert.ok(alguno('.certificado', /padding:\s*12mm/));
});

test('impresion.css: logo del certificado de 25mm de alto (Req 11.3)', () => {
  assert.ok(alguno('.certificado-entidad img', /height:\s*25mm/));
  assert.ok(alguno('.certificado-cabecera .certificado-logo', /height:\s*25mm/));
});

test('impresion.css: título del certificado centrado (Req 11.4)', () => {
  assert.ok(alguno('.certificado h1', /text-align:\s*center/));
});

test('impresion.css: .tarjeta-creditos oculta (Req 11.5)', () => {
  assert.ok(alguno('.tarjeta-creditos', /display:\s*none/));
});

test('impresion.css: conserva @page 15mm, 11pt y oculta header/nav/footer (Req 11.7)', () => {
  assert.match(css, /@page\s*\{[^}]*margin:\s*15mm/);
  assert.match(css, /font-size:\s*11pt/);
  for (const sel of ['body > header', 'nav', 'footer']) {
    assert.ok(alguno(sel, /display:\s*none/), `${sel} no se oculta`);
  }
});
