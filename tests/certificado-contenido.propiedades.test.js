import { test } from 'node:test';
import assert from 'node:assert/strict';
import fc from 'fast-check';
import { comprobarEmision, emitirCertificado, construirCertificado } from '../src/js/certificados.js';
import { formatearImporte, isoAFechaEs, nombreCompleto } from '../src/js/formato.js';

const LETRAS = 'TRWAGMYFPDXBNJZSQVHLCKE';

const texto = fc
  .stringMatching(/^[A-Za-zÁÉÍÓÚáéíóúñÑ][A-Za-zÁÉÍÓÚáéíóúñÑ0-9 ,.]{0,24}$/)
  .filter((s) => s.trim() !== '');

const dni = fc
  .integer({ min: 0, max: 99999999 })
  .map((n) => `${String(n).padStart(8, '0')}${LETRAS[n % 23]}`);

const fechaIso = fc
  .date({ min: new Date('2020-01-01T00:00:00Z'), max: new Date('2040-12-31T00:00:00Z'), noInvalidDate: true })
  .map((d) => d.toISOString().slice(0, 10));

const escenario = fc.record({
  denominacion: texto,
  nifEntidad: dni,
  municipio: texto,
  domicilioEntidad: texto,
  codigoPostalEntidad: fc.stringMatching(/^[0-9]{5}$/),
  provinciaEntidad: texto,
  tipo: fc.constantFrom('fisica', 'juridica'),
  nombre: texto,
  apellidos: texto,
  razonSocial: texto,
  nifDonante: dni,
  direccion: texto,
  codigoPostal: fc.stringMatching(/^[0-9]{5}$/),
  municipioDonante: texto,
  provincia: texto,
  importeCentimos: fc.integer({ min: 1, max: 100000000 }),
  fechaDonacion: fechaIso,
  fechaEmision: fechaIso,
  incluirProyecto: fc.boolean(),
  indicadorDemo: fc.boolean(),
});

function domicilioDonante(e) {
  return { direccion: e.direccion, codigoPostal: e.codigoPostal, municipio: e.municipioDonante, provincia: e.provincia };
}

function montar(e) {
  const donante = e.tipo === 'juridica'
    ? { id: 'd1', tipo: 'juridica', razonSocial: e.razonSocial, nif: e.nifDonante, ...domicilioDonante(e) }
    : { id: 'd1', tipo: 'fisica', nombre: e.nombre, apellidos: e.apellidos, nif: e.nifDonante, ...domicilioDonante(e) };
  return {
    version: 1,
    inicializado: true,
    indicadorDemo: e.indicadorDemo,
    entidad: { denominacion: e.denominacion, nif: e.nifEntidad, domicilio: e.domicilioEntidad, codigoPostal: e.codigoPostalEntidad, municipio: e.municipio, provincia: e.provinciaEntidad, acogidaLey49: true },
    donantes: [{ ...donante, consentimiento: true, anonimizado: false }],
    donaciones: [
      { id: 'don-1', idDonante: 'd1', fecha: e.fechaDonacion, importeCentimos: e.importeCentimos, formaPago: 'transferencia', proyecto: null },
    ],
    certificados: [],
    contadores: {},
  };
}

// Feature: nucleo-donaciones, Property 13: El certificado contiene todo el contenido obligatorio
// **Validates: Requirements 8.1, 8.2, 8.3, 8.4, 8.5, 8.6, 8.7**
test('Property 13: el modelo del certificado contiene todo el contenido obligatorio', () => {
  fc.assert(
    fc.property(escenario, (e) => {
      const estado = montar(e);
      assert.equal(comprobarEmision(estado, 'don-1').ok, true);
      const emision = emitirCertificado(estado, 'don-1', e.fechaEmision);
      assert.equal(emision.ok, true);

      const m = construirCertificado(emision.estado, 'don-1', { incluirProyecto: e.incluirProyecto });
      assert.ok(m);

      // Donante (8.1)
      assert.equal(m.donante.nif, e.nifDonante);
      assert.equal(m.donante.nombre, nombreCompleto(estado.donantes[0]));
      assert.ok(m.donante.nombre.trim() !== '');
      // Entidad (8.2)
      assert.equal(m.entidad.denominacion, e.denominacion);
      assert.equal(m.entidad.nif, e.nifEntidad);
      // Mención artículo 16 (8.3)
      assert.match(m.mencionArticulo16, /artículo 16/);
      // Fecha e importe (8.4)
      assert.equal(m.fechaDonacion, isoAFechaEs(e.fechaDonacion));
      assert.equal(m.importe, formatearImporte(e.importeCentimos));
      // Irrevocable (8.5)
      assert.match(m.caracterIrrevocable, /irrevocable/);
      // Número, lugar y fecha de emisión (8.6)
      assert.equal(m.numero, emision.certificado.numero);
      assert.match(m.numero, /^\d{4}-\d{4}$/);
      assert.equal(m.lugarEmision, e.municipio);
      assert.equal(m.fechaEmision, isoAFechaEs(e.fechaEmision));
      // Artículo 24, firma y sello (8.7)
      assert.match(m.referenciaLegal, /artículo 24/);
      assert.ok(typeof m.firmaYSello === 'string' && /firma/i.test(m.firmaYSello) && /sello/i.test(m.firmaYSello));
    }),
    { numRuns: 100 },
  );
});

// Feature: certificado-impresion-domicilio, Property 1: El domicilio del donante contiene los cuatro componentes
// **Validates: Requirements 2.4, 3.4**
test('Property 1: el domicilio del donante contiene dirección, código postal, municipio y provincia en orden', () => {
  fc.assert(
    fc.property(escenario, (e) => {
      const estado = montar(e);
      const emision = emitirCertificado(estado, 'don-1', e.fechaEmision);
      assert.equal(emision.ok, true);

      const m = construirCertificado(emision.estado, 'don-1', { incluirProyecto: e.incluirProyecto });
      const domicilio = m.donante.domicilio;

      let desde = 0;
      for (const [nombre, valor] of [
        ['dirección', e.direccion.trim()],
        ['código postal', e.codigoPostal],
        ['municipio', e.municipioDonante.trim()],
        ['provincia', e.provincia.trim()],
      ]) {
        const pos = domicilio.indexOf(valor, desde);
        assert.ok(pos >= 0, `falta ${nombre} "${valor}" en el domicilio "${domicilio}"`);
        desde = pos + valor.length;
      }
    }),
    { numRuns: 100 },
  );
});

// Feature: certificado-impresion-domicilio, Property 2: El domicilio de la entidad contiene los cuatro componentes
// **Validates: Requirements 2.5**
test('Property 2: el domicilio de la entidad contiene domicilio, código postal, municipio y provincia en orden', () => {
  fc.assert(
    fc.property(escenario, (e) => {
      const estado = montar(e);
      const emision = emitirCertificado(estado, 'don-1', e.fechaEmision);
      assert.equal(emision.ok, true);

      const m = construirCertificado(emision.estado, 'don-1', { incluirProyecto: e.incluirProyecto });
      const domicilio = m.entidad.domicilio;
      assert.equal(typeof domicilio, 'string', 'el modelo no expone entidad.domicilio');

      let desde = 0;
      for (const [nombre, valor] of [
        ['domicilio', e.domicilioEntidad.trim()],
        ['código postal', e.codigoPostalEntidad],
        ['municipio', e.municipio.trim()],
        ['provincia', e.provinciaEntidad.trim()],
      ]) {
        const pos = domicilio.indexOf(valor, desde);
        assert.ok(pos >= 0, `falta ${nombre} "${valor}" en el domicilio "${domicilio}"`);
        desde = pos + valor.length;
      }
    }),
    { numRuns: 100 },
  );
});
