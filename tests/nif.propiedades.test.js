import { test } from 'node:test';
import assert from 'node:assert/strict';
import fc from 'fast-check';
import { normalizarNif } from '../src/js/validaciones.js';

const alfanumerico = fc.constantFrom(
  ...'0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'.split('')
);
const separador = fc.constantFrom(' ', '-', '  ', ' - ', '\t');

// Texto de NIF sucio: cualquier mezcla de mayúsculas, minúsculas, espacios y guiones.
const nifSucio = fc.array(
  fc.oneof(alfanumerico, alfanumerico, separador),
  { maxLength: 20 }
).map((partes) => partes.join(''));

// Feature: nucleo-donaciones, Property 1: La normalización de NIF es idempotente y neutra ante el formato
// **Validates: Requirements 2.1**
test('Property 1: normalizarNif es idempotente y neutra ante el formato', () => {
  fc.assert(
    fc.property(nifSucio, (texto) => {
      const una = normalizarNif(texto);

      // Mayúsculas, sin espacios ni guiones
      assert.equal(una, una.toUpperCase());
      assert.ok(!/[\s-]/.test(una));

      // Idempotente
      assert.equal(normalizarNif(una), una);

      // Neutra ante el formato: equivale a quitar separadores y pasar a mayúsculas
      assert.equal(una, texto.replace(/[\s-]/g, '').toUpperCase());
    }),
    { numRuns: 200 }
  );
});

// Feature: nucleo-donaciones, Property 1: La normalización de NIF es idempotente y neutra ante el formato
// **Validates: Requirements 2.1**
test('Property 1: distintos formatos del mismo NIF dan el mismo resultado', () => {
  fc.assert(
    fc.property(
      fc.array(alfanumerico, { minLength: 1, maxLength: 12 }),
      fc.array(fc.tuple(separador, fc.boolean()), { minLength: 12, maxLength: 12 }),
      (caracteres, adornos) => {
        const base = caracteres.join('').toUpperCase();
        const sucio = caracteres
          .map((c, i) => {
            const [sep, minus] = adornos[i];
            return (minus ? c.toLowerCase() : c) + sep;
          })
          .join('');
        assert.equal(normalizarNif(sucio), base);
        assert.equal(normalizarNif(base), base);
      }
    ),
    { numRuns: 200 }
  );
});
