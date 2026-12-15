// Test de DOM con jsdom: la ficha de la entidad incluye código postal y provincia.
// **Validates: Requirements 2.9, 2.10, 2.11**
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><html lang="es"><body><main id="m"></main></body></html>');
globalThis.window = dom.window;
globalThis.document = dom.window.document;

const { render } = await import('../src/js/vistas/entidad.js');

function montar(entidad = null) {
  let estado = {
    version: 1,
    inicializado: true,
    indicadorDemo: false,
    entidad,
    donantes: [],
    donaciones: [],
    certificados: [],
    contadores: {},
  };
  const guardados = [];
  const ctx = {
    parametros: [],
    obtenerEstado: () => estado,
    actualizarEstado: (nuevo) => {
      estado = nuevo;
      guardados.push(nuevo);
      return { ok: true };
    },
    anunciar: () => {},
    navegar: () => {},
  };
  const contenedor = document.getElementById('m');
  render(contenedor, ctx);
  return { contenedor, guardados };
}

test('Ficha de la entidad: #codigoPostal y #provincia existen con label asociado y marca de obligatorio', () => {
  const { contenedor } = montar();
  for (const [id, texto] of [
    ['codigoPostal', 'Código postal'],
    ['provincia', 'Provincia'],
  ]) {
    const control = contenedor.querySelector(`#${id}`);
    assert.ok(control, `falta #${id}`);
    assert.equal(control.required, true);
    const label = contenedor.querySelector(`label[for="${id}"]`);
    assert.ok(label, `falta label de #${id}`);
    assert.ok(label.textContent.startsWith(texto));
    assert.ok(label.querySelector('.obligatorio'), `falta marca de obligatorio en #${id}`);
  }
});

test('Ficha de la entidad: el orden de campos es Denominación, NIF, Domicilio fiscal, Código postal, Municipio, Provincia', () => {
  const { contenedor } = montar();
  const etiquetas = [...contenedor.querySelectorAll('form label')].map((l) => l.htmlFor);
  assert.deepEqual(etiquetas.slice(0, 6), ['denominacion', 'nif', 'domicilio', 'codigoPostal', 'municipio', 'provincia']);
});

test('Ficha de la entidad: guardar con código postal y provincia inválidos muestra un error por campo y no guarda', () => {
  const { contenedor, guardados } = montar();
  const f = contenedor.querySelector('form');
  f.elements.denominacion.value = 'Fundación Ejemplo';
  f.elements.nif.value = 'G22000012';
  f.elements.domicilio.value = 'Calle del Lince 1';
  f.elements.municipio.value = 'Barbastro';
  f.elements.codigoPostal.value = '123';
  f.elements.provincia.value = '   ';
  f.dispatchEvent(new dom.window.Event('submit', { cancelable: true, bubbles: true }));

  assert.equal(guardados.length, 0);
  assert.equal(f.querySelectorAll('#error-codigoPostal').length, 1);
  assert.equal(f.querySelectorAll('#error-provincia').length, 1);
});
