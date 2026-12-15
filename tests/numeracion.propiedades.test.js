import { test } from 'node:test';
import assert from 'node:assert/strict';
import fc from 'fast-check';
import { emitirCertificado } from '../src/js/certificados.js';

// Feature: nucleo-donaciones, Property 16: La numeración es correlativa por año sin repeticiones ni huecos
// **Validates: Requirements 10.1, 10.2, 10.4, 10.5**

const TOTAL = 12;

function estadoBase() {
  return {
    entidad: {
      denominacion: 'Fundación de prueba',
      nif: 'A58818501',
      domicilio: 'Calle Mayor 2',
      codigoPostal: '28001',
      municipio: 'Madrid',
      provincia: 'Madrid',
      acogidaLey49: true,
    },
    donantes: [{
      id: 'dn1',
      tipo: 'fisica',
      nombre: 'Ana',
      apellidos: 'García',
      nif: '12345678Z',
      direccion: 'Calle Mayor 1',
      codigoPostal: '28001',
      municipio: 'Madrid',
      provincia: 'Madrid',
      anonimizado: false,
    }],
    donaciones: Array.from({ length: TOTAL }, (_, i) => ({
      id: `d${i}`,
      idDonante: 'dn1',
      fecha: '2024-03-01',
      importeCentimos: 1000 + i,
    })),
    certificados: [],
    contadores: {},
  };
}

// Cada emisión: una donación (con repeticiones posibles) y una fecha de emisión.
const emision = fc.record({
  idx: fc.integer({ min: 0, max: TOTAL - 1 }),
  anio: fc.integer({ min: 2020, max: 2023 }),
  mes: fc.integer({ min: 1, max: 12 }),
  dia: fc.integer({ min: 1, max: 28 }),
});

const iso = ({ anio, mes, dia }) =>
  `${anio}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;

test('Property 16: numeración AAAA-NNNN correlativa por año, sin huecos ni repeticiones', () => {
  fc.assert(
    fc.property(fc.array(emision, { minLength: 1, maxLength: 40 }), (emisiones) => {
      let estado = estadoBase();
      const esperados = new Map(); // idDonacion -> número asignado la primera vez
      const contadorEsperado = {};

      for (const e of emisiones) {
        const id = `d${e.idx}`;
        const fecha = iso(e);
        const r = emitirCertificado(estado, id, fecha);
        assert.equal(r.ok, true);
        estado = r.estado;

        if (esperados.has(id)) {
          // Máximo un número por donación: se reutiliza el existente
          assert.equal(r.certificado.numero, esperados.get(id));
        } else {
          const n = (contadorEsperado[e.anio] ?? 0) + 1;
          contadorEsperado[e.anio] = n;
          const numero = `${e.anio}-${String(n).padStart(4, '0')}`;
          assert.equal(r.certificado.numero, numero);
          esperados.set(id, numero);
        }
      }

      // Un único certificado por donación emitida
      const ids = estado.certificados.map((c) => c.idDonacion);
      assert.equal(new Set(ids).size, ids.length);
      assert.equal(ids.length, esperados.size);

      // Por año: números únicos y exactamente 0001..N
      const numeros = estado.certificados.map((c) => c.numero);
      assert.equal(new Set(numeros).size, numeros.length);
      const porAnio = {};
      for (const num of numeros) {
        const [anio, nnn] = num.split('-');
        assert.match(num, /^\d{4}-\d{4}$/);
        (porAnio[anio] ??= []).push(Number(nnn));
      }
      for (const [anio, lista] of Object.entries(porAnio)) {
        const ordenada = [...lista].sort((a, b) => a - b);
        assert.deepEqual(ordenada, ordenada.map((_, i) => i + 1));
        assert.equal(estado.contadores[anio], lista.length);
      }
    }),
    { numRuns: 100 },
  );
});
