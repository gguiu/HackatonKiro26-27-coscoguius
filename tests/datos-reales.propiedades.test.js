import { test } from 'node:test';
import assert from 'node:assert/strict';
import fc from 'fast-check';
import { empezarConDatosReales, arrancar, restablecerDemo } from '../src/js/demo.js';
import { cargarEstado } from '../src/js/almacenamiento.js';

function crearAlmacen() {
  const datos = new Map();
  return {
    getItem: (k) => (datos.has(k) ? datos.get(k) : null),
    setItem: (k, v) => datos.set(k, String(v)),
    removeItem: (k) => datos.delete(k),
  };
}

const demoJson = {
  entidad: { nombre: 'Entidad demo' },
  donantes: [{ id: 'd1', nombre: 'Ana' }],
  donaciones: [{ id: 'n1', donanteId: 'd1', importe: 1000 }],
};

function crearFetch(contador) {
  return async () => {
    contador.n += 1;
    return { ok: true, status: 200, json: async () => demoJson };
  };
}

// Feature: nucleo-donaciones, Property 20: Empezar con datos reales deja la aplicación vacía y sin marca
// **Validates: Requirements 21.3, 21.4, 21.7**
test('Property 20: empezarConDatosReales deja el estado vacío, sin marca, y arrancar no recarga la demo', async () => {
  await fc.assert(
    fc.asyncProperty(
      fc.boolean(), // estado previo: con demo cargada o sin inicializar
      fc.boolean(), // con contadores/certificados previos
      async (conDemo, _extra) => {
        const almacen = crearAlmacen();
        const contador = { n: 0 };
        const fetch = crearFetch(contador);
        if (conDemo) {
          const r = await restablecerDemo('data/demo.json', { fetch, almacen });
          assert.equal(r.ok, true);
        }
        contador.n = 0;

        const res = empezarConDatosReales({ almacen });
        assert.equal(res.ok, true);

        const guardado = cargarEstado(almacen);
        assert.equal(guardado.ok, true);
        for (const estado of [res.estado, guardado.estado]) {
          assert.equal(estado.entidad, null);
          assert.deepEqual(estado.donantes, []);
          assert.deepEqual(estado.donaciones, []);
          assert.deepEqual(estado.certificados, []);
          assert.deepEqual(estado.contadores, {});
          assert.equal(estado.indicadorDemo, false);
          assert.equal(estado.inicializado, true);
        }

        const arr = await arrancar('data/demo.json', { fetch, almacen });
        assert.equal(arr.ok, true);
        assert.equal(arr.demoCargada, false);
        assert.equal(contador.n, 0);
        assert.deepEqual(cargarEstado(almacen).estado, guardado.estado);
      }
    ),
    { numRuns: 100 }
  );
});
