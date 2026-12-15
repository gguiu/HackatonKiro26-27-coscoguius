// Vista de datos de demo (Req 16.1, 16.2, 16.3, 16.5, 16.6, 16.7, 21.1-21.6, 21.8).

import { restablecerDemo, empezarConDatosReales } from '../demo.js';
import { confirmar } from '../ui.js';

export const TITULO = 'Datos de demo';

// URL relativa a src/index.html
const URL_DEMO = '../data/demo.json';

export function render(contenedor, ctx) {
  contenedor.replaceChildren();

  const h1 = document.createElement('h1');
  h1.tabIndex = -1;
  h1.textContent = TITULO;

  const intro = document.createElement('p');
  intro.textContent =
    'Puede restablecer los datos de demostración o empezar con datos reales. ' +
    'Ambas acciones sustituyen todos los datos actuales y piden confirmación.';

  const btnRestablecer = document.createElement('button');
  btnRestablecer.type = 'button';
  btnRestablecer.textContent = 'Restablecer datos de demo';

  const btnReales = document.createElement('button');
  btnReales.type = 'button';
  btnReales.textContent = 'Empezar con datos reales';

  const acciones = document.createElement('div');
  acciones.className = 'acciones';
  acciones.append(btnRestablecer, btnReales);

  // Región de resultado: aria-live para éxito; el error lleva role="alert".
  const resultado = document.createElement('div');
  resultado.id = 'resultado-demo';
  resultado.setAttribute('aria-live', 'polite');

  const mostrar = (texto, esError) => {
    resultado.replaceChildren();
    const p = document.createElement('p');
    p.textContent = texto;
    if (esError) {
      p.className = 'error-campo';
      p.setAttribute('role', 'alert');
    }
    resultado.appendChild(p);
    ctx.anunciar(texto);
  };

  const deshabilitar = (v) => {
    btnRestablecer.disabled = v;
    btnReales.disabled = v;
  };

  btnRestablecer.addEventListener('click', async () => {
    const ok = await confirmar({
      titulo: 'Restablecer datos de demo',
      texto: 'Se sustituirán todos los datos actuales (entidad, donantes, donaciones y certificados) por los de demostración. ¿Desea continuar?',
      textoBoton: 'Restablecer',
    });
    if (!ok) return;
    deshabilitar(true);
    try {
      const r = await restablecerDemo(URL_DEMO);
      if (!r.ok) {
        // Req 16.7: los datos actuales se conservan.
        mostrar(`${r.mensaje ?? 'No se pudieron restablecer los datos de demo.'} Se conservan los datos actuales.`, true);
        return;
      }
      ctx.recargarEstado();
      mostrar('Datos de demo restablecidos.', false);
    } catch (e) {
      mostrar('No se pudieron restablecer los datos de demo. Se conservan los datos actuales.', true);
    } finally {
      deshabilitar(false);
    }
  });

  btnReales.addEventListener('click', async () => {
    const ok = await confirmar({
      titulo: 'Empezar con datos reales',
      texto: 'Se borrarán todos los datos actuales, incluidos los de demostración. Esta acción no se puede deshacer. ¿Desea continuar?',
      textoBoton: 'Borrar y empezar',
    });
    if (!ok) return;
    const r = empezarConDatosReales();
    if (!r.ok) {
      mostrar('No se pudo guardar el estado vacío. Se conservan los datos actuales.', true);
      return;
    }
    ctx.recargarEstado();
    mostrar('Datos de demo eliminados. Puede empezar a registrar datos reales.', false);
  });

  contenedor.append(h1, intro, acciones, resultado);
}
