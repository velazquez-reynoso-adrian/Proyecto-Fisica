// =====================================================================
//  main.js — Arranca el juego, ajusta el canvas y corre el ciclo
//  (Se carga al final, después de salon.js y de las fases)
// =====================================================================

const lienzo = document.getElementById('lienzo');
const ctx = lienzo.getContext('2d');

// Estado general del juego (las fases lo irán leyendo y modificando)
const estado = {
  lucesEncendidas: true,
  nivelLuz: 1,          // 0 = apagado, 1 = encendido (cambia suave)
  minutos: 7 * 60,      // hora del reloj del salón: 7:00 am
};

let dpr = 1;

// Ajusta el canvas al tamaño de la ventana (nítido en pantallas retina)
function redimensionar() {
  dpr = window.devicePixelRatio || 1;
  lienzo.width = Math.round(window.innerWidth * dpr);
  lienzo.height = Math.round(window.innerHeight * dpr);
  Salon.ajustar(window.innerWidth, window.innerHeight);
}

// ----- BOTÓN TEMPORAL de luces (se quita en la Fase 3) -----
const btnLuces = document.getElementById('btnLuces');
btnLuces.addEventListener('click', () => {
  estado.lucesEncendidas = !estado.lucesEncendidas;
  btnLuces.textContent = estado.lucesEncendidas ? '💡 Luces: ON' : '🌙 Luces: OFF';
  btnLuces.classList.toggle('apagado', !estado.lucesEncendidas);
});

// ----- Ciclo principal -----
let anterior = performance.now();

function ciclo(t) {
  const dt = Math.min((t - anterior) / 1000, 0.1); // segundos
  anterior = t;

  // Transición suave del nivel de luz
  const objetivo = estado.lucesEncendidas ? 1 : 0;
  estado.nivelLuz += (objetivo - estado.nivelLuz) * Math.min(1, dt * 6);

  // Reloj de prueba: 1 segundo real = 1 minuto en el salón
  // (en la Fase 3 esto lo controlará la simulación de la jornada)
  estado.minutos += dt;

  Salon.dibujar(ctx, estado, dpr, t);
  requestAnimationFrame(ciclo);
}

window.addEventListener('resize', redimensionar);
Salon.init();
redimensionar();
requestAnimationFrame(ciclo);
