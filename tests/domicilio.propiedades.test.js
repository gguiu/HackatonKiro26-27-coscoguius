import { test } from 'node:test';
import assert from 'node:assert/strict';
import fc from 'fast-check';
import { domicilioCompleto } from '../src/js/formato.js';

const NUM_RUNS = 100;

// Texto sin las subcadenas "null"/"undefined", con espacios alrededor, o vacío/undefined/null.
const palabra = fc
  .array(fc.constantFrom(...'abcdefghz0123456789'.split('')), { minLength: 1, maxLength: 8 })
  .map((a) => a.join(''));
const espacios = fc.constantFrom('', ' ', '  ', '\t');
const parte = fc.oneof(
  fc.constant(undefined),
  fc.constant(null),
  fc.constant(''),
  espacios.map((e) => e + ' '),
  fc.tuple(espacios, palabra, espacios).map(([a, p, b]) => a + p + b)
);

// Feature: certificado-impresion-domicilio, Property 4: El domicilio compuesto no pierde ni inventa texto
// **Validates: Requirements 2.4, 2.5**
test('Property 4: domicilioCompleto incluye exactamente las partes no vacías', () => {
  fc.assert(
    fc.property(parte, parte, parte, parte, (direccion, codigoPostal, municipio, provincia) => {
      const r = domicilioCompleto({ direccion, codigoPostal, municipio, provincia });
      const t = (v) => (v ?? '').trim();
      const partes = [direccion, codigoPostal, municipio, provincia].map(t);

      assert.ok(!r.includes('undefined') && !r.includes('null'));
      assert.equal(r, r.trim());
      if (partes.every((p) => p === '')) {
        assert.equal(r, '');
        return;
      }
      for (const p of partes.filter(Boolean)) assert.ok(r.includes(p));
      // Sin partes inventadas: al quitar las partes y los separadores no queda texto.
      let resto = r;
      for (const p of partes.filter(Boolean)) resto = resto.replace(p, '');
      assert.equal(resto.replace(/[\s,()]/g, ''), '');
    }),
    { numRuns: NUM_RUNS }
  );
});

test('domicilioCompleto con todas las partes usa el formato Dirección, CP Municipio (Provincia)', () => {
  assert.equal(
    domicilioCompleto({ direccion: ' Calle Mayor 1 ', codigoPostal: '28001', municipio: 'Madrid', provincia: 'Madrid' }),
    'Calle Mayor 1, 28001 Madrid (Madrid)'
  );
});
