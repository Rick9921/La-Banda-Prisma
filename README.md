# La Banda Prisma — Ruta del Arrebol

Juego para Android (y navegador) en **pixel art 16-bit**, con **7 modos de juego distintos** encadenados en una historia con principio y final, más una **Ruta Infinita**, un **Desafío del Día**, tienda, trajes, récords y logros para jugar siempre.

**Jugar en el navegador:** https://rick9921.github.io/La-Banda-Prisma/
**Descargar el APK:** pestaña [Releases](https://github.com/Rick9921/La-Banda-Prisma/releases)

## La historia

El Barón Gris se robó los siete Prismas del Arrebol y el mundo se está quedando sin color. Nina, Tobi, Lula y Chispa (un perro robot) se suben a **La Cotorra**, su todoterreno descapotable, para recuperarlos uno por uno. Cada Prisma que recuperan le devuelve el color al mapa. Al final descubren por qué el Barón hizo lo que hizo... y la ruta sigue.

## Los 7 mundos (cada uno con su mecánica, sus banderas de control y su jefe)

| # | Mundo | Cámara | Mecánica | Jefe |
|---|-------|--------|----------|------|
| 1 | Costa Coral | Detrás del auto (pseudo-3D) | Manejo por la ruta del acantilado, esquivar barriles, subir amigos (curan) | La Aplanadora Gris: alcanzala con turbos y chocala 3 veces |
| 2 | Garganta Esmeralda | Lateral | Lianas con física de péndulo: mantené para agarrarte, soltá para volar | La Grúa Gris te persigue hasta la cascada final |
| 3 | Pueblo Escarcha | Lateral | Carrera de escape: doble salto, deslizar, huecos, chocolate caliente | El Sabueso Gris en los techos: juntá 3 campanas |
| 4 | Circuito Neón | Desde arriba | Carrera de karts de noche, derrape que carga turbo azul/naranja | Rueda Gris tira manchas de aceite en la última vuelta |
| 5 | Avenida del Derrumbe | Desde arriba | Esquivar chorros (estilo "bullet hell"), juntar latas de pintura | El Camión Hidrante: llená la barra y tirale globos de color |
| 6 | Plaza del Reloj | Lateral | Ritmo en 3 carriles: el pueblo canta y empuja el Muro de Escudos | Capitán Engranaje: estrofa más rápida |
| 7 | Bahía del Ocaso | Lateral | Surf en dupla: equilibrio, saltos en la cresta, giros, combos con Lula | El Nubarrón (dirigible del Barón): 3 arcoíris |

## Para jugar siempre
- **Ruta Infinita** (se desbloquea al terminar la historia): etapas cortas de mundos al azar, cada una más difícil; los corazones pasan de etapa en etapa y cada 3 etapas ganás uno.
- **Desafío del Día**: un mundo y 1 o 2 modificadores distintos cada día (más rápido, un solo corazón, monedas dobles...). Primera victoria del día: +50 monedas. Racha de días.
- **Tienda**: Tobi, Lula, Chispa y el Barón Gris como personajes jugables, 5 trajes por personaje.
- **Estrellas** (1 a 3 por mundo según los corazones que te quedan), **récords** y **24 logros**.

## Controles (táctiles)
Cada modo muestra sus botones en pantalla. En PC: flechas, Espacio/Z (acción), X (derrape), J/K/L (carriles de ritmo), Esc (pausa).

## Técnica
- HTML5 Canvas + JavaScript puro, sin librerías de juego. Resolución interna de 216 px de alto escalada en "pixel perfect".
- **Todo el arte, la música y los efectos se generan por código** (sprites, fondos con parallax, fuente pixel con acentos, chiptune con WebAudio). No usa ningún recurso externo.
- APK con Capacitor 6, compilado por GitHub Actions (`.github/workflows/android.yml`) con firma fija para poder actualizar encima.
- Web publicada con GitHub Pages (`.github/workflows/pages.yml`).

## Pruebas
- `npm test`: tests de lógica (historia, guardado, tienda, logros, Ruta Infinita, Desafío del Día, ritmo, péndulo).
- `npm run e2e`: con el juego servido en `localhost:8917`, recorre en Chrome sin pantalla, al tamaño del Galaxy S23 Ultra, la historia completa con toques reales, la Ruta Infinita, el Desafío del Día, la tienda, la pausa y la vista vertical, y saca capturas. Corre en cada compilación de GitHub Actions.

## Estructura
```
www/index.html        página del juego
www/js/logic.js       lógica pura (testeable): mundos, historia, guardado, tienda, logros, diarios
www/js/core.js        pantalla, entrada táctil, fuente pixel, guardado
www/js/audio.js       música y efectos chiptune
www/js/art.js         arte generado por código
www/js/game.js        escenas, HUD, diálogos, menús, historia, Ruta Infinita
www/js/modes/*.js     los 7 modos de juego
tests/                tests de lógica y de punta a punta
android-extra/        ajustes del proyecto Android (pantalla completa, horizontal, íconos)
```

Idea: Rick. Licencia MIT.
