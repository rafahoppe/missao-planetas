/* Fase 1 — Floresta de samambaias.
   Medidas em "unidades de jogo": a tela tem 360 de altura e o chão fica em y = 290.
   "up" é a altura acima do chão. */
'use strict';
const Level = {
  target: 8,           // ovos que o ninho pede
  nestX: 4640,         // onde fica o ninho da mamãe
  end: 4980,           // fim do cenário
  // trechos de chão [início, fim]; entre eles há riachos para pular
  ground: [[-300, 760], [815, 1500], [1555, 2300], [2355, 3200], [3255, 4100], [4155, 5400]],
  rocks: [
    { x: 520, w: 34, h: 26 }, { x: 1400, w: 34, h: 26 }, { x: 2080, w: 34, h: 26 },
    { x: 2600, w: 34, h: 26 }, { x: 2760, w: 34, h: 26 }, { x: 3800, w: 34, h: 26 }
  ],
  // troncos suspensos: dá para subir neles segurando o dedo no pulo
  logs: [
    { x: 1000, w: 110, up: 66 },
    { x: 1700, w: 100, up: 66 }, { x: 1840, w: 110, up: 130 },
    { x: 2900, w: 120, up: 66 },
    { x: 3400, w: 100, up: 66 }, { x: 3540, w: 120, up: 130 }
  ],
  // ovos [x, up]
  eggs: [
    [260, 30], [537, 78], [787, 85], [1030, 96], [1075, 96], [1527, 85], [1730, 96], [1880, 160],
    [2097, 78], [2327, 85], [2617, 78], [2940, 96], [3430, 96], [3817, 78], [4127, 85], [4300, 30]
  ],
  // os três ossos escondidos [x, up]
  bones: [[1095, 98], [1300, 108], [3610, 162]]
};
