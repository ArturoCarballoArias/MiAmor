// Nonito: la mascota que vive en la página. Pixel art dibujado en un <canvas>.
// No tiene medidores: solo vive en su cuarto y hace cosas por su cuenta.
// Tócalo y se pone feliz; toca el piso y va hacia allá.

(() => {
  const lienzo = document.getElementById('nonito-cuarto');
  if (!lienzo) return;
  const ctx = lienzo.getContext('2d');
  const W = 192, H = 128;
  lienzo.width = W;
  lienzo.height = H;
  ctx.imageSmoothingEnabled = false;

  const PALETA = {
    o: '#2b2424', w: '#f6f3ee', s: '#d6cec5', k: '#221e1f', p: '#e8b9b5',
    n: '#3a3234', e: '#0c0a0c', h: '#ffffff', g: '#6b5f60', t: '#e5707f',
  };

  // Nonito de frente, sentado (32 x 32)
  const BASE = [
    "....ooo..................ooo....",
    "...okkko................okkko...",
    "...okwwko..............okppkko..",
    "..okwppwo..............okpppko..",
    "..okwpppwo............owppppko..",
    "..owwpppwo............owpppwko..",
    "..owwpppwwo..........owwpppwko..",
    "..owwwppwwo..........owwppwwko..",
    "..owwwwwwwwoooooooooowwwwwwkko..",
    "..owwwwwwwwwwwwwwwwwwwwwkkkkko..",
    ".owwwwwwwwwwwwwwwwwwwwkkkkkkkko.",
    ".owwwwwwwwwwwwwwwwwwwkkkkkkkkko.",
    ".owwwwkehwwwwwwwwwwwkkkehkkkkko.",
    ".owwwwweewwwwwwwwwwwkkkeekkkkko.",
    ".owwwwwwwwwwwnnnnnnwkkkkkkkkkko.",
    ".owwswwwwwwwwnnnnnnwwkkkkkkkkko.",
    ".owsswwwwwwwwwnnnnwwwwkkkkkkkko.",
    "..osswwwwwwwwwwnnwwwwkkkkkkko...",
    "...osswwwwwwnwwnnwwnwwkkkkko....",
    "....osswwwwwwwwwwwwwwkkkkkso....",
    "....oosswwwwwwwwwwwwwwwwssoo....",
    "...owwwwwwssssssssssssswwwwwo...",
    "..owwwwwwwwwwwwwwwwwwwwwwwwwwo..",
    ".owwwwwwwwwwwwwwwwwwwwwwwwwwwwo.",
    ".owwwwwwwwwwwwwwwwwwwwwwwwwwwwo.",
    "owwwwwwwwwwwwwwwwwwwwwwwwwwwwwwo",
    "owwswwwwwwwwwwwwwwwwwwwwwwwwswwo",
    "owwswwwwwwwwwwwwwwwwwwwwwwwwswwo",
    "owwwswwwwwwwwwwwwwwwwwwwwwwswwwo",
    "owwwswwwwwwwwwwwwwwwwwwwwwwswwwo",
    "owwwwwwwwwwwwwwwwwwwwwwwwwwwwwwo",
    "oooooooooooooooooooooooooooooooo",
  ];

  /* ---------- Sprites ---------- */

  const cacheSprites = new Map();

  // ojos: normal | izq | der | cerrados | felices
  function sprite({ ojos = 'normal', oreja = '', lengua = 0 } = {}) {
    const clave = `${ojos}|${oreja}|${lengua}`;
    if (cacheSprites.has(clave)) return cacheSprites.get(clave);
    const g = BASE.map((r) => r.split(''));

    // borrar ojos
    for (const r of [12, 13]) {
      for (const c of [7, 8]) g[r][c] = 'w';
      for (const c of [23, 24]) g[r][c] = 'k';
    }
    const abierto = (c0) => { g[12][c0] = 'e'; g[12][c0 + 1] = 'h'; g[13][c0] = 'e'; g[13][c0 + 1] = 'e'; };
    if (ojos === 'normal') { abierto(7); abierto(23); }
    if (ojos === 'izq') { abierto(6); abierto(22); }
    if (ojos === 'der') { abierto(8); abierto(24); }
    if (ojos === 'cerrados') {
      g[13][7] = g[13][8] = 'o';
      g[13][23] = g[13][24] = 'g';
    }
    if (ojos === 'felices') {
      g[13][6] = g[12][7] = g[12][8] = g[13][9] = 'o';
      g[13][22] = g[12][23] = g[12][24] = g[13][25] = 'g';
    }

    // oreja doblada (movimiento de oreja)
    if (oreja === 'izq') {
      for (const r of [0, 1]) for (let c = 0; c <= 12; c++) g[r][c] = '.';
      'okkkko'.split('').forEach((ch, i) => { g[2][3 + i] = ch; });
    }
    if (oreja === 'der') {
      for (const r of [0, 1]) for (let c = 19; c <= 31; c++) g[r][c] = '.';
      'okkkkko'.split('').forEach((ch, i) => { g[2][23 + i] = ch; });
    }

    // lengüita
    if (lengua >= 1) g[19][15] = g[19][16] = 't';
    if (lengua >= 2) g[20][15] = g[20][16] = 't';

    const c = document.createElement('canvas');
    c.width = 32;
    c.height = 32;
    const x = c.getContext('2d');
    g.forEach((fila, y) => fila.forEach((ch, xx) => {
      if (ch === '.') return;
      x.fillStyle = PALETA[ch];
      x.fillRect(xx, y, 1, 1);
    }));
    cacheSprites.set(clave, c);
    return c;
  }

  function pata(x, y) {
    ctx.fillStyle = PALETA.o;
    ctx.fillRect(x + 1, y, 4, 1);
    ctx.fillRect(x, y + 1, 1, 1);
    ctx.fillRect(x + 5, y + 1, 1, 1);
    ctx.fillRect(x + 1, y + 2, 4, 1);
    ctx.fillStyle = PALETA.w;
    ctx.fillRect(x + 1, y + 1, 4, 1);
  }

  /* ---------- El cuarto ---------- */

  const SUELO = 84;           // donde empieza el piso
  const ARRIBA_PERRO = 81;    // posición vertical de Nonito parado
  const PLATO_X = 22;         // x de Nonito cuando come
  const CAMA_X = 147;         // x de Nonito cuando duerme
  const X_MIN = 4, X_MAX = 118;

  const esDeNoche = () => { const h = new Date().getHours(); return h >= 21 || h < 7; };
  const esAtardecer = () => { const h = new Date().getHours(); return h >= 18 && h < 21; };

  function rect(color, x, y, w, h) { ctx.fillStyle = color; ctx.fillRect(x, y, w, h); }

  function dibujarCuarto() {
    // pared con rayitas
    for (let x = 0; x < W; x += 12) {
      rect('#f4e4d4', x, 0, 6, SUELO);
      rect('#f0dacb', x + 6, 0, 6, SUELO);
    }
    rect('#ead2bd', 0, SUELO - 4, W, 4);
    rect('#cfb49b', 0, SUELO - 1, W, 1);

    // piso de madera
    rect('#c8915e', 0, SUELO, W, H - SUELO);
    for (let y = SUELO + 8, i = 0; y < H; y += 9, i++) {
      rect('#b47e4d', 0, y, W, 1);
      for (let x = (i % 2) * 24; x < W; x += 48) rect('#b47e4d', x, y - 8, 1, 8);
    }

    // ventana
    const noche = esDeNoche();
    rect('#e7a3b1', 10, 8, 7, 50);
    rect('#e7a3b1', 59, 8, 7, 50);
    rect('#ffffff', 16, 12, 44, 40);
    rect(noche ? '#1d2a4f' : esAtardecer() ? '#f6b27a' : '#9fd3f0', 18, 14, 40, 36);
    if (noche) {
      rect('#fff3b0', 42, 18, 6, 6); rect('#1d2a4f', 45, 18, 3, 3); // luna
      for (const [x, y] of [[22, 20], [30, 30], [26, 42], [50, 38], [36, 22]]) rect('#ffffff', x, y, 1, 1);
    } else {
      rect('#ffffff', 22, 22, 10, 3); rect('#ffffff', 24, 20, 6, 2);
      rect('#ffffff', 40, 36, 12, 3); rect('#ffffff', 43, 34, 6, 2);
    }
    rect('#ffffff', 37, 14, 2, 36);
    rect('#ffffff', 18, 31, 40, 2);
    rect('#e7a3b1', 8, 6, 60, 3);

    // cuadrito con corazón
    rect('#8a5a3c', 118, 18, 24, 22);
    rect('#fdf6f0', 120, 20, 20, 18);
    rect('#e5707f', 125, 25, 4, 3); rect('#e5707f', 131, 25, 4, 3);
    rect('#e5707f', 124, 26, 12, 3); rect('#e5707f', 126, 29, 8, 2); rect('#e5707f', 128, 31, 4, 2);

    // platito con croquetas
    rect('#3f6fb5', 10, 104, 22, 1);
    rect('#5b8fd6', 10, 105, 22, 4);
    rect('#3f6fb5', 12, 109, 18, 2);
    for (const [x, c] of [[13, '#8a5a3c'], [16, '#a8703f'], [19, '#8a5a3c'], [22, '#a8703f'], [25, '#8a5a3c'], [28, '#a8703f']]) rect(c, x, 103, 2, 2);

    // pelotita
    rect('#d94b5c', 102, 114, 5, 5); rect('#f08a96', 103, 115, 2, 2);

    // camita (parte de atrás)
    rect('#c45c74', 138, 96, 52, 10);
    rect('#f3c1cc', 142, 102, 44, 10);
  }

  function dibujarFrenteCama() {
    rect('#c45c74', 136, 110, 56, 10);
    rect('#e88fa5', 138, 111, 52, 7);
    rect('#f3c1cc', 140, 112, 48, 2);
  }

  /* ---------- Partículas: corazones, zzz y migajas ---------- */

  let particulas = [];
  const CORAZON = ['pp.pp', 'ppppp', '.ppp.', '..p..'];
  const ZETA = ['ooo', '.o.', 'ooo'];

  function soltar(tipo, x, y) {
    particulas.push({
      tipo, x, y, vida: 0,
      max: tipo === 'miga' ? 0.5 : tipo === 'z' ? 2.2 : 1.4,
      vx: tipo === 'miga' ? (Math.random() - 0.5) * 20 : (Math.random() - 0.5) * 8,
      vy: tipo === 'miga' ? -15 : -14,
    });
  }

  function dibujarParticulas(dt) {
    particulas = particulas.filter((p) => (p.vida += dt) < p.max);
    for (const p of particulas) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.tipo === 'miga') p.vy += 60 * dt;
      ctx.globalAlpha = 1 - p.vida / p.max;
      const forma = p.tipo === 'corazon' ? CORAZON : p.tipo === 'z' ? ZETA : ['p'];
      ctx.fillStyle = p.tipo === 'corazon' ? '#e5707f' : p.tipo === 'z' ? '#6d7fb8' : '#8a5a3c';
      forma.forEach((fila, y) => fila.split('').forEach((ch, x) => {
        if (ch !== '.') ctx.fillRect(Math.round(p.x) + x, Math.round(p.y) + y, 1, 1);
      }));
    }
    ctx.globalAlpha = 1;
  }

  /* ---------- Lo que hace Nonito ---------- */

  const nonito = { x: 60 };
  let est = { tipo: 'quieto', hasta: 0 };
  let parpadeoHasta = 0, proximoParpadeo = 0, orejaHasta = 0, orejaLado = '', proximaOreja = 0;
  let ultimaMiga = 0, ultimaZ = 0;
  const azarEntre = (a, b) => a + Math.random() * (b - a);

  function elegirSiguiente(ahora) {
    const noche = esDeNoche();
    const opciones = [
      ['pasear', 30], ['mirar', 18], ['lengua', 12], ['comer', 10],
      ['dormir', noche ? 60 : 6], ['quieto', 20],
    ];
    let r = Math.random() * opciones.reduce((s, [, p]) => s + p, 0);
    const [tipo] = opciones.find(([, p]) => (r -= p) < 0);

    if (tipo === 'pasear') return caminarA(azarEntre(X_MIN, X_MAX), { tipo: 'quieto', dura: azarEntre(2, 5) });
    if (tipo === 'comer') return caminarA(PLATO_X, { tipo: 'comer', dura: 3.5 });
    if (tipo === 'dormir') return caminarA(CAMA_X, { tipo: 'dormir', dura: noche ? azarEntre(25, 45) : azarEntre(8, 14) });
    if (tipo === 'mirar') return { tipo: 'mirar', desde: ahora, hasta: ahora + 3600 };
    if (tipo === 'lengua') return { tipo: 'lengua', desde: ahora, hasta: ahora + 2600 };
    return { tipo: 'quieto', hasta: ahora + azarEntre(3000, 6000) };
  }

  function caminarA(x, luego) {
    return { tipo: 'caminar', objetivo: Math.max(X_MIN, Math.min(CAMA_X, x)), luego };
  }

  function empezar(siguiente, ahora) {
    if (siguiente.dura) siguiente = { tipo: siguiente.tipo, desde: ahora, hasta: ahora + siguiente.dura * 1000 };
    est = siguiente;
  }

  function actualizar(ahora, dt) {
    if (est.tipo === 'caminar') {
      const d = est.objetivo - nonito.x;
      const paso = 24 * dt;
      if (Math.abs(d) <= paso) { nonito.x = est.objetivo; empezar(est.luego, ahora); }
      else nonito.x += Math.sign(d) * paso;
    } else if (ahora >= est.hasta) {
      if (est.tipo === 'dormir') empezar({ tipo: 'bostezo', dura: 1.6 }, ahora);
      else if (est.tipo === 'bostezo' && nonito.x > X_MAX) empezar(caminarA(azarEntre(60, X_MAX), { tipo: 'quieto', dura: 2 }), ahora);
      else empezar(elegirSiguiente(ahora), ahora);
    }

    // parpadeos y orejas cuando está despierto
    if (ahora > proximoParpadeo) { parpadeoHasta = ahora + 140; proximoParpadeo = ahora + azarEntre(2200, 5500); }
    if (ahora > proximaOreja) {
      orejaHasta = ahora + 260;
      orejaLado = Math.random() < 0.5 ? 'izq' : 'der';
      proximaOreja = ahora + azarEntre(3000, 8000);
    }
  }

  function dibujarNonito(ahora) {
    let ojos = ahora < parpadeoHasta ? 'cerrados' : 'normal';
    let oreja = ahora < orejaHasta ? orejaLado : '';
    let lengua = 0, offY = Math.floor(ahora / 800) % 2, patas = true, levanta = '';
    const t = (ahora - (est.desde || 0)) / 1000;

    switch (est.tipo) {
      case 'caminar': {
        const paso = Math.floor(ahora / 170) % 2;
        offY = paso ? -1 : 0;
        levanta = paso ? 'izq' : 'der';
        break;
      }
      case 'mirar':
        ojos = t < 1.2 ? 'izq' : t < 2.4 ? 'der' : ojos;
        break;
      case 'lengua':
        lengua = 1 + (Math.floor(ahora / 220) % 2);
        offY = Math.floor(ahora / 220) % 2;
        break;
      case 'comer': {
        const abajo = Math.floor(ahora / 260) % 2;
        offY = abajo ? 3 : 0;
        ojos = abajo ? 'cerrados' : ojos;
        if (abajo && ahora - ultimaMiga > 300) { soltar('miga', nonito.x + 16, 102); ultimaMiga = ahora; }
        break;
      }
      case 'dormir':
        ojos = 'cerrados'; oreja = ''; patas = false;
        offY = 6 + (Math.floor(ahora / 1500) % 2);
        if (ahora - ultimaZ > 1300) { soltar('z', nonito.x + 24, ARRIBA_PERRO + 4); ultimaZ = ahora; }
        break;
      case 'bostezo':
        ojos = 'cerrados';
        lengua = 2;
        patas = nonito.x <= X_MAX;
        offY = nonito.x > X_MAX ? 5 : 0;
        break;
      case 'feliz':
        ojos = 'felices';
        offY = -Math.round(Math.abs(Math.sin(t * Math.PI * 2.2)) * 8);
        break;
    }

    const x = Math.round(nonito.x);
    const y = ARRIBA_PERRO + offY;
    ctx.drawImage(sprite({ ojos, oreja, lengua }), x, y);
    if (patas) {
      const piso = ARRIBA_PERRO + 31;
      pata(x + 7, Math.min(y + 31, piso) - (levanta === 'izq' ? 1 : 0));
      pata(x + 19, Math.min(y + 31, piso) - (levanta === 'der' ? 1 : 0));
    }
  }

  /* ---------- Tocar ---------- */

  lienzo.addEventListener('click', (e) => {
    const r = lienzo.getBoundingClientRect();
    const px = (e.clientX - r.left) * W / r.width;
    const py = (e.clientY - r.top) * H / r.height;
    const ahora = performance.now();
    const enNonito = px >= nonito.x && px <= nonito.x + 32 && py >= ARRIBA_PERRO - 4 && py <= ARRIBA_PERRO + 36;

    if (enNonito) {
      if (est.tipo === 'dormir') { empezar({ tipo: 'bostezo', dura: 1.6 }, ahora); return; }
      empezar({ tipo: 'feliz', dura: 1.5 }, ahora);
      for (let i = 0; i < 5; i++) soltar('corazon', nonito.x + 8 + Math.random() * 16, ARRIBA_PERRO - 2 - Math.random() * 6);
    } else if (py >= SUELO && est.tipo !== 'dormir') {
      est = caminarA(px - 16, { tipo: 'quieto', dura: azarEntre(3, 5) });
    }
  });

  /* ---------- Bucle ---------- */

  const vista = document.getElementById('vista-nonito');
  let anterior = performance.now();

  function cuadro(ahora) {
    const dt = Math.min(0.1, (ahora - anterior) / 1000);
    anterior = ahora;
    if (!vista.classList.contains('oculto')) {
      actualizar(ahora, dt);
      dibujarCuarto();
      dibujarNonito(ahora);
      dibujarFrenteCama();
      dibujarParticulas(dt);
      if (esDeNoche()) { ctx.fillStyle = 'rgba(25, 25, 70, .28)'; ctx.fillRect(0, 0, W, H); }
    }
    requestAnimationFrame(cuadro);
  }
  requestAnimationFrame(cuadro);
})();
