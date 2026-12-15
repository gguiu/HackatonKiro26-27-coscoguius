import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const raiz = new URL('../src/', import.meta.url);
const leer = (url) => readFileSync(url, 'utf8');

function listar(dirUrl, ext) {
  const salida = [];
  for (const e of readdirSync(dirUrl, { withFileTypes: true })) {
    if (e.isDirectory()) salida.push(...listar(new URL(e.name + '/', dirUrl), ext));
    else if (e.name.endsWith(ext)) salida.push(new URL(e.name, dirUrl));
  }
  return salida;
}

test('el CSS declara prefers-reduced-motion: reduce (Req 4.2)', () => {
  const css = listar(new URL('css/', raiz), '.css').map(leer).join('\n');
  assert.match(css, /@media\s*\(\s*prefers-reduced-motion\s*:\s*reduce\s*\)/);
});

test('todo SVG de index.html y de las vistas tiene aria-hidden="true" (Req 4.3)', () => {
  const archivos = [new URL('index.html', raiz), ...listar(new URL('js/', raiz), '.js')];
  let total = 0;
  for (const archivo of archivos) {
    const etiquetas = leer(archivo).match(/<svg\b[^>]*>/gi) ?? [];
    for (const etiqueta of etiquetas) {
      total += 1;
      assert.match(etiqueta, /aria-hidden="true"/, `SVG sin aria-hidden en ${archivo.pathname}: ${etiqueta.slice(0, 80)}`);
    }
  }
  assert.ok(total > 0, 'se esperaba al menos un SVG decorativo');
});
