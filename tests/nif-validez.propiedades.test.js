// Tests de propiedades de la validez de NIF (DNI, NIE y CIF).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fc from 'fast-check';
import { esNifValido } from '../src/js/validaciones.js';

const LETRAS_DNI = 'TRWAGMYFPDXBNJZSQVHLCKE';
const LETRAS_CIF = 'JABCDEFGHI';
const ALFANUM = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
const RUN = { numRuns: 100 };

// Generadores de NIF canónicos (mayúsculas, sin separadores) con su conjunto de controles correctos.
const digitos = (n) => fc.array(fc.integer({ min: 0, max: 9 }), { minLength: n, maxLength: n }).map((a) => a.join(''));

const dniGen = digitos(8).map((num) => ({
  cuerpo: num,
  correctos: [LETRAS_DNI[Number(num) % 23]],
}));

const nieGen = fc.tuple(fc.constantFrom('X', 'Y', 'Z'), digitos(7)).map(([pref, num]) => ({
  cuerpo: pref + num,
  correctos: [LETRAS_DNI[Number('XYZ'.indexOf(pref) + num) % 23]],
}));

const cifGen = fc
  .tuple(fc.constantFrom(...'ABCDEFGHJNPQRSUVW'.split('')), digitos(7))
  .map(([tipo, num]) => {
    let suma = 0;
    for (let i = 0; i < 7; i++) {
      const d = Number(num[i]);
      if (i % 2 === 0) suma += Math.floor((d * 2) / 10) + ((d * 2) % 10);
      else suma += d;
    }
    const valor = (10 - (suma % 10)) % 10;
    const letra = LETRAS_CIF[valor];
    const digito = String(valor);
    let correctos;
    if ('PQRSWN'.includes(tipo)) correctos = [letra];
    else if ('ABEH'.includes(tipo)) correctos = [digito];
    else correctos = [letra, digito];
    return { cuerpo: tipo + num, correctos };
  });

const baseGen = fc.oneof(dniGen, nieGen, cifGen);

// Aplica formato sucio: minúsculas aleatorias y espacios o guiones entre caracteres.
const sucio = (canonico) =>
  fc
    .tuple(
      fc.array(fc.boolean(), { minLength: canonico.length, maxLength: canonico.length }),
      fc.array(fc.constantFrom('', '', ' ', '-', ' - ', '  '), {
        minLength: canonico.length + 1,
        maxLength: canonico.length + 1,
      }),
    )
    .map(([minus, seps]) =>
      seps[0] +
      [...canonico].map((c, i) => (minus[i] ? c.toLowerCase() : c) + seps[i + 1]).join(''),
    );

// Feature: nucleo-donaciones, Property 2: Un NIF generado con control correcto es válido y uno con control alterado no lo es
// **Validates: Requirements 2.2, 2.3, 2.4, 1.5, 3.7**
test('Property 2: NIF con control correcto es válido (también con formato sucio)', () => {
  fc.assert(
    fc.property(
      baseGen.chain((b) =>
        fc.tuple(fc.constantFrom(...b.correctos), fc.boolean()).chain(([control, conSucio]) => {
          const canonico = b.cuerpo + control;
          return conSucio ? sucio(canonico).map((s) => ({ canonico, entrada: s })) : fc.constant({ canonico, entrada: canonico });
        }),
      ),
      ({ entrada }) => esNifValido(entrada) === true,
    ),
    RUN,
  );
});

// Feature: nucleo-donaciones, Property 2: Un NIF generado con control correcto es válido y uno con control alterado no lo es
// **Validates: Requirements 2.2, 2.3, 2.4, 1.5, 3.7**
test('Property 2: NIF con control alterado no es válido (también con formato sucio)', () => {
  fc.assert(
    fc.property(
      baseGen.chain((b) => {
        // Cualquier carácter alfanumérico que no sea un control correcto.
        const alterados = ALFANUM.filter((c) => !b.correctos.includes(c));
        return fc.tuple(fc.constantFrom(...alterados), fc.boolean()).chain(([control, conSucio]) => {
          const canonico = b.cuerpo + control;
          return conSucio ? sucio(canonico) : fc.constant(canonico);
        });
      }),
      (entrada) => esNifValido(entrada) === false,
    ),
    RUN,
  );
});
