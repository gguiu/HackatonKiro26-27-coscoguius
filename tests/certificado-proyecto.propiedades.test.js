import { test } from 'node:test';
import assert from 'node:assert/strict';
import fc from 'fast-check';
import { construirCertificado } from '../src/js/certificados.js';

const proyecto = fc
  .string({ minLength: 1, maxLength: 40 })
  .filter((s) => s.trim().length > 0);

const escenario = fc.record({
  proyecto,
  incluirProyecto: fc.boolean(),
  importeCentimos: fc.integer({ min: 1, max: 1000000 }),
  indicadorDemo: fc.boolean(),
});

function crearEstado({ proyecto: p, importeCentimos, indicadorDemo }) {
  return {
    version: 1,
    inicializado: true,
    indicadorDemo,
    entidad: {
      denominacion: 'Fundación Lince del Somontano',
      nif: '12345678Z',
      domicilio: 'Calle Mayor 1',
      codigoPostal: '22300',
      municipio: 'Barbastro',
      provincia: 'Huesca',
      acogidaLey49: true,
    },
    donantes: [
      {
        id: 'd1',
        tipo: 'fisica',
        nombre: 'Ana',
        apellidos: 'López',
        nif: '87654321X',
        direccion: 'Calle Sol 2',
        codigoPostal: '22300',
        municipio: 'Barbastro',
        provincia: 'Huesca',
        consentimiento: true,
        anonimizado: false,
      },
    ],
    donaciones: [
      { id: 'don-0', idDonante: 'd1', fecha: '2025-03-10', importeCentimos, formaPago: 'transferencia', proyecto: p },
    ],
    certificados: [],
    contadores: {},
  };
}

// Feature: nucleo-donaciones, Property 14: El proyecto aparece en el certificado solo si se pide
// **Validates: Requirements 8.8, 8.9**
test('Property 14: el certificado incluye el proyecto si y solo si incluirProyecto es true', () => {
  fc.assert(
    fc.property(escenario, (e) => {
      const estado = crearEstado(e);
      const modelo = construirCertificado(estado, 'don-0', { incluirProyecto: e.incluirProyecto });

      assert.notEqual(modelo, null);
      if (e.incluirProyecto) {
        assert.equal(modelo.proyecto, e.proyecto);
      } else {
        assert.equal(modelo.proyecto, null);
      }
      // Sin opción explícita tampoco se incluye.
      assert.equal(construirCertificado(estado, 'don-0').proyecto, null);
    }),
    { numRuns: 100 },
  );
});
