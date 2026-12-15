// Test de propiedades: una cadena fuera de los formatos DNI, NIE y CIF no es un NIF válido.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fc from 'fast-check';
import { esNifValido } from '../src/js/validaciones.js';

const RUN = { numRuns: 100 };

// Referencia independiente: ¿encaja la cadena normalizada en algún formato DNI, NIE o CIF?
const normalizar = (s) => s.toUpperCase().replace(/[\s-]/g, '');
const encajaEnAlgunFormato = (s) => {
  const n = normalizar(s);
  return (
    /^\d{8}[A-Z]$/.test(n) ||
    /^[XYZ]\d{7}[A-Z]$/.test(n) ||
    /^[ABCDEFGHJNPQRSUVW]\d{7}[0-9A-Z]$/.test(n)
  );
};

const ALFANUM = [...'0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ'];
const alfanum = (min, max) =>
  fc.array(fc.constantFrom(...ALFANUM), { minLength: min, maxLength: max }).map((a) => a.join(''));

// Cadenas arbitrarias, cadenas alfanuméricas de longitud cercana a 9 y cadenas con símbolos.
const candidatas = fc.oneof(
  fc.string({ maxLength: 20 }),
  fc.string({ unit: 'binary', maxLength: 12 }),
  alfanum(0, 12),
  alfanum(7, 11).map((s) => s.toLowerCase()),
  // Casi-NIF: cuerpo válido con un carácter extra, intruso o prefijo no admitido.
  fc.tuple(fc.constantFrom('I', 'O', 'K', 'L', 'M', 'T', '1', '#', '_'), alfanum(7, 8)).map(([p, r]) => p + r),
  fc.tuple(alfanum(8, 9), fc.constantFrom('', ' ', '-', '.', '/', 'Ñ', '€')).map(([a, b]) => a + b),
  fc.constantFrom('', ' ', '-', '--', '12345678', 'ABCDEFGHI', 'X1234567', '1234567A', '123456789', 'U0000000'),
);

// Feature: nucleo-donaciones, Property 3: Una cadena fuera de los formatos DNI, NIE y CIF no es un NIF válido
// **Validates: Requirements 2.5**
test('Property 3: una cadena fuera de los formatos DNI, NIE y CIF no es un NIF válido', () => {
  fc.assert(
    fc.property(
      candidatas.filter((s) => !encajaEnAlgunFormato(s)),
      (s) => esNifValido(s) === false,
    ),
    RUN,
  );
});

test('Property 3 (ejemplos): valores no nulos y vacíos no son NIF válidos', () => {
  for (const v of ['', '   ', '--', '1234567', '123456789', 'AB1234567C', 'I1234567A']) {
    assert.equal(esNifValido(v), false);
  }
  assert.equal(esNifValido(undefined), false);
  assert.equal(esNifValido(null), false);
});
