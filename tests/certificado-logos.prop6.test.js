// Test de propiedad (jsdom): el certificado no contiene logos de terceros.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fc from 'fast-check';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><html lang="es"><body></body></html>');
globalThis.window = dom.window;
globalThis.document = dom.window.document;

const { render } = await import('../src/js/vistas/certificado.js');

const LETRAS_DNI = 'TRWAGMYFPDXBNJZSQVHLCKE';
const prohibidos = /coscoguius|aws|campus digital fp|apser/i;

const digitos = (n) => fc.array(fc.integer({ min: 0, max: 9 }), { minLength: n, maxLength: n }).map((a) => a.join(''));
const dniValido = digitos(8).map((num) => num + LETRAS_DNI[Number(num) % 23]);
const texto = fc.stringMatching(/^[A-Za-z0-9]{1,12}$/).filter((s) => !prohibidos.test(s));

function estadoDe(nifE, nifD, [den, dirE, nom, dirD, mun], importe) {
  return {
    entidad: {
      denominacion: den, nif: nifE, domicilio: dirE, codigoPostal: '22300',
      municipio: mun, provincia: 'Huesca', acogidaLey49: true,
    },
    donantes: [{
      id: 'd1', tipo: 'fisica', nombre: nom, apellidos: 'Pérez', nif: nifD,
      direccion: dirD, codigoPostal: '22300', municipio: mun, provincia: 'Huesca',
    }],
    donaciones: [{ id: 'n1', idDonante: 'd1', fecha: '2025-03-01', importeCentimos: importe }],
    certificados: [],
    contadores: {},
  };
}

// Feature: rediseno-visual, Property 6: El certificado no contiene logos de terceros
// **Validates: Requirements 11.1**
test('Property 6: el certificado tiene como única imagen el logo de la fundación y ningún texto de terceros', () => {
  fc.assert(
    fc.property(
      dniValido,
      dniValido,
      fc.tuple(texto, texto, texto, texto, texto),
      fc.integer({ min: 1, max: 1000000 }),
      fc.boolean(),
      (nifE, nifD, textos, importe, conProyecto) => {
        let estado = estadoDe(nifE, nifD, textos, importe);
        const ctx = {
          parametros: ['n1'],
          obtenerEstado: () => estado,
          actualizarEstado: (e) => { estado = e; return { ok: true }; },
          hoyIso: () => '2025-06-15',
          anunciar: () => {},
        };
        const cont = document.createElement('div');
        render(cont, ctx);
        if (conProyecto) {
          const check = cont.querySelector('#incluir-proyecto');
          if (check) {
            check.checked = true;
            check.dispatchEvent(new window.Event('change'));
          }
        }

        const doc = cont.querySelector('.certificado');
        assert.ok(doc, 'se pinta el documento del certificado');
        const imgs = doc.querySelectorAll('img');
        assert.equal(imgs.length, 1);
        assert.match(imgs[0].getAttribute('src'), /logo-fundacion\.png$/);
        assert.doesNotMatch(imgs[0].getAttribute('src'), prohibidos);
        assert.doesNotMatch(imgs[0].getAttribute('alt') ?? '', prohibidos);
        assert.doesNotMatch(doc.textContent, prohibidos);
        assert.equal(doc.querySelectorAll('svg, picture, object, embed').length, 0);
      },
    ),
    { numRuns: 100 },
  );
});
