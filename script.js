// Lee fotos/fotos.json: [{ "archivo": "...", "fecha": "AAAA-MM-DD", "texto": "opcional" }, ...]

const formatoFecha = new Intl.DateTimeFormat('es', { day: 'numeric', month: 'long', year: 'numeric' });
const aFecha = (s) => new Date(s + 'T12:00:00');
const DIA = 24 * 60 * 60 * 1000;

let fotos = [];
let conFecha = []; // solo las fotos con fecha entran en la fecha random
let actual = 0;

const descripcion = (f) =>
  [f.fecha && formatoFecha.format(aFecha(f.fecha)), f.texto].filter(Boolean).join(' · ');

async function iniciar() {
  try {
    const r = await fetch('fotos/fotos.json');
    fotos = await r.json();
  } catch {
    fotos = [];
  }
  // Primero las fotos con fecha (de la más antigua a la más reciente), al final las que no tienen
  fotos.sort((a, b) => (!a.fecha - !b.fecha) || (a.fecha || '').localeCompare(b.fecha || ''));
  conFecha = fotos.filter((f) => f.fecha);
  pintarGaleria();
}

function pintarGaleria() {
  const galeria = document.getElementById('galeria');
  if (!fotos.length) {
    document.getElementById('vacio').classList.remove('oculto');
  }
  if (!conFecha.length) document.getElementById('boton-fecha').disabled = true;
  fotos.forEach((f, i) => {
    const fig = document.createElement('figure');
    const img = document.createElement('img');
    img.src = 'fotos/' + encodeURIComponent(f.archivo);
    img.alt = f.texto || '';
    img.loading = 'lazy';
    const cap = document.createElement('figcaption');
    cap.textContent = descripcion(f);
    if (!cap.textContent) cap.classList.add('oculto');
    fig.append(img, cap);
    fig.addEventListener('click', () => abrirVisor(i));
    galeria.append(fig);
  });
}

// Elige un día al azar entre la primera y la última foto y muestra la foto más cercana a ese día
function fechaRandom() {
  const inicio = aFecha(conFecha[0].fecha).getTime();
  const fin = aFecha(conFecha[conFecha.length - 1].fecha).getTime();
  const dias = Math.round((fin - inicio) / DIA);
  const elegida = new Date(inicio + Math.floor(Math.random() * (dias + 1)) * DIA);

  let cercana = conFecha[0];
  for (const f of conFecha) {
    if (Math.abs(aFecha(f.fecha) - elegida) < Math.abs(aFecha(cercana.fecha) - elegida)) cercana = f;
  }

  const diferencia = Math.round(Math.abs(aFecha(cercana.fecha) - elegida) / DIA);
  document.getElementById('resultado-fecha').textContent = formatoFecha.format(elegida);
  document.getElementById('resultado-foto').src = 'fotos/' + encodeURIComponent(cercana.archivo);
  document.getElementById('resultado-nota').textContent =
    diferencia === 0
      ? (cercana.texto || 'Justo este día 💕')
      : `El recuerdo más cercano: ${formatoFecha.format(aFecha(cercana.fecha))}${cercana.texto ? ' · ' + cercana.texto : ''}`;

  const res = document.getElementById('resultado');
  res.classList.add('oculto');
  void res.offsetWidth; // reinicia la animación
  res.classList.remove('oculto');
}

// Visor
const visor = document.getElementById('visor');
function abrirVisor(i) {
  actual = (i + fotos.length) % fotos.length;
  const f = fotos[actual];
  document.getElementById('visor-foto').src = 'fotos/' + encodeURIComponent(f.archivo);
  document.getElementById('visor-texto').textContent = descripcion(f);
  visor.classList.remove('oculto');
}
const cerrarVisor = () => visor.classList.add('oculto');

document.getElementById('boton-fecha').addEventListener('click', fechaRandom);
visor.querySelector('.visor-cerrar').addEventListener('click', cerrarVisor);
visor.querySelector('.izq').addEventListener('click', () => abrirVisor(actual - 1));
visor.querySelector('.der').addEventListener('click', () => abrirVisor(actual + 1));
visor.addEventListener('click', (e) => { if (e.target === visor) cerrarVisor(); });
document.addEventListener('keydown', (e) => {
  if (visor.classList.contains('oculto')) return;
  if (e.key === 'Escape') cerrarVisor();
  if (e.key === 'ArrowLeft') abrirVisor(actual - 1);
  if (e.key === 'ArrowRight') abrirVisor(actual + 1);
});

iniciar();
