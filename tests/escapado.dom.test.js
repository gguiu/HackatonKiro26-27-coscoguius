// Test de DOM con jsdom: los datos de usuario con HTML se pintan como texto (Req 20.5).
// **Validates: Requirements 20.5**
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><html lang="es"><body></body></html>');
globalThis.window = dom.window;
globalThis.document = dom.window.document;

const { render: renderDonantes } = await import('../src/js/vistas/donantes.js');
const { render: renderDonaciones } = await import('../src/js/vistas/donaciones.js');
const { render: renderCertificado } = await import('../src/js/vistas/certificado.js');

const PAYLOAD = '<img src=x onerror=alert(1)>';

function crearEstado() {
  return {
    version: 1,
    inicializado: true,
    indicadorDemo: false,
    entidad: {
      denominacion: PAYLOAD,
      nif: 'G12345674',
      domicilio: PAYLOAD,
      codigoPostal: '22300',
      municipio: PAYLOAD,
      provincia: PAYLOAD,
      acogidaLey49: true,
    },
    donantes: [
      {
        id: 'd1',
        tipo: 'fisica',
        nombre: PAYLOAD,
        apellidos: PAYLOAD,
        nif: '12345678Z',
        direccion: PAYLOAD,
        codigoPostal: '22300',
        municipio: PAYLOAD,
        provincia: 'Huesca',
        consentimiento: true,
        anonimizado: false,
      },
    ],
    donaciones: [
      {
        id: 'don-1',
        idDonante: 'd1',
        fecha: '2025-03-10',
        importeCentimos: 12345,
        formaPago: 'transferencia',
        proyecto: null,
      },
    ],
    certificados: [],
    contadores: {},
  };
}

function crearCtx(parametros = []) {
  let estado = crearEstado();
  return {
    parametros,
    obtenerEstado: () => estado,
    actualizarEstado: (nuevo) => {
      estado = nuevo;
      return { ok: true };
    },
    anunciar: () => {},
    navegar: () => {},
    hoyIso: () => '2025-06-01',
  };
}

function contenedorNuevo() {
  document.body.textContent = '';
  const c = document.createElement('main');
  document.body.appendChild(c);
  return c;
}

function comprobarComoTexto(contenedor, ambito) {
  assert.equal(contenedor.querySelectorAll('img').length, 0, `${ambito}: no debe haber elementos img`);
  assert.ok(contenedor.textContent.includes(PAYLOAD), `${ambito}: el HTML debe verse como texto`);
}

test('Req 20.5: la tabla de donantes pinta el nombre con HTML como texto', () => {
  const c = contenedorNuevo();
  renderDonantes(c, crearCtx());
  const tabla = c.querySelector('table');
  assert.ok(tabla, 'debe haber tabla');
  comprobarComoTexto(tabla, 'tabla de donantes');
  assert.equal(tabla.querySelectorAll('[onerror]').length, 0);
  comprobarComoTexto(c, 'vista de donantes');
});

test('Req 20.5: la tabla de donaciones pinta el nombre del donante con HTML como texto', () => {
  const c = contenedorNuevo();
  renderDonaciones(c, crearCtx());
  const tabla = c.querySelector('table');
  assert.ok(tabla, 'debe haber tabla');
  comprobarComoTexto(tabla, 'tabla de donaciones');
  assert.equal(tabla.querySelectorAll('[onerror]').length, 0);
  comprobarComoTexto(c, 'vista de donaciones');
});

test('Req 20.5: el certificado pinta los datos con HTML como texto', () => {
  const c = contenedorNuevo();
  renderCertificado(c, crearCtx(['don-1']));
  const doc = c.querySelector('article.certificado');
  assert.ok(doc, 'debe haber documento de certificado');
  assert.equal(doc.querySelectorAll('img').length, 1, 'solo el logotipo del certificado');
  assert.ok(doc.querySelector('img.certificado-logo'));
  assert.equal(c.querySelectorAll('[onerror]').length, 0);
  assert.ok(doc.textContent.includes(PAYLOAD), 'el HTML debe verse como texto');
  const dd = [...doc.querySelectorAll('dd')].map((n) => n.textContent);
  assert.ok(dd.some((t) => t.includes(`${PAYLOAD} ${PAYLOAD}`)), 'nombre del donante como texto');
});

// Preservación (Req 3.1, 3.2): logotipo de la fundación y marca de demo siguen en el DOM del certificado.
// **Validates: Requirements 3.1, 3.2**
test('Req 3.1, 3.2: el certificado conserva el logotipo y la marca de demo', () => {
  const estadoDemo = { ...crearEstado(), indicadorDemo: true };
  const ctx = { ...crearCtx(['don-1']), obtenerEstado: () => estadoDemo };
  const c = contenedorNuevo();
  renderCertificado(c, ctx);
  const doc = c.querySelector('article.certificado');
  assert.ok(doc, 'debe haber documento de certificado');
  const logo = doc.querySelector('img.certificado-logo');
  assert.ok(logo, 'debe haber logotipo de la fundación');
  assert.ok(logo.getAttribute('alt'), 'el logotipo tiene texto alternativo');
  const marca = doc.querySelector('.marca-demo[data-marca-demo]');
  assert.ok(marca, 'debe haber marca de demo');
  assert.ok(marca.textContent.trim().length > 0, 'la marca de demo tiene texto');

  // Sin indicador de demo no hay marca, pero el logotipo permanece.
  const c2 = contenedorNuevo();
  renderCertificado(c2, crearCtx(['don-1']));
  assert.equal(c2.querySelector('.marca-demo'), null);
  assert.ok(c2.querySelector('img.certificado-logo'));
});
