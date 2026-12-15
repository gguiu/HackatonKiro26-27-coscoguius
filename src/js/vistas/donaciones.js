// Vista de donaciones: alta y edición, filtro por donante, tabla y bloqueo de donaciones certificadas.
// Req 6.1-6.3, 6.8, 7.1-7.6, 22.1-22.8. Todo el texto se pinta con textContent (Req 20.5).

import { guardarDonacion, borrarDonacion, filtrarDonaciones, PROYECTOS } from '../donaciones.js';
import { FORMAS_PAGO } from '../validaciones.js';
import { formatearImporte, formatearImporteSinSimbolo, isoAFechaEs, nombreCompleto } from '../formato.js';
import { crearCampo, crearSeccion, mostrarErrores, confirmar, tablaAdaptable } from '../ui.js';

export const TITULO = 'Donaciones';

const ETIQUETAS_PAGO = {
  transferencia: 'Transferencia',
  domiciliacion: 'Domiciliación bancaria',
  tarjeta: 'Tarjeta',
  bizum: 'Bizum',
  efectivo: 'Efectivo',
};

function el(etiqueta, texto, clase) {
  const e = document.createElement(etiqueta);
  if (texto !== undefined) e.textContent = texto;
  if (clase) e.className = clase;
  return e;
}

function boton(texto, clase, alAplicar, ariaLabel) {
  const b = el('button', texto, clase);
  b.type = 'button';
  if (ariaLabel) b.setAttribute('aria-label', ariaLabel);
  b.addEventListener('click', alAplicar);
  return b;
}

function textoContador(n) {
  return n === 1 ? '1 donación mostrada' : `${n} donaciones mostradas`;
}

export function render(contenedor, ctx) {
  contenedor.textContent = '';

  const h1 = el('h1', TITULO);
  h1.tabIndex = -1;
  contenedor.appendChild(h1);

  const estadoInicial = ctx.obtenerEstado();
  const donantes = estadoInicial.donantes ?? [];

  const alertas = el('div'); // bloqueos con role="alert" (Req 22.8)
  const mensajes = el('div'); // confirmaciones con role="status"
  contenedor.append(alertas, mensajes);

  const limpiarAvisos = () => {
    alertas.textContent = '';
    mensajes.textContent = '';
  };
  const mostrarBloqueo = (bloqueo) => {
    limpiarAvisos();
    const p = el('p', bloqueo.mensaje, 'alerta alerta-error');
    p.setAttribute('role', 'alert');
    alertas.appendChild(p);
    ctx.anunciar(bloqueo.mensaje);
  };
  const mostrarOk = (texto) => {
    limpiarAvisos();
    const p = el('p', texto, 'alerta alerta-ok');
    p.setAttribute('role', 'status');
    mensajes.appendChild(p);
    ctx.anunciar(texto);
  };

  // Req 6.8: sin donantes no se puede registrar ninguna donación
  if (donantes.length === 0) {
    const aviso = el('div', undefined, 'alerta alerta-aviso');
    aviso.appendChild(
      el('p', 'No hay donantes. Hay que dar de alta un donante antes de registrar una donación.'),
    );
    aviso.appendChild(boton('Dar de alta un donante', '', () => ctx.navegar('#/donantes')));
    contenedor.appendChild(aviso);
    return;
  }

  let editandoId = null;
  let filtro = '';

  // Req 9.2: preselecciona el donante recibido en la ruta; se ignora si no existe
  const idParametro = ctx.parametros?.[0];
  const idPreseleccionado =
    idParametro && donantes.some((d) => d.id === idParametro) ? idParametro : '';

  // ---------- Formulario ----------
  const seccionForm = el('section');
  seccionForm.setAttribute('aria-labelledby', 'titulo-form-donacion');
  contenedor.appendChild(seccionForm);

  function pintarFormulario(donacion) {
    seccionForm.textContent = '';
    const h2 = el('h2', donacion ? 'Editar donación' : 'Registrar donación');
    h2.id = 'titulo-form-donacion';
    seccionForm.appendChild(h2);

    const form = document.createElement('form');
    form.noValidate = true;
    form.setAttribute('aria-labelledby', 'titulo-form-donacion');

    const estado = ctx.obtenerEstado();
    const campos = [];
    campos.push(
      crearCampo({
        id: 'idDonante',
        etiqueta: 'Donante',
        tipo: 'select',
        obligatorio: true,
        opciones: [
          { valor: '', texto: 'Selecciona un donante' },
          ...(estado.donantes ?? []).map((d) => ({ valor: d.id, texto: nombreCompleto(d) })),
        ],
        valor: donacion ? donacion.idDonante : idPreseleccionado,
      }),
    );
    campos.push(
      crearCampo({
        id: 'fecha',
        etiqueta: 'Fecha',
        tipo: 'date',
        obligatorio: true,
        valor: donacion ? donacion.fecha : '',
      }),
    );
    campos.push(
      crearCampo({
        id: 'importe',
        etiqueta: 'Importe (€)',
        tipo: 'text',
        obligatorio: true,
        ayuda: 'Por ejemplo 1.234,56. Máximo dos decimales.',
        valor: donacion ? formatearImporteSinSimbolo(donacion.importeCentimos) : '',
      }),
    );
    campos.push(
      crearCampo({
        id: 'formaPago',
        etiqueta: 'Forma de pago',
        tipo: 'select',
        obligatorio: true,
        opciones: [
          { valor: '', texto: 'Selecciona una forma de pago' },
          ...FORMAS_PAGO.map((f) => ({ valor: f, texto: ETIQUETAS_PAGO[f] ?? f })),
        ],
        valor: donacion ? donacion.formaPago : '',
      }),
    );
    campos.push(
      crearCampo({
        id: 'proyecto',
        etiqueta: 'Proyecto (opcional)',
        tipo: 'select',
        opciones: [{ valor: '', texto: 'Ninguno' }, ...PROYECTOS.map((p) => ({ valor: p, texto: p }))],
        valor: donacion ? donacion.proyecto ?? '' : '',
      }),
    );

    form.appendChild(crearSeccion('Datos de la donación', ...campos));

    const acciones = el('div', undefined, 'acciones');
    const guardar = el('button', donacion ? 'Guardar cambios' : 'Registrar donación');
    guardar.type = 'submit';
    acciones.appendChild(guardar);
    if (donacion) {
      acciones.appendChild(
        boton('Cancelar edición', 'secundario', () => {
          editandoId = null;
          limpiarAvisos();
          pintarFormulario(null);
          pintarLista();
        }),
      );
    }
    form.appendChild(acciones);

    form.addEventListener('submit', (ev) => {
      ev.preventDefault();
      const datos = {
        id: editandoId ?? undefined,
        idDonante: form.elements.idDonante.value,
        fecha: form.elements.fecha.value,
        importe: form.elements.importe.value,
        formaPago: form.elements.formaPago.value,
        proyecto: form.elements.proyecto.value,
      };
      const idsAntes = new Set((ctx.obtenerEstado().donaciones ?? []).map((d) => d.id));
      const res = guardarDonacion(ctx.obtenerEstado(), datos, ctx.hoyIso());
      if (res.bloqueo) {
        mostrarBloqueo(res.bloqueo); // Req 22.6-22.8
        return;
      }
      if (!res.ok) {
        limpiarAvisos();
        mostrarErrores(form, res.errores);
        return;
      }
      const persistido = ctx.actualizarEstado(res.estado);
      if (persistido && persistido.ok === false) {
        limpiarAvisos();
        const p = el('p', persistido.error || 'No se pudo guardar la donación.', 'alerta alerta-error');
        p.setAttribute('role', 'alert');
        alertas.appendChild(p);
        ctx.anunciar(persistido.error || 'No se pudo guardar la donación.');
        return;
      }
      const eraEdicion = editandoId !== null;
      editandoId = null;
      pintarFormulario(null);
      pintarLista();
      mostrarOk(eraEdicion ? 'Donación actualizada correctamente.' : 'Donación registrada correctamente.');
      if (!eraEdicion) {
        // Req 9.3: id de la donación nueva = id presente tras guardar y ausente antes
        const nueva = (ctx.obtenerEstado().donaciones ?? []).find((d) => !idsAntes.has(d.id));
        if (nueva) {
          const accion = el('div', undefined, 'acciones');
          accion.appendChild(
            boton('Emitir su certificado', '', () => ctx.navegar(`#/certificado/${nueva.id}`)),
          );
          mensajes.appendChild(accion);
        }
      }
    });

    seccionForm.appendChild(form);
  }

  // ---------- Filtro y lista ----------
  const seccionLista = el('section');
  seccionLista.setAttribute('aria-labelledby', 'titulo-lista-donaciones');
  const h2Lista = el('h2', 'Listado de donaciones');
  h2Lista.id = 'titulo-lista-donaciones';
  seccionLista.appendChild(h2Lista);

  const campoFiltro = crearCampo({
    id: 'filtro-donante',
    etiqueta: 'Filtrar por donante',
    tipo: 'select',
    opciones: [
      { valor: '', texto: 'Todos los donantes' },
      ...donantes.map((d) => ({ valor: d.id, texto: nombreCompleto(d) })),
    ],
    valor: '',
  });
  const selectFiltro = campoFiltro.querySelector('select');
  seccionLista.appendChild(campoFiltro);

  const contador = el('p'); // región aria-live persistente (Req 7.6)
  contador.id = 'contador-donaciones';
  contador.setAttribute('aria-live', 'polite');
  contador.setAttribute('role', 'status');
  seccionLista.appendChild(contador);

  const zonaTabla = el('div', undefined, 'tabla-contenedor');
  seccionLista.appendChild(zonaTabla);
  contenedor.appendChild(seccionLista);

  function pintarLista() {
    const estado = ctx.obtenerEstado();
    const lista = filtrarDonaciones(estado, filtro || null);
    const porId = new Map((estado.donantes ?? []).map((d) => [d.id, d]));

    contador.textContent = textoContador(lista.length);
    zonaTabla.textContent = '';

    if (lista.length === 0) {
      zonaTabla.appendChild(
        el(
          'p',
          filtro
            ? 'Este donante no tiene donaciones registradas.'
            : 'Todavía no hay donaciones registradas.',
        ),
      );
      return;
    }

    const filas = lista.map((d) => {
      const donante = porId.get(d.idDonante);
      const nombre = nombreCompleto(donante);
      const resumen = `${isoAFechaEs(d.fecha)} de ${nombre}`;
      const acciones = el('div', undefined, 'acciones');
      acciones.append(
        boton('Editar', 'secundario', () => editar(d.id), `Editar donación del ${resumen}`),
        boton('Borrar', 'peligro', () => borrar(d.id), `Borrar donación del ${resumen}`),
        boton(
          'Certificado',
          'secundario',
          () => ctx.navegar(`#/certificado/${d.id}`),
          `Certificado de la donación del ${resumen}`,
        ),
      );
      return {
        fecha: isoAFechaEs(d.fecha),
        donante: nombre,
        importe: formatearImporte(d.importeCentimos),
        formaPago: ETIQUETAS_PAGO[d.formaPago] ?? d.formaPago,
        proyecto: d.proyecto ?? 'Ninguno',
        acciones,
      };
    });

    zonaTabla.appendChild(
      tablaAdaptable({
        caption: 'Donaciones registradas, de más reciente a más antigua',
        columnas: [
          { clave: 'fecha', titulo: 'Fecha' },
          { clave: 'donante', titulo: 'Donante' },
          { clave: 'importe', titulo: 'Importe' },
          { clave: 'formaPago', titulo: 'Forma de pago' },
          { clave: 'proyecto', titulo: 'Proyecto' },
          { clave: 'acciones', titulo: 'Acciones' },
        ],
        filas,
      }),
    );
  }

  function editar(id) {
    const estado = ctx.obtenerEstado();
    // El dominio devuelve el bloqueo si existe certificado (Req 22.6)
    const comprobacion = guardarDonacion(estado, { id }, ctx.hoyIso());
    if (comprobacion.bloqueo) {
      mostrarBloqueo(comprobacion.bloqueo);
      return;
    }
    const donacion = (estado.donaciones ?? []).find((d) => d.id === id);
    if (!donacion) return;
    limpiarAvisos();
    editandoId = id;
    pintarFormulario(donacion);
    const primero = seccionForm.querySelector('select, input');
    if (primero) primero.focus();
  }

  async function borrar(id) {
    const res = borrarDonacion(ctx.obtenerEstado(), id);
    if (res.bloqueo) {
      mostrarBloqueo(res.bloqueo); // Req 22.7
      return;
    }
    if (!res.ok) return;
    const acepta = await confirmar({
      titulo: 'Borrar donación',
      texto: '¿Seguro que quieres borrar esta donación? Esta acción no se puede deshacer.',
      textoBoton: 'Borrar',
    });
    if (!acepta) return; // Req 22.5
    const definitivo = borrarDonacion(ctx.obtenerEstado(), id);
    if (definitivo.bloqueo) {
      mostrarBloqueo(definitivo.bloqueo);
      return;
    }
    if (!definitivo.ok) return;
    const persistido = ctx.actualizarEstado(definitivo.estado);
    if (persistido && persistido.ok === false) {
      limpiarAvisos();
      const p = el('p', persistido.error || 'No se pudo borrar la donación.', 'alerta alerta-error');
      p.setAttribute('role', 'alert');
      alertas.appendChild(p);
      ctx.anunciar(persistido.error || 'No se pudo borrar la donación.');
      return;
    }
    if (editandoId === id) {
      editandoId = null;
      pintarFormulario(null);
    }
    pintarLista();
    mostrarOk('Donación borrada correctamente.');
  }

  selectFiltro.addEventListener('change', () => {
    filtro = selectFiltro.value;
    pintarLista(); // el contador es aria-live y anuncia el nuevo número (Req 7.6)
  });

  pintarFormulario(null);
  pintarLista();
}
