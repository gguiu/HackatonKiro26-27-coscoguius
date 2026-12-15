import { test } from 'node:test';
import assert from 'node:assert/strict';
import fc from 'fast-check';
import { guardarDonacion, borrarDonacion } from '../src/js/donaciones.js';

const HOY = '2026-06-15';
const formaPago = fc.constantFrom('transferencia', 'domiciliacion', 'tarjeta', 'bizum', 'efectivo');
const proyecto = fc.constantFrom(null, 'Lince ibérico', 'Fondo general');

const donacion = fc.record({
  id: fc.uuid(),
  idDonante: fc.uuid(),
  fecha: fc.constantFrom('2024-05-01', '2025-03-14', '2026-01-20'),
  importeCentimos: fc.integer({ min: 1, max: 1000000 }),
  formaPago,
  proyecto,
});

const caso = fc
  .uniqueArray(donacion, { minLength: 1, maxLength: 8, selector: (d) => d.id })
  .chain((donaciones) =>
    fc.tuple(
      fc.constant(donaciones),
      fc.nat({ max: donaciones.length - 1 }),
      fc.array(fc.boolean(), { minLength: donaciones.length, maxLength: donaciones.length }),
      fc.integer({ min: 1, max: 9999 }),
      fc.record({ fecha: fc.constantFrom('2025-01-01', '2026-02-02'), importeCentimos: fc.integer({ min: 1, max: 1000000 }), formaPago, proyecto }),
    ),
  )
  .map(([donaciones, indice, conCert, numero, cambios]) => {
    const elegida = donaciones[indice];
    const certificados = donaciones
      .filter((d, i) => i === indice || conCert[i])
      .map((d, i) => ({
        numero: d === elegida ? `2025-${String(numero).padStart(4, '0')}` : `2024-${String(i + 1).padStart(4, '0')}`,
        idDonacion: d.id,
      }));
    const estado = {
      version: 1,
      inicializado: true,
      indicadorDemo: false,
      entidad: null,
      donantes: [{ id: elegida.idDonante, tipo: 'fisica', nombre: 'A', apellidos: 'B', nif: 'X', consentimiento: true, anonimizado: false }],
      donaciones,
      certificados,
      contadores: {},
    };
    const numeroElegida = certificados.find((c) => c.idDonacion === elegida.id).numero;
    return structuredClone({ estado, elegida, cambios, numeroElegida });
  });

// Feature: nucleo-donaciones, Property 24: Una donación certificada es inmutable
// **Validates: Requirements 22.6, 22.7**
test('Property 24: guardarDonacion (edición) sobre donación certificada bloquea y deja el estado idéntico', () => {
  fc.assert(
    fc.property(caso, ({ estado, elegida, cambios, numeroElegida }) => {
      const copia = structuredClone(estado);
      const r = guardarDonacion(estado, { ...elegida, ...cambios, id: elegida.id }, HOY);
      assert.equal(r.ok, false);
      assert.ok(r.bloqueo);
      assert.equal(r.bloqueo.numeroCertificado, numeroElegida);
      assert.ok(r.bloqueo.mensaje.includes(numeroElegida));
      assert.deepEqual(r.estado, copia);
      assert.deepEqual(estado, copia);
    }),
    { numRuns: 100 },
  );
});

// Feature: nucleo-donaciones, Property 24: Una donación certificada es inmutable
// **Validates: Requirements 22.6, 22.7**
test('Property 24: borrarDonacion sobre donación certificada bloquea y deja el estado idéntico', () => {
  fc.assert(
    fc.property(caso, ({ estado, elegida, numeroElegida }) => {
      const copia = structuredClone(estado);
      const r = borrarDonacion(estado, elegida.id);
      assert.equal(r.ok, false);
      assert.ok(r.bloqueo);
      assert.equal(r.bloqueo.numeroCertificado, numeroElegida);
      assert.ok(r.bloqueo.mensaje.includes(numeroElegida));
      assert.deepEqual(r.estado, copia);
      assert.deepEqual(estado, copia);
    }),
    { numRuns: 100 },
  );
});
