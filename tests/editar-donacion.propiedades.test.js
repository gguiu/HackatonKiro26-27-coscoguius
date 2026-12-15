import { test } from 'node:test';
import assert from 'node:assert/strict';
import fc from 'fast-check';
import { guardarDonacion, PROYECTOS } from '../src/js/donaciones.js';
import { FORMAS_PAGO } from '../src/js/validaciones.js';

const HOY = '2026-06-15';

const fechaPasada = fc
  .tuple(fc.integer({ min: 2020, max: 2025 }), fc.integer({ min: 1, max: 12 }), fc.integer({ min: 1, max: 28 }))
  .map(([a, m, d]) => `${a}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`);

const fechaFutura = fc
  .tuple(fc.integer({ min: 2026, max: 2030 }), fc.integer({ min: 1, max: 12 }), fc.integer({ min: 1, max: 28 }))
  .map(([a, m, d]) => `${a}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`)
  .filter((f) => f > HOY);

const proyecto = fc.constantFrom(null, ...PROYECTOS);
const formaPago = fc.constantFrom(...FORMAS_PAGO);
const importe = fc.integer({ min: 1, max: 10000000 });

const donante = fc.record({
  id: fc.uuid(),
  tipo: fc.constant('fisica'),
  nombre: fc.string({ maxLength: 10 }),
  apellidos: fc.string({ maxLength: 10 }),
  nif: fc.string({ maxLength: 9 }),
  consentimiento: fc.constant(true),
  anonimizado: fc.constant(false),
});

// Estado con donaciones (algunas certificadas) y una donación objetivo sin certificado.
const escenario = fc
  .uniqueArray(donante, { minLength: 1, maxLength: 4, selector: (d) => d.id })
  .chain((donantes) => {
    const ids = donantes.map((d) => d.id);
    return fc
      .tuple(
        fc.uniqueArray(
          fc.record({
            id: fc.uuid(),
            idDonante: fc.constantFrom(...ids),
            fecha: fechaPasada,
            importeCentimos: importe,
            formaPago,
            proyecto,
          }),
          { minLength: 1, maxLength: 8, selector: (d) => d.id },
        ),
        fc.array(fc.boolean(), { minLength: 8, maxLength: 8 }),
        fc.nat(),
        fc.record({ idDonante: fc.constantFrom(...ids), fecha: fechaPasada, importeCentimos: importe, formaPago, proyecto }),
        fc.constantFrom('idDonante', 'fecha', 'fechaFutura', 'importe', 'importeCero', 'formaPago', 'formaPagoVacia'),
      )
      .map(([donaciones, marcas, indice, validos, defecto]) => {
        // La donación objetivo nunca lleva certificado; las demás, según `marcas`.
        const objetivo = donaciones[indice % donaciones.length];
        const certificados = donaciones
          .filter((d) => d !== objetivo && marcas[donaciones.indexOf(d)])
          .map((d, i) => ({ numero: `2026-${String(i + 1).padStart(4, '0')}`, idDonacion: d.id }));
        const estado = {
          version: 1,
          inicializado: true,
          indicadorDemo: false,
          entidad: null,
          donantes,
          donaciones,
          certificados,
          contadores: {},
        };
        // structuredClone convierte los registros de fast-check en objetos planos.
        const plano = structuredClone({ estado, objetivo, validos, defecto });
        return plano;
      });
  });

function datosInvalidos(validos, defecto) {
  const d = { ...validos };
  switch (defecto) {
    case 'idDonante': d.idDonante = 'donante-inexistente'; break;
    case 'fecha': d.fecha = ''; break;
    case 'fechaFutura': d.fecha = '2999-01-01'; break;
    case 'importe': d.importeCentimos = -5; break;
    case 'importeCero': d.importeCentimos = 0; break;
    case 'formaPago': d.formaPago = 'cripto'; break;
    default: d.formaPago = ''; break;
  }
  return d;
}

// Feature: nucleo-donaciones, Property 22: Editar una donación sin certificado conserva los cambios y respeta las validaciones
// **Validates: Requirements 22.1, 22.2**
test('Property 22: guardarDonacion con datos válidos actualiza solo esa donación', () => {
  fc.assert(
    fc.property(escenario, ({ estado, objetivo, validos }) => {
      const copia = structuredClone(estado);
      const r = guardarDonacion(estado, { ...validos, id: objetivo.id }, HOY);
      assert.deepEqual(estado, copia, 'la entrada no se modifica');
      assert.equal(r.ok, true);
      assert.equal(r.estado.donaciones.length, copia.donaciones.length);
      for (const original of copia.donaciones) {
        const nueva = r.estado.donaciones.find((d) => d.id === original.id);
        if (original.id === objetivo.id) {
          assert.deepEqual(nueva, { id: objetivo.id, ...validos });
        } else {
          assert.deepEqual(nueva, original);
        }
      }
      assert.deepEqual(r.estado.donantes, copia.donantes);
      assert.deepEqual(r.estado.certificados, copia.certificados);
    }),
    { numRuns: 100 },
  );
});

// Feature: nucleo-donaciones, Property 22: Editar una donación sin certificado conserva los cambios y respeta las validaciones
// **Validates: Requirements 22.1, 22.2**
test('Property 22: guardarDonacion con datos inválidos rechaza y deja el estado idéntico', () => {
  fc.assert(
    fc.property(escenario, ({ estado, objetivo, validos, defecto }) => {
      const copia = structuredClone(estado);
      const r = guardarDonacion(estado, { ...datosInvalidos(validos, defecto), id: objetivo.id }, HOY);
      assert.equal(r.ok, false);
      assert.ok(r.errores.length > 0);
      assert.deepEqual(r.estado, copia);
      assert.deepEqual(estado, copia, 'la entrada no se modifica');
    }),
    { numRuns: 100 },
  );
});
