import { test } from 'node:test';
import assert from 'node:assert/strict';
import fc from 'fast-check';
import { filtrarDonaciones } from '../src/js/donaciones.js';

const formaPago = fc.constantFrom('transferencia', 'domiciliacion', 'tarjeta', 'bizum', 'efectivo');
const fecha = fc
  .date({ min: new Date('2024-01-01T00:00:00Z'), max: new Date('2026-12-31T00:00:00Z'), noInvalidDate: true })
  .map((d) => d.toISOString().slice(0, 10));

// Estado con donantes de id único y donaciones de id único asignadas a esos donantes.
const estadoGen = fc.uniqueArray(fc.uuid(), { minLength: 1, maxLength: 5 }).chain((ids) =>
  fc
    .uniqueArray(
      fc.record({
        id: fc.uuid(),
        idDonante: fc.constantFrom(...ids),
        fecha,
        importeCentimos: fc.integer({ min: 1, max: 15000000 }),
        formaPago,
        proyecto: fc.constant(null),
      }),
      { maxLength: 20, selector: (d) => d.id },
    )
    .map((donaciones) => ({ ids, estado: { donantes: ids.map((id) => ({ id })), donaciones } })),
);

function descendente(lista) {
  return lista.every((d, i) => i === 0 || lista[i - 1].fecha >= d.fecha);
}

// Feature: nucleo-donaciones, Property 9: El filtro por donante devuelve exactamente sus donaciones, ordenadas
// **Validates: Requirements 7.3, 7.4, 7.7**
test('Property 9: filtrarDonaciones devuelve exactamente las donaciones del donante (o todas) por fecha descendente', () => {
  fc.assert(
    fc.property(estadoGen, fc.nat(), ({ ids, estado }, n) => {
      const idDonante = ids[n % ids.length];
      const ordenIds = (l) => l.map((d) => d.id).sort();

      const filtradas = filtrarDonaciones(estado, idDonante);
      const esperadas = estado.donaciones.filter((d) => d.idDonante === idDonante);
      assert.deepEqual(ordenIds(filtradas), ordenIds(esperadas));
      assert.ok(filtradas.every((d) => d.idDonante === idDonante));
      assert.ok(descendente(filtradas));

      for (const vacio of [null, '']) {
        const todas = filtrarDonaciones(estado, vacio);
        assert.deepEqual(ordenIds(todas), ordenIds(estado.donaciones));
        assert.ok(descendente(todas));
      }
    }),
    { numRuns: 100 },
  );
});
