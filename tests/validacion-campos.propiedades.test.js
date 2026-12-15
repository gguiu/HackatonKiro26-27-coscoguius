// Tests de propiedades de la validación de formularios (entidad, donante y donación).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fc from 'fast-check';
import { validarEntidad, validarDonante, validarDonacion, FORMAS_PAGO } from '../src/js/validaciones.js';
import { guardarEntidad } from '../src/js/entidad.js';
import { guardarDonante } from '../src/js/donantes.js';
import { guardarDonacion } from '../src/js/donaciones.js';

const RUN = { numRuns: 100 };
const LETRAS_DNI = 'TRWAGMYFPDXBNJZSQVHLCKE';
const LETRAS_CIF = 'JABCDEFGHI';
const HOY = '2025-06-15';

const campos = (errores) => errores.map((e) => e.campo).sort();
const ordenados = (lista) => [...lista].sort();

// ---------- Generadores ----------
const digitos = (n) => fc.array(fc.integer({ min: 0, max: 9 }), { minLength: n, maxLength: n }).map((a) => a.join(''));
const textoOk = fc.stringMatching(/^[A-Za-zÁÉÍÓÚáéíóúñÑ][A-Za-zÁÉÍÓÚáéíóúñÑ ]{0,15}$/).filter((s) => s.trim() !== '');
const textoVacio = fc.constantFrom('', ' ', '   ', undefined, null);

const dniOk = digitos(8).map((n) => n + LETRAS_DNI[Number(n) % 23]);
const cifOk = digitos(7).map((num) => {
  let suma = 0;
  for (let i = 0; i < 7; i++) {
    const d = Number(num[i]);
    suma += i % 2 === 0 ? Math.floor((d * 2) / 10) + ((d * 2) % 10) : d;
  }
  return 'G' + num + LETRAS_CIF[(10 - (suma % 10)) % 10]; // tipo G: letra o dígito
});
// NIF con control alterado: se cambia la letra del DNI por otra distinta
const dniMalo = dniOk.map((n) => n.slice(0, 8) + LETRAS_DNI[(LETRAS_DNI.indexOf(n[8]) + 1) % 23]);
const nifMalo = fc.oneof(textoVacio, dniMalo, fc.constant('ABC'), fc.constant('1234'));

// Subconjunto (posiblemente vacío) de una lista de campos
const subconjunto = (lista) => fc.subarray(lista);

// Dado un conjunto de campos inválidos, elige para cada uno un valor de entre `malos` y para el resto uno de `buenos`
function formulario(lista, invalidos, buenos, malos) {
  return fc
    .tuple(...lista.map((c) => (invalidos.includes(c) ? malos[c] : buenos[c])))
    .map((valores) => Object.fromEntries(lista.map((c, i) => [c, valores[i]])));
}

// ---------- Entidad (Req 1.4) ----------
const CAMPOS_ENTIDAD = ['denominacion', 'nif', 'domicilio', 'municipio'];
const entidadCaso = subconjunto(CAMPOS_ENTIDAD).chain((invalidos) =>
  formulario(
    CAMPOS_ENTIDAD,
    invalidos,
    { denominacion: textoOk, nif: fc.oneof(dniOk, cifOk), domicilio: textoOk, municipio: textoOk },
    { denominacion: textoVacio, nif: nifMalo, domicilio: textoVacio, municipio: textoVacio },
  ).chain((datos) => fc.boolean().map((acogidaLey49) => ({ invalidos, datos: { ...datos, acogidaLey49 } }))),
);

// Feature: nucleo-donaciones, Property 4: La validación señala exactamente los campos inválidos
// **Validates: Requirements 1.4**
test('Property 4: entidad, los errores señalan exactamente los campos inválidos', () => {
  fc.assert(
    fc.property(entidadCaso, ({ invalidos, datos }) => {
      assert.deepEqual(campos(validarEntidad(datos)), ordenados(invalidos));
    }),
    RUN,
  );
});

// Feature: nucleo-donaciones, Property 4: La validación señala exactamente los campos inválidos
// **Validates: Requirements 1.4**
test('Property 4: entidad, guardar con errores no modifica el estado y completo no devuelve errores', () => {
  fc.assert(
    fc.property(entidadCaso, ({ invalidos, datos }) => {
      const estado = { entidad: null, donantes: [], donaciones: [], certificados: [], indicadorDemo: true };
      const copia = structuredClone(estado);
      const r = guardarEntidad(estado, datos);
      if (invalidos.length > 0) {
        assert.equal(r.ok, false);
        assert.equal(r.estado, estado);
        assert.deepEqual(campos(r.errores), ordenados(invalidos));
      } else {
        assert.equal(r.ok, true);
        assert.deepEqual(r.errores, []);
      }
      assert.deepEqual(estado, copia); // la entrada nunca se modifica
    }),
    RUN,
  );
});

// ---------- Donante (Req 3.1, 3.6, 5.4) ----------
const CAMPOS_DONANTE_COMUN = ['nif', 'direccion', 'codigoPostal', 'municipio', 'provincia', 'consentimiento'];
const cpMalo = fc.oneof(textoVacio, digitos(4), digitos(6), fc.constant('abcde'));

const donanteCaso = fc.constantFrom('fisica', 'juridica').chain((tipo) => {
  const propios = tipo === 'fisica' ? ['nombre', 'apellidos'] : ['razonSocial'];
  const lista = [...propios, ...CAMPOS_DONANTE_COMUN];
  return subconjunto(lista).chain((invalidos) =>
    formulario(
      lista,
      invalidos,
      {
        nombre: textoOk,
        apellidos: textoOk,
        razonSocial: textoOk,
        nif: tipo === 'fisica' ? dniOk : cifOk,
        direccion: textoOk,
        codigoPostal: digitos(5),
        municipio: textoOk,
        provincia: textoOk,
        consentimiento: fc.constant(true),
      },
      {
        nombre: textoVacio,
        apellidos: textoVacio,
        razonSocial: textoVacio,
        nif: nifMalo,
        direccion: textoVacio,
        codigoPostal: cpMalo,
        municipio: textoVacio,
        provincia: textoVacio,
        consentimiento: fc.constantFrom(false, undefined),
      },
    ).map((datos) => ({ invalidos, datos: { tipo, ...datos } })),
  );
});

// Feature: nucleo-donaciones, Property 4: La validación señala exactamente los campos inválidos
// **Validates: Requirements 3.6, 5.4, 3.1**
test('Property 4: donante, los errores señalan exactamente los campos inválidos', () => {
  fc.assert(
    fc.property(donanteCaso, ({ invalidos, datos }) => {
      assert.deepEqual(campos(validarDonante(datos, [], null)), ordenados(invalidos));
    }),
    RUN,
  );
});

// Feature: nucleo-donaciones, Property 4: La validación señala exactamente los campos inválidos
// **Validates: Requirements 3.6, 5.4, 3.1**
test('Property 4: donante, guardar con errores no modifica el estado y completo no devuelve errores', () => {
  fc.assert(
    fc.property(donanteCaso, ({ invalidos, datos }) => {
      const estado = { entidad: null, donantes: [], donaciones: [], certificados: [], indicadorDemo: false };
      const copia = structuredClone(estado);
      const r = guardarDonante(estado, datos);
      if (invalidos.length > 0) {
        assert.equal(r.ok, false);
        assert.equal(r.estado, estado);
        assert.deepEqual(campos(r.errores), ordenados(invalidos));
        assert.equal(estado.donantes.length, 0);
      } else {
        assert.equal(r.ok, true);
        assert.deepEqual(r.errores, []);
        assert.equal(r.estado.donantes.length, 1);
      }
      assert.deepEqual(estado, copia);
    }),
    RUN,
  );
});

// ---------- Donación (Req 6.1, 6.6) ----------
const CAMPOS_DONACION = ['idDonante', 'fecha', 'importe', 'formaPago'];
const DONANTES = [{ id: 'donante-1' }, { id: 'donante-2' }];
const aIso = (dias) => new Date(Date.UTC(2025, 5, 15) + dias * 86400000).toISOString().slice(0, 10);
const fechaOk = fc.integer({ min: 0, max: 3000 }).map((d) => aIso(-d));
const fechaMala = fc.oneof(textoVacio, fc.integer({ min: 1, max: 3000 }).map(aIso), fc.constant('15/06/2025'), fc.constant('no-fecha'));
const importeOk = fc
  .tuple(fc.integer({ min: 0, max: 99999 }), fc.integer({ min: 0, max: 99 }), fc.boolean())
  .filter(([e, c]) => e * 100 + c > 0)
  .map(([e, c, conDec]) => (conDec ? `${e},${String(c).padStart(2, '0')}` : String(Math.max(e, 1))));
const importeMalo = fc.constantFrom('', '0', '0,00', '-5', 'abc', '1,234', '1,2345', undefined, null);

const donacionCaso = subconjunto(CAMPOS_DONACION).chain((invalidos) =>
  formulario(
    CAMPOS_DONACION,
    invalidos,
    {
      idDonante: fc.constantFrom(...DONANTES.map((d) => d.id)),
      fecha: fechaOk,
      importe: importeOk,
      formaPago: fc.constantFrom(...FORMAS_PAGO),
    },
    {
      idDonante: fc.constantFrom('', 'inexistente', undefined),
      fecha: fechaMala,
      importe: importeMalo,
      formaPago: fc.constantFrom('', 'cripto', undefined),
    },
  ).map((datos) => ({ invalidos, datos })),
);

// Feature: nucleo-donaciones, Property 4: La validación señala exactamente los campos inválidos
// **Validates: Requirements 6.6, 6.1**
test('Property 4: donación, los errores señalan exactamente los campos inválidos', () => {
  fc.assert(
    fc.property(donacionCaso, ({ invalidos, datos }) => {
      assert.deepEqual(campos(validarDonacion(datos, DONANTES, HOY)), ordenados(invalidos));
    }),
    RUN,
  );
});

// Feature: nucleo-donaciones, Property 4: La validación señala exactamente los campos inválidos
// **Validates: Requirements 6.6, 6.1**
test('Property 4: donación, guardar con errores no modifica el estado y completo no devuelve errores', () => {
  fc.assert(
    fc.property(donacionCaso, ({ invalidos, datos }) => {
      const estado = { entidad: null, donantes: DONANTES, donaciones: [], certificados: [], indicadorDemo: false };
      const copia = structuredClone(estado);
      const r = guardarDonacion(estado, datos, HOY);
      if (invalidos.length > 0) {
        assert.equal(r.ok, false);
        assert.equal(r.estado, estado);
        assert.deepEqual(campos(r.errores), ordenados(invalidos));
        assert.equal(estado.donaciones.length, 0);
      } else {
        assert.equal(r.ok, true);
        assert.deepEqual(r.errores, []);
        assert.equal(r.estado.donaciones.length, 1);
      }
      assert.deepEqual(estado, copia);
    }),
    RUN,
  );
});

