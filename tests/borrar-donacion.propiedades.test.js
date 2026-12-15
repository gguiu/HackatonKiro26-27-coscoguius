import { test } from 'node:test';
import assert from 'node:assert/strict';
import fc from 'fast-check';
import { borrarDonacion } from '../src/js/donaciones.js';

const formaPago = fc.constantFrom('transferencia', 'domiciliacion', 'tarjeta', 'bizum', 'efectivo');

const donacion = fc.record({
  id: fc.uuid(),
  idDonante: fc.uuid(),
  fecha: fc.constantFrom('2024-05-01', '2025-03-14', '2026-01-20'),
  importeCentimos: fc.integer({ min: 1, max: 1000000 }),
  formaPago,
  proyecto: fc.constantFrom(null, 'Lince ibérico', 'Fondo general'),
}).map((d) => ({ ...d })); // objeto normal (fast-check genera prototipo nulo)

// Estado con donaciones de id único; los certificados solo cubren donaciones distintas de la elegida.
const caso = fc
  .uniqueArray(donacion, { minLength: 1, maxLength: 8, selector: (d) => d.id })
  .chain((donaciones) =>
    fc.tuple(
      fc.constant(donaciones),
      fc.nat({ max: donaciones.length - 1 }),
      fc.array(fc.boolean(), { minLength: donaciones.length, maxLength: donaciones.length }),
      fc.array(fc.string({ maxLength: 10 }), { maxLength: 3 }),
    ),
  )
  .map(([donaciones, indice, conCert, donantes]) => {
    const elegida = donaciones[indice];
    const certificados = donaciones
      .filter((d, i) => i !== indice && conCert[i])
      .map((d, i) => ({ numero: `2025-${String(i + 1).padStart(4, '0')}`, idDonacion: d.id }));
    return { estado: { donantes, donaciones, certificados }, elegida };
  });

// Feature: nucleo-donaciones, Property 23: Borrar una donación sin certificado solo elimina esa donación
// **Validates: Requirements 22.4**
test('Property 23: borrarDonacion sin certificado devuelve el estado original sin esa donación', () => {
  fc.assert(
    fc.property(caso, ({ estado, elegida }) => {
      const copia = structuredClone(estado);
      const r = borrarDonacion(estado, elegida.id);
      assert.equal(r.ok, true);
      assert.deepEqual(estado, copia); // no muta la entrada
      assert.deepEqual(
        r.estado.donaciones,
        estado.donaciones.filter((d) => d.id !== elegida.id),
      );
      assert.deepEqual({ ...r.estado, donaciones: null }, { ...estado, donaciones: null });
    }),
    { numRuns: 100 },
  );
});
