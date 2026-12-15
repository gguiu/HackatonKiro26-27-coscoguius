// Tests de propiedades de las reglas de coherencia del donante (CP, tipo/NIF y NIF duplicado).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fc from 'fast-check';
import { validarDonante, esNifValido, normalizarNif } from '../src/js/validaciones.js';

const LETRAS_DNI = 'TRWAGMYFPDXBNJZSQVHLCKE';
const LETRAS_CIF = 'JABCDEFGHI';
const RUN = { numRuns: 100 };

const digitos = (n) => fc.array(fc.integer({ min: 0, max: 9 }), { minLength: n, maxLength: n }).map((a) => a.join(''));

const dniGen = digitos(8).map((num) => num + LETRAS_DNI[Number(num) % 23]);
const nieGen = fc
  .tuple(fc.constantFrom('X', 'Y', 'Z'), digitos(7))
  .map(([p, num]) => p + num + LETRAS_DNI[Number('XYZ'.indexOf(p) + num) % 23]);
const cifGen = fc.tuple(fc.constantFrom(...'ABCDEFGHJNPQRSUVW'.split('')), digitos(7)).map(([tipo, num]) => {
  let suma = 0;
  for (let i = 0; i < 7; i++) {
    const d = Number(num[i]);
    suma += i % 2 === 0 ? Math.floor((d * 2) / 10) + ((d * 2) % 10) : d;
  }
  const valor = (10 - (suma % 10)) % 10;
  const control = 'PQRSWN'.includes(tipo) || !'ABEH'.includes(tipo) ? LETRAS_CIF[valor] : String(valor);
  return tipo + num + control;
});

const nifPersonaGen = fc.oneof(dniGen, nieGen);

// Donante base coherente: solo el campo bajo prueba se altera en cada propiedad.
const base = {
  nombre: 'Ana',
  apellidos: 'Pérez',
  razonSocial: 'Asociación Ejemplo',
  direccion: 'Calle Mayor 1',
  codigoPostal: '22300',
  municipio: 'Barbastro',
  provincia: 'Huesca',
  consentimiento: true,
};
const camposDe = (errores) => errores.map((e) => e.campo);

// Feature: nucleo-donaciones, Property 5: Las reglas de coherencia del donante se cumplen
// **Validates: Requirements 3.9**
test('Property 5: un código postal que no tiene exactamente 5 dígitos se rechaza', () => {
  const cpInvalido = fc.string({ maxLength: 8 }).filter((s) => !/^\d{5}$/.test(s));
  fc.assert(
    fc.property(nifPersonaGen, cpInvalido, (nif, codigoPostal) => {
      const errores = validarDonante({ ...base, tipo: 'fisica', nif, codigoPostal }, []);
      assert.deepEqual(camposDe(errores), ['codigoPostal']);
    }),
    RUN,
  );
  fc.assert(
    fc.property(nifPersonaGen, digitos(5), (nif, codigoPostal) => {
      assert.deepEqual(validarDonante({ ...base, tipo: 'fisica', nif, codigoPostal }, []), []);
    }),
    RUN,
  );
});

// Feature: nucleo-donaciones, Property 5: Las reglas de coherencia del donante se cumplen
// **Validates: Requirements 3.8, 3.10**
test('Property 5: persona física con CIF y persona jurídica con DNI/NIE se rechazan', () => {
  fc.assert(
    fc.property(cifGen, (nif) => {
      assert.ok(esNifValido(nif));
      const errores = validarDonante({ ...base, tipo: 'fisica', nif }, []);
      assert.deepEqual(camposDe(errores), ['nif']);
    }),
    RUN,
  );
  fc.assert(
    fc.property(nifPersonaGen, (nif) => {
      assert.ok(esNifValido(nif));
      const errores = validarDonante({ ...base, tipo: 'juridica', nif }, []);
      assert.deepEqual(camposDe(errores), ['nif']);
    }),
    RUN,
  );
  // Combinaciones coherentes se aceptan
  fc.assert(
    fc.property(nifPersonaGen, cifGen, (persona, cif) => {
      assert.deepEqual(validarDonante({ ...base, tipo: 'fisica', nif: persona }, []), []);
      assert.deepEqual(validarDonante({ ...base, tipo: 'juridica', nif: cif }, []), []);
    }),
    RUN,
  );
});

// Feature: nucleo-donaciones, Property 5: Las reglas de coherencia del donante se cumplen
// **Validates: Requirements 3.8**
test('Property 5: un NIF duplicado de otro donante no anonimizado se rechaza', () => {
  const sucio = (nif) => ` ${nif.toLowerCase().split('').join('-')} `;
  fc.assert(
    fc.property(nifPersonaGen, fc.boolean(), (nif, conFormato) => {
      const existente = { id: 'otro', tipo: 'fisica', nif, anonimizado: false };
      const entrada = conFormato ? sucio(nif) : nif;
      const errores = validarDonante({ ...base, tipo: 'fisica', nif: entrada }, [existente]);
      assert.deepEqual(camposDe(errores), ['nif']);

      // Editarse a sí mismo no cuenta como duplicado
      assert.deepEqual(validarDonante({ ...base, tipo: 'fisica', nif: entrada }, [existente], 'otro'), []);
      // Un donante anonimizado no bloquea el NIF
      const anonimo = { ...existente, anonimizado: true };
      assert.deepEqual(validarDonante({ ...base, tipo: 'fisica', nif: entrada }, [anonimo]), []);
      assert.equal(normalizarNif(entrada), nif);
    }),
    RUN,
  );
});
