import { test } from 'node:test';
import assert from 'node:assert/strict';
import fc from 'fast-check';
import { formatearImporteSinSimbolo, parsearImporte } from '../src/js/formato.js';

const NUM_RUNS = 100;

// Céntimos enteros positivos, hasta 10^12 (10.000 millones de euros).
const centimosValidos = fc.integer({ min: 1, max: 1_000_000_000_000 });
const digito = fc.constantFrom(...'0123456789'.split(''));
const digitos = (min, max) =>
  fc.array(digito, { minLength: min, maxLength: max }).map((d) => d.join(''));
const letra = fc.constantFrom(...'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'.split(''));

// Feature: nucleo-donaciones, Property 7: Los importes hacen ida y vuelta entre texto y céntimos
// **Validates: Requirements 6.4, 6.5, 20.3**
test('Property 7: parsearImporte(formatearImporteSinSimbolo(c)) === c', () => {
  fc.assert(
    fc.property(centimosValidos, (c) => {
      assert.equal(parsearImporte(formatearImporteSinSimbolo(c)), c);
    }),
    { numRuns: NUM_RUNS }
  );
});

// Feature: nucleo-donaciones, Property 7: Los importes hacen ida y vuelta entre texto y céntimos
// **Validates: Requirements 6.4, 20.3**
test('Property 7: formatear(parsear(texto)) devuelve el texto canónico', () => {
  fc.assert(
    fc.property(centimosValidos, (c) => {
      const texto = formatearImporteSinSimbolo(c);
      assert.equal(formatearImporteSinSimbolo(parsearImporte(texto)), texto);
    }),
    { numRuns: NUM_RUNS }
  );
});

// Feature: nucleo-donaciones, Property 7: Los importes hacen ida y vuelta entre texto y céntimos
// **Validates: Requirements 6.5**
test('Property 7: importes cero dan null', () => {
  const ceros = fc
    .tuple(
      digitos(1, 6).map((s) => '0'.repeat(s.length)),
      fc.constantFrom(',', '.'),
      fc.array(fc.constant('0'), { maxLength: 2 }).map((a) => a.join(''))
    )
    .map(([e, sep, d]) => (d === '' ? e : `${e}${sep}${d}`));
  fc.assert(
    fc.property(ceros, (texto) => {
      assert.equal(parsearImporte(texto), null);
    }),
    { numRuns: NUM_RUNS }
  );
});

// Feature: nucleo-donaciones, Property 7: Los importes hacen ida y vuelta entre texto y céntimos
// **Validates: Requirements 6.5**
test('Property 7: importes negativos dan null', () => {
  fc.assert(
    fc.property(centimosValidos, (c) => {
      assert.equal(parsearImporte(`-${formatearImporteSinSimbolo(c)}`), null);
      assert.equal(parsearImporte(formatearImporteSinSimbolo(-c)), null);
    }),
    { numRuns: NUM_RUNS }
  );
});

// Feature: nucleo-donaciones, Property 7: Los importes hacen ida y vuelta entre texto y céntimos
// **Validates: Requirements 6.5**
test('Property 7: texto no numérico da null', () => {
  const noNumerico = fc
    .tuple(digitos(0, 4), letra, digitos(0, 4))
    .map(([a, l, b]) => `${a}${l}${b}`);
  fc.assert(
    fc.property(noNumerico, (texto) => {
      assert.equal(parsearImporte(texto), null);
    }),
    { numRuns: NUM_RUNS }
  );
  assert.equal(parsearImporte(''), null);
  assert.equal(parsearImporte('   '), null);
  assert.equal(parsearImporte(null), null);
  assert.equal(parsearImporte(undefined), null);
});

// Feature: nucleo-donaciones, Property 7: Los importes hacen ida y vuelta entre texto y céntimos
// **Validates: Requirements 6.5**
test('Property 7: más de 2 decimales da null', () => {
  fc.assert(
    fc.property(digitos(1, 6), digitos(3, 6), fc.constantFrom(',', '.'), (e, d, sep) => {
      // Con punto, 3 decimales exactos serían agrupación de miles: se evita con ≥ 4 decimales.
      const dec = sep === '.' && d.length === 3 ? `${d}1` : d;
      assert.equal(parsearImporte(`${e}${sep}${dec}`), null);
    }),
    { numRuns: NUM_RUNS }
  );
});
