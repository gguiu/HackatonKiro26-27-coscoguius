// Feature: rediseno-visual, Property 5
// Cada fila del listado de donaciones tiene exactamente un botón "Certificado" hacia
// #/certificado/<id>, con nombre accesible que contiene el nombre del donante.
// **Validates: Requirements 9.5, 9.6, 9.7**
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fc from 'fast-check';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><html lang="es"><body></body></html>');
globalThis.window = dom.window;
globalThis.document = dom.window.document;

const { render } = await import('../src/js/vistas/donaciones.js');
const { nombreCompleto } = await import('../src/js/formato.js');

const palabra = fc.stringMatching(/^[A-Za-z]{3,10}$/);

const arbDonante = (i) =>
  fc.record({ nombre: palabra, apellidos: palabra }).map((p) => ({
    id: `d${i}`,
    tipo: 'fisica',
    nombre: p.nombre,
    apellidos: p.apellidos,
    nif: '12345678Z',
    direccion: 'Calle 1',
    codigoPostal: '22300',
    municipio: 'Jaca',
    provincia: 'Huesca',
    consentimiento: true,
    anonimizado: false,
  }));

const arbEscenario = fc
  .integer({ min: 1, max: 4 })
  .chain((nDonantes) =>
    fc.tuple(
      fc.tuple(...Array.from({ length: nDonantes }, (_, i) => arbDonante(i))),
      fc.array(
        fc.record({
          donante: fc.nat({ max: nDonantes - 1 }),
          dia: fc.integer({ min: 1, max: 28 }),
          mes: fc.integer({ min: 1, max: 12 }),
          importeCentimos: fc.integer({ min: 1, max: 1000000 }),
        }),
        { minLength: 1, maxLength: 12 },
      ),
    ),
  )
  .map(([donantes, dons]) => ({
    donantes,
    donaciones: dons.map((d, i) => ({
      id: `don-${i}`,
      idDonante: donantes[d.donante].id,
      fecha: `2025-${String(d.mes).padStart(2, '0')}-${String(d.dia).padStart(2, '0')}`,
      importeCentimos: d.importeCentimos,
      formaPago: 'transferencia',
      proyecto: null,
    })),
  }));

test('Property 5: cada fila del listado tiene su botón Certificado', () => {
  fc.assert(
    fc.property(arbEscenario, ({ donantes, donaciones }) => {
      const estado = {
        version: 1,
        inicializado: true,
        indicadorDemo: false,
        entidad: {},
        donantes,
        donaciones,
        certificados: [],
      };
      const destinos = [];
      const ctx = {
        obtenerEstado: () => estado,
        actualizarEstado: () => ({ ok: true }),
        anunciar: () => {},
        navegar: (h) => destinos.push(h),
        hoyIso: () => '2025-06-01',
        parametros: [],
      };
      const cont = document.createElement('div');
      document.body.appendChild(cont);
      try {
        render(cont, ctx);
        const botones = [...cont.querySelectorAll('table button')].filter(
          (b) => b.textContent === 'Certificado',
        );
        assert.equal(botones.length, donaciones.length);

        const porId = new Map(donantes.map((d) => [d.id, d]));
        const esperados = new Set(donaciones.map((d) => `#/certificado/${d.id}`));
        for (const b of botones) {
          b.click();
        }
        assert.equal(destinos.length, donaciones.length);
        assert.deepEqual(new Set(destinos), esperados);

        // Cada fila tiene exactamente un botón Certificado y su nombre accesible incluye al donante
        const filas = [...cont.querySelectorAll('table tbody tr')];
        assert.equal(filas.length, donaciones.length);
        for (const fila of filas) {
          const propios = [...fila.querySelectorAll('button')].filter(
            (b) => b.textContent === 'Certificado',
          );
          assert.equal(propios.length, 1);
        }
        for (const b of botones) {
          const etiqueta = b.getAttribute('aria-label') ?? '';
          const algunoCoincide = [...porId.values()].some((d) =>
            etiqueta.includes(nombreCompleto(d)),
          );
          assert.ok(algunoCoincide, `aria-label sin nombre de donante: ${etiqueta}`);
        }
        // Emparejamiento exacto: botón i -> donación i -> donante de esa donación
        botones.forEach((b, i) => {
          const don = donaciones.find((d) => destinos[i] === `#/certificado/${d.id}`);
          assert.ok(b.getAttribute('aria-label').includes(nombreCompleto(porId.get(don.idDonante))));
        });
      } finally {
        cont.remove();
      }
    }),
    { numRuns: 100 },
  );
});
