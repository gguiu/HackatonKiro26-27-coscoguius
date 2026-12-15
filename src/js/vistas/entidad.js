// Vista de la Ficha de la entidad (Req 1.1-1.6, 11.4).

import { guardarEntidad } from '../entidad.js';
import { crearCampo, crearSeccion, mostrarErrores } from '../ui.js';

export const TITULO = 'Ficha de la entidad';

// Req 1.1, 1.3, 1.6
export function render(contenedor, ctx) {
  contenedor.replaceChildren();

  // Sin entidad guardada, la casilla de la Ley 49/2002 sale sin marcar (Req 1.6).
  const entidad = ctx.obtenerEstado()?.entidad ?? {};

  const h1 = document.createElement('h1');
  h1.tabIndex = -1;
  h1.textContent = TITULO;

  const formulario = document.createElement('form');
  formulario.noValidate = true;
  formulario.setAttribute('aria-label', TITULO);

  formulario.append(
    crearSeccion(
      'Datos de la entidad',
      crearCampo({ id: 'denominacion', etiqueta: 'Denominación', obligatorio: true, valor: entidad.denominacion ?? '' }),
      crearCampo({ id: 'nif', etiqueta: 'NIF', obligatorio: true, valor: entidad.nif ?? '' }),
    ),
    crearSeccion(
      'Domicilio fiscal',
      crearCampo({ id: 'domicilio', etiqueta: 'Domicilio fiscal', obligatorio: true, valor: entidad.domicilio ?? '' }),
      crearCampo({ id: 'codigoPostal', etiqueta: 'Código postal', obligatorio: true, valor: entidad.codigoPostal ?? '' }),
      crearCampo({ id: 'municipio', etiqueta: 'Municipio', obligatorio: true, valor: entidad.municipio ?? '' }),
      crearCampo({ id: 'provincia', etiqueta: 'Provincia', obligatorio: true, valor: entidad.provincia ?? '' }),
    ),
    crearSeccion(
      'Régimen fiscal',
      crearCampo({
        id: 'acogidaLey49',
        etiqueta: 'Entidad acogida al régimen fiscal de la Ley 49/2002',
        tipo: 'checkbox',
        valor: entidad.acogidaLey49 === true,
      }),
    ),
  );

  const boton = document.createElement('button');
  boton.type = 'submit';
  boton.textContent = 'Guardar entidad';
  const acciones = document.createElement('div');
  acciones.className = 'acciones';
  acciones.appendChild(boton);
  formulario.appendChild(acciones);

  // Región aria-live propia: el mensaje de guardado se anuncia y queda visible.
  const mensaje = document.createElement('div');
  mensaje.setAttribute('aria-live', 'polite');
  mensaje.setAttribute('role', 'status');

  formulario.addEventListener('submit', (evento) => {
    evento.preventDefault();
    mensaje.replaceChildren();
    mensaje.className = '';

    const datos = {
      denominacion: formulario.elements.denominacion.value,
      nif: formulario.elements.nif.value,
      domicilio: formulario.elements.domicilio.value,
      codigoPostal: formulario.elements.codigoPostal.value,
      municipio: formulario.elements.municipio.value,
      provincia: formulario.elements.provincia.value,
      acogidaLey49: formulario.elements.acogidaLey49.checked,
    };

    const resultado = guardarEntidad(ctx.obtenerEstado(), datos);
    if (!resultado.ok) {
      mostrarErrores(formulario, resultado.errores);
      return;
    }
    mostrarErrores(formulario, []);

    const guardado = ctx.actualizarEstado(resultado.estado);
    const p = document.createElement('p');
    if (guardado && guardado.ok === false) {
      mensaje.className = 'alerta-error';
      p.textContent = guardado.error || 'No se ha podido guardar la entidad.';
    } else {
      mensaje.className = 'alerta-ok';
      p.textContent = 'Entidad guardada correctamente.';
      // Refleja el NIF normalizado en el formulario.
      formulario.elements.nif.value = resultado.estado.entidad.nif;
    }
    mensaje.appendChild(p);
  });

  contenedor.append(h1, formulario, mensaje);
}
