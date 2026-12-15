// Vista Certificado: #/certificado/<idDonacion> (Req 8.1-8.11, 9.3, 9.7, 11.1-11.3, 12.1, 12.2)
import { comprobarEmision, emitirCertificado, construirCertificado } from '../certificados.js';
import { crearCampo } from '../ui.js';

export const TITULO = 'Certificado de donación';

function el(etiqueta, texto, clase) {
  const e = document.createElement(etiqueta);
  if (texto !== undefined && texto !== null) e.textContent = String(texto);
  if (clase) e.className = clase;
  return e;
}

function lista(pares) {
  const dl = document.createElement('dl');
  for (const [t, v] of pares) {
    dl.append(el('dt', t), el('dd', v));
  }
  return dl;
}

// Documento imprimible: un único <h1>, después <h2> sin saltos.
function pintarDocumento(modelo) {
  const doc = el('article', null, 'certificado');
  doc.setAttribute('aria-label', 'Documento del certificado de donación');

  const cab = document.createElement('header');
  cab.className = 'certificado-cabecera';
  const logo = document.createElement('img');
  logo.className = 'certificado-logo';
  logo.src = modelo.logo.src;
  logo.alt = modelo.logo.alt;
  const marcaEntidad = el('div', null, 'certificado-entidad');
  marcaEntidad.append(logo, el('p', modelo.entidad.denominacion, 'certificado-fundacion'));
  cab.appendChild(marcaEntidad);
  if (modelo.marcaDemo) {
    const marca = el('p', modelo.marcaDemo, 'marca-demo');
    marca.setAttribute('data-marca-demo', '');
    cab.appendChild(marca);
  }
  const h1 = el('h1', modelo.titulo);
  h1.tabIndex = -1;
  cab.appendChild(h1);
  if (modelo.numero) cab.appendChild(el('p', `Número de certificado: ${modelo.numero}`));
  doc.appendChild(cab);

  const sEnt = el('section');
  sEnt.append(
    el('h2', 'Entidad beneficiaria'),
    lista([
      ['Denominación', modelo.entidad.denominacion],
      ['NIF', modelo.entidad.nif],
      ['Domicilio fiscal', modelo.entidad.domicilio],
    ]),
    el('p', modelo.mencionArticulo16),
  );

  const sDon = el('section');
  sDon.append(
    el('h2', 'Donante'),
    lista([
      ['Nombre o razón social', modelo.donante.nombre],
      ['NIF', modelo.donante.nif],
      ['Domicilio fiscal', modelo.donante.domicilio],
    ]),
  );

  const sDona = el('section');
  const pares = [
    ['Fecha de la donación', modelo.fechaDonacion],
    ['Importe', modelo.importe],
  ];
  if (modelo.proyecto) pares.push(['Proyecto', modelo.proyecto]);
  sDona.append(el('h2', 'Donación'), lista(pares), el('p', modelo.caracterIrrevocable));

  const sEmi = el('section');
  sEmi.append(
    el('h2', 'Emisión'),
    lista([
      ['Lugar de emisión', modelo.lugarEmision],
      ['Fecha de emisión', modelo.fechaEmision],
    ]),
    el('p', modelo.referenciaLegal),
    el('p', modelo.firmaYSello, 'firma'),
  );

  doc.append(sEnt, sDon, sDona, sEmi);
  return doc;
}

function pintarFaltas(faltas) {
  const cont = document.createElement('div');
  const h1 = el('h1', TITULO);
  h1.tabIndex = -1;
  const alerta = el('div', null, 'alerta alerta-error');
  alerta.setAttribute('role', 'alert');
  alerta.appendChild(el('h2', 'No se puede emitir el certificado'));
  alerta.appendChild(el('p', 'Faltan estos datos. Complételos y vuelva a abrir el certificado:'));
  const ul = document.createElement('ul');
  for (const f of faltas) {
    const li = document.createElement('li');
    li.appendChild(document.createTextNode(`${f.etiqueta}. `));
    const a = document.createElement('a');
    a.href = f.vista;
    a.textContent = `Completar en ${nombreVista(f.vista)}`;
    li.appendChild(a);
    ul.appendChild(li);
  }
  alerta.appendChild(ul);
  cont.append(h1, alerta);
  return cont;
}

function nombreVista(vista) {
  if (vista === '#/entidad') return 'Entidad';
  if (vista === '#/donantes') return 'Donantes';
  if (vista === '#/donaciones') return 'Donaciones';
  return 'la vista correspondiente';
}

export function render(contenedor, ctx) {
  contenedor.textContent = '';
  const id = ctx.parametros?.[0];

  let estado = ctx.obtenerEstado();
  const previo = comprobarEmision(estado, id);
  if (!previo.ok) {
    contenedor.appendChild(pintarFaltas(previo.faltas));
    return;
  }

  const res = emitirCertificado(estado, id, ctx.hoyIso());
  if (!res.ok) {
    contenedor.appendChild(pintarFaltas(res.faltas));
    return;
  }
  if (res.estado !== estado) {
    const guardado = ctx.actualizarEstado(res.estado);
    if (guardado && guardado.ok === false) {
      const h1 = el('h1', TITULO);
      h1.tabIndex = -1;
      const alerta = el('div', null, 'alerta alerta-error');
      alerta.setAttribute('role', 'alert');
      alerta.appendChild(el('h2', 'No se pudo guardar el certificado'));
      alerta.appendChild(el('p', 'El certificado no se ha emitido porque no se pudo guardar. Inténtelo de nuevo.'));
      contenedor.append(h1, alerta);
      return;
    }
    estado = res.estado;
    ctx.anunciar(`Certificado ${res.certificado.numero} emitido`);
  }

  // Controles (no se imprimen)
  const controles = el('div', null, 'no-imprimir');
  const campo = crearCampo({
    id: 'incluir-proyecto',
    etiqueta: 'Incluir el proyecto en el certificado',
    tipo: 'checkbox',
    valor: false,
  });
  const check = campo.querySelector('input');
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.textContent = 'Imprimir';
  btn.addEventListener('click', () => window.print());
  const acciones = el('div', null, 'acciones');
  acciones.appendChild(btn);
  controles.append(campo, acciones);

  const zona = el('div');
  const pintar = () => {
    const modelo = construirCertificado(ctx.obtenerEstado(), id, { incluirProyecto: check.checked });
    zona.textContent = '';
    if (modelo) zona.appendChild(pintarDocumento(modelo));
  };
  check.addEventListener('change', pintar);
  pintar();

  contenedor.append(controles, zona);
}
