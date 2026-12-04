# Sensor Capacitivo de Presencia — Simulador

Proyecto final de **Mecánica y Electromagnetismo** · ESCOM IPN · Grupo 1BM2
Profesora: Laura Muñoz Salazar

**Equipo**
- Martínez Calvillo Sofia Yoselyn
- Meza Bonilla Miguel Angel
- Librado Fierro Mariana
- Velázquez Reynoso Adrián

## Problema
Luminarias que se quedan encendidas en salones vacíos durante cambios de clase u horas libres.

## Solución
Videojuego web en 2.5D isométrico donde se arma, calibra y prueba un sensor capacitivo de presencia
que enciende y apaga las luces del salón, calculando la energía ahorrada con W = P · t.

## Cómo abrirlo
- Con VS Code: clic derecho en `index.html` → **Open with Live Server**
- O doble clic en `index.html`

## Estructura
```
index.html
css/estilos.css
js/salon.js   ← salón isométrico
js/fase1.js   ← armado del sensor (drag & drop)
js/fase2.js   ← calibración (sliders y campo E)
js/fase3.js   ← simulación de la jornada y HUD
js/main.js    ← arranque y ciclo del juego
```
