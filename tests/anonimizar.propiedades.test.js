import { test } from 'node:test';
import assert from 'node:assert/strict';
import fc from 'fast-check';
import { anonimizarDonante } from '../src/js/donantes.js';

// Valores originales con prefijo propio para que nunca coincidan con los textos de sustitución.
const texto = (prefijo) => fc.string({ maxLength: 15 }).map((s) => `${prefijo}${s}`);

const donante = fc.record({
  id: fc.uuid(),
  tipo: fc.constantFrom('fisica', 'juridica'),
  nombre: texto('nom-'),
  apellidos: texto('ape-'),
  razonSocial: texto('rs-'),
  nif: texto('nif-'),
  direccion: texto('dir-'),
  codigoPostal: texto('cp-'),
  municipio: texto('mun-'),
  provincia: texto('prov-'),
  consentimiento: fc.boolean(),
  anonimizado: fc.constant(false),
});

const formaPago = fc.constantFrom('transferencia', 'domiciliacion', 'tarjeta', 'bizum', 'efectivo');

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
          }),
          { maxLength: 10 },
        ),
        fc.constantFrom(...donantes.map((d) => d.id)),
      )
      .map(([donaciones, idObjetivo]) => ({
        estado: { version: 1, inicializado: true, indicadorDemo: false, entidad: null, donantes, donaciones, certificados: [], contadores: {} },
        idObjetivo,
      })),
  );

// Feature: nucleo-donaciones, Property 11: Anonimizar conserva las donaciones y elimina los datos personales
// **Validates: Requirements 4.11**
test('Property 11: anonimizar conserva las donaciones y elimina los datos personales', () => {
  fc.assert(
    fc.property(estadoYDonante, ({ estado, idObjetivo }) => {
      const original = estado.donantes.find((d) => d.id === idObjetivo);
      const antes = JSON.parse(JSON.stringify(estado));
      const r = anonimizarDonante(estado, idObjetivo);

      assert.equal(r.ok, true);
      // No muta la entrada y las donaciones quedan idénticas
      assert.deepEqual(JSON.parse(JSON.stringify(estado)), antes);
      assert.deepEqual(r.estado.donaciones, estado.donaciones);

      const nuevo = r.estado.donantes.find((d) => d.id === idObjetivo);
      assert.equal(nuevo.anonimizado, true);
      assert.deepEqual(
        r.estado.donaciones.map((d) => ({ ...d })),
        antes.donaciones,
      );
      const serializado = JSON.stringify(nuevo);
      const campos = original.tipo === 'fisica'
        ? ['nombre', 'apellidos', 'nif', 'direccion', 'codigoPostal', 'municipio', 'provincia']
        : ['razonSocial', 'nif', 'direccion', 'codigoPostal', 'municipio', 'provincia'];
      for (const campo of campos) {
        assert.notEqual(nuevo[campo], original[campo]);
        assert.ok(!serializado.includes(original[campo]), `queda el valor original de ${campo}`);
      }
      // El resto de donantes no cambia
      for (const d of estado.donantes.filter((x) => x.id !== idObjetivo)) {
        assert.deepEqual(r.estado.donantes.find((x) => x.id === d.id), d);
      }
    }),
    { numRuns: 100 },
  );
});
