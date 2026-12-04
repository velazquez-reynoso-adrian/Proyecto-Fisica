// =====================================================================
//  main.js — Arranca el juego, conecta las fases y corre el ciclo
//  (Se carga al final, después de salon.js y de las fases)
//
//  ⚠️  Este archivo es la "conexión" entre fases. Si alguien necesita
//      cambiarlo, avisen al equipo antes para no pisarse en GitHub.
// =====================================================================

// true  = las pestañas dejan saltar a cualquier fase (para probar cada quien la suya)
// false = hay que completar una fase para pasar a la siguiente (para presentar)
const MODO_PRUEBA = true;

// ---------------------------------------------------------------------
//  ESTADO COMPARTIDO — todas las fases leen y escriben aquí.
//  No cambien los nombres sin avisar: las otras fases dependen de ellos.
// ---------------------------------------------------------------------
const estado = {
  fase: 1,              // fase activa: 1, 2 o 3
  faseMaxima: 1,        // hasta qué fase está desbloqueado

  // Fase 1 → qué piezas del sensor ya están colocadas
  sensor: { base: false, dielectrico: false, superior: false, fuente: false },

  // Fase 2 → calibración (unidades del SI)
  d: 0.005,             // distancia entre placas (m)  → 5 mm
  V: 12,                // diferencia de potencial (V)
  P: 36,                // potencia de CADA lámpara (W); total = P × 6
  umbral: 1.5,          // permitividad relativa efectiva mínima para detectar
  personaDetectada: false,
  calibrado: false,     // la Fase 2 lo pone en true al terminar

  // Luces y reloj del salón
  lucesEncendidas: true,
  nivelLuz: 1,          // 0 = apagado, 1 = encendido (cambia suave, no tocar)
  minutos: 7 * 60,      // hora del reloj del salón (minutos desde medianoche)

  // Fase 3 → resultados de la jornada para el reporte
  resultados: null,
};

// Datos derivados (úsenlos en lugar de recalcular a mano)
const fisica = {
  campo:          () => estado.V / estado.d,                     // E = V/d  (V/m)
  potenciaTotal:  () => estado.P * Salon.luminarias.length,      // W
};

const FASES = { 1: Fase1, 2: Fase2, 3: Fase3 };

// ---------------------------------------------------------------------
//  Elementos de la página
// ---------------------------------------------------------------------
const lienzo   = document.getElementById('lienzo');
const ctx      = lienzo.getContext('2d');
const uiFase   = document.getElementById('ui-fase');
const btnLuces = document.getElementById('btnLuces');
const pestanas = document.querySelectorAll('.pestana');

let dpr = 1;

function redimensionar() {
  dpr = window.devicePixelRatio || 1;
  lienzo.width = Math.round(window.innerWidth * dpr);
  lienzo.height = Math.round(window.innerHeight * dpr);
  Salon.ajustar(window.innerWidth, window.innerHeight);
}

// ---------------------------------------------------------------------
//  Cambio de fase
// ---------------------------------------------------------------------
function faseActual() { return FASES[estado.fase] || {}; }

// Las fases llaman esto cuando el usuario termina (ej. al dar "Pasar a Fase 2")
function desbloquear(n) {
  estado.faseMaxima = Math.max(estado.faseMaxima, n);
  actualizarPestanas();
}

function irAFase(n) {
  if (!FASES[n]) return;
  if (!MODO_PRUEBA && n > estado.faseMaxima) return;

  const anterior = faseActual();
  if (anterior.terminar) anterior.terminar();

  uiFase.innerHTML = '';            // limpia los controles de la fase anterior
  estado.fase = n;
  estado.faseMaxima = Math.max(estado.faseMaxima, n);

  const nueva = faseActual();
  if (nueva.iniciar) nueva.iniciar(uiFase);

  btnLuces.hidden = n === 3;        // en la Fase 3 las luces las controla el sensor
  actualizarPestanas();
}

function actualizarPestanas() {
  pestanas.forEach((b) => {
    const n = Number(b.dataset.fase);
    b.classList.toggle('activa', n === estado.fase);
    b.disabled = !MODO_PRUEBA && n > estado.faseMaxima;
  });
}

pestanas.forEach((b) => b.addEventListener('click', () => irAFase(Number(b.dataset.fase))));

// ----- BOTÓN TEMPORAL de luces (se oculta en la Fase 3) -----
function pintarBotonLuces() {
  btnLuces.textContent = estado.lucesEncendidas ? '💡 Luces: ON' : '🌙 Luces: OFF';
  btnLuces.classList.toggle('apagado', !estado.lucesEncendidas);
}
btnLuces.addEventListener('click', () => {
  estado.lucesEncendidas = !estado.lucesEncendidas;
});

// ---------------------------------------------------------------------
//  Mouse / touch → se reenvía a la fase activa (coordenadas en px CSS)
//  La fase puede definir alPresionar(x, y), alMover(x, y), alSoltar(x, y)
// ---------------------------------------------------------------------
function reenviar(nombre) {
  return (e) => {
    const f = faseActual();
    if (!f[nombre]) return;
    const r = lienzo.getBoundingClientRect();
    f[nombre](e.clientX - r.left, e.clientY - r.top, e);
  };
}
lienzo.addEventListener('pointerdown', (e) => { lienzo.setPointerCapture(e.pointerId); reenviar('alPresionar')(e); });
lienzo.addEventListener('pointermove', reenviar('alMover'));
lienzo.addEventListener('pointerup', reenviar('alSoltar'));
lienzo.addEventListener('pointercancel', reenviar('alSoltar'));

// ---------------------------------------------------------------------
//  Ciclo principal
// ---------------------------------------------------------------------
let anterior = performance.now();

function ciclo(t) {
  const dt = Math.min((t - anterior) / 1000, 0.1); // segundos reales
  anterior = t;

  const f = faseActual();
  if (f.actualizar) f.actualizar(dt);

  // Transición suave del nivel de luz
  const objetivo = estado.lucesEncendidas ? 1 : 0;
  estado.nivelLuz += (objetivo - estado.nivelLuz) * Math.min(1, dt * 6);
  pintarBotonLuces();

  // Salón + lo que la fase dibuja dentro del mundo
  Salon.dibujar(ctx, estado, dpr, t, f);

  // Lo que la fase dibuja en pantalla (HUD, recuadros), en px CSS
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (f.dibujar) { ctx.save(); f.dibujar(ctx); ctx.restore(); }

  requestAnimationFrame(ciclo);
}

window.addEventListener('resize', redimensionar);
Salon.init();
redimensionar();
irAFase(1);
requestAnimationFrame(ciclo);
