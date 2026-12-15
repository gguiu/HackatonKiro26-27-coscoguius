// Tests de propiedades de las condiciones de emisión de certificados (faltas de datos obligatorios).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fc from 'fast-check';
import { emitirCertificado, comprobarEmision } from '../src/js/certificados.js';
import { esNifValido } from '../src/js/validaciones.js';

const LETRAS_DNI = 'TRWAGMYFPDXBNJZSQVHLCKE';
const RUN = { numRuns: 100 };
const HOY = '2025-06-15';

const digitos = (n) => fc.array(fc.integer({ min: 0, max: 9 }), { minLength: n, maxLength: n }).map((a) => a.join(''));
const dniValido = digitos(8).map((num) => num + LETRAS_DNI[Number(num) % 23]);
// DNI con letra de control incorrecta
const dniInvalido = fc
  .tuple(digitos(8), fc.integer({ min: 1, max: 22 }))
  .map(([num, desp]) => num + LETRAS_DNI[(Number(num) + desp) % 23]);
const vacioGen = fc.constantFrom('', '   ', undefined, null);

// Cada defecto altera un único dato obligatorio y aporta la etiqueta de falta esperada.
const defectos = {
  denominacion: {
    etiqueta: 'Denominación de la entidad',
    aplicar: (e, v) => { e.entidad.denominacion = v; },
    gen: vacioGen,
  },
  nifEntidad: {
    etiqueta: null, // depende de si es vacío o inválido
    aplicar: (e, v) => { e.entidad.nif = v; },
    gen: fc.oneof(vacioGen, dniInvalido),
  },
  municipio: {
    etiqueta: 'Municipio de la entidad',
    aplicar: (e, v) => { e.entidad.municipio = v; },
    gen: vacioGen,
  },
  ley49: {
    etiqueta: 'La entidad debe estar acogida al régimen fiscal de la Ley 49/2002',
    aplicar: (e, v) => { e.entidad.acogidaLey49 = v; },
    gen: fc.constantFrom(false, undefined, null, 'si'),
  },
  nombreDonante: {
    etiqueta: 'Nombre y apellidos del donante',
    aplicar: (e, v) => { e.donantes[0].nombre = v; e.donantes[0].apellidos = ''; },
    gen: vacioGen,
  },
  nifDonante: {
    etiqueta: null,
    aplicar: (e, v) => { e.donantes[0].nif = v; },
    gen: fc.oneof(vacioGen, dniInvalido),
  },
  direccion: {
    etiqueta: 'Domicilio fiscal del donante',
    aplicar: (e, v) => { e.donantes[0].direccion = v; },
    gen: vacioGen,
  },
  fecha: {
    etiqueta: 'Fecha de la donación',
    aplicar: (e, v) => { e.donaciones[0].fecha = v; },
    gen: vacioGen,
  },
  importe: {
    etiqueta: 'Importe de la donación',
    aplicar: (e, v) => { e.donaciones[0].importeCentimos = v; },
    gen: fc.constantFrom(0, -5, undefined, null, 12.5, NaN),
  },
};
const claves = Object.keys(defectos);

function etiquetaDe(clave, valor) {
  const vacioV = valor === undefined || valor === null || String(valor).trim() === '';
  if (clave === 'nifEntidad') return vacioV ? 'NIF de la entidad' : 'El NIF de la entidad no es válido';
  if (clave === 'nifDonante') return vacioV ? 'NIF del donante' : 'El NIF del donante no es válido';
  return defectos[clave].etiqueta;
}

function estadoBase(nifEntidad, nifDonante, contadores) {
  return {
    entidad: {
      denominacion: 'Asociación Ejemplo',
      nif: nifEntidad,
      domicilio: 'Calle Entidad 5',
      codigoPostal: '22300',
      municipio: 'Barbastro',
      provincia: 'Huesca',
      acogidaLey49: true,
    },
    donantes: [{
      id: 'd1', tipo: 'fisica', nombre: 'Ana', apellidos: 'Pérez', nif: nifDonante,
      direccion: 'Calle Mayor 1', codigoPostal: '22300', municipio: 'Barbastro', provincia: 'Huesca',
    }],
    donaciones: [{ id: 'n1', idDonante: 'd1', fecha: '2025-03-01', importeCentimos: 5000 }],
    certificados: [],
    contadores,
  };
}

// Subconjunto de defectos con un valor defectuoso para cada uno.
const casoGen = fc
  .tuple(
    dniValido,
    dniValido,
    fc.dictionary(fc.constantFrom('2023', '2024', '2025'), fc.integer({ min: 0, max: 50 })).map((d) => ({ ...d })),
    fc.subarray(claves, { minLength: 1 }),
    fc.tuple(...claves.map((c) => defectos[c].gen)),
  )
  .map(([nifE, nifD, contadores, subconjunto, valores]) => ({
    nifE, nifD, contadores, subconjunto,
    valores: Object.fromEntries(claves.map((c, i) => [c, valores[i]])),
  }));

// Feature: nucleo-donaciones, Property 15: Si falta algún dato obligatorio no se emite y se listan exactamente los que faltan
// **Validates: Requirements 9.1, 9.2, 9.3, 9.4, 9.5**
test('Property 15: sin datos obligatorios no se emite, se listan exactamente las faltas, estado idéntico y sin consumir número', () => {
  fc.assert(
    fc.property(casoGen, ({ nifE, nifD, contadores, subconjunto, valores }) => {
      const estado = estadoBase(nifE, nifD, contadores);
      for (const c of subconjunto) defectos[c].aplicar(estado, valores[c]);
      const antes = structuredClone(estado);

      const resultado = emitirCertificado(estado, 'n1', HOY);
      const esperadas = subconjunto.map((c) => etiquetaDe(c, valores[c])).sort();

      assert.equal(resultado.ok, false);
      assert.equal(resultado.certificado, null);
      assert.deepEqual(resultado.faltas.map((f) => f.etiqueta).sort(), esperadas);
      // Estado idéntico (misma referencia y mismo contenido), sin certificados ni contadores nuevos
      assert.equal(resultado.estado, estado);
      assert.deepEqual(estado, antes);
      assert.equal(estado.certificados.length, 0);

      const comprobacion = comprobarEmision(estado, 'n1');
      assert.equal(comprobacion.ok, false);
      assert.deepEqual(comprobacion.faltas.map((f) => f.etiqueta).sort(), esperadas);
    }),
    RUN,
  );
});

test('Property 15 (control): con todos los datos válidos sí se emite', () => {
  fc.assert(
    fc.property(dniValido, dniValido, (nifE, nifD) => {
      assert.ok(esNifValido(nifE) && esNifValido(nifD));
      const r = emitirCertificado(estadoBase(nifE, nifD, {}), 'n1', HOY);
      assert.equal(r.ok, true);
      assert.equal(r.certificado.numero, '2025-0001');
    }),
    RUN,
  );
});

// Feature: certificado-impresion-domicilio, Property 3: La emisión exige el domicilio fiscal completo
// **Validates: Requirements 2.7, 3.6**
const textoDomicilio = fc.stringMatching(/^[A-Za-z0-9]{1,12}$/);
const CAMPOS_DOMICILIO = ['direccion', 'codigoPostal', 'municipio', 'provincia'];

test('Property 3: falta de código postal, municipio o provincia del donante rechaza la emisión con "Domicilio fiscal del donante"', () => {
  fc.assert(
    fc.property(
      dniValido,
      dniValido,
      fc.subarray(['codigoPostal', 'municipio', 'provincia'], { minLength: 1 }),
      fc.constantFrom('', '   ', '\t ', undefined, null),
      (nifE, nifD, ausentes, vacio) => {
        const estado = estadoBase(nifE, nifD, {});
        for (const c of ausentes) estado.donantes[0][c] = vacio;
        const antes = structuredClone(estado);

        const r = emitirCertificado(estado, 'n1', HOY);
        assert.equal(r.ok, false);
        assert.equal(r.certificado, null);
        assert.deepEqual(r.faltas, [{ etiqueta: 'Domicilio fiscal del donante', vista: '#/donantes' }]);
        assert.deepEqual(estado, antes);

        const c = comprobarEmision(estado, 'n1');
        assert.equal(c.ok, false);
        assert.deepEqual(c.faltas, [{ etiqueta: 'Domicilio fiscal del donante', vista: '#/donantes' }]);
      },
    ),
    RUN,
  );
});

test('Property 3 (control): con dirección, código postal, municipio y provincia informados se emite', () => {
  fc.assert(
    fc.property(dniValido, dniValido, fc.tuple(...CAMPOS_DOMICILIO.map(() => textoDomicilio)), (nifE, nifD, valores) => {
      const estado = estadoBase(nifE, nifD, {});
      CAMPOS_DOMICILIO.forEach((c, i) => { estado.donantes[0][c] = valores[i]; });
      const r = emitirCertificado(estado, 'n1', HOY);
      assert.equal(r.ok, true);
      assert.deepEqual(comprobarEmision(estado, 'n1').faltas ?? [], []);
    }),
    RUN,
  );
});

// Feature: certificado-impresion-domicilio, Property 6: La emisión exige el domicilio fiscal de la entidad
// **Validates: Requirements 2.12, 3.6**
const FALTA_ENTIDAD = { etiqueta: 'Domicilio fiscal de la entidad', vista: '#/entidad' };

test('Property 6: falta de domicilio, código postal o provincia de la entidad rechaza la emisión con "Domicilio fiscal de la entidad"', () => {
  fc.assert(
    fc.property(
      dniValido,
      dniValido,
      fc.subarray(['domicilio', 'codigoPostal', 'provincia'], { minLength: 1 }),
      fc.constantFrom('', '   ', '\t ', undefined, null),
      (nifE, nifD, ausentes, vacio) => {
        const estado = estadoBase(nifE, nifD, {});
        for (const c of ausentes) estado.entidad[c] = vacio;
        const antes = structuredClone(estado);

        const r = emitirCertificado(estado, 'n1', HOY);
        assert.equal(r.ok, false);
        assert.equal(r.certificado, null);
        assert.deepEqual(r.faltas, [FALTA_ENTIDAD]);
        assert.deepEqual(estado, antes);

        const c = comprobarEmision(estado, 'n1');
        assert.equal(c.ok, false);
        assert.deepEqual(c.faltas, [FALTA_ENTIDAD]);
      },
    ),
    RUN,
  );
});

test('Property 6 (control): con domicilio, código postal y provincia de la entidad informados se emite', () => {
  fc.assert(
    fc.property(dniValido, dniValido, fc.tuple(textoDomicilio, textoDomicilio, textoDomicilio), (nifE, nifD, [dom, cp, prov]) => {
      const estado = estadoBase(nifE, nifD, {});
      Object.assign(estado.entidad, { domicilio: dom, codigoPostal: cp, provincia: prov });
      const r = emitirCertificado(estado, 'n1', HOY);
      assert.equal(r.ok, true);
      assert.deepEqual(comprobarEmision(estado, 'n1').faltas ?? [], []);
    }),
    RUN,
  );
});
