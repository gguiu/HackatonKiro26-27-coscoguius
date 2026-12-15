// Tests de propiedades de fechas: ida y vuelta dd/mm/aaaa y rechazo de fechas futuras.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fc from 'fast-check';
import { isoAFechaEs, fechaEsAIso } from '../src/js/formato.js';
import { validarDonacion } from '../src/js/validaciones.js';

const RUN = { numRuns: 100 };
const DONANTES = [{ id: 'd1' }];

const MS_DIA = 86400000;
const MIN = Date.UTC(1990, 0, 1);
const MAX = Date.UTC(2100, 11, 31);
const isoDe = (ms) => new Date(ms).toISOString().slice(0, 10);

// Fechas ISO válidas (AAAA-MM-DD) generadas a partir de un día entero.
const isoGen = fc.integer({ min: 0, max: Math.floor((MAX - MIN) / MS_DIA) }).map((n) => isoDe(MIN + n * MS_DIA));

const donacion = (fecha) => ({ idDonante: 'd1', fecha, importeCentimos: 1000, formaPago: 'transferencia' });
const erroresFecha = (fecha, hoy) => validarDonacion(donacion(fecha), DONANTES, hoy).filter((e) => e.campo === 'fecha');

// Feature: nucleo-donaciones, Property 8: Las fechas hacen ida y vuelta y las futuras se rechazan
// **Validates: Requirements 20.4, 6.7**
test('Property 8: las fechas hacen ida y vuelta entre ISO y dd/mm/aaaa', () => {
  fc.assert(
    fc.property(isoGen, (iso) => {
      const es = isoAFechaEs(iso);
      assert.match(es, /^\d{2}\/\d{2}\/\d{4}$/);
      assert.equal(fechaEsAIso(es), iso);
    }),
    RUN,
  );
});

// Feature: nucleo-donaciones, Property 8: Las fechas hacen ida y vuelta y las futuras se rechazan
// **Validates: Requirements 20.4, 6.7**
test('Property 8: una fecha posterior a hoy se rechaza con error en el campo fecha', () => {
  fc.assert(
    fc.property(isoGen, fc.integer({ min: 1, max: 3650 }), (hoy, dias) => {
      const futura = isoDe(Date.parse(hoy) + dias * MS_DIA);
      assert.ok(erroresFecha(futura, hoy).length > 0);
    }),
    RUN,
  );
});

// Feature: nucleo-donaciones, Property 8: Las fechas hacen ida y vuelta y las futuras se rechazan
// **Validates: Requirements 20.4, 6.7**
test('Property 8: una fecha igual o anterior a hoy no genera error de fecha', () => {
  fc.assert(
    fc.property(isoGen, fc.integer({ min: 0, max: 3650 }), (hoy, dias) => {
      const pasada = isoDe(Math.max(MIN - 3650 * MS_DIA, Date.parse(hoy) - dias * MS_DIA));
      assert.deepEqual(erroresFecha(pasada, hoy), []);
    }),
    RUN,
  );
});
