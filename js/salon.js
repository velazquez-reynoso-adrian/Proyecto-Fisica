// =====================================================================
//  salon.js — Dibujo del salón de clases en perspectiva isométrica 2.5D
// ---------------------------------------------------------------------
//  Sistema de coordenadas del "mundo":
//    x  → a lo ancho del salón (en mosaicos)   ↘ en pantalla
//    y  → a lo fondo del salón (en mosaicos)   ↙ en pantalla
//    z  → altura (en píxeles)                  ↑ en pantalla
//  La pared del fondo (con el pizarrón) está en y = 0
//  La pared izquierda (ventana y puerta) está en x = 0
// =====================================================================

const Salon = (() => {

  // ----- Medidas -----
  const TW = 64;          // ancho de un mosaico isométrico (px)
  const TH = 32;          // alto de un mosaico isométrico (px)
  const ANCHO = 12;       // mosaicos en x
  const FONDO = 11;       // mosaicos en y
  const ALTO = 150;       // altura de las paredes (px)
  const GROSOR = 0.25;    // grosor de las paredes (mosaicos)

  // ----- Paleta -----
  const C = {
    guinda:     '#6C1D45',
    azul:       '#005A9C',
    piso:       '#d9dde3',
    lineaPiso:  'rgba(90, 100, 120, 0.18)',
    paredFondo: '#e8eef6',
    paredIzq:   '#d7e1ee',
    tapaPared:  '#5b6577',
    pizarron:   '#2f4f3e',
    marco:      '#b9a27c',
    madera:     '#c8935a',
    metal:      '#5d6b80',
    asiento:    '#3f6f9e',
    escritorio: '#8a5a3b',
    lampara:    '#f1f3f6',
  };

  // ----- Luminarias (6 × 36 W = 216 W) -----
  const POTENCIA_LAMPARA = 36; // W
  const luminarias = [
    { x: 3, y: 4.5 }, { x: 6, y: 4.5 }, { x: 9, y: 4.5 },
    { x: 3, y: 8.2 }, { x: 6, y: 8.2 }, { x: 9, y: 8.2 },
  ];

  // ----- Zonas donde se coloca el sensor (las usa la Fase 1) -----
  const zonasSensor = {
    techo:  { x: 6, y: 6.35, ancho: 1.6, fondo: 1.2, z: ALTO - 4, nombre: 'Zona del sensor' },
    fuente: { x1: 9.6, x2: 11.2, z1: 38, z2: 80, nombre: 'Fuente V' },
  };

  // Cámara: escala y desplazamiento para que el salón quepa en pantalla
  const cam = { escala: 1, ox: 0, oy: 0 };

  let objetos = []; // bancas, sillas, escritorio (se ordenan por profundidad)

  // Lugares donde se sientan los alumnos (centro de cada silla) — los usa la Fase 3
  const lugares = [];
  // Punto de entrada/salida, justo adentro de la puerta
  const entrada = { x: 0.5, y: 9.3 };

  // =================================================================
  //  Utilidades
  // =================================================================

  // Convierte coordenadas del mundo (x, y, z) a coordenadas isométricas
  function iso(x, y, z = 0) {
    return { x: (x - y) * TW / 2, y: (x + y) * TH / 2 - z };
  }

  // Igual que iso() pero ya en píxeles de pantalla (útil para el mouse)
  function aPantalla(x, y, z = 0) {
    const p = iso(x, y, z);
    return { x: cam.ox + p.x * cam.escala, y: cam.oy + p.y * cam.escala };
  }

  // Aclara (amt > 0) u oscurece (amt < 0) un color hex
  function tono(hex, amt) {
    const n = parseInt(hex.slice(1), 16);
    let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    const f = (c) => Math.max(0, Math.min(255, Math.round(amt > 0 ? c + (255 - c) * amt : c * (1 + amt))));
    return `rgb(${f(r)}, ${f(g)}, ${f(b)})`;
  }

  // Dibuja un polígono a partir de puntos del mundo [[x,y,z], ...]
  function poligono(ctx, puntos, relleno, borde) {
    ctx.beginPath();
    puntos.forEach(([x, y, z], i) => {
      const p = iso(x, y, z);
      i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y);
    });
    ctx.closePath();
    if (relleno) { ctx.fillStyle = relleno; ctx.fill(); }
    if (borde)   { ctx.strokeStyle = borde; ctx.stroke(); }
  }

  // Dibuja una caja (prisma). Solo se ven 3 caras: arriba, frente (+y) y lado (+x)
  function caja(ctx, x, y, z, w, d, h, color) {
    ctx.lineWidth = 0.6;
    const borde = tono(color, -0.35);
    poligono(ctx, [[x, y + d, z], [x + w, y + d, z], [x + w, y + d, z + h], [x, y + d, z + h]], tono(color, -0.12), borde);
    poligono(ctx, [[x + w, y, z], [x + w, y + d, z], [x + w, y + d, z + h], [x + w, y, z + h]], tono(color, -0.28), borde);
    poligono(ctx, [[x, y, z + h], [x + w, y, z + h], [x + w, y + d, z + h], [x, y + d, z + h]], color, borde);
  }

  // Sombra suave en el piso debajo de un objeto
  function sombra(ctx, x, y, w, d, alfa = 0.16) {
    const o = 0.18; // desplazamiento de la sombra
    poligono(ctx, [[x + o, y + o, 0], [x + w + o, y + o, 0], [x + w + o, y + d + o, 0], [x + o, y + d + o, 0]],
      `rgba(30, 40, 60, ${alfa})`);
  }

  // Permite dibujar en 2D "pegado" a la pared del fondo (texto, círculos…)
  // u = distancia horizontal en mosaicos, la altura z va en px.
  // Dentro de fn: 1 unidad horizontal = 1/36 de mosaico, y = -z
  function sobreParedFondo(ctx, fn) {
    ctx.save();
    ctx.transform(TW / 2 / 36, TH / 2 / 36, 0, 1, 0, 0);
    fn(ctx);
    ctx.restore();
  }
  const U = 36; // unidades de pared por mosaico

  // =================================================================
  //  Preparación
  // =================================================================

  function init() {
    objetos = [];
    lugares.length = 0;

    // 4 filas × 4 bancas = 16 lugares (miran hacia el pizarrón)
    const columnas = [1.7, 4.4, 7.1, 9.8];
    const filas    = [3.5, 5.4, 7.3, 9.2];
    filas.forEach((y) => {
      columnas.forEach((x) => {
        lugares.push({ x: x + 0.65, y: y + 1.1 });
        objetos.push({ prof: x + y + 0.7, dibujar: (ctx) => banca(ctx, x, y) });
        objetos.push({ prof: x + y + 1.9, dibujar: (ctx) => silla(ctx, x + 0.35, y + 0.85, false) });
      });
    });

    // Escritorio del profe (frente al grupo)
    objetos.push({ prof: 1.6 + 0.75, dibujar: (ctx) => silla(ctx, 8.6, 0.65, true) });
    objetos.push({ prof: 8.9 + 2.1,  dibujar: (ctx) => escritorioProfe(ctx, 7.9, 1.6) });

    // Bote de basura junto a la puerta
    objetos.push({ prof: 0.9 + 7.6, dibujar: (ctx) => { sombra(ctx, 0.6, 7.3, 0.45, 0.45); caja(ctx, 0.6, 7.3, 0, 0.45, 0.45, 22, '#4a7a5a'); } });

    objetos.sort((a, b) => a.prof - b.prof);
  }

  // Ajusta escala y posición para que el salón quepa en el canvas
  function ajustar(anchoCss, altoCss) {
    const minX = iso(0, FONDO + GROSOR).x - 10;
    const maxX = iso(ANCHO + GROSOR, 0).x + 10;
    const minY = iso(-GROSOR, -GROSOR, ALTO).y - 10;
    const maxY = iso(ANCHO, FONDO).y + 10;

    const margenArriba = 70, margenAbajo = 36, margenLado = 20;
    const dispAncho = anchoCss - margenLado * 2;
    const dispAlto  = altoCss - margenArriba - margenAbajo;

    cam.escala = Math.min(dispAncho / (maxX - minX), dispAlto / (maxY - minY));
    cam.ox = anchoCss / 2 - ((minX + maxX) / 2) * cam.escala;
    cam.oy = margenArriba + dispAlto / 2 - ((minY + maxY) / 2) * cam.escala;
  }

  // =================================================================
  //  Piezas del salón
  // =================================================================

  function piso(ctx) {
    poligono(ctx, [[0, 0, 0], [ANCHO, 0, 0], [ANCHO, FONDO, 0], [0, FONDO, 0]], C.piso);

    // Cuadrícula sutil
    ctx.strokeStyle = C.lineaPiso;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 1; i < ANCHO; i++) { const a = iso(i, 0), b = iso(i, FONDO); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); }
    for (let j = 1; j < FONDO; j++) { const a = iso(0, j), b = iso(ANCHO, j); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); }
    ctx.stroke();
  }

  function paredes(ctx) {
    // Pared del fondo (y = 0) y pared izquierda (x = 0)
    poligono(ctx, [[0, 0, 0], [ANCHO, 0, 0], [ANCHO, 0, ALTO], [0, 0, ALTO]], C.paredFondo);
    poligono(ctx, [[0, 0, 0], [0, FONDO, 0], [0, FONDO, ALTO], [0, 0, ALTO]], C.paredIzq);

    // Franja azul ESCOM a media altura y zoclo guinda
    poligono(ctx, [[0, 0, 28], [ANCHO, 0, 28], [ANCHO, 0, 32], [0, 0, 32]], C.azul);
    poligono(ctx, [[0, 0, 28], [0, FONDO, 28], [0, FONDO, 32], [0, 0, 32]], tono(C.azul, -0.1));
    poligono(ctx, [[0, 0, 0], [ANCHO, 0, 0], [ANCHO, 0, 8], [0, 0, 8]], C.guinda);
    poligono(ctx, [[0, 0, 0], [0, FONDO, 0], [0, FONDO, 8], [0, 0, 8]], tono(C.guinda, -0.12));

    // Esquina entre paredes (línea sutil)
    ctx.strokeStyle = 'rgba(80, 95, 120, 0.35)';
    ctx.lineWidth = 1;
    const a = iso(0, 0, 0), b = iso(0, 0, ALTO);
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();

    // Tapa superior (grosor de las paredes)
    const g = GROSOR;
    poligono(ctx, [[-g, -g, ALTO], [ANCHO + g, -g, ALTO], [ANCHO + g, 0, ALTO], [0, 0, ALTO], [0, FONDO, ALTO], [-g, FONDO, ALTO]], C.tapaPared);
    // Cantos visibles de las paredes
    poligono(ctx, [[ANCHO, -g, 0], [ANCHO + g, -g, 0], [ANCHO + g, -g, 0], [ANCHO + g, 0, 0], [ANCHO + g, 0, ALTO], [ANCHO + g, -g, ALTO]], tono(C.tapaPared, -0.15));
    poligono(ctx, [[ANCHO, 0, 0], [ANCHO + g, 0, 0], [ANCHO + g, 0, ALTO], [ANCHO, 0, ALTO]], tono(C.tapaPared, 0.1));
    poligono(ctx, [[-g, FONDO, 0], [0, FONDO, 0], [0, FONDO, ALTO], [-g, FONDO, ALTO]], tono(C.tapaPared, 0.1));
  }

  function pizarron(ctx) {
    const x1 = 3.7, x2 = 8.5, z1 = 42, z2 = 112;
    poligono(ctx, [[x1 - 0.12, 0, z1 - 5], [x2 + 0.12, 0, z1 - 5], [x2 + 0.12, 0, z2 + 5], [x1 - 0.12, 0, z2 + 5]], C.marco);
    poligono(ctx, [[x1, 0, z1], [x2, 0, z1], [x2, 0, z2], [x1, 0, z2]], C.pizarron);
    // Repisa del gis
    caja(ctx, x1, 0, z1 - 7, x2 - x1, 0.18, 3, C.marco);

    // Texto escrito "con gis"
    sobreParedFondo(ctx, (c) => {
      c.textAlign = 'left';
      c.fillStyle = 'rgba(255, 255, 255, 0.85)';
      c.font = 'italic 600 15px "Segoe UI", sans-serif';
      c.fillText('E = V / d', x1 * U + 18, -z2 + 24);
      c.font = 'italic 12px "Segoe UI", sans-serif';
      c.fillStyle = 'rgba(255, 255, 255, 0.7)';
      c.fillText('W = P · t', x1 * U + 18, -z2 + 44);
      c.fillText('∮ E · dA = q / ε₀', x1 * U + 18, -z2 + 62);
    });
  }

  function letrero(ctx) {
    const x1 = 0.5, x2 = 3.2, z1 = 96, z2 = 124;
    poligono(ctx, [[x1, 0, z1], [x2, 0, z1], [x2, 0, z2], [x1, 0, z2]], C.guinda);
    sobreParedFondo(ctx, (c) => {
      c.fillStyle = '#fff';
      c.textAlign = 'center';
      c.font = '700 13px "Segoe UI", sans-serif';
      c.fillText('ESCOM', ((x1 + x2) / 2) * U, -z2 + 13);
      c.font = '600 9px "Segoe UI", sans-serif';
      c.fillText('Grupo 1BM2', ((x1 + x2) / 2) * U, -z2 + 24);
    });
  }

  function reloj(ctx, minutos) {
    const cx = 10.4 * U, cz = 116, r = 15;
    const h = (minutos / 60) % 12, m = minutos % 60;
    sobreParedFondo(ctx, (c) => {
      c.beginPath(); c.arc(cx, -cz, r + 2, 0, Math.PI * 2); c.fillStyle = C.azul; c.fill();
      c.beginPath(); c.arc(cx, -cz, r, 0, Math.PI * 2); c.fillStyle = '#fff'; c.fill();
      // marcas
      c.strokeStyle = '#334'; c.lineWidth = 1;
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        c.beginPath();
        c.moveTo(cx + Math.sin(a) * (r - 3), -cz - Math.cos(a) * (r - 3));
        c.lineTo(cx + Math.sin(a) * (r - 1), -cz - Math.cos(a) * (r - 1));
        c.stroke();
      }
      // manecillas
      const aguja = (ang, largo, ancho, color) => {
        c.strokeStyle = color; c.lineWidth = ancho; c.lineCap = 'round';
        c.beginPath(); c.moveTo(cx, -cz);
        c.lineTo(cx + Math.sin(ang) * largo, -cz - Math.cos(ang) * largo); c.stroke();
      };
      aguja((h / 12) * Math.PI * 2, r * 0.5, 2.2, '#223');
      aguja((m / 60) * Math.PI * 2, r * 0.8, 1.4, C.guinda);
    });
  }

  // Ventana en la pared izquierda (x = 0)
  function ventana(ctx) {
    const y1 = 2, y2 = 5.2, z1 = 56, z2 = 126;
    poligono(ctx, [[0, y1 - 0.1, z1 - 4], [0, y2 + 0.1, z1 - 4], [0, y2 + 0.1, z2 + 4], [0, y1 - 0.1, z2 + 4]], '#f6f8fb');
    // Cielo con degradado
    const a = iso(0, y1, z2), b = iso(0, y1, z1);
    const grad = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
    grad.addColorStop(0, '#7cc4f2');
    grad.addColorStop(1, '#cfeaff');
    poligono(ctx, [[0, y1, z1], [0, y2, z1], [0, y2, z2], [0, y1, z2]], grad);
    // Marcos
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#f6f8fb';
    const ym = (y1 + y2) / 2, zm = (z1 + z2) / 2;
    [[[0, ym, z1], [0, ym, z2]], [[0, y1, zm], [0, y2, zm]]].forEach(([p, q]) => {
      const P = iso(...p), Q = iso(...q);
      ctx.beginPath(); ctx.moveTo(P.x, P.y); ctx.lineTo(Q.x, Q.y); ctx.stroke();
    });
    // Repisa
    caja(ctx, 0, y1 - 0.1, z1 - 6, 0.2, y2 - y1 + 0.2, 3, '#f6f8fb');
  }

  // Mancha de luz de día en el piso (entra por la ventana)
  function luzDeDia(ctx, alfa) {
    poligono(ctx, [[0, 2, 0], [0, 5.2, 0], [3.4, 6.4, 0], [3.4, 3.2, 0]], `rgba(255, 244, 214, ${alfa})`);
  }

  function puerta(ctx) {
    const y1 = 8.5, y2 = 10.1, z2 = 108;
    poligono(ctx, [[0, y1 - 0.1, 0], [0, y2 + 0.1, 0], [0, y2 + 0.1, z2 + 4], [0, y1 - 0.1, z2 + 4]], tono(C.azul, -0.35));
    poligono(ctx, [[0, y1, 0], [0, y2, 0], [0, y2, z2], [0, y1, z2]], C.azul);
    // Mirilla
    poligono(ctx, [[0, y1 + 0.35, 66], [0, y2 - 0.35, 66], [0, y2 - 0.35, 94], [0, y1 + 0.35, 94]], '#bfe0f7');
    // Manija
    const p = iso(0, y1 + 0.25, 52);
    ctx.beginPath(); ctx.arc(p.x, p.y, 2.5, 0, Math.PI * 2); ctx.fillStyle = '#f2c94c'; ctx.fill();
    // Letrero "Salida"
    poligono(ctx, [[0, y1 + 0.3, 116], [0, y2 - 0.3, 116], [0, y2 - 0.3, 126], [0, y1 + 0.3, 126]], '#27ae60');
  }

  function banca(ctx, x, y) {
    const w = 1.3, d = 0.7;
    sombra(ctx, x, y, w, d);
    caja(ctx, x + 0.05, y + 0.1, 0, 0.1, d - 0.2, 26, C.metal);       // pata izquierda
    caja(ctx, x + w - 0.15, y + 0.1, 0, 0.1, d - 0.2, 26, C.metal);   // pata derecha
    caja(ctx, x, y, 26, w, d, 4, C.madera);                            // cubierta
  }

  function silla(ctx, x, y, haciaAlumnos) {
    const w = 0.6, d = 0.5;
    sombra(ctx, x, y, w, d, 0.12);
    caja(ctx, x + 0.25, y + 0.2, 0, 0.1, 0.1, 16, C.metal);            // poste
    caja(ctx, x, y, 16, w, d, 3, C.asiento);                            // asiento
    const yRespaldo = haciaAlumnos ? y : y + d - 0.08;                  // respaldo
    caja(ctx, x, yRespaldo, 19, w, 0.08, 20, C.asiento);
  }

  function escritorioProfe(ctx, x, y) {
    const w = 2.0, d = 0.9;
    sombra(ctx, x, y, w, d, 0.2);
    caja(ctx, x, y, 0, w, d, 32, C.escritorio);
    caja(ctx, x - 0.05, y - 0.05, 32, w + 0.1, d + 0.1, 4, tono(C.escritorio, 0.15));
    // Libro y laptop
    caja(ctx, x + 0.3, y + 0.25, 36, 0.4, 0.3, 4, C.guinda);
    caja(ctx, x + 1.1, y + 0.2, 36, 0.6, 0.45, 2, '#c9ced6');
  }

  // Resplandor de una luminaria en el piso
  function brilloPiso(ctx, lx, ly, nivel) {
    if (nivel <= 0.01) return;
    const p = iso(lx, ly, 0);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(1, 0.5);
    const r = 150;
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
    g.addColorStop(0, `rgba(255, 236, 170, ${0.38 * nivel})`);
    g.addColorStop(1, 'rgba(255, 236, 170, 0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function lampara(ctx, l, nivel) {
    const w = 1.6, d = 0.55, z = ALTO - 14, x = l.x - w / 2, y = l.y - d / 2;

    // Cables que cuelgan del techo
    ctx.strokeStyle = 'rgba(70, 80, 95, 0.7)';
    ctx.lineWidth = 1;
    [[x + 0.2, l.y], [x + w - 0.2, l.y]].forEach(([cx, cy]) => {
      const a = iso(cx, cy, z + 4), b = iso(cx, cy, ALTO + 6);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    });

    // Halo alrededor de la lámpara
    if (nivel > 0.01) {
      const p = iso(l.x, l.y, z);
      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, 70);
      g.addColorStop(0, `rgba(255, 240, 180, ${0.55 * nivel})`);
      g.addColorStop(1, 'rgba(255, 240, 180, 0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(p.x, p.y, 70, 0, Math.PI * 2); ctx.fill();
    }

    // Panel: gris apagado → blanco cálido encendido
    const mezcla = (a, b) => Math.round(a + (b - a) * nivel);
    const color = `#${[mezcla(0x9a, 0xff), mezcla(0xa3, 0xf6), mezcla(0xb0, 0xd8)].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
    caja(ctx, x, y, z, w, d, 4, color);
  }

  // Zonas punteadas donde se instalará el sensor (solo se ven en la Fase 1
  // mientras falten piezas por colocar)
  function zonas(ctx, t, sensor) {
    const pulso = 0.55 + 0.35 * Math.sin(t / 400);
    const faltaTecho  = !(sensor.base && sensor.dielectrico && sensor.superior);
    const faltaFuente = !sensor.fuente;

    ctx.save();
    ctx.setLineDash([6, 5]);
    ctx.lineWidth = 2;

    const zt = zonasSensor.techo;
    if (faltaTecho) {
      const x1 = zt.x - zt.ancho / 2, x2 = zt.x + zt.ancho / 2;
      const y1 = zt.y - zt.fondo / 2, y2 = zt.y + zt.fondo / 2;
      poligono(ctx, [[x1, y1, zt.z], [x2, y1, zt.z], [x2, y2, zt.z], [x1, y2, zt.z]], `rgba(0, 90, 156, ${0.12 * pulso})`, `rgba(0, 90, 156, ${pulso})`);
    }
    const zf = zonasSensor.fuente;
    if (faltaFuente) {
      poligono(ctx, [[zf.x1, 0, zf.z1], [zf.x2, 0, zf.z1], [zf.x2, 0, zf.z2], [zf.x1, 0, zf.z2]], `rgba(108, 29, 69, ${0.1 * pulso})`, `rgba(108, 29, 69, ${pulso})`);
    }
    ctx.restore();

    // Etiquetas
    ctx.font = '600 11px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    if (faltaTecho) {
      const p = iso(zt.x, zt.y, zt.z + 14);
      etiqueta(ctx, p.x, p.y, zt.nombre, '#005A9C');
    }
    if (faltaFuente) {
      sobreParedFondo(ctx, (c) => {
        c.textAlign = 'center';
        c.font = '600 10px "Segoe UI", sans-serif';
        c.fillStyle = `rgba(108, 29, 69, ${0.6 + 0.4 * pulso})`;
        c.fillText(zf.nombre, ((zf.x1 + zf.x2) / 2) * U, -(zf.z1 + zf.z2) / 2 + 4);
      });
    }
  }

  // Sensor armado: se dibuja según las piezas que ya se colocaron
  // (estado.sensor lo llena la Fase 1)
  function sensorArmado(ctx, sensor) {
    const zt = zonasSensor.techo;
    const w = 1.4, d = 1.0, x = zt.x - w / 2, y = zt.y - d / 2;
    const completo = sensor.base && sensor.dielectrico && sensor.superior && sensor.fuente;

    // Fuente de voltaje en la pared del fondo
    const zf = zonasSensor.fuente;
    if (sensor.fuente) {
      caja(ctx, zf.x1 + 0.2, 0, zf.z1 + 4, zf.x2 - zf.x1 - 0.4, 0.35, zf.z2 - zf.z1 - 8, '#2b3445');
      const led = iso(zf.x2 - 0.45, 0.35, zf.z2 - 14);
      ctx.beginPath(); ctx.arc(led.x, led.y, 3, 0, Math.PI * 2);
      ctx.fillStyle = completo ? '#3ddc84' : '#f2c94c'; ctx.fill();
    }

    // Cables por el techo (color guinda)
    const cable = (puntos, punteado) => {
      ctx.save();
      ctx.strokeStyle = C.guinda;
      ctx.lineWidth = 2;
      if (punteado) ctx.setLineDash([4, 4]);
      ctx.beginPath();
      puntos.forEach(([px, py, pz], i) => { const p = iso(px, py, pz); i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); });
      ctx.stroke();
      ctx.restore();
    };
    const cx = zf.x2 - 0.15; // sube por un lado para no tapar el reloj
    if (sensor.fuente && sensor.base) {
      cable([[cx, 0.2, zf.z2 - 4], [cx, 0.2, ALTO - 3], [cx, zt.y, ALTO - 3], [zt.x, zt.y, ALTO - 3]], false);
    }
    if (completo) {
      luminarias.forEach((l) => cable([[zt.x, zt.y, ALTO - 3], [l.x, zt.y, ALTO - 3], [l.x, l.y, ALTO - 3]], true));
    }

    // Placas y dieléctrico (la base va pegada al techo)
    if (sensor.base)        caja(ctx, x, y, ALTO - 10, w, d, 3, '#9aa7b8');
    if (sensor.dielectrico) caja(ctx, x + 0.05, y + 0.05, ALTO - 17, w - 0.1, d - 0.1, 7, '#f4d58d');
    if (sensor.superior)    caja(ctx, x, y, ALTO - 20, w, d, 3, '#b8c2cf');
  }

  function etiqueta(ctx, x, y, texto, color) {
    const w = ctx.measureText(texto).width + 14;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x - w / 2, y - 10, w, 18, 9);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.fillText(texto, x, y + 3);
  }

  // =================================================================
  //  Dibujo principal
  // =================================================================
  //  estado.nivelLuz: 0 (apagado) a 1 (encendido)
  //  estado.minutos:  minutos desde medianoche (para el reloj)
  //  fase: el objeto de la fase activa (Fase1, Fase2 o Fase3). Sus funciones
  //        opcionales dibujarPiso / objetosSalon / dibujarMundo se dibujan
  //        aquí en coordenadas del mundo (usen Salon.iso, Salon.caja, ...)
  function dibujar(ctx, estado, dpr, t, fase = {}) {
    const nivel = estado.nivelLuz;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.setTransform(dpr * cam.escala, 0, 0, dpr * cam.escala, dpr * cam.ox, dpr * cam.oy);

    // 1) Piso, luz de día y brillo de lámparas
    piso(ctx);
    luzDeDia(ctx, 0.35);
    luminarias.forEach((l) => brilloPiso(ctx, l.x, l.y, nivel));
    if (fase.dibujarPiso) { ctx.save(); fase.dibujarPiso(ctx); ctx.restore(); }

    // 2) Paredes y lo que va pegado a ellas
    paredes(ctx);
    pizarron(ctx);
    letrero(ctx);
    reloj(ctx, estado.minutos);
    ventana(ctx);
    puerta(ctx);

    // 3) Muebles + objetos de la fase (alumnos) ordenados de atrás hacia adelante
    let lista = objetos;
    if (fase.objetosSalon) {
      const extra = fase.objetosSalon().map((o) => ({ prof: o.x + o.y, dibujar: o.dibujar }));
      lista = objetos.concat(extra).sort((a, b) => a.prof - b.prof);
    }
    lista.forEach((o) => { ctx.save(); o.dibujar(ctx); ctx.restore(); });

    // 4) Oscurecimiento cuando las luces se apagan
    const oscuridad = 0.62 * (1 - nivel);
    if (oscuridad > 0.005) {
      const g = GROSOR;
      poligono(ctx, [[-g, -g, ALTO], [ANCHO + g, -g, ALTO], [ANCHO + g, 0, 0], [ANCHO, FONDO, 0], [0, FONDO, 0], [-g, FONDO, 0], [-g, FONDO, ALTO]],
        `rgba(10, 16, 38, ${oscuridad})`);
      // La ventana y la luz de día siguen iluminadas aunque las lámparas estén apagadas
      ventana(ctx);
      luzDeDia(ctx, 0.07 * (1 - nivel));
    }

    // 5) Sensor, lámparas y zonas punteadas (encima de todo)
    sensorArmado(ctx, estado.sensor);
    luminarias.forEach((l) => lampara(ctx, l, nivel));
    if (estado.fase === 1) zonas(ctx, t, estado.sensor);
    if (fase.dibujarMundo) { ctx.save(); fase.dibujarMundo(ctx); ctx.restore(); }
  }

  // Lo que pueden usar los otros archivos
  return {
    init, ajustar, dibujar,
    iso, aPantalla, caja, poligono, tono,   // utilidades de dibujo
    luminarias, zonasSensor, lugares, puerta: entrada,
    escala: () => cam.escala,
    POTENCIA_LAMPARA,
    POTENCIA_TOTAL: POTENCIA_LAMPARA * luminarias.length, // 216 W
    ANCHO, FONDO, ALTO,
  };
})();
