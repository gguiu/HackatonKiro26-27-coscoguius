import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import fc from 'fast-check';
import { esNifValido, clasificarNif } from '../src/js/validaciones.js';

const demo = JSON.parse(readFileSync(new URL('../data/demo.json', import.meta.url), 'utf8'));
const { entidad, donantes, donaciones } = demo;

const hoy = new Date().toISOString().slice(0, 10);

// Letra inicial del CIF según el tipo de persona jurídica (Req 15.4, 15.5)
const esCif = (nif) => /^[A-Z]/.test(nif) && !/^[XYZ]/.test(nif);

function invarianteDonante(d) {
  assert.ok(esNifValido(d.nif), `NIF inválido en ${d.id}: ${d.nif}`);
  assert.equal(d.consentimiento, true, `Sin consentimiento en ${d.id}`);
  const clase = clasificarNif(d.nif);
  if (d.tipo === 'fisica') assert.ok(['DNI', 'NIE'].includes(clase), `NIF de persona física incoherente en ${d.id}`);
  else assert.ok(d.tipo === 'juridica' && clase === 'CIF', `NIF de persona jurídica incoherente en ${d.id}`);
}

function invarianteDonacion(n) {
  assert.ok(Number.isInteger(n.importeCentimos) && n.importeCentimos >= 1000 && n.importeCentimos <= 150000,
    `Importe fuera de rango en ${n.id}`);
  assert.match(n.fecha, /^\d{4}-\d{2}-\d{2}$/);
  const anio = Number(n.fecha.slice(0, 4));
  assert.ok(anio >= 2024 && anio <= 2026, `Año fuera de rango en ${n.id}`);
  assert.ok(n.fecha <= hoy, `Fecha futura en ${n.id}: ${n.fecha}`);
  assert.ok(donantes.some((d) => d.id === n.idDonante), `Donante inexistente en ${n.id}`);
}

// Feature: nucleo-donaciones, Property 21: Los datos de demo cumplen las invariantes de dominio
// **Validates: Requirements 15.3, 15.4, 15.5, 15.8**
test('Property 21: cualquier donante de la demo cumple las invariantes', () => {
  fc.assert(fc.property(fc.constantFrom(...donantes), (d) => { invarianteDonante(d); return true; }), { numRuns: 100 });
});

test('Property 21: cualquier donación de la demo cumple las invariantes', () => {
  fc.assert(fc.property(fc.constantFrom(...donaciones), (n) => { invarianteDonacion(n); return true; }), { numRuns: 100 });
});

test('Property 21: la demo contiene todos los donantes y donaciones válidos (exhaustivo)', () => {
  donantes.forEach(invarianteDonante);
  donaciones.forEach(invarianteDonacion);
});

test('Property 21: entre 8 y 10 donantes, con al menos una empresa y una asociación', () => {
  assert.ok(donantes.length >= 8 && donantes.length <= 10);
  assert.ok(donantes.some((d) => d.tipo === 'juridica' && d.tipoPersonaJuridica === 'empresa'));
  assert.ok(donantes.some((d) => d.tipo === 'juridica' && d.tipoPersonaJuridica === 'asociacion'));
});

test('Property 21: la entidad tiene NIF G válido, CP 22300 en Barbastro y Ley 49/2002', () => {
  assert.ok(esNifValido(entidad.nif));
  assert.ok(esCif(entidad.nif) && entidad.nif.startsWith('G'));
  assert.equal(entidad.codigoPostal, '22300');
  assert.equal(entidad.municipio, 'Barbastro');
  assert.equal(entidad.acogidaLey49, true);
});
