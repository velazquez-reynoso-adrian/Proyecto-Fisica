// =====================================================================
//  fase1.js — FASE 1: Armado del sensor (drag & drop)
// ---------------------------------------------------------------------
//  Responsable: ____________________
//  - Bandeja con piezas: placa base, dieléctrico, placa superior, fuente V
//  - Al colocar una pieza:  estado.sensor.base = true  (el salón la dibuja solo)
//
//  CÓMO SE CONECTA (no cambien los nombres de las funciones):
//   main.js llama solo a las funciones que existan en este objeto:
//
//   iniciar(ui)       → al entrar a la fase. "ui" es el <div id="ui-fase">:
//                        creen ahí sus botones/sliders/paneles.
//   actualizar(dt)    → cada cuadro. dt = segundos reales desde el anterior.
//   dibujarPiso(ctx)  → dibuja SOBRE EL PISO, en coordenadas del mundo.
//   objetosSalon()    → regresa [{ x, y, dibujar(ctx) }, ...] para cosas que
//                        se mueven entre las bancas (alumnos). El salón las
//                        ordena por profundidad para que no se encimen mal.
//   dibujarMundo(ctx) → dibuja ENCIMA del salón, en coordenadas del mundo.
//   dibujar(ctx)      → dibuja en PANTALLA (px), para HUD y recuadros.
//   alPresionar(x, y) / alMover(x, y) / alSoltar(x, y) → mouse o dedo (px)
//   terminar()        → al salir de la fase (limpien timers, etc.)
//
//  Para pasar a la siguiente fase:  desbloquear(2); irAFase(2);
//
//  Lo que pueden usar:
//   estado.*                     → valores compartidos (ver main.js)
//   fisica.campo()               → E = V/d en V/m
//   fisica.potenciaTotal()       → P × 6 lámparas en W
//   Salon.iso(x, y, z)           → mundo → coordenadas isométricas
//   Salon.aPantalla(x, y, z)     → mundo → píxeles de pantalla
//   Salon.caja(ctx, x,y,z, w,d,h, color) / Salon.poligono(ctx, puntos, color)
//   Salon.zonasSensor, Salon.luminarias, Salon.lugares, Salon.puerta
//
//  ⚠️  No declaren variables globales con nombres que ya existen
//      (estado, ctx, lienzo, fisica, Salon). Todo va dentro de Fase1.
// =====================================================================

const Fase1 = {

  iniciar(ui) {
    // ⬇️ Aviso temporal: bórrenlo cuando empiecen a programar esta fase
    ui.innerHTML = `
      <div class="panel panel-izq panel-pendiente">
        <h2>Fase 1 · Armado del sensor (drag & drop)</h2>
        <p>Pendiente de programar. Aquí va:</p>
        <ul><li>Bandeja con las 4 piezas</li><li>Arrastrar y soltar con encaje en las zonas punteadas</li><li>Validar el orden de armado</li><li>Botón Auto-ensamblar</li></ul>
      </div>`;
  },

  actualizar(dt) {},

  dibujar(ctx) {},

  terminar() {},
};
