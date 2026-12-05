// Nuestro contador: tiempo juntos desde la fecha de nosotros.json y cuenta regresiva al próximo aniversario.

let inicioJuntos = null;
const DIA_MS = 24 * 60 * 60 * 1000;

const UNIDADES_REGRESIVA = [
  ['dias', 'día', 'días'], ['horas', 'hora', 'horas'], ['minutos', 'minuto', 'minutos'], ['segundos', 'segundo', 'segundos'],
];

async function iniciarJuntos() {
  try {
    const r = await fetch('nosotros.json', { cache: 'no-cache' });
    const datos = await r.json();
    inicioJuntos = aFecha(datos.inicio);
  } catch {
    document.getElementById('boton-juntos').classList.add('oculto');
    return;
  }
  document.getElementById('juntos-desde').textContent = formatoFecha.format(inicioJuntos);
  actualizarJuntos();
  setInterval(actualizarJuntos, 1000);
}

function proximoAniversario(ahora) {
  let anio = ahora.getFullYear();
  let fecha = new Date(anio, inicioJuntos.getMonth(), inicioJuntos.getDate());
  if (fecha <= ahora) fecha = new Date(++anio, inicioJuntos.getMonth(), inicioJuntos.getDate());
  return { fecha, numero: anio - inicioJuntos.getFullYear() };
}

function actualizarJuntos() {
  if (!inicioJuntos || document.getElementById('vista-juntos').classList.contains('oculto')) return;
  const ahora = new Date();

  pintarUnidades(document.getElementById('juntos-contador'), tiempoDesde(inicioJuntos, ahora));
  const totalDias = Math.floor((ahora - inicioJuntos) / DIA_MS);
  document.getElementById('juntos-total').textContent =
    `Eso es ${totalDias.toLocaleString('es')} días contigo 💕`;

  // ¿Hoy es aniversario?
  const esAniversario = ahora.getMonth() === inicioJuntos.getMonth() && ahora.getDate() === inicioJuntos.getDate();
  const titulo = document.getElementById('aniversario-titulo');
  const caja = document.getElementById('aniversario-contador');
  if (esAniversario) {
    titulo.textContent = `🎉 ¡Hoy cumplimos ${ahora.getFullYear() - inicioJuntos.getFullYear()} años! Feliz aniversario, mi amor 🎉`;
    caja.classList.add('oculto');
    return;
  }
  const { fecha, numero } = proximoAniversario(ahora);
  titulo.textContent = `Faltan para nuestro aniversario número ${numero}`;
  caja.classList.remove('oculto');
  const resta = fecha - ahora;
  pintarUnidades(caja, {
    dias: Math.floor(resta / DIA_MS),
    horas: Math.floor(resta / 3600000) % 24,
    minutos: Math.floor(resta / 60000) % 60,
    segundos: Math.floor(resta / 1000) % 60,
  }, UNIDADES_REGRESIVA);
}

// Al entrar a la vista se actualiza al instante (sin esperar el siguiente segundo)
window.addEventListener('hashchange', actualizarJuntos);

iniciarJuntos();
