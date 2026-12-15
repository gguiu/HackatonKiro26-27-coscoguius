// Feature: rediseno-visual - contraste de la paleta (Req 1.2, 1.3)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const CSS_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'css');
const ficheros = readdirSync(CSS_DIR).filter((f) => f.endsWith('.css'));
const css = Object.fromEntries(ficheros.map((f) => [f, readFileSync(join(CSS_DIR, f), 'utf8')]));

const variables = {};
for (const m of css['base.css'].matchAll(/--([a-z-]+)\s*:\s*(#[0-9a-fA-F]{6})\b/g)) {
  variables[m[1]] = m[2];
}

function luminancia(hex) {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
function contraste(a, b) {
  const [l1, l2] = [luminancia(a), luminancia(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}

// [texto, fondo]: pares de texto normal
const PARES = [
  ['color-texto', 'color-fondo'],
  ['color-texto', 'color-superficie'],
  ['color-verde', 'color-fondo'],
  ['color-verde', 'color-superficie'],
  ['color-verde-texto', 'color-verde'],
  ['color-error', 'color-fondo'],
  ['color-error', 'color-superficie'],
  ['color-error', 'color-fondo-error'],
  ['color-ok', 'color-fondo-ok'],
  ['color-aviso', 'color-fondo-aviso'],
  ['color-texto-negativo', 'color-verde-oscuro'],
  ['color-acento-negativo', 'color-verde-oscuro'],
];

for (const [texto, fondo] of PARES) {
  test(`contraste ${texto} sobre ${fondo} >= 4,5:1`, () => {
    assert.ok(variables[texto] && variables[fondo], 'variables definidas');
    const r = contraste(variables[texto], variables[fondo]);
    assert.ok(r >= 4.5, `${variables[texto]} sobre ${variables[fondo]} = ${r.toFixed(2)}`);
  });
}

test('foco y borde de controles alcanzan 3:1 sobre el fondo', () => {
  for (const v of ['color-foco', 'color-borde-control']) {
    assert.ok(contraste(variables[v], variables['color-fondo']) >= 3, v);
    assert.ok(contraste(variables[v], variables['color-superficie']) >= 3, v);
  }
});

test('ocre y terracota no se usan como color de texto normal', () => {
  const prohibido = /(?<![-\w])color\s*:\s*[^;}]*(--color-ocre|--color-terracota|#B56E22|#C84B28)/i;
  for (const [fichero, contenido] of Object.entries(css)) {
    const sinComentarios = contenido.replace(/\/\*[\s\S]*?\*\//g, '');
    assert.doesNotMatch(sinComentarios, prohibido, `${fichero} usa ocre/terracota como texto`);
  }
});
