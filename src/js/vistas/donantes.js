// Vista de donantes (#/donantes): alta, edición, borrado, exportación y anonimización.
// Req 3.1-3.5, 3.11, 4.1-4.12, 5.1-5.5. Pinta solo con createElement/textContent (Req 20.5).

import {
  guardarDonante,
  borrarDonante,
  anonimizarDonante,
  exportarDonante,
  MOTIVO_LEGAL_FISCAL,
} from '../donantes.js';
import { nombreCompleto } from '../formato.js';
import { crearCampo, crearSeccion, mostrarErrores, confirmar, tablaAdaptable } from '../ui.js';

export const TITULO = 'Donantes';

function el(etiqueta, texto, clase) {
  const e = document.createElement(etiqueta);
  if (texto !== undefined) e.textContent = texto;
  if (clase) e.className = clase;
  return e;
}

function boton(texto, clase, onClick, etiquetaAria) {
  const b = el('button', texto, clase);
  b.type = 'button';
  if (etiquetaAria) b.setAttribute('aria-label', etiquetaAria);
  b.addEventListener('click', onClick);
  return b;
}

// Req 5.1, 5.2, 5.3: información básica de protección de datos
function bloqueProteccionDatos(estado) {
  const caja = el('section', undefined, 'info-proteccion');
  caja.setAttribute('aria-labelledby', 'titulo-proteccion');
  caja.appendChild(Object.assign(el('h3', 'Información básica sobre protección de datos'), { id: 'titulo-proteccion' }));
  const responsable = estado.entidad?.denominacion
    ? `${estado.entidad.denominacion}${estado.entidad.nif ? ` (${estado.entidad.nif})` : ''}`
    : 'La entidad beneficiaria de la donación';
  const dl = el('dl');
  const filas = [
    ['Responsable', responsable],
    ['Finalidad', 'Gestionar las donaciones y emitir certificados de donación y declaraciones fiscales.'],
    ['Legitimación', 'Consentimiento de la persona interesada y cumplimiento de obligaciones legales fiscales.'],
    ['Destinatarios', 'Administración tributaria cuando lo exija la ley. No se ceden datos a terceros en otros casos.'],
    ['Derechos', 'Acceso, rectificación, supresión, limitación, oposición y portabilidad de los datos.'],
  ];
  for (const [t, d] of filas) {
    dl.append(el('dt', t), el('dd', d));
  }
  caja.appendChild(dl);
  const p = el('p');
  const a = document.createElement('a');
  a.href = '#/privacidad';
  a.textContent = 'Información adicional en la política de privacidad';
  p.appendChild(a);
  caja.appendChild(p);
  return caja;
}

function descargarJson(nombre, json) {
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nombre;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

export function render(contenedor, ctx) {
  // Estado local de la vista
  let editandoId = null; // null = alta
  let tipoActual = 'fisica';
  let bloqueo = null; // { id, nombre }
  let formularioAbierto = false;
  let altaReciente = null; // { id, nombre } tras un alta correcta (Req 9.1, 9.2)

  // Req 9.1, 9.2: confirmación del alta con acceso directo a registrar su donación
  function pintarAltaReciente() {
    const alerta = el('div', undefined, 'alerta alerta-exito alerta-alta');
    alerta.setAttribute('role', 'status');
    alerta.appendChild(el('strong', `Donante ${altaReciente.nombre} guardado correctamente.`));
    const acc = el('div', undefined, 'acciones');
    const id = altaReciente.id;
    acc.appendChild(
      boton('Registrar una donación de este donante', '', () => {
        window.location.hash = `#/donaciones/${encodeURIComponent(id)}`;
      }),
    );
    alerta.appendChild(acc);
    return alerta;
  }

  function pintar() {
    const estado = ctx.obtenerEstado();
    contenedor.replaceChildren();
    const h1 = el('h1', TITULO);
    h1.tabIndex = -1;
    contenedor.appendChild(h1);

    if (altaReciente) contenedor.appendChild(pintarAltaReciente());
    if (bloqueo) contenedor.appendChild(pintarBloqueo());

    contenedor.appendChild(pintarTabla(estado));
    if (formularioAbierto) contenedor.appendChild(pintarFormulario(estado));
    else {
      const acciones = el('div', undefined, 'acciones');
      acciones.appendChild(boton('Nuevo donante', '', () => abrirFormulario(null)));
      contenedor.appendChild(acciones);
    }
  }

  function abrirFormulario(id) {
    editandoId = id;
    altaReciente = null;
    const d = id ? ctx.obtenerEstado().donantes.find((x) => x.id === id) : null;
    tipoActual = d?.tipo ?? 'fisica';
    formularioAbierto = true;
    pintar();
    const f = contenedor.querySelector('form');
    const primero = f?.querySelector('input, select');
    if (primero) primero.focus();
  }

  function cerrarFormulario() {
    formularioAbierto = false;
    editandoId = null;
    pintar();
  }

  // Req 4.1, 4.2, 4.12: tabla con editar y borrar, o mensaje si está vacía
  function pintarTabla(estado) {
    const donantes = estado.donantes ?? [];
    const seccion = el('section');
    if (donantes.length === 0) {
      seccion.appendChild(el('p', 'Todavía no hay donantes registrados.'));
      seccion.appendChild(boton('Dar de alta un donante', '', () => abrirFormulario(null)));
      return seccion;
    }
    const filas = donantes.map((d) => {
      const nombre = nombreCompleto(d);
      const acc = el('div', undefined, 'acciones');
      const editar = boton('Editar', 'secundario', () => abrirFormulario(d.id), `Editar ${nombre}`);
      if (d.anonimizado) editar.disabled = true;
      const borrar = boton('Borrar', 'peligro', () => borrar_(d, nombre), `Borrar ${nombre}`);
      acc.append(editar, borrar);
      return {
        nombre,
        nif: d.nif,
        tipo: d.tipo === 'juridica' ? 'Persona jurídica' : 'Persona física',
        municipio: d.municipio,
        acciones: acc,
      };
    });
    const contTabla = el('div', undefined, 'tabla-contenedor');
    contTabla.appendChild(
      tablaAdaptable({
        caption: 'Listado de donantes',
        columnas: [
          { clave: 'nombre', titulo: 'Nombre o razón social' },
          { clave: 'nif', titulo: 'NIF' },
          { clave: 'tipo', titulo: 'Tipo' },
          { clave: 'municipio', titulo: 'Municipio' },
          { clave: 'acciones', titulo: 'Acciones' },
        ],
        filas,
      }),
    );
    seccion.appendChild(contTabla);
    return seccion;
  }

  // Req 4.3-4.8
  async function borrar_(d, nombre) {
    const ok = await confirmar({
      titulo: 'Borrar donante',
      texto: `¿Seguro que quieres borrar a ${nombre}?`,
      textoBoton: 'Borrar',
    });
    if (!ok) return;
    const r = borrarDonante(ctx.obtenerEstado(), d.id);
    if (!r.ok) {
      if (r.motivo === 'tiene-donaciones') {
        bloqueo = { id: d.id, nombre };
        pintar();
        const alerta = contenedor.querySelector('.alerta-bloqueo');
        if (alerta) {
          alerta.tabIndex = -1;
          alerta.focus();
        }
      } else {
        ctx.anunciar(r.errores?.[0]?.mensaje ?? 'No se pudo borrar el donante.');
      }
      return;
    }
    const g = ctx.actualizarEstado(r.estado);
    if (!g.ok) {
      ctx.anunciar('No se ha podido guardar el cambio. Inténtalo de nuevo.');
      return;
    }
    if (bloqueo?.id === d.id) bloqueo = null;
    pintar();
    ctx.anunciar(`Donante ${nombre} borrado.`);
  }

  // Req 4.6-4.8, 4.12: alerta de bloqueo con motivo legal y alternativas
  function pintarBloqueo() {
    const alerta = el('div', undefined, 'alerta alerta-error alerta-bloqueo');
    alerta.setAttribute('role', 'alert');
    alerta.appendChild(el('strong', `No se puede borrar a ${bloqueo.nombre}`));
    alerta.appendChild(el('p', MOTIVO_LEGAL_FISCAL));
    alerta.appendChild(
      el('p', 'Puedes exportar sus datos o anonimizarlos. La anonimización conserva las donaciones.'),
    );
    const acc = el('div', undefined, 'acciones');
    acc.appendChild(boton('Exportar datos', 'secundario', () => exportar(bloqueo.id, bloqueo.nombre)));
    acc.appendChild(boton('Anonimizar', 'peligro', () => anonimizar(bloqueo.id, bloqueo.nombre)));
    acc.appendChild(
      boton('Cerrar aviso', 'secundario', () => {
        bloqueo = null;
        pintar();
      }),
    );
    alerta.appendChild(acc);
    return alerta;
  }

  // Req 4.9, 4.10
  function exportar(id, nombre) {
    const r = exportarDonante(ctx.obtenerEstado(), id);
    if (!r.ok) {
      ctx.anunciar('No se pudo exportar los datos del donante.');
      return;
    }
    descargarJson(`donante-${id}.json`, r.json);
    ctx.anunciar(`Datos de ${nombre} exportados.`);
  }

  // Req 4.11: confirmación de irreversibilidad
  async function anonimizar(id, nombre) {
    const ok = await confirmar({
      titulo: 'Anonimizar donante',
      texto: `La anonimización de ${nombre} es irreversible: se sustituirán sus datos personales y no podrán recuperarse. Las donaciones se conservan.`,
      textoBoton: 'Anonimizar',
    });
    if (!ok) return;
    const r = anonimizarDonante(ctx.obtenerEstado(), id);
    if (!r.ok) {
      ctx.anunciar('No se pudo anonimizar al donante.');
      return;
    }
    const g = ctx.actualizarEstado(r.estado);
    if (!g.ok) {
      ctx.anunciar('No se ha podido guardar el cambio. Inténtalo de nuevo.');
      return;
    }
    bloqueo = null;
    if (editandoId === id) {
      formularioAbierto = false;
      editandoId = null;
    }
    pintar();
    ctx.anunciar('Donante anonimizado.');
  }

  // Req 3.1-3.5, 3.11, 5.1-5.5
  function pintarFormulario(estado) {
    const previo = editandoId ? (estado.donantes ?? []).find((d) => d.id === editandoId) : null;
    const seccion = el('section');
    seccion.setAttribute('aria-labelledby', 'titulo-formulario');
    const h2 = el('h2', previo ? 'Editar donante' : 'Alta de donante');
    h2.id = 'titulo-formulario';
    seccion.appendChild(h2);

    const form = document.createElement('form');
    form.noValidate = true;

    const selTipo = crearCampo({
      id: 'tipo',
      etiqueta: 'Tipo de persona',
      tipo: 'select',
      obligatorio: true,
      opciones: [
        { valor: 'fisica', texto: 'Persona física' },
        { valor: 'juridica', texto: 'Persona jurídica' },
      ],
      valor: tipoActual,
    });
    const zonaNombre = el('div', undefined, 'contenido');
    const pintarNombre = () => {
      zonaNombre.replaceChildren();
      if (tipoActual === 'juridica') {
        zonaNombre.appendChild(
          crearCampo({ id: 'razonSocial', etiqueta: 'Razón social', obligatorio: true, valor: previo?.razonSocial ?? '' }),
        );
      } else {
        zonaNombre.appendChild(
          crearCampo({ id: 'nombre', etiqueta: 'Nombre', obligatorio: true, valor: previo?.nombre ?? '' }),
        );
        zonaNombre.appendChild(
          crearCampo({ id: 'apellidos', etiqueta: 'Apellidos', obligatorio: true, valor: previo?.apellidos ?? '' }),
        );
      }
    };
    pintarNombre();
    selTipo.querySelector('select').addEventListener('change', (e) => {
      tipoActual = e.target.value;
      pintarNombre();
    });

    form.appendChild(
      crearSeccion(
        'Datos del donante',
        selTipo,
        zonaNombre,
        crearCampo({ id: 'nif', etiqueta: 'NIF', obligatorio: true, valor: previo?.nif ?? '' }),
      ),
    );
    form.appendChild(
      crearSeccion(
        'Domicilio',
        crearCampo({ id: 'direccion', etiqueta: 'Dirección', valor: previo?.direccion ?? '' }),
        crearCampo({ id: 'codigoPostal', etiqueta: 'Código postal', obligatorio: true, valor: previo?.codigoPostal ?? '' }),
        crearCampo({ id: 'municipio', etiqueta: 'Municipio', obligatorio: true, valor: previo?.municipio ?? '' }),
        crearCampo({ id: 'provincia', etiqueta: 'Provincia', valor: previo?.provincia ?? '' }),
      ),
    );
    // Req 5.2, 5.5: casilla sin marcar en el alta
    form.appendChild(
      crearSeccion('Protección de datos', bloqueProteccionDatos(estado), crearCampo({
        id: 'consentimiento',
        etiqueta: 'Consiento el tratamiento de mis datos según la información anterior',
        tipo: 'checkbox',
        obligatorio: !previo,
        valor: previo ? previo.consentimiento === true : false,
      })),
    );

    const acc = el('div', undefined, 'acciones');
    const guardar = el('button', 'Guardar donante');
    guardar.type = 'submit';
    acc.append(guardar, boton('Cancelar', 'secundario', cerrarFormulario));
    form.appendChild(acc);

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const v = (n) => form.elements[n]?.value ?? '';
      const datos = {
        id: editandoId ?? undefined,
        tipo: v('tipo'),
        nombre: v('nombre'),
        apellidos: v('apellidos'),
        razonSocial: v('razonSocial'),
        nif: v('nif'),
        direccion: v('direccion'),
        codigoPostal: v('codigoPostal'),
        municipio: v('municipio'),
        provincia: v('provincia'),
        consentimiento: form.elements.consentimiento.checked,
      };
      const r = guardarDonante(ctx.obtenerEstado(), datos);
      if (!r.ok) {
        mostrarErrores(form, r.errores);
        return;
      }
      const g = ctx.actualizarEstado(r.estado);
      if (!g.ok) {
        ctx.anunciar('No se ha podido guardar el donante. Inténtalo de nuevo.');
        return;
      }
      const editado = Boolean(editandoId);
      formularioAbierto = false;
      editandoId = null;
      altaReciente = editado ? null : { id: r.donante.id, nombre: nombreCompleto(r.donante) };
      pintar();
      if (altaReciente) {
        const alerta = contenedor.querySelector('.alerta-alta');
        if (alerta) {
          alerta.tabIndex = -1;
          alerta.focus();
        }
      }
      ctx.anunciar(editado ? 'Donante actualizado.' : 'Donante guardado.');
    });

    seccion.appendChild(form);
    return seccion;
  }

  // Req 5.6: #/donantes/nuevo abre directamente el formulario de alta
  if (ctx.parametros?.[0] === 'nuevo') formularioAbierto = true;
  pintar();
}
