import { test } from 'node:test';
import assert from 'node:assert/strict';
import fc from 'fast-check';
import { borrarDonante } from '../src/js/donantes.js';

const texto = fc.string({ maxLength: 20 });

const donante = fc.record({
  id: fc.uuid(),
  tipo: fc.constantFrom('fisica', 'juridica'),
  nombre: texto,
  apellidos: texto,
  nif: texto,
  direccion: texto,
  codigoPostal: texto,
  municipio: texto,
  provincia: texto,
  consentimiento: fc.boolean(),
  anonimizado: fc.boolean(),
}, { noNullPrototype: true });

const formaPago = fc.constantFrom('transferencia', 'domiciliacion', 'tarjeta', 'bizum', 'efectivo');

// Estado con donantes de id único y donaciones asignadas a donantes del estado.
const estadoYDonante = fc
  .uniqueArray(donante, { minLength: 1, maxLength: 6, selector: (d) => d.id })
  .chain((donantes) =>
    fc
      .tuple(
        fc.array(
          fc.record({
            id: fc.uuid(),
            idDonante: fc.constantFrom(...donantes.map((d) => d.id)),
            fecha: fc.constant('2025-03-14'),
            importeCentimos: fc.integer({ min: 1, max: 1000000 }),
            formaPago,
            proyecto: fc.constantFrom(null, 'Lince ibérico'),
          }, { noNullPrototype: true }),
          { maxLength: 10 },
        ),
        fc.constantFrom(...donantes.map((d) => d.id)),
      )
      .map(([donaciones, idObjetivo]) => ({
        estado: { version: 1, inicializado: true, indicadorDemo: false, entidad: null, donantes, donaciones, certificados: [], contadores: {} },
        idObjetivo,
      })),
  );

// Feature: nucleo-donaciones, Property 10: Borrar un donante respeta las donaciones
// **Validates: Requirements 4.4, 4.6**
test('Property 10: borrarDonante bloquea con donaciones y, sin ellas, elimina solo ese donante', () => {
  fc.assert(
    fc.property(estadoYDonante, ({ estado, idObjetivo }) => {
      const copia = structuredClone(estado);
      const resultado = borrarDonante(estado, idObjetivo);
      assert.deepEqual(estado, copia, 'la entrada no se modifica');

      const tieneDonaciones = estado.donaciones.some((d) => d.idDonante === idObjetivo);
      if (tieneDonaciones) {
        assert.equal(resultado.ok, false);
        assert.equal(resultado.motivo, 'tiene-donaciones');
        assert.deepEqual(resultado.estado, copia);
      } else {
        assert.equal(resultado.ok, true);
        assert.deepEqual(resultado.estado, {
          ...copia,
          donantes: copia.donantes.filter((d) => d.id !== idObjetivo),
        });
      }
    }),
    { numRuns: 100 },
  );
});
