// ui.js
// Helpers de DOM accesibles. No accede a `document` al importarse (importable en jsdom).
// Todo el texto se pinta con textContent / createElement, nunca con innerHTML (Req 20.5).

const ID_REGION = 'region-aria-live';

// Req 17.2, 18.1, 18.2
// Devuelve un <div class="campo"> con <label for>, el control y la ayuda opcional.
// El `name` del control es igual a `id`, para casar con `campo` de los errores de validación.
// tipo: 'text' | 'email' | 'date' | 'number' | ... | 'textarea' | 'select' | 'checkbox'
// Para 'select' admite `opciones: [{ valor, texto }]`. `valor` opcional como valor inicial.
// Agrupa campos en un fieldset con legend; los campos van en una rejilla de dos columnas desde 640 px.
// Req 3.4, 3.5, 3.6
export function crearSeccion(titulo, ...hijos) {
  const fs = document.createElement('fieldset');
  const lg = document.createElement('legend');
  lg.textContent = titulo;
  const rejilla = document.createElement('div');
  rejilla.className = 'rejilla';
  rejilla.append(...hijos);
  fs.append(lg, rejilla);
  return fs;
}

export function crearCampo({ id, etiqueta, tipo = 'text', obligatorio = false, ayuda, opciones = [], valor } = {}) {
  const cont = document.createElement('div');
  cont.className = 'campo';

  let control;
  if (tipo === 'textarea') {
    control = document.createElement('textarea');
  } else if (tipo === 'select') {
    control = document.createElement('select');
    for (const op of opciones) {
      const o = document.createElement('option');
      o.value = String(op.valor ?? '');
      o.textContent = String(op.texto ?? '');
      control.appendChild(o);
    }
  } else {
    control = document.createElement('input');
    control.type = tipo;
  }
  control.id = id;
  control.name = id;
  if (obligatorio) control.required = true;
  if (valor !== undefined && valor !== null) {
    if (tipo === 'checkbox') control.checked = valor === true;
    else control.value = String(valor);
  }

  const label = document.createElement('label');
  label.htmlFor = id;
  label.textContent = etiqueta;
  if (obligatorio) {
    const marca = document.createElement('span');
    marca.className = 'obligatorio';
    marca.textContent = ' (obligatorio)';
    label.appendChild(marca);
  }

  if (ayuda) {
    const p = document.createElement('p');
    p.id = `ayuda-${id}`;
    p.className = 'ayuda';
    p.textContent = ayuda;
    control.setAttribute('aria-describedby', p.id);
    if (tipo === 'checkbox') {
      cont.append(control, label, p);
    } else {
      cont.append(label, control, p);
    }
  } else if (tipo === 'checkbox') {
    cont.append(control, label);
  } else {
    cont.append(label, control);
  }
  return cont;
}

function buscarControl(formulario, campo) {
  for (const el of formulario.elements) {
    if (el.name === campo) return el;
  }
  return null;
}

// Req 18.3, 18.4
// errores: [{ campo, mensaje }]. Limpia los errores anteriores, escribe cada mensaje
// en <p id="error-<campo>" role="alert"> junto al campo, marca aria-invalid,
// añade el error a aria-describedby y enfoca el primer campo con error.
export function mostrarErrores(formulario, errores = []) {
  for (const p of formulario.querySelectorAll('p.error-campo')) {
    const control = buscarControl(formulario, p.id.replace(/^error-/, ''));
    if (control) {
      control.removeAttribute('aria-invalid');
      const resto = (control.getAttribute('aria-describedby') || '')
        .split(/\s+/)
        .filter((x) => x && x !== p.id);
      if (resto.length) control.setAttribute('aria-describedby', resto.join(' '));
      else control.removeAttribute('aria-describedby');
    }
    p.remove();
  }

  let primero = null;
  for (const { campo, mensaje } of errores) {
    const control = buscarControl(formulario, campo);
    if (!control) continue;
    const p = document.createElement('p');
    p.id = `error-${campo}`;
    p.className = 'error-campo';
    p.setAttribute('role', 'alert');
    p.textContent = mensaje;
    const ref = control.closest('.campo') || control.parentNode;
    ref.appendChild(p);
    control.setAttribute('aria-invalid', 'true');
    const ids = (control.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean);
    if (!ids.includes(p.id)) ids.push(p.id);
    control.setAttribute('aria-describedby', ids.join(' '));
    if (!primero) primero = control;
  }
  if (primero) primero.focus();
  return primero;
}

// Req 17.4
// Escribe en una única región aria-live="polite". La crea en <main> (o <body>) si no existe.
export function anunciar(texto) {
  let region = document.getElementById(ID_REGION);
  if (!region) {
    region = document.createElement('div');
    region.id = ID_REGION;
    region.setAttribute('aria-live', 'polite');
    region.setAttribute('role', 'status');
    (document.querySelector('main') || document.body).appendChild(region);
  }
  region.textContent = '';
  region.textContent = String(texto);
  return region;
}

// Req 17.4, 17.5
// Abre un <dialog> modal. Devuelve Promise<boolean>: true al confirmar, false al cancelar o Escape.
// Al cerrar devuelve el foco al elemento que lo tenía al abrir.
export function confirmar({ titulo, texto, textoBoton = 'Confirmar', textoCancelar = 'Cancelar' } = {}) {
  const disparador = document.activeElement;
  return new Promise((resolve) => {
    const dialogo = document.createElement('dialog');
    dialogo.className = 'dialogo-confirmacion';
    const idTitulo = 'dialogo-titulo';
    const idTexto = 'dialogo-texto';
    dialogo.setAttribute('aria-labelledby', idTitulo);
    dialogo.setAttribute('aria-describedby', idTexto);

    const h = document.createElement('h2');
    h.id = idTitulo;
    h.textContent = String(titulo ?? '');
    const p = document.createElement('p');
    p.id = idTexto;
    p.textContent = String(texto ?? '');

    const btnCancelar = document.createElement('button');
    btnCancelar.type = 'button';
    btnCancelar.textContent = textoCancelar;
    const btnOk = document.createElement('button');
    btnOk.type = 'button';
    btnOk.textContent = textoBoton;
    const acciones = document.createElement('div');
    acciones.className = 'acciones';
    acciones.append(btnCancelar, btnOk);
    dialogo.append(h, p, acciones);

    let resuelto = false;
    const cerrar = (resultado) => {
      if (resuelto) return;
      resuelto = true;
      if (typeof dialogo.close === 'function' && dialogo.open) dialogo.close();
      dialogo.remove();
      if (disparador && typeof disparador.focus === 'function' && disparador.isConnected) {
        disparador.focus();
      }
      resolve(resultado);
    };

    btnOk.addEventListener('click', () => cerrar(true));
    btnCancelar.addEventListener('click', () => cerrar(false));
    // Escape dispara 'cancel' en un <dialog> modal; en jsdom se cubre también con keydown.
    dialogo.addEventListener('cancel', (e) => {
      e.preventDefault();
      cerrar(false);
    });
    dialogo.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        cerrar(false);
      }
    });
    dialogo.addEventListener('close', () => cerrar(false));

    document.body.appendChild(dialogo);
    if (typeof dialogo.showModal === 'function') dialogo.showModal();
    else dialogo.setAttribute('open', '');
    btnCancelar.focus(); // foco inicial en la opción segura
  });
}

// Req 18.9, 19.3
// columnas: [{ clave, titulo }] (o cadenas). filas: objetos o arrays.
// Cada celda puede ser texto o un Node (p. ej. botones de acción).
export function tablaAdaptable({ caption, columnas = [], filas = [] } = {}) {
  const cols = columnas.map((c, i) =>
    typeof c === 'string' ? { clave: i, titulo: c } : { clave: c.clave ?? i, titulo: c.titulo ?? String(c.clave ?? '') },
  );
  const tabla = document.createElement('table');
  const cap = document.createElement('caption');
  cap.textContent = String(caption ?? '');
  tabla.appendChild(cap);

  const thead = document.createElement('thead');
  const trh = document.createElement('tr');
  for (const c of cols) {
    const th = document.createElement('th');
    th.scope = 'col';
    th.textContent = c.titulo;
    trh.appendChild(th);
  }
  thead.appendChild(trh);
  tabla.appendChild(thead);

  const tbody = document.createElement('tbody');
  for (const fila of filas) {
    const tr = document.createElement('tr');
    cols.forEach((c, i) => {
      const td = document.createElement('td');
      td.setAttribute('data-etiqueta', c.titulo);
      const v = Array.isArray(fila) ? fila[i] : fila[c.clave];
      if (v && typeof v === 'object' && typeof v.nodeType === 'number') td.appendChild(v);
      else td.textContent = v === null || v === undefined ? '' : String(v);
      tr.appendChild(td);
    });
    tbody.appendChild(tr);
  }
  tabla.appendChild(tbody);
  return tabla;
}
