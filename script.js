// Lee fotos/fotos.json: [{ "archivo": "...", "fecha": "AAAA-MM-DD", "texto": "opcional" }, ...]

const formatoFecha = new Intl.DateTimeFormat('es', { day: 'numeric', month: 'long', year: 'numeric' });
const aFecha = (s) => new Date(s + 'T12:00:00');
const DIA = 24 * 60 * 60 * 1000;

let fotos = [];
let actual = 0;

async function iniciar() {
  try {
    const r = await fetch('fotos/fotos.json');
    fotos = await r.json();
  } catch {
    fotos = [];
  }
  fotos.sort((a, b) => a.fecha.localeCompare(b.fecha));
  pintarGaleria();
}

function pintarGaleria() {
  const galeria = document.getElementById('galeria');
  if (!fotos.length) {
    document.getElementById('vacio').classList.remove('oculto');
    document.getElementById('boton-fecha').disabled = true;
    return;
  }
  fotos.forEach((f, i) => {
    const fig = document.createElement('figure');
    const img = document.createElement('img');
    img.src = 'fotos/' + f.archivo;
    img.alt = f.texto || '';
    img.loading = 'lazy';
    const cap = document.createElement('figcaption');
    cap.textContent = f.texto ? `${formatoFecha.format(aFecha(f.fecha))} · ${f.texto}` : formatoFecha.format(aFecha(f.fecha));
    fig.append(img, cap);
    fig.addEventListener('click', () => abrirVisor(i));
    galeria.append(fig);
  });
}

// Elige un día al azar entre la primera y la última foto y muestra la foto más cercana a ese día
function fechaRandom() {
  const inicio = aFecha(fotos[0].fecha).getTime();
  const fin = aFecha(fotos[fotos.length - 1].fecha).getTime();
  const dias = Math.round((fin - inicio) / DIA);
  const elegida = new Date(inicio + Math.floor(Math.random() * (dias + 1)) * DIA);

  let cercana = fotos[0];
  for (const f of fotos) {
    if (Math.abs(aFecha(f.fecha) - elegida) < Math.abs(aFecha(cercana.fecha) - elegida)) cercana = f;
  }

  const diferencia = Math.round(Math.abs(aFecha(cercana.fecha) - elegida) / DIA);
  document.getElementById('resultado-fecha').textContent = formatoFecha.format(elegida);
  document.getElementById('resultado-foto').src = 'fotos/' + cercana.archivo;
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
  document.getElementById('visor-foto').src = 'fotos/' + f.archivo;
  document.getElementById('visor-texto').textContent =
    formatoFecha.format(aFecha(f.fecha)) + (f.texto ? ' · ' + f.texto : '');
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
