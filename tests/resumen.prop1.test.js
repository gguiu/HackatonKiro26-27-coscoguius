import { test } from 'node:test';
import assert from 'node:assert/strict';
import fc from 'fast-check';
import { resumenAnual } from '../src/js/resumen.js';
import { PROYECTOS } from '../src/js/donaciones.js';

const NUM_RUNS = 100;

const fechaIso = fc
  .record({
    a: fc.integer({ min: 2020, max: 2030 }),
    m: fc.integer({ min: 1, max: 12 }),
    d: fc.integer({ min: 1, max: 28 }),
  })
  .map(({ a, m, d }) => `${a}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`);

const donacion = fc.record({
  id: fc.uuid(),
  idDonante: fc.integer({ min: 1, max: 5 }).map((n) => `d${n}`),
  fecha: fechaIso,
  importeCentimos: fc.integer({ min: 1, max: 1_000_000_000 }),
  proyecto: fc.option(fc.constantFrom(...PROYECTOS), { nil: undefined }),
});

const estadoArb = fc.record({
  donantes: fc.constant([]),
  donaciones: fc.array(donacion, { maxLength: 30 }),
  certificados: fc.constant([]),
});

// Feature: rediseno-visual, Property 1: El total recaudado es la suma de importes del año
// **Validates: Requirements 6.2**
test('Property 1: totalCentimos es la suma de importes de las donaciones del año', () => {
  fc.assert(
    fc.property(estadoArb, fc.integer({ min: 2020, max: 2030 }), (estado, anio) => {
      const esperado = estado.donaciones
        .filter((d) => d.fecha.startsWith(String(anio)))
        .reduce((s, d) => s + d.importeCentimos, 0);
      assert.equal(resumenAnual(estado, anio).totalCentimos, esperado);
    }),
    { numRuns: NUM_RUNS }
  );
});
