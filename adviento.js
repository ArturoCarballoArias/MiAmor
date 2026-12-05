// Calendario de adviento: el contenido de cada día está en adviento.json.
// Una puerta solo se abre cuando ya llegó su día.
// Cada día tiene un tamaño según el premio: "chico", "mediano" (doble de ancho) o "grande" (doble de ancho y alto).
// Para probarlo como si fuera otro día: agrega ?hoy=2026-12-24 al final del link.

const COLORES = ['rojo', 'verde', 'rosa', 'dorado'];
const guardado = (clave) => new Set(JSON.parse(localStorage.getItem(clave) || '[]'));
const guardar = (clave, conjunto) => localStorage.setItem(clave, JSON.stringify([...conjunto]));

let adviento = null;
let abiertos = guardado('adviento-abiertos');
let canjeados = guardado('adviento-canjeados');

function hoy() {
  const prueba = new URLSearchParams(location.search).get('hoy');
  if (prueba && /^\d{4}-\d{2}-\d{2}$/.test(prueba)) return new Date(prueba + 'T12:00:00');
  return new Date();
}

const fechaDelDia = (dia) => new Date(adviento.anio, 11, dia); // 11 = diciembre
const yaEs = (dia) => hoy() >= fechaDelDia(dia);
const diasQueFaltan = (dia) => Math.ceil((fechaDelDia(dia) - hoy()) / (24 * 60 * 60 * 1000));

async function iniciarAdviento() {
  try {
    const r = await fetch('adviento.json', { cache: 'no-cache' });
    adviento = await r.json();
  } catch {
    document.getElementById('boton-adviento').classList.add('oculto');
    return;
  }
  pintarAdviento();
}

function pintarAdviento() {
  const caja = document.getElementById('adviento');
  caja.replaceChildren();
  const dias = [...adviento.dias].sort((a, b) => a.dia - b.dia);

  dias.forEach((info, i) => {
    const dia = info.dia;
    const puerta = document.createElement('button');
    puerta.className = `puerta ${COLORES[i % COLORES.length]} ${info.tamano || 'chico'}`;
    puerta.setAttribute('aria-label', `Día ${dia}`);
    const esHoy = hoy().getMonth() === 11 && hoy().getDate() === dia && hoy().getFullYear() === adviento.anio;
    if (abiertos.has(dia)) puerta.classList.add('abierta');
    else if (yaEs(dia)) puerta.classList.add('disponible');
    else puerta.classList.add('cerrada');
    if (esHoy) puerta.classList.add('hoy');

    puerta.innerHTML = `
      <span class="puerta-interior">${info.emoji}</span>
      <span class="puerta-hoja"><span class="puerta-numero">${dia}</span><span class="puerta-candado">🔒</span></span>`;
    puerta.addEventListener('click', () => tocarPuerta(puerta, info));
    caja.append(puerta);
  });

  actualizarEstado();
}

function actualizarEstado() {
  const disponibles = adviento.dias.filter((d) => yaEs(d.dia)).length;
  const texto = document.getElementById('adviento-estado');
  if (!disponibles) {
    const faltan = diasQueFaltan(1);
    texto.textContent = `Empieza en ${faltan} ${faltan === 1 ? 'día' : 'días'} 🎄`;
  } else {
    texto.textContent = `Has abierto ${abiertos.size} de ${adviento.dias.length} puertitas`;
  }
}

function tocarPuerta(puerta, info) {
  const aviso = document.getElementById('adviento-aviso');
  if (!yaEs(info.dia)) {
    const faltan = diasQueFaltan(info.dia);
    aviso.textContent = `🔒 Todavía no… faltan ${faltan} ${faltan === 1 ? 'día' : 'días'} para abrir la ${info.dia}`;
    puerta.classList.remove('sacudir');
    void puerta.offsetWidth;
    puerta.classList.add('sacudir');
    return;
  }
  aviso.textContent = '';
  if (abiertos.has(info.dia)) return mostrarSorpresa(info);

  // Primera vez: la puerta se abre con animación y luego aparece la sorpresa
  abiertos.add(info.dia);
  guardar('adviento-abiertos', abiertos);
  puerta.classList.remove('disponible');
  puerta.classList.add('abierta', 'abriendo');
  actualizarEstado();
  setTimeout(() => { mostrarSorpresa(info); lanzarConfeti(); }, 700);
}

// Un recuerdo de la galería distinto para cada día de tipo "recuerdo"
function recuerdoDelDia(dia) {
  const opciones = fotos.filter((f) => f.fecha && !esVideo(f) && !f.grupo);
  if (!opciones.length) return null;
  return opciones[(dia * 7) % opciones.length];
}

function mostrarSorpresa(info) {
  document.getElementById('sorpresa-dia').textContent = `${info.dia} de diciembre`;
  document.getElementById('sorpresa-emoji').textContent = info.emoji;
  document.getElementById('sorpresa-titulo').textContent = info.titulo;
  document.getElementById('sorpresa-texto').textContent = info.texto;
  document.getElementById('sorpresa-etiqueta').textContent =
    { vale: 'Vale por', recuerdo: 'Un recuerdo', carta: 'Para ti' }[info.tipo] || '';

  const fotoCaja = document.getElementById('sorpresa-foto');
  fotoCaja.replaceChildren();
  const recuerdo = info.tipo === 'recuerdo' ? recuerdoDelDia(info.dia) : null;
  if (recuerdo) {
    fotoCaja.append(medio(recuerdo));
    const pie = document.createElement('p');
    pie.textContent = formatoFecha.format(aFecha(recuerdo.fecha));
    fotoCaja.append(pie);
  }

  // Se canjean los vales y los días marcados con "canjeable": true
  const canjear = document.getElementById('sorpresa-canjear');
  const sello = document.getElementById('sorpresa-sello');
  const esVale = info.tipo === 'vale' || info.canjeable === true;
  canjear.classList.toggle('oculto', !esVale || canjeados.has(info.dia));
  sello.classList.toggle('oculto', !esVale || !canjeados.has(info.dia));
  canjear.textContent = '🎟️ Canjear vale';
  canjear.onclick = () => {
    if (!confirm('¿Canjear este vale? Ya no se podrá volver a usar 😉')) return;
    canjeados.add(info.dia);
    guardar('adviento-canjeados', canjeados);
    canjear.classList.add('oculto');
    sello.classList.remove('oculto');
  };

  document.getElementById('sorpresa').classList.remove('oculto');
}

function cerrarSorpresa() {
  document.getElementById('sorpresa').classList.add('oculto');
}
document.querySelector('.sorpresa-cerrar').addEventListener('click', cerrarSorpresa);
document.getElementById('sorpresa').addEventListener('click', (e) => {
  if (e.target.id === 'sorpresa') cerrarSorpresa();
});

// Lluvia de corazones y estrellas al abrir una puerta
function lanzarConfeti() {
  const simbolos = ['❤️', '✨', '💖', '⭐', '🎄', '💕'];
  for (let i = 0; i < 28; i++) {
    const p = document.createElement('span');
    p.className = 'confeti';
    p.textContent = simbolos[i % simbolos.length];
    p.style.left = Math.random() * 100 + 'vw';
    p.style.animationDelay = Math.random() * 0.6 + 's';
    p.style.fontSize = 14 + Math.random() * 16 + 'px';
    document.body.append(p);
    setTimeout(() => p.remove(), 3200);
  }
}
