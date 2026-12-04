// =====================================================================
//  fase3.js — FASE 3: Simulación de la jornada
// ---------------------------------------------------------------------
//  Responsable: ____________________
//  - Alumnos caminando (usen Salon.puerta y Salon.lugares)
//  - El sensor controla estado.lucesEncendidas; el reloj es estado.minutos
//  - Al final guarden los datos en estado.resultados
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
//  Para pasar a la siguiente fase:  desbloquear(4); irAFase(4);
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
//      (estado, ctx, lienzo, fisica, Salon). Todo va dentro de Fase3.
// =====================================================================

const Fase3 = {

  iniciar(ui) {
    // ⬇️ Aviso temporal: bórrenlo cuando empiecen a programar esta fase
    ui.innerHTML = `
      <div class="panel panel-izq panel-pendiente">
        <h2>Fase 3 · Simulación de la jornada</h2>
        <p>Pendiente de programar. Aquí va:</p>
        <ul><li>Alumnos entrando y saliendo por la puerta</li><li>El sensor prende/apaga las luces</li><li>HUD con E = V/d y W = P·t</li><li>Resumen final para el reporte</li></ul>
      </div>`;
  },

  actualizar(dt) {},

  dibujar(ctx) {},

  terminar() {},
};
