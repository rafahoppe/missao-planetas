/* Simulador: joga cada fase centenas de vezes para
   escolher o número de jogadas e as pontuações de 2 e 3 estrelas.
   Uso: node tools/sim.js   (regrava planetas/js/tuning.js) */
'use strict';
const fs = require('fs');
const path = require('path');
const Engine = require('../planetas/js/engine.js');
const Levels = require('../planetas/js/levels.js');

const RUNS = 400;

function play(level, seed, moves) {
  const g = new Engine.Game(Object.assign({}, level, { moves: moves, s2: 1e9, s3: 1e9 }), seed);
  const r = Engine.rng(seed * 7 + 3);
  let used = 0;
  while (!g.over) {
    const ms = g.findMoves();
    if (!ms.length) break;
    // Metade das jogadas segue a dica, metade é ao acaso (como uma criança jogando).
    const m = r() < 0.5 ? g.bestMove() : ms[Math.floor(r() * ms.length)];
    g.swap(m.a[0], m.a[1], m.b[0], m.b[1]);
    used++;
  }
  return { won: g.over && g.goalsDone(), used: used, score: g.score };
}

function pct(arr, p) {
  const a = arr.slice().sort((x, y) => x - y);
  return a[Math.min(a.length - 1, Math.floor(a.length * p))];
}

const out = { moves: [], s2: [], s3: [] };
Levels.list.forEach((lv, i) => {
  const need = [];
  for (let s = 1; s <= RUNS; s++) need.push(play(lv, s * 131 + i, 300).used);
  const moves = Math.max(10, Math.min(40, Math.ceil(pct(need, lv.p) * 1.15) + 1));
  const scores = [];
  let wins = 0;
  for (let s = 1; s <= RUNS; s++) {
    const res = play(lv, s * 977 + i, moves);
    if (res.won) { wins++; scores.push(res.score); }
  }
  const s2 = Math.round(pct(scores, 0.35) / 50) * 50;
  const s3 = Math.max(s2 + 100, Math.round(pct(scores, 0.72) / 50) * 50);
  out.moves.push(moves); out.s2.push(s2); out.s3.push(s3);
  console.log('fase ' + String(i + 1).padStart(2) + '  jogadas ' + String(moves).padStart(2) +
    '  vitória ' + Math.round(100 * wins / RUNS) + '%  2★ ' + s2 + '  3★ ' + s3);
});

const body = '/* Gerado por tools/sim.js — não edite à mão. */\n' +
  '(function (root, factory) {\n' +
  "  if (typeof module === 'object' && module.exports) module.exports = factory();\n" +
  '  else root.Tuning = factory();\n' +
  "})(typeof self !== 'undefined' ? self : this, function () {\n" +
  '  return ' + JSON.stringify(out) + ';\n});\n';
fs.writeFileSync(path.join(__dirname, '..', 'planetas', 'js', 'tuning.js'), body);
console.log('planetas/js/tuning.js gravado');
