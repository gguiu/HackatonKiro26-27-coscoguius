import { test } from 'node:test';
import assert from 'node:assert/strict';
import fc from 'fast-check';
import { resumenAnual } from '../src/js/resumen.js';

const anios = fc.integer({ min: 2023, max: 2027 });

const donacion = fc.record({
  idDonante: fc.integer({ min: 1, max: 6 }),
  anio: anios,
  mes: fc.integer({ min: 1, max: 12 }),
  dia: fc.integer({ min: 1, max: 28 }),
  importeCentimos: fc.integer({ min: 1, max: 1000000 }),
}).map(({ anio, mes, dia, ...resto }) => ({
  ...resto,
  fecha: `${anio}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`,
}));

const certificado = fc.record({ anio: anios, numero: fc.integer({ min: 1, max: 999 }) });

// Feature: rediseno-visual, Property 2
// **Validates: Requirements 6.3, 6.4, 6.5**
test('Property 2: los contadores anuales coinciden con el modelo de referencia', () => {
  fc.assert(
    fc.property(
      fc.array(donacion, { maxLength: 40 }),
      fc.array(certificado, { maxLength: 20 }),
      anios,
      (donaciones, certificados, anio) => {
        const estado = { donaciones, certificados };
        const r = resumenAnual(estado, anio);
        const delAnio = donaciones.filter((d) => d.fecha.startsWith(`${anio}-`));
        assert.equal(r.donaciones, delAnio.length);
        assert.equal(r.donantes, new Set(delAnio.map((d) => d.idDonante)).size);
        assert.equal(r.certificados, certificados.filter((c) => c.anio === anio).length);
        assert.ok(r.donantes <= r.donaciones);
      },
    ),
    { numRuns: 100 },
  );
});
