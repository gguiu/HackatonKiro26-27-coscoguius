import { test } from 'node:test';
import assert from 'node:assert/strict';
import fc from 'fast-check';
import { PROYECTOS } from '../src/js/donaciones.js';
import { resumenAnual, resumenProyectos, anioDe } from '../src/js/resumen.js';

const fecha = fc
  .date({ min: new Date('2024-01-01T00:00:00Z'), max: new Date('2026-12-31T00:00:00Z'), noInvalidDate: true })
  .map((d) => d.toISOString().slice(0, 10));

const donacion = fc.record({
  id: fc.uuid(),
  idDonante: fc.constantFrom('a', 'b', 'c'),
  fecha,
  importeCentimos: fc.integer({ min: 1, max: 15000000 }),
  proyecto: fc.option(fc.constantFrom(...PROYECTOS), { nil: null }),
});

const estadoGen = fc.record({
  donantes: fc.constant([]),
  donaciones: fc.array(donacion, { maxLength: 30 }),
  certificados: fc.constant([]),
});

// Feature: rediseno-visual, Property 3
// **Validates: Requirements 6.7, 6.9**
test('Property 3: los proyectos reparten el total con proyecto', () => {
  fc.assert(
    fc.property(estadoGen, fc.integer({ min: 2024, max: 2026 }), (estado, anio) => {
      const proyectos = resumenProyectos(estado, anio);
      const suma = proyectos.reduce((s, p) => s + p.importeCentimos, 0);
      const conProyecto = estado.donaciones
        .filter((d) => anioDe(d.fecha) === anio && d.proyecto)
        .reduce((s, d) => s + d.importeCentimos, 0);
      assert.equal(suma, conProyecto);
      assert.ok(suma <= resumenAnual(estado, anio).totalCentimos);
      for (const p of proyectos) {
        assert.ok(Number.isInteger(p.porcentaje) && p.porcentaje >= 0 && p.porcentaje <= 100);
      }
    }),
    { numRuns: 100 },
  );
});
