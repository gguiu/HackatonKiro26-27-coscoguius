import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resumenAnual, resumenProyectos, ultimasDonaciones } from '../src/js/resumen.js';
import { PROYECTOS } from '../src/js/donaciones.js';

// Requisitos 6.8, 7.2, 12.7: estado sin donaciones
const estado = { donaciones: [], donantes: [], certificados: [] };
const anio = 2026;

test('resumenAnual: totales a 0 sin donaciones', () => {
  assert.deepEqual(resumenAnual(estado, anio), {
    totalCentimos: 0,
    donaciones: 0,
    donantes: 0,
    certificados: 0,
  });
});

test('resumenProyectos: 0 % e importe 0 en cada proyecto', () => {
  const r = resumenProyectos(estado, anio);
  assert.equal(r.length, PROYECTOS.length);
  for (const p of r) {
    assert.equal(p.importeCentimos, 0);
    assert.equal(p.porcentaje, 0);
  }
});

test('ultimasDonaciones: lista vacía sin donaciones', () => {
  assert.deepEqual(ultimasDonaciones(estado), []);
});
