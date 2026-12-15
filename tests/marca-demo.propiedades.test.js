import { test } from 'node:test';
import assert from 'node:assert/strict';
import fc from 'fast-check';
import { construirCertificado, comprobarEmision, emitirCertificado, MARCA_DEMO } from '../src/js/certificados.js';
import { guardarEntidad } from '../src/js/entidad.js';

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

const escenario = fc.record({
  indicadorDemo: fc.boolean(),
  importeCentimos: fc.integer({ min: 1, max: 1000000 }),
  fechaDonacion: fechaIso,
  emitida: fc.boolean(),
  hoy: fechaIso,
  incluirProyecto: fc.boolean(),
});

function construirEstado({ indicadorDemo, importeCentimos, fechaDonacion, emitida, hoy }) {
  let estado = {
    ...estadoBase,
    indicadorDemo,
    donaciones: [
      { id: 'don-0', idDonante: 'd1', fecha: fechaDonacion, importeCentimos, formaPago: 'transferencia', proyecto: 'Proyecto' },
    ],
  };
  if (emitida) estado = emitirCertificado(estado, 'don-0', hoy).estado;
  return estado;
}

// Feature: nucleo-donaciones, Property 18: La marca de demostración aparece si y solo si el indicador está activo
// **Validates: Requirements 11.1, 11.5**
test('Property 18: el modelo del certificado incluye la marca de demostración si y solo si indicadorDemo es true', () => {
  fc.assert(
    fc.property(escenario, (e) => {
      const estado = construirEstado(e);
      assert.equal(comprobarEmision(estado, 'don-0').ok, true);

      const modelo = construirCertificado(estado, 'don-0', { incluirProyecto: e.incluirProyecto });

      if (e.indicadorDemo) {
        assert.equal(modelo.marcaDemo, MARCA_DEMO);
      } else {
        assert.equal(modelo.marcaDemo, null);
      }
      assert.equal(modelo.marcaDemo !== null, e.indicadorDemo);
    }),
    { numRuns: 100 },
  );
});

// Feature: nucleo-donaciones, Property 18: La marca de demostración aparece si y solo si el indicador está activo
// **Validates: Requirements 11.4**
test('Property 18: guardarEntidad deja indicadorDemo igual que antes', () => {
  const datosEntidad = fc.record({
    denominacion: fc.constantFrom('Fundación Lince', 'Asociación Río Alto', 'Cruz Local'),
    nif: fc.constantFrom('12345678Z', 'G12345674', 'invalido'),
    domicilio: fc.constantFrom('Calle Mayor 1', 'Plaza Sol 3'),
    municipio: fc.constantFrom('Barbastro', 'Huesca'),
    acogidaLey49: fc.boolean(),
  });

  fc.assert(
    fc.property(fc.boolean(), datosEntidad, (indicadorDemo, datos) => {
      const estado = { ...estadoBase, indicadorDemo };
      const resultado = guardarEntidad(estado, datos);
      assert.equal(resultado.estado.indicadorDemo, indicadorDemo);
      assert.equal(estado.indicadorDemo, indicadorDemo);
    }),
    { numRuns: 100 },
  );
});
