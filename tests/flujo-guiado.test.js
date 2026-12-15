// Test de ejemplo (jsdom): flujo guiado donante → donación → certificado.
// **Validates: Requirements 9.1, 9.2, 9.3, 9.4, 12.7**
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><html lang="es"><body><main id="m"></main></body></html>', {
  url: 'http://localhost/',
});
globalThis.window = dom.window;
globalThis.document = dom.window.document;

const vistaDonantes = await import('../src/js/vistas/donantes.js');
const vistaDonaciones = await import('../src/js/vistas/donaciones.js');

function crearCtx(parametros) {
  let estado = {
    version: 1,
    inicializado: true,
    indicadorDemo: false,
    entidad: null,
    donantes: [],
    donaciones: [],
    certificados: [],
    contadores: {},
  };
  const navegaciones = [];
  const ctx = {
    parametros,
    obtenerEstado: () => estado,
    actualizarEstado: (nuevo) => {
      estado = nuevo;
      return { ok: true };
    },
    anunciar: () => {},
    navegar: (hash) => navegaciones.push(hash),
    hoyIso: () => '2025-06-01',
  };
  return { ctx, navegaciones, getEstado: () => estado, setEstado: (e) => (estado = e) };
}

function enviar(form) {
  form.dispatchEvent(new dom.window.Event('submit', { cancelable: true, bubbles: true }));
}

function botonPorTexto(raiz, texto) {
  return [...raiz.querySelectorAll('button')].find((b) => b.textContent === texto);
}

test('Flujo guiado: alta de donante → donación preseleccionada → botón de certificado', () => {
  const contenedor = document.getElementById('m');
  const { ctx, navegaciones, getEstado, setEstado } = crearCtx([]);

  // 1. Alta de donante (Req 9.1)
  ctx.parametros = ['nuevo'];
  vistaDonantes.render(contenedor, ctx);
  const f = contenedor.querySelector('form');
  f.elements.nombre.value = 'Ana';
  f.elements.apellidos.value = 'García López';
  f.elements.nif.value = '12345678Z';
  f.elements.direccion.value = 'Calle del Lince 1';
  f.elements.provincia.value = 'Huesca';
  f.elements.codigoPostal.value = '22300';
  f.elements.municipio.value = 'Barbastro';
  f.elements.consentimiento.checked = true;
  enviar(f);

  assert.equal(getEstado().donantes.length, 1, 'el donante no se ha guardado');
  const idDonante = getEstado().donantes[0].id;
  const registrar = botonPorTexto(contenedor, 'Registrar una donación de este donante');
  assert.ok(registrar, 'falta el botón de registrar donación');

  // 2. El botón lleva a #/donaciones/<idDonante> (Req 9.1, 9.2)
  registrar.click();
  assert.equal(dom.window.location.hash, `#/donaciones/${encodeURIComponent(idDonante)}`);

  // 3. La vista de donaciones preselecciona al donante (Req 9.2)
  ctx.parametros = [idDonante];
  vistaDonaciones.render(contenedor, ctx);
  const form = contenedor.querySelector('form');
  assert.equal(form.elements.idDonante.value, idDonante);

  // 4. Alta de donación y botón "Emitir su certificado" (Req 9.3)
  form.elements.fecha.value = '2025-01-15';
  form.elements.importe.value = '100,00';
  form.elements.formaPago.value = 'transferencia';
  enviar(form);

  assert.equal(getEstado().donaciones.length, 1, 'la donación no se ha guardado');
  const idDonacion = getEstado().donaciones[0].id;
  const emitir = botonPorTexto(contenedor, 'Emitir su certificado');
  assert.ok(emitir, 'falta el botón Emitir su certificado');

  // 5. Navega a #/certificado/<id> (Req 9.3, 9.4)
  emitir.click();
  assert.deepEqual(navegaciones, [`#/certificado/${idDonacion}`]);
  void setEstado;
});
