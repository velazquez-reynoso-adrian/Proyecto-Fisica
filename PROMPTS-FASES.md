# Prompts para cada fase

Antes de empezar: hagan `git pull` para tener la versión con la conexión entre fases.
Cada quien **solo modifica su archivo `js/faseX.js`**. Al pedirle código a la IA, péguenle
también el contenido actual de `js/main.js`, `js/salon.js` y de su `faseX.js` (la plantilla).

---

## Contexto común (péguenlo al inicio de cualquiera de los 3 prompts)

> Estamos desarrollando un simulador web en perspectiva 2.5D isométrica (HTML5 Canvas + CSS + JavaScript puro, **sin módulos ni librerías**) sobre un sensor capacitivo de presencia para apagar luces en aulas vacías (Mecánica y Electromagnetismo, ESCOM – IPN, Grupo 1BM2). Solo hemos visto Unidad 1 (trabajo, energía, potencia) y Unidad 2 (campo eléctrico, Ley de Gauss, potencial eléctrico); toda la física debe quedarse en esos temas.
>
> El proyecto ya tiene estas reglas (te pego `main.js`, `salon.js` y mi plantilla):
> - `salon.js` dibuja el salón y el sensor armado. `main.js` conecta las fases. **No los modifiques**; solo programa mi archivo `faseX.js`.
> - Mi fase es un objeto global (`Fase1`, `Fase2` o `Fase3`) con funciones opcionales que `main.js` llama: `iniciar(ui)`, `actualizar(dt)`, `dibujarPiso(ctx)`, `objetosSalon()`, `dibujarMundo(ctx)`, `dibujar(ctx)`, `alPresionar(x, y)`, `alMover(x, y)`, `alSoltar(x, y)`, `terminar()`. La plantilla explica cada una.
> - Los botones, sliders y paneles se crean dentro del `ui` que recibe `iniciar(ui)` (es el `<div id="ui-fase">`). Usa las clases CSS que ya existen: `.panel`, `.panel-izq`, `.panel-der`, `.panel-abajo`, `.btn`.
> - Los valores compartidos están en el objeto global `estado` (ver `main.js`) y en `fisica.campo()` y `fisica.potenciaTotal()`. No crees variables globales con nombres que ya existen (`estado`, `ctx`, `lienzo`, `fisica`, `Salon`).
> - Para pasar a la siguiente fase: `desbloquear(n); irAFase(n);`

---

## Fase 1 · Armado del sensor (drag & drop) — `js/fase1.js`

> **Tarea:** programa la Fase 1 en `fase1.js`:
>
> 1. **Bandeja de piezas** (panel en la parte inferior, `.panel-abajo`) con 4 piezas arrastrables: placa conductora base, material dieléctrico, placa conductora superior y fuente de diferencia de potencial (V) con cableado a luminarias.
> 2. **Drag & drop con encaje:** usa `alPresionar`, `alMover` y `alSoltar` (ya funcionan con mouse y touch). Mientras se arrastra, dibuja la pieza en `dibujar(ctx)` siguiendo el puntero. Las zonas de destino ya existen en `Salon.zonasSensor`: las 3 piezas del capacitor van en `techo` (centro en `x, y, z`) y la fuente en `fuente` (pared del fondo, junto al reloj). Convierte esas posiciones a pantalla con `Salon.aPantalla(x, y, z)` y detecta con un rectángulo invisible de unos 80 px alrededor. Si se suelta dentro, la pieza encaja con un destello verde; si no, regresa a la bandeja.
> 3. **Al encajar una pieza** solo pon `estado.sensor.base = true` (o `dielectrico`, `superior`, `fuente`). El salón ya la dibuja sola en el techo; no la vuelvas a dibujar.
> 4. **Orden físico obligatorio:** base → dieléctrico → superior → fuente. Si se intenta fuera de orden, muestra un mensaje educativo breve (ej. "Primero instala la placa base: el dieléctrico debe quedar entre las dos placas conductoras").
> 5. **Botón "Auto-ensamblar"** discreto (respaldo para el proyector) y, al tener las 4 piezas, un botón "Pasar a Fase 2: Calibración" que haga `desbloquear(2); irAFase(2);`.

---

## Fase 2 · Calibración electrostática — `js/fase2.js`

> **Tarea:** programa la Fase 2 en `fase2.js`:
>
> 1. **Panel de sliders** (`.panel-der`) que escriban en el estado compartido:
>    - Distancia entre placas `estado.d`: de 1 mm a 10 mm (guárdala en **metros**).
>    - Diferencia de potencial `estado.V`: de 5 V a 24 V.
>    - Potencia por lámpara `estado.P`: de 18 W a 60 W (muestra también el total con `fisica.potenciaTotal()`).
>    - Umbral de detección `estado.umbral`: permitividad relativa efectiva mínima, de 1.1 a 5.
>    Muestra en vivo **E = V/d** con `fisica.campo()` en V/m, con la sustitución numérica.
> 2. **Recuadro de zoom 2D** (corte lateral) dibujado en `dibujar(ctx)`: dos placas paralelas, el dieléctrico en medio y flechas de campo uniforme entre las placas. Su número, color o grosor dependen de E.
> 3. **Botón "Simular paso de alumno bajo el sensor":** al activarlo, en el recuadro aparece una silueta debajo de la placa inferior y las líneas del **campo de borde** (fringing field) se curvan hacia ella **de forma cualitativa**, porque el cuerpo humano tiene alta permitividad (εr ≈ 80, por ser mayormente agua) frente al aire (εr ≈ 1). Si la permitividad efectiva supera `estado.umbral`, pon `estado.personaDetectada = true`, `estado.lucesEncendidas = true` y muestra "PRESENCIA DETECTADA". Al quitar la silueta, `personaDetectada = false` y `lucesEncendidas = false`.
>    Ojo con la física: a voltaje fijo, E = V/d entre las placas **no cambia**; lo que se altera es el campo de borde fuera de ellas. No muestres que E = V/d cambia por la persona.
> 4. **Avance:** cuando el usuario haya hecho al menos una prueba de presencia exitosa, pon `estado.calibrado = true` y habilita el botón "Pasar a Fase 3: Simulación de jornada" (`desbloquear(3); irAFase(3);`).

---

## Fase 3 · Simulación de la jornada y HUD — `js/fase3.js`

> **Tarea:** programa la Fase 3 en `fase3.js`. El salón tiene 6 luminarias; la potencia total es `fisica.potenciaTotal()` (216 W por defecto: 6 × 36 W). **No escribas 216 a mano.**
>
> 1. **Alumnos en isométrico:** figuras estilizadas (cuerpo y cabeza con `Salon.caja` o círculos) que entran por `Salon.puerta`, caminan por los pasillos hasta un lugar de `Salon.lugares` (16 lugares), se quedan durante la clase y salen en distintos horarios (cambio de clase, hora libre, salida). Entrégalos con `objetosSalon()` como `[{ x, y, dibujar(ctx) }]` para que el salón los ordene por profundidad. En `dibujarPiso(ctx)` dibuja un círculo suave en el piso bajo `Salon.zonasSensor.techo` que indique la zona de cobertura del sensor.
> 2. **Control automático de luces:** si hay al menos un alumno dentro, `estado.lucesEncendidas = true`. Cuando el salón queda vacío, espera un retardo de **5 minutos simulados** y luego `estado.lucesEncendidas = false`.
> 3. **Reloj de jornada:** de 07:00 a 15:00 (8 h) usando `estado.minutos`. Velocidad normal: **1 segundo real = 2 minutos simulados** (la jornada dura 4 minutos). Botón **"Cámara rápida ×5"** para la presentación. Botones de pausa y reinicio.
> 4. **HUD en vivo** (`.panel-der` o dibujado en `dibujar(ctx)`):
>    - Hora simulada y número de alumnos dentro.
>    - E = V/d con los valores de la Fase 2 (`estado.V`, `estado.d`, `fisica.campo()`).
>    - W = P·t en **Joules y kWh**: energía si las luces estuvieran encendidas todo el día, energía real gastada con el sensor, energía ahorrada y % de ahorro.
>    (1 kWh = 3,600,000 J. Referencia: 216 W × 8 h = 1.728 kWh = 6,220,800 J.)
> 5. **Resumen final:** al llegar a las 15:00, muestra una tarjeta con los datos de la jornada (tiempo con luces encendidas, energías en J y kWh, % de ahorro y un ejemplo resuelto paso a paso con W = P·t) y guárdalos en `estado.resultados` para copiarlos al documento escrito.

---

## Regla de oro para GitHub
1. `git pull` antes de empezar a trabajar.
2. Solo cambien su `js/faseX.js`.
3. Si alguien necesita cambiar `main.js`, `salon.js`, `index.html` o `estilos.css`, avise al equipo primero.
4. Commits pequeños y seguido: `git add`, `git commit -m "Fase 2: sliders"`, `git push`.
