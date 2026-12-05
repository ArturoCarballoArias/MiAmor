// Lee fotos/fotos.json:
// [{ "archivo": "...", "fecha": "AAAA-MM-DD", "texto": "opcional", "grupo": "opcional" }, ...]
// Las fotos con el mismo "grupo" se muestran juntas en un solo álbum.

const formatoFecha = new Intl.DateTimeFormat('es', { day: 'numeric', month: 'long', year: 'numeric' });
const aFecha = (s) => new Date(s + 'T12:00:00');
const ruta = (f) => 'fotos/' + encodeURIComponent(f.archivo);
const esVideo = (f) => /\.(mp4|mov|webm)$/i.test(f.archivo);
const azar = (lista) => lista[Math.floor(Math.random() * lista.length)];
const descripcion = (f) =>
  [f.fecha && formatoFecha.format(aFecha(f.fecha)), f.texto].filter(Boolean).join(' · ');

let fotos = [];
let porFecha = new Map(); // "AAAA-MM-DD" -> fotos de ese día
let ultimaFecha = null;

async function iniciar() {
  try {
    const r = await fetch('fotos/fotos.json');
    fotos = await r.json();
  } catch {
    fotos = [];
  }
  // Primero las fotos con fecha (de la más antigua a la más reciente), al final las que no tienen
  fotos.sort((a, b) => (!a.fecha - !b.fecha) || (a.fecha || '').localeCompare(b.fecha || ''));
  for (const f of fotos) {
    if (!f.fecha) continue;
    if (!porFecha.has(f.fecha)) porFecha.set(f.fecha, []);
    porFecha.get(f.fecha).push(f);
  }
  pintarGaleria();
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
  img.alt = f.texto || '';
  img.loading = 'lazy';
  return img;
}

function pintarGaleria() {
  const galeria = document.getElementById('galeria');
  if (!fotos.length) document.getElementById('vacio').classList.remove('oculto');
  if (!porFecha.size) document.getElementById('boton-fecha').disabled = true;

  const sueltas = fotos.filter((f) => !f.grupo);
  const grupos = new Map();
  for (const f of fotos.filter((f) => f.grupo)) {
    if (!grupos.has(f.grupo)) grupos.set(f.grupo, []);
    grupos.get(f.grupo).push(f);
  }

  // Cada álbum va en la galería donde le toca por fecha
  const tarjetas = [
    ...sueltas.map((f) => ({ fecha: f.fecha, el: tarjetaFoto(f, sueltas) })),
    ...[...grupos].map(([nombre, lista]) => ({ fecha: lista[0].fecha, el: tarjetaAlbum(nombre, lista) })),
  ];
  tarjetas.sort((a, b) => (!a.fecha - !b.fecha) || (a.fecha || '').localeCompare(b.fecha || ''));
  tarjetas.forEach((t) => galeria.append(t.el));
}

function tarjetaFoto(f, lista) {
  const fig = document.createElement('figure');
  fig.append(medio(f));
  if (esVideo(f)) fig.classList.add('es-video');
  const cap = document.createElement('figcaption');
  cap.textContent = descripcion(f);
  if (!cap.textContent) cap.classList.add('oculto');
  fig.append(cap);
  fig.addEventListener('click', () => abrirVisor(lista, lista.indexOf(f)));
  return fig;
}

function tarjetaAlbum(nombre, lista) {
  const fig = document.createElement('figure');
  fig.className = 'album';
  const mosaico = document.createElement('div');
  mosaico.className = 'mosaico';
  lista.slice(0, 4).forEach((f) => mosaico.append(medio(f)));
  const cap = document.createElement('figcaption');
  const fechas = [...new Set(lista.map((f) => f.fecha).filter(Boolean))];
  cap.innerHTML = `<strong></strong><span></span>`;
  cap.querySelector('strong').textContent = nombre;
  cap.querySelector('span').textContent =
    [fechas.length === 1 && formatoFecha.format(aFecha(fechas[0])), `${lista.length} fotos`].filter(Boolean).join(' · ');
  fig.append(mosaico, cap);
  fig.addEventListener('click', () => abrirVisor(lista, 0));
  return fig;
}

// Elige al azar uno de los días que tienen fotos y muestra un recuerdo de ese día
function fechaRandom() {
  const fechas = [...porFecha.keys()];
  let fecha = azar(fechas);
  if (fechas.length > 1) while (fecha === ultimaFecha) fecha = azar(fechas); // no repetir el mismo día seguido
  ultimaFecha = fecha;

  const delDia = porFecha.get(fecha);
  const elegida = azar(delDia);

  document.getElementById('resultado-fecha').textContent = formatoFecha.format(aFecha(fecha));
  const caja = document.getElementById('resultado-medio');
  caja.replaceChildren(medio(elegida, { controles: esVideo(elegida) }));
  caja.onclick = esVideo(elegida) ? null : () => abrirVisor(delDia, delDia.indexOf(elegida));

  const nota = document.getElementById('resultado-nota');
  nota.textContent = elegida.texto || '';
  const ver = document.getElementById('resultado-ver');
  ver.classList.toggle('oculto', delDia.length < 2);
  ver.textContent = `Ver los ${delDia.length} recuerdos de este día`;
  ver.onclick = () => abrirVisor(delDia, delDia.indexOf(elegida));

  const res = document.getElementById('resultado');
  res.classList.add('oculto');
  void res.offsetWidth; // reinicia la animación
  res.classList.remove('oculto');
}

// Visor: recorre la lista con la que se abrió (la galería, un álbum o un día)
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
  document.getElementById('visor-texto').textContent = descripcion(f) + contador;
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
