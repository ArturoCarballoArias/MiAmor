// Vestidor Barbie: un clóset virtual que vive solo en este celular/navegador.
// - Se sube la foto de una prenda y una IA (que corre en el navegador) le quita el fondo.
// - Las prendas se guardan en IndexedDB (localStorage es muy chico para imágenes).
// - En "Armar outfit" se arrastran las prendas sobre una muñequita.

(() => {
  const CATEGORIAS = [
    { id: 'arriba', nombre: 'Blusas y tops', emoji: '👚' },
    { id: 'abajo', nombre: 'Pantalones y faldas', emoji: '👖' },
    { id: 'vestido', nombre: 'Vestidos', emoji: '👗' },
    { id: 'abrigo', nombre: 'Abrigos', emoji: '🧥' },
    { id: 'zapatos', nombre: 'Zapatos', emoji: '👠' },
    { id: 'accesorio', nombre: 'Accesorios', emoji: '👜' },
  ];
  const categoria = (id) => CATEGORIAS.find((c) => c.id === id) || CATEGORIAS[0];

  // Librería de quitar fondo (se descarga solo la primera vez que se usa)
  const LIBRERIA = 'https://cdn.jsdelivr.net/npm/@imgly/background-removal@1.7.0/+esm';
  const LADO_MAX = 1024; // se achica la foto antes de procesarla: más rápido y ocupa menos

  const $ = (id) => document.getElementById(id);
  const vista = $('vista-vestidor');
  if (!vista) return;

  /* ---------- Base de datos (IndexedDB) ---------- */

  let dbPromesa = null;
  function db() {
    dbPromesa ??= new Promise((ok, mal) => {
      const pedido = indexedDB.open('vestidor-barbie', 1);
      pedido.onupgradeneeded = () => pedido.result.createObjectStore('prendas', { keyPath: 'id' });
      pedido.onsuccess = () => ok(pedido.result);
      pedido.onerror = () => mal(pedido.error);
    });
    return dbPromesa;
  }
  async function tienda(modo) {
    return (await db()).transaction('prendas', modo).objectStore('prendas');
  }
  const esperar = (pedido) => new Promise((ok, mal) => { pedido.onsuccess = () => ok(pedido.result); pedido.onerror = () => mal(pedido.error); });
  const leerTodas = async () => esperar((await tienda('readonly')).getAll());
  const guardarPrenda = async (p) => esperar((await tienda('readwrite')).put(p));
  const borrarPrenda = async (id) => esperar((await tienda('readwrite')).delete(id));

  /* ---------- Estado ---------- */

  let prendas = [];          // [{ id, categoria, nombre, imagen: Blob, fecha }]
  const urls = new Map();    // id -> objectURL
  let filtro = 'todas';
  const urlDe = (p) => {
    if (!urls.has(p.id)) urls.set(p.id, URL.createObjectURL(p.imagen));
    return urls.get(p.id);
  };

  /* ---------- Pestañas ---------- */

  vista.querySelectorAll('.vestidor-pestana').forEach((b) => b.addEventListener('click', () => {
    vista.querySelectorAll('.vestidor-pestana').forEach((o) => o.classList.toggle('activa', o === b));
    $('vestidor-closet').classList.toggle('oculto', b.dataset.panel !== 'closet');
    $('vestidor-outfit').classList.toggle('oculto', b.dataset.panel !== 'outfit');
    if (b.dataset.panel === 'outfit') pintarOutfit();
  }));

  /* ---------- Clóset ---------- */

  function pintarFiltros() {
    const cont = $('vestidor-filtros');
    cont.replaceChildren();
    const opciones = [{ id: 'todas', nombre: 'Todo', emoji: '✨' }, ...CATEGORIAS];
    for (const c of opciones) {
      const n = c.id === 'todas' ? prendas.length : prendas.filter((p) => p.categoria === c.id).length;
      if (c.id !== 'todas' && !n) continue;
      const b = document.createElement('button');
      b.className = 'vestidor-chip' + (filtro === c.id ? ' activa' : '');
      b.textContent = `${c.emoji} ${c.nombre} (${n})`;
      b.addEventListener('click', () => { filtro = c.id; pintarCloset(); });
      cont.append(b);
    }
  }

  function pintarCloset() {
    if (filtro !== 'todas' && !prendas.some((p) => p.categoria === filtro)) filtro = 'todas';
    pintarFiltros();
    const rejilla = $('vestidor-rejilla');
    rejilla.replaceChildren();
    $('vestidor-vacio').classList.toggle('oculto', prendas.length > 0);
    for (const p of prendas.filter((x) => filtro === 'todas' || x.categoria === filtro)) {
      const fig = document.createElement('figure');
      fig.className = 'prenda';
      const img = document.createElement('img');
      img.src = urlDe(p);
      img.alt = p.nombre || categoria(p.categoria).nombre;
      const cap = document.createElement('figcaption');
      cap.textContent = p.nombre || categoria(p.categoria).emoji;
      const borrar = document.createElement('button');
      borrar.className = 'prenda-borrar';
      borrar.setAttribute('aria-label', 'Borrar prenda');
      borrar.textContent = '×';
      borrar.addEventListener('click', async () => {
        if (!confirm('¿Sacar esta prenda del clóset?')) return;
        await borrarPrenda(p.id);
        URL.revokeObjectURL(urls.get(p.id));
        urls.delete(p.id);
        prendas = prendas.filter((x) => x.id !== p.id);
        outfit = outfit.filter((o) => o.id !== p.id);
        guardarOutfit();
        pintarCloset();
      });
      fig.append(img, cap, borrar);
      rejilla.append(fig);
    }
  }

  /* ---------- Agregar prenda: foto -> IA -> recorte -> guardar ---------- */

  const modal = $('vestidor-modal');
  const archivo = $('vestidor-archivo');
  let nueva = null; // { recortada: Blob|null, original: Blob }

  $('vestidor-agregar').addEventListener('click', () => archivo.click());
  archivo.addEventListener('change', () => {
    const f = archivo.files[0];
    archivo.value = '';
    if (f) procesar(f);
  });

  // Elegir categoría dentro del modal
  const selector = $('vestidor-categorias');
  let categoriaElegida = CATEGORIAS[0].id;
  for (const c of CATEGORIAS) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'vestidor-chip';
    b.dataset.cat = c.id;
    b.textContent = `${c.emoji} ${c.nombre}`;
    b.addEventListener('click', () => elegirCategoria(c.id));
    selector.append(b);
  }
  function elegirCategoria(id) {
    categoriaElegida = id;
    selector.querySelectorAll('.vestidor-chip').forEach((b) => b.classList.toggle('activa', b.dataset.cat === id));
  }

  function estadoModal(texto, { cargando = false, listo = false } = {}) {
    $('vestidor-estado').textContent = texto;
    $('vestidor-cargando').classList.toggle('oculto', !cargando);
    $('vestidor-formulario').classList.toggle('oculto', !listo);
  }

  async function procesar(f) {
    nueva = null;
    $('vestidor-preview').removeAttribute('src');
    $('vestidor-nombre').value = '';
    elegirCategoria(categoriaElegida);
    $('vestidor-original').classList.add('oculto');
    modal.classList.remove('oculto');
    estadoModal('Preparando la foto…', { cargando: true });

    let original;
    try {
      original = await achicar(f);
    } catch {
      estadoModal('No pude abrir esa imagen 😢 Prueba con otra foto.');
      return;
    }
    nueva = { original, recortada: null };
    $('vestidor-preview').src = URL.createObjectURL(original);

    try {
      const { removeBackground } = await import(LIBRERIA);
      estadoModal('Quitando el fondo con magia ✨', { cargando: true });
      const sinFondo = await removeBackground(original, {
        output: { format: 'image/png' },
        progress: (clave, actual, total) => {
          if (clave.startsWith('fetch') && total) {
            estadoModal(`Descargando la magia (solo la primera vez)… ${Math.round((actual / total) * 100)}%`, { cargando: true });
          }
        },
      });
      if (!modal.classList.contains('oculto') && nueva?.original === original) {
        nueva.recortada = await recortarBordes(sinFondo);
        $('vestidor-preview').src = URL.createObjectURL(nueva.recortada);
        estadoModal('¡Lista! 💖 ¿Qué es?', { listo: true });
        $('vestidor-original').classList.remove('oculto');
      }
    } catch (e) {
      console.error(e);
      if (nueva?.original === original) {
        estadoModal('No se pudo quitar el fondo 😢 Puedes guardarla tal cual.', { listo: true });
      }
    }
  }

  $('vestidor-original').addEventListener('click', () => {
    if (!nueva) return;
    nueva.recortada = null;
    $('vestidor-preview').src = URL.createObjectURL(nueva.original);
    $('vestidor-original').classList.add('oculto');
  });

  $('vestidor-guardar').addEventListener('click', async () => {
    if (!nueva) return;
    const p = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      categoria: categoriaElegida,
      nombre: $('vestidor-nombre').value.trim(),
      imagen: nueva.recortada || nueva.original,
      fecha: new Date().toISOString(),
    };
    try {
      await guardarPrenda(p);
    } catch (e) {
      console.error(e);
      alert('No se pudo guardar 😢 ¿Quizá el celular está sin espacio?');
      return;
    }
    prendas.unshift(p);
    cerrarModal();
    filtro = 'todas';
    pintarCloset();
  });

  function cerrarModal() {
    modal.classList.add('oculto');
    nueva = null;
  }
  $('vestidor-cancelar').addEventListener('click', cerrarModal);
  modal.addEventListener('click', (e) => { if (e.target === modal) cerrarModal(); });

  // Abre una imagen y la achica a LADO_MAX (también corrige la rotación de las fotos del celular)
  async function achicar(f) {
    const bmp = await createImageBitmap(f, { imageOrientation: 'from-image' });
    const escala = Math.min(1, LADO_MAX / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas');
    c.width = Math.round(bmp.width * escala);
    c.height = Math.round(bmp.height * escala);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    bmp.close?.();
    return new Promise((ok, mal) => c.toBlob((b) => (b ? ok(b) : mal()), 'image/jpeg', 0.9));
  }

  // Quita los bordes transparentes para que la prenda quede bien recortadita
  async function recortarBordes(blob) {
    const bmp = await createImageBitmap(blob);
    const c = document.createElement('canvas');
    c.width = bmp.width;
    c.height = bmp.height;
    const ctx = c.getContext('2d');
    ctx.drawImage(bmp, 0, 0);
    const { data, width, height } = ctx.getImageData(0, 0, c.width, c.height);
    let x0 = width, y0 = height, x1 = -1, y1 = -1;
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        if (data[(y * width + x) * 4 + 3] > 12) {
          if (x < x0) x0 = x;
          if (x > x1) x1 = x;
          if (y < y0) y0 = y;
          if (y > y1) y1 = y;
        }
      }
    }
    if (x1 < 0) return blob; // todo transparente: mejor dejarla como vino
    const m = 6; // un poquito de aire alrededor
    x0 = Math.max(0, x0 - m); y0 = Math.max(0, y0 - m);
    x1 = Math.min(width - 1, x1 + m); y1 = Math.min(height - 1, y1 + m);
    const r = document.createElement('canvas');
    r.width = x1 - x0 + 1;
    r.height = y1 - y0 + 1;
    r.getContext('2d').drawImage(c, x0, y0, r.width, r.height, 0, 0, r.width, r.height);
    return new Promise((ok) => r.toBlob((b) => ok(b || blob), 'image/png'));
  }

  /* ---------- Armar outfit ---------- */

  // Lo que hay puesto en la muñeca: [{ id, x, y, ancho }] en % del escenario. Se recuerda en localStorage.
  let outfit = JSON.parse(localStorage.getItem('vestidor-outfit') || '[]');
  let seleccion = null;
  const guardarOutfit = () => localStorage.setItem('vestidor-outfit', JSON.stringify(outfit));
  const escenario = $('vestidor-escenario');

  // Tamaño inicial según el tipo de prenda (en % del ancho del escenario) y dónde cae en el cuerpo
  const LUGAR = {
    arriba: { y: 30, ancho: 46 }, abajo: { y: 58, ancho: 40 }, vestido: { y: 44, ancho: 50 },
    abrigo: { y: 34, ancho: 56 }, zapatos: { y: 88, ancho: 30 }, accesorio: { y: 50, ancho: 24 },
  };

  function pintarOutfit() {
    outfit = outfit.filter((o) => prendas.some((p) => p.id === o.id));
    escenario.querySelectorAll('.puesta').forEach((n) => n.remove());
    outfit.forEach((o) => escenario.append(nodoPuesta(o)));
    $('vestidor-outfit-vacio').classList.toggle('oculto', prendas.length > 0);

    const tira = $('vestidor-tira');
    tira.replaceChildren();
    for (const c of CATEGORIAS) {
      for (const p of prendas.filter((x) => x.categoria === c.id)) {
        const b = document.createElement('button');
        b.className = 'tira-prenda' + (outfit.some((o) => o.id === p.id) ? ' puesta-ya' : '');
        b.setAttribute('aria-label', 'Poner ' + (p.nombre || c.nombre));
        const img = document.createElement('img');
        img.src = urlDe(p);
        img.alt = '';
        b.append(img);
        b.addEventListener('click', () => alternarPrenda(p));
        tira.append(b);
      }
    }
    actualizarControles();
  }

  function alternarPrenda(p) {
    if (outfit.some((o) => o.id === p.id)) {
      outfit = outfit.filter((o) => o.id !== p.id);
      if (seleccion === p.id) seleccion = null;
    } else {
      const l = LUGAR[p.categoria] || LUGAR.accesorio;
      outfit.push({ id: p.id, x: 50, y: l.y, ancho: l.ancho });
      seleccion = p.id;
    }
    guardarOutfit();
    pintarOutfit();
  }

  function nodoPuesta(o) {
    const p = prendas.find((x) => x.id === o.id);
    const img = document.createElement('img');
    img.className = 'puesta' + (seleccion === o.id ? ' elegida' : '');
    img.src = urlDe(p);
    img.alt = p.nombre || categoria(p.categoria).nombre;
    img.draggable = false;
    colocar(img, o);
    arrastrable(img, o);
    return img;
  }

  function colocar(nodo, o) {
    nodo.style.left = o.x + '%';
    nodo.style.top = o.y + '%';
    nodo.style.width = o.ancho + '%';
  }

  function arrastrable(nodo, o) {
    let inicio = null;
    nodo.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      nodo.setPointerCapture(e.pointerId);
      inicio = { px: e.clientX, py: e.clientY, x: o.x, y: o.y };
      // la elegida pasa al frente
      outfit = [...outfit.filter((x) => x !== o), o];
      seleccion = o.id;
      escenario.querySelectorAll('.puesta').forEach((n) => n.classList.remove('elegida'));
      nodo.classList.add('elegida');
      escenario.append(nodo);
      actualizarControles();
    });
    nodo.addEventListener('pointermove', (e) => {
      if (!inicio) return;
      const r = escenario.getBoundingClientRect();
      o.x = Math.min(100, Math.max(0, inicio.x + ((e.clientX - inicio.px) / r.width) * 100));
      o.y = Math.min(100, Math.max(0, inicio.y + ((e.clientY - inicio.py) / r.height) * 100));
      colocar(nodo, o);
    });
    const soltar = () => { if (inicio) { inicio = null; guardarOutfit(); } };
    nodo.addEventListener('pointerup', soltar);
    nodo.addEventListener('pointercancel', soltar);
  }

  // Tocar el fondo deselecciona
  escenario.addEventListener('pointerdown', (e) => {
    if (e.target.classList.contains('puesta')) return;
    seleccion = null;
    escenario.querySelectorAll('.puesta').forEach((n) => n.classList.remove('elegida'));
    actualizarControles();
  });

  function actualizarControles() {
    const hay = outfit.some((o) => o.id === seleccion);
    $('vestidor-controles').querySelectorAll('[data-accion]').forEach((b) => {
      if (b.dataset.accion !== 'limpiar') b.disabled = !hay;
    });
    $('vestidor-limpiar').disabled = !outfit.length;
  }

  $('vestidor-controles').addEventListener('click', (e) => {
    const accion = e.target.closest('[data-accion]')?.dataset.accion;
    if (!accion) return;
    if (accion === 'limpiar') {
      if (!confirm('¿Quitarle toda la ropa a la muñeca?')) return;
      outfit = [];
      seleccion = null;
    } else {
      const o = outfit.find((x) => x.id === seleccion);
      if (!o) return;
      if (accion === 'mas') o.ancho = Math.min(120, o.ancho * 1.12);
      if (accion === 'menos') o.ancho = Math.max(8, o.ancho / 1.12);
      if (accion === 'atras') outfit = [o, ...outfit.filter((x) => x !== o)];
      if (accion === 'quitar') { outfit = outfit.filter((x) => x !== o); seleccion = null; }
    }
    guardarOutfit();
    pintarOutfit();
  });

  /* ---------- Inicio ---------- */

  async function cargar() {
    try {
      prendas = (await leerTodas()).sort((a, b) => b.fecha.localeCompare(a.fecha));
    } catch (e) {
      console.error(e);
      $('vestidor-vacio').textContent = 'Este navegador no deja guardar prendas 😢 (¿modo incógnito?)';
      $('vestidor-agregar').disabled = true;
    }
    pintarCloset();
    pintarOutfit();
  }
  cargar();
})();
