import { test } from 'node:test';
import assert from 'node:assert/strict';
import fc from 'fast-check';
import { ultimasDonaciones } from '../src/js/resumen.js';

const NUM_RUNS = 100;

const fechaIso = fc
  .integer({ min: 2020, max: 2030 })
  .chain((a) =>
    fc.tuple(fc.constant(a), fc.integer({ min: 1, max: 12 }), fc.integer({ min: 1, max: 28 }))
  )
  .map(([a, m, d]) => `${a}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`);

const donacion = fc.record({
  id: fc.uuid(),
  idDonante: fc.constantFrom('d1', 'd2', 'd3'),
  fecha: fechaIso,
  importeCentimos: fc.integer({ min: 1, max: 1_000_000 }),
});

// Feature: rediseno-visual, Property 4: Las últimas donaciones son un prefijo ordenado
// **Validates: Requirements 7.1**
test('Property 4: ultimasDonaciones(estado, 5) es un prefijo ordenado por fecha descendente', () => {
  fc.assert(
    fc.property(fc.array(donacion, { maxLength: 30 }), (donaciones) => {
      const estado = { donaciones };
      const ultimas = ultimasDonaciones(estado, 5);

      assert.equal(ultimas.length, Math.min(5, donaciones.length));

      for (let i = 1; i < ultimas.length; i++) {
        assert.ok(ultimas[i - 1].fecha >= ultimas[i].fecha);
      }

      const incluidas = new Set(ultimas.map((d) => d.id));
      const ultimaFecha = ultimas.length ? ultimas[ultimas.length - 1].fecha : null;
      for (const d of donaciones) {
        if (!incluidas.has(d.id)) assert.ok(d.fecha <= ultimaFecha);
      }
    }),
    { numRuns: NUM_RUNS }
  );
});
