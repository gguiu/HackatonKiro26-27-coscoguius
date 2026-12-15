import { test } from 'node:test';
import assert from 'node:assert/strict';
import fc from 'fast-check';
import { cargarEstado, guardarEstado } from '../src/js/almacenamiento.js';

// Almacén en memoria con la interfaz mínima de localStorage.
function crearAlmacenEnMemoria() {
  const datos = new Map();
  return {
    getItem: (clave) => (datos.has(clave) ? datos.get(clave) : null),
    setItem: (clave, valor) => { datos.set(clave, String(valor)); },
    removeItem: (clave) => { datos.delete(clave); },
  };
}

const texto = fc.string({ maxLength: 30 });
const fechaIso = fc
  .date({ min: new Date('2024-01-01T00:00:00Z'), max: new Date('2026-12-31T00:00:00Z'), noInvalidDate: true })
  .map((d) => d.toISOString().slice(0, 10));
const formaPago = fc.constantFrom('transferencia', 'domiciliacion', 'tarjeta', 'bizum', 'efectivo');

const entidad = fc.record({
  denominacion: texto,
  nif: texto,
  domicilio: texto,
  codigoPostal: fc.string({ unit: fc.constantFrom(...'0123456789'.split('')), minLength: 5, maxLength: 5 }),
  municipio: texto,
  provincia: texto,
  acogidaLey49: fc.boolean(),
}, { noNullPrototype: true });

const donante = fc.record({
  id: fc.uuid(),
  tipo: fc.constantFrom('fisica', 'juridica'),
  nombre: texto,
  apellidos: texto,
  razonSocial: texto,
  nif: texto,
  direccion: texto,
  codigoPostal: fc.string({ unit: fc.constantFrom(...'0123456789'.split('')), minLength: 5, maxLength: 5 }),
  municipio: texto,
  provincia: texto,
  consentimiento: fc.boolean(),
  anonimizado: fc.boolean(),
}, { noNullPrototype: true });

const donacion = fc.record({
  id: fc.uuid(),
  idDonante: fc.uuid(),
  fecha: fechaIso,
  importeCentimos: fc.integer({ min: 1, max: 15000000 }),
  formaPago,
  proyecto: fc.oneof(fc.constant(null), texto),
}, { noNullPrototype: true });

const certificado = fc.record({
  idDonacion: fc.uuid(),
  numero: fc.tuple(fc.integer({ min: 2024, max: 2026 }), fc.integer({ min: 1, max: 9999 }))
    .map(([a, n]) => `${a}-${String(n).padStart(4, '0')}`),
  anio: fc.integer({ min: 2024, max: 2026 }),
  fechaEmision: fechaIso,
}, { noNullPrototype: true });

const estadoValido = fc.record({
  version: fc.constant(1),
  inicializado: fc.boolean(),
  indicadorDemo: fc.boolean(),
  entidad: fc.oneof(fc.constant(null), entidad),
  donantes: fc.array(donante, { maxLength: 6 }),
  donaciones: fc.array(donacion, { maxLength: 10 }),
  certificados: fc.array(certificado, { maxLength: 5 }),
  contadores: fc.dictionary(
    fc.integer({ min: 2024, max: 2030 }).map(String),
    fc.integer({ min: 0, max: 9999 }),
    { noNullPrototype: true }
  ),
}, { noNullPrototype: true });

// Feature: nucleo-donaciones, Property 6: El estado se conserva al guardar y recargar
// **Validates: Requirements 1.2, 1.3, 3.4, 3.5, 20.1, 20.2, 10.6**
test('Property 6: guardarEstado seguido de cargarEstado devuelve un estado igual', () => {
  fc.assert(
    fc.property(estadoValido, (estado) => {
      const almacen = crearAlmacenEnMemoria();

      const guardado = guardarEstado(estado, almacen);
      assert.equal(guardado.ok, true);

      const cargado = cargarEstado(almacen);
      assert.equal(cargado.ok, true);
      assert.deepEqual(cargado.estado, estado);
    }),
    { numRuns: 100 }
  );
});
