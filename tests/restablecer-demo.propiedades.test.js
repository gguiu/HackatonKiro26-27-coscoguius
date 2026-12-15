import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import fc from 'fast-check';
import { restablecerDemo } from '../src/js/demo.js';
import { cargarEstado, CLAVE_ESTADO } from '../src/js/almacenamiento.js';

const textoDemo = readFileSync(new URL('../data/demo.json', import.meta.url), 'utf8');
const demo = JSON.parse(textoDemo);

// fetch inyectado que lee data/demo.json con fs.
const fetchDemo = async () => ({ ok: true, status: 200, json: async () => JSON.parse(textoDemo) });

function crearAlmacenEnMemoria(inicial) {
  const datos = new Map();
  if (inicial !== undefined) datos.set(CLAVE_ESTADO, inicial);
  return {
    getItem: (clave) => (datos.has(clave) ? datos.get(clave) : null),
    setItem: (clave, valor) => { datos.set(clave, String(valor)); },
    removeItem: (clave) => { datos.delete(clave); },
  };
}

const texto = fc.string({ maxLength: 20 });

// Estado previo arbitrario con la forma del estado persistido.
const estadoPrevio = fc.record({
  version: fc.constant(1),
  inicializado: fc.boolean(),
  indicadorDemo: fc.boolean(),
  entidad: fc.record({ denominacion: texto, nif: texto }),
  donantes: fc.array(fc.record({ id: fc.uuid(), nombre: texto, nif: texto }), { maxLength: 5 }),
  donaciones: fc.array(
    fc.record({ id: fc.uuid(), idDonante: fc.uuid(), importeCentimos: fc.integer({ min: 1, max: 100000 }) }),
    { maxLength: 5 },
  ),
  certificados: fc.array(fc.record({ id: fc.uuid(), numero: texto }), { maxLength: 5 }),
  contadores: fc.dictionary(fc.constantFrom('2024', '2025', '2026'), fc.integer({ min: 1, max: 99 })),
});

function comprobarEstadoDemo(estado) {
  assert.equal(estado.indicadorDemo, true);
  assert.equal(estado.inicializado, true);
  assert.deepEqual(estado.entidad, demo.entidad);
  assert.deepEqual(estado.donantes, demo.donantes);
  assert.deepEqual(estado.donaciones, demo.donaciones);
  assert.deepEqual(estado.certificados, []);
  assert.deepEqual(estado.contadores, {});
}

// Feature: nucleo-donaciones, Property 19: Restablecer la demo es independiente del estado previo e idempotente
// **Validates: Requirements 16.3, 16.4, 21.8, 11.6**
test('Property 19: restablecerDemo produce siempre el estado de demo, sea cual sea el previo, e idempotente', async () => {
  await fc.assert(
    fc.asyncProperty(estadoPrevio, async (previo) => {
      const almacen = crearAlmacenEnMemoria(JSON.stringify(previo));
      const opciones = { fetch: fetchDemo, almacen };

      const r1 = await restablecerDemo('data/demo.json', opciones);
      assert.equal(r1.ok, true);
      comprobarEstadoDemo(r1.estado);
      const c1 = cargarEstado(almacen);
      assert.equal(c1.ok, true);
      comprobarEstadoDemo(c1.estado);

      // Idempotencia: una segunda aplicación deja el mismo estado.
      const r2 = await restablecerDemo('data/demo.json', opciones);
      assert.equal(r2.ok, true);
      assert.deepEqual(r2.estado, r1.estado);
      assert.deepEqual(cargarEstado(almacen).estado, c1.estado);

      // Independiente del previo: coincide con el resultado desde un almacén vacío.
      const limpio = crearAlmacenEnMemoria();
      const r0 = await restablecerDemo('data/demo.json', { fetch: fetchDemo, almacen: limpio });
      assert.deepEqual(r1.estado, r0.estado);
    }),
    { numRuns: 100 },
  );
});
