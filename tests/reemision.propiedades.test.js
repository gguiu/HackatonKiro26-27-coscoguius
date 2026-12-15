import { test } from 'node:test';
import assert from 'node:assert/strict';
import fc from 'fast-check';
import { emitirCertificado } from '../src/js/certificados.js';

const fechaIso = fc
  .date({ min: new Date('2020-01-01T00:00:00Z'), max: new Date('2040-12-31T00:00:00Z'), noInvalidDate: true })
  .map((d) => d.toISOString().slice(0, 10));

const estadoBase = {
  version: 1,
  inicializado: true,
  indicadorDemo: false,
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
  donaciones: [],
  certificados: [],
  contadores: {},
};

// Estado con una donación ya certificada, más otras donaciones y certificados previos.
const escenario = fc
  .record({
    importeCentimos: fc.integer({ min: 1, max: 1000000 }),
    fechaDonacion: fechaIso,
    primeraEmision: fechaIso,
    posterior: fechaIso,
    otras: fc.integer({ min: 0, max: 4 }),
  })
  .map(({ importeCentimos, fechaDonacion, primeraEmision, posterior, otras }) => {
    let estado = {
      ...estadoBase,
      donaciones: [
        { id: 'don-0', idDonante: 'd1', fecha: fechaDonacion, importeCentimos, formaPago: 'transferencia', proyecto: null },
        ...Array.from({ length: otras }, (_, i) => ({
          id: `don-${i + 1}`,
          idDonante: 'd1',
          fecha: fechaDonacion,
          importeCentimos,
          formaPago: 'transferencia',
          proyecto: null,
        })),
      ],
    };
    for (let i = otras; i >= 1; i--) {
      estado = emitirCertificado(estado, `don-${i}`, primeraEmision).estado;
    }
    const primera = emitirCertificado(estado, 'don-0', primeraEmision);
    return { primera, posterior };
  });

// Feature: nucleo-donaciones, Property 17: Reemitir un certificado es idempotente
// **Validates: Requirements 10.3**
test('Property 17: reemitir una donación ya certificada devuelve el mismo número y fecha y no cambia el estado', () => {
  fc.assert(
    fc.property(escenario, ({ primera, posterior }) => {
      assert.equal(primera.ok, true);
      const antes = structuredClone(primera.estado);

      const segunda = emitirCertificado(primera.estado, 'don-0', posterior);

      assert.equal(segunda.ok, true);
      assert.equal(segunda.certificado.numero, primera.certificado.numero);
      assert.equal(segunda.certificado.fechaEmision, primera.certificado.fechaEmision);
      assert.deepEqual(segunda.estado, antes);
      assert.deepEqual(primera.estado, antes, 'la entrada no se modifica');
    }),
    { numRuns: 100 },
  );
});
