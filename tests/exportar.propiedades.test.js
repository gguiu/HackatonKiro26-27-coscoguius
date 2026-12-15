import { test } from 'node:test';
import assert from 'node:assert/strict';
import fc from 'fast-check';
import { exportarDonante } from '../src/js/donantes.js';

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
});

const formaPago = fc.constantFrom('transferencia', 'domiciliacion', 'tarjeta', 'bizum', 'efectivo');

// Estado con donantes de id único, donaciones de id único y certificados de algunas donaciones.
const estadoYDonante = fc
  .uniqueArray(donante, { minLength: 1, maxLength: 6, selector: (d) => d.id })
  .chain((donantes) =>
    fc
      .tuple(
        fc.uniqueArray(
          fc.record({
            id: fc.uuid(),
            idDonante: fc.constantFrom(...donantes.map((d) => d.id)),
            fecha: fc.constant('2025-03-14'),
            importeCentimos: fc.integer({ min: 1, max: 1000000 }),
            formaPago,
            proyecto: fc.constantFrom(null, 'Lince ibérico'),
          }),
          { maxLength: 10, selector: (d) => d.id },
        ),
        fc.constantFrom(...donantes.map((d) => d.id)),
        fc.array(fc.boolean(), { maxLength: 10 }),
      )
      .map(([donaciones, idObjetivo, marcas]) => {
        const certificados = donaciones
          .filter((_, i) => marcas[i])
          .map((d, i) => ({ numero: `2025-${String(i + 1).padStart(4, '0')}`, idDonacion: d.id, fechaEmision: '2026-01-10' }));
        return {
          estado: { version: 1, inicializado: true, indicadorDemo: false, entidad: null, donantes, donaciones, certificados, contadores: {} },
          idObjetivo,
        };
      }),
  );

// Feature: nucleo-donaciones, Property 12: La exportación de un donante contiene sus datos y solo los suyos
// **Validates: Requirements 4.9**
test('Property 12: el JSON de exportarDonante contiene los datos del donante y exactamente sus donaciones', () => {
  fc.assert(
    fc.property(estadoYDonante, ({ estado, idObjetivo }) => {
      // fc.record crea objetos sin prototipo: se normaliza con JSON para comparar
      const copia = JSON.parse(JSON.stringify(estado));
      const antes = JSON.stringify(estado);
      const resultado = exportarDonante(estado, idObjetivo);
      assert.equal(JSON.stringify(estado), antes, 'la entrada no se modifica');
      assert.equal(resultado.ok, true);

      const reinterpretado = JSON.parse(resultado.json);
      assert.deepEqual(reinterpretado.donante, copia.donantes.find((d) => d.id === idObjetivo));

      const esperadas = copia.donaciones.filter((d) => d.idDonante === idObjetivo);
      assert.deepEqual(reinterpretado.donaciones, esperadas);
      assert.ok(reinterpretado.donaciones.every((d) => d.idDonante === idObjetivo));

      const idsEsperados = new Set(esperadas.map((d) => d.id));
      assert.ok(reinterpretado.certificados.every((c) => idsEsperados.has(c.idDonacion)));
    }),
    { numRuns: 100 },
  );
});
