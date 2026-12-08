// Lee fotos/fotos.json:
// [{ "archivo": "...", "fecha": "AAAA-MM-DD", "texto": "opcional", "grupo": "opcional" }, ...]
// Las fotos con el mismo "grupo" se muestran juntas en un solo álbum.

const formatoFecha = new Intl.DateTimeFormat('es', { day: 'numeric', month: 'long', year: 'numeric' });
const aFecha = (s) => new Date(s + 'T00:00:00');
const ruta = (f) => 'fotos/' + encodeURIComponent(f.archivo);
const esVideo = (f) => /\.(mp4|mov|webm)$/i.test(f.archivo);
const azar = (lista) => lista[Math.floor(Math.random() * lista.length)];

let fotos = [];
const porFecha = new Map(); // "AAAA-MM-DD" -> fotos de ese día
let ultimaFecha = null;

async function iniciar() {
  try {
    const r = await fetch('fotos/fotos.json', { cache: 'no-cache' });
    fotos = await r.json();
  } catch {
    fotos = [];
  }
  fotos.sort((a, b) => (!a.fecha - !b.fecha) || (a.fecha || '').localeCompare(b.fecha || ''));
  for (const f of fotos) {
    const clave = f.fecha || '';
    if (!porFecha.has(clave)) porFecha.set(clave, []);
    porFecha.get(clave).push(f);
  }
  if (![...porFecha.keys()].some(Boolean)) document.getElementById('boton-fecha').disabled = true;
  pintarGaleria();
  iniciarAdviento();
  cambiarVista();
}

// Crea una <img> o un <video> según el archivo
function medio(f, { controles = false } = {}) {
  if (esVideo(f)) {
    const v = document.createElement('video');
    v.src = ruta(f) + (controles ? '' : '#t=0.1'); // #t=0.1 muestra el primer cuadro como miniatura
    v.playsInline = true;
    v.preload = 'metadata';
    if (controles) { v.controls = true; v.autoplay = true; } else { v.muted = true; }
    return v;
  }
  const img = document.createElement('img');
  img.src = ruta(f);
  img.alt = f.fecha ? 'Foto del ' + formatoFecha.format(aFecha(f.fecha)) : 'Foto';
  img.loading = 'lazy';
  return img;
}

/* ---------- Galería por fecha ---------- */

function pintarGaleria() {
  const galeria = document.getElementById('galeria');
  if (!fotos.length) document.getElementById('vacio').classList.remove('oculto');

  for (const [fecha, delDia] of porFecha) {
    const seccion = document.createElement('section');
    seccion.className = 'dia';
    const titulo = document.createElement('h2');
    titulo.textContent = fecha ? formatoFecha.format(aFecha(fecha)) : 'Sin fecha';
    const rejilla = document.createElement('div');
    rejilla.className = 'rejilla';

    const sueltas = delDia.filter((f) => !f.grupo);
    sueltas.forEach((f, i) => rejilla.append(tarjetaFoto(f, sueltas, i)));
    const grupos = new Map();
    delDia.filter((f) => f.grupo).forEach((f) => {
      if (!grupos.has(f.grupo)) grupos.set(f.grupo, []);
      grupos.get(f.grupo).push(f);
    });
    for (const [nombre, lista] of grupos) rejilla.append(tarjetaAlbum(nombre, lista));

    seccion.append(titulo, rejilla);
    galeria.append(seccion);
  }
}

function tarjetaFoto(f, lista, i) {
  const fig = document.createElement('figure');
  fig.append(medio(f));
  if (esVideo(f)) fig.classList.add('es-video');
  fig.addEventListener('click', () => abrirVisor(lista, i));
  return fig;
}

function tarjetaAlbum(nombre, lista) {
  const fig = document.createElement('figure');
  fig.className = 'album';
  const mosaico = document.createElement('div');
  mosaico.className = 'mosaico';
  lista.slice(0, 4).forEach((f) => mosaico.append(medio(f)));
  const cap = document.createElement('figcaption');
  const nombreEl = document.createElement('strong');
  nombreEl.textContent = nombre;
  const cuantas = document.createElement('span');
  cuantas.textContent = `${lista.length} fotos`;
  cap.append(nombreEl, cuantas);
  fig.append(mosaico, cap);
  fig.addEventListener('click', () => abrirVisor(lista, 0));
  return fig;
}

/* ---------- Vistas: inicio, galería y adviento (el botón "atrás" del celular funciona) ---------- */

const VISTAS = { '': 'vista-inicio', '#galeria': 'vista-galeria', '#adviento': 'vista-adviento', '#juntos': 'vista-juntos', '#nonito': 'vista-nonito', '#vestidor': 'vista-vestidor' };

function cambiarVista() {
  const activa = VISTAS[location.hash] || 'vista-inicio';
  for (const id of Object.values(VISTAS)) document.getElementById(id).classList.toggle('oculto', id !== activa);
  window.scrollTo(0, 0);
}
window.addEventListener('hashchange', cambiarVista);

let entroConBoton = false;
document.querySelectorAll('[data-ir]').forEach((b) => b.addEventListener('click', () => {
  entroConBoton = true;
  location.hash = b.dataset.ir;
}));
document.querySelectorAll('.volver').forEach((b) => b.addEventListener('click', () => {
  // Si se entró con un botón, "atrás" vuelve al inicio; si se abrió el link directo, quita el #
  if (entroConBoton) { entroConBoton = false; history.back(); } else location.hash = '';
}));

/* ---------- Fecha random + contador en vivo ---------- */

let fechaContador = null;

// Elige al azar uno de los días que tienen fotos y muestra un recuerdo de ese día
function fechaRandom() {
  const fechas = [...porFecha.keys()].filter(Boolean);
  let fecha = azar(fechas);
  if (fechas.length > 1) while (fecha === ultimaFecha) fecha = azar(fechas); // no repetir el mismo día seguido
  ultimaFecha = fecha;

  const elegida = azar(porFecha.get(fecha));
  document.getElementById('resultado-fecha').textContent = formatoFecha.format(aFecha(fecha));
  const caja = document.getElementById('resultado-medio');
  caja.replaceChildren(medio(elegida, { controles: esVideo(elegida) }));
  caja.onclick = esVideo(elegida) ? null : () => abrirVisor([elegida], 0);
  document.getElementById('resultado-nota').textContent = elegida.texto || '';

  fechaContador = aFecha(fecha);
  actualizarContador();

  const res = document.getElementById('resultado');
  res.classList.add('oculto');
  void res.offsetWidth; // reinicia la animación
  res.classList.remove('oculto');
}

// Años, meses, días, horas, minutos y segundos desde la fecha (a medianoche) hasta ahora
function tiempoDesde(desde, ahora = new Date()) {
  let anios = ahora.getFullYear() - desde.getFullYear();
  let meses = ahora.getMonth() - desde.getMonth();
  let dias = ahora.getDate() - desde.getDate();
  if (dias < 0) {
    meses--;
    dias += new Date(ahora.getFullYear(), ahora.getMonth(), 0).getDate(); // días del mes anterior
  }
  if (meses < 0) { anios--; meses += 12; }
  return {
    anios, meses, dias,
    horas: ahora.getHours(), minutos: ahora.getMinutes(), segundos: ahora.getSeconds(),
  };
}

const UNIDADES = [
  ['anios', 'año', 'años'], ['meses', 'mes', 'meses'], ['dias', 'día', 'días'],
  ['horas', 'hora', 'horas'], ['minutos', 'minuto', 'minutos'], ['segundos', 'segundo', 'segundos'],
];

// Dibuja (o actualiza) las cajitas de números de un contador
function pintarUnidades(caja, t, unidades = UNIDADES) {
  if (caja.children.length !== unidades.length) {
    caja.replaceChildren();
    for (const [clave] of unidades) {
      const u = document.createElement('div');
      u.className = 'unidad';
      u.dataset.clave = clave;
      u.innerHTML = '<span class="numero"></span><span class="etiqueta"></span>';
      caja.append(u);
    }
  }
  for (const [clave, uno, varios] of unidades) {
    const u = caja.querySelector(`[data-clave="${clave}"]`);
    const reloj = ['horas', 'minutos', 'segundos'].includes(clave);
    u.querySelector('.numero').textContent = reloj ? String(t[clave]).padStart(2, '0') : t[clave].toLocaleString('es');
    u.querySelector('.etiqueta').textContent = t[clave] === 1 ? uno : varios;
  }
}

function actualizarContador() {
  if (!fechaContador) return;
  pintarUnidades(document.getElementById('contador'), tiempoDesde(fechaContador));
}
setInterval(actualizarContador, 1000);

/* ---------- Visor ---------- */

const visor = document.getElementById('visor');
let listaVisor = [];
let actual = 0;

function abrirVisor(lista, i) {
  listaVisor = lista;
  mostrar(i);
  visor.classList.remove('oculto');
}

function mostrar(i) {
  actual = (i + listaVisor.length) % listaVisor.length;
  const f = listaVisor[actual];
  document.getElementById('visor-medio').replaceChildren(medio(f, { controles: true }));
  const contador = listaVisor.length > 1 ? ` (${actual + 1}/${listaVisor.length})` : '';
  document.getElementById('visor-fecha').textContent =
    (f.fecha ? formatoFecha.format(aFecha(f.fecha)) : '') + contador;
  const mensaje = document.getElementById('visor-mensaje');
  mensaje.textContent = f.texto || '';
  mensaje.scrollTop = 0;
  visor.querySelectorAll('.visor-flecha').forEach((b) => b.classList.toggle('oculto', listaVisor.length < 2));
}

function cerrarVisor() {
  visor.classList.add('oculto');
  document.getElementById('visor-medio').replaceChildren(); // detiene los videos
}

document.getElementById('boton-fecha').addEventListener('click', fechaRandom);
visor.querySelector('.visor-cerrar').addEventListener('click', cerrarVisor);
visor.querySelector('.izq').addEventListener('click', () => mostrar(actual - 1));
visor.querySelector('.der').addEventListener('click', () => mostrar(actual + 1));
visor.addEventListener('click', (e) => { if (e.target === visor) cerrarVisor(); });
document.addEventListener('keydown', (e) => {
  if (visor.classList.contains('oculto')) return;
  if (e.key === 'Escape') cerrarVisor();
  if (e.key === 'ArrowLeft') mostrar(actual - 1);
  if (e.key === 'ArrowRight') mostrar(actual + 1);
});

// Deslizar con el dedo en el visor
let toqueX = null;
visor.addEventListener('touchstart', (e) => { toqueX = e.touches[0].clientX; }, { passive: true });
visor.addEventListener('touchend', (e) => {
  if (toqueX === null) return;
  const dx = e.changedTouches[0].clientX - toqueX;
  if (Math.abs(dx) > 50 && listaVisor.length > 1) mostrar(actual + (dx < 0 ? 1 : -1));
  toqueX = null;
});

iniciar();
