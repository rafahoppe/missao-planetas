/* As 40 fases e as 8 cartas de planetas.
   Peças: 0 Sol, 1 Terra, 2 Marte, 3 Lua, 4 Estrela, 5 Saturno.
   Metas: collect (juntar peças), score (pontos), ice (quebrar todo o gelo),
          rock (quebrar asteroides), rocket (soltar foguetes).
   "p" é a chance de vitória usada pelo simulador (tools/sim.js) para escolher
   o número de jogadas; jogadas e estrelas ficam em js/tuning.js. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    var t = null;
    try { t = require('./tuning.js'); } catch (e) { t = null; }
    module.exports = factory(t);
  } else root.Levels = factory(root.Tuning || null);
})(typeof self !== 'undefined' ? self : this, function (Tuning) {
  'use strict';

  function col(k, n) { return { t: 'collect', k: k, n: n }; }
  function pts(n) { return { t: 'score', n: n }; }
  function ice() { return { t: 'ice' }; }
  function rock(n) { return { t: 'rock', n: n }; }
  function rocket(n) { return { t: 'rocket', n: n }; }

  var list = [
    // Mundo 1 — Lua: juntar peças
    { kinds: 4, goals: [col(0, 8)] },
    { kinds: 4, goals: [col(1, 10)] },
    { kinds: 4, goals: [col(2, 12)] },
    { kinds: 4, goals: [col(3, 12)] },
    { kinds: 4, goals: [col(0, 10), col(1, 10)] },
    // Mundo 2 — Marte: pontos
    { kinds: 5, goals: [pts(400)] },
    { kinds: 5, goals: [pts(600)] },
    { kinds: 5, goals: [col(4, 12)] },
    { kinds: 5, goals: [pts(800)] },
    { kinds: 5, goals: [pts(700), col(2, 10)] },
    // Mundo 3 — Júpiter: foguete (4 iguais)
    { kinds: 4, goals: [rocket(1)], tut: 'rocket' },
    { kinds: 5, goals: [col(0, 15), col(3, 15)] },
    { kinds: 4, goals: [rocket(2)] },
    { kinds: 5, goals: [pts(1000)] },
    { kinds: 4, goals: [rocket(2), col(1, 15)] },
    // Mundo 4 — Saturno: gelo
    { kinds: 5, goals: [ice()], ice: 'mid4', tut: 'ice' },
    { kinds: 5, goals: [ice()], ice: 'center' },
    { kinds: 5, goals: [ice()], ice: 'midrow2' },
    { kinds: 5, goals: [ice()], ice: 'cols' },
    { kinds: 5, goals: [ice(), col(4, 10)], ice: 'center' },
    // Mundo 5 — Vênus: arco-íris (5 iguais)
    { kinds: 4, goals: [col(0, 20)], tut: 'rainbow' },
    { kinds: 5, goals: [pts(1200)] },
    { kinds: 6, goals: [col(5, 12)] },
    { kinds: 5, goals: [ice()], ice: 'ring' },
    { kinds: 5, goals: [pts(1500)] },
    // Mundo 6 — Mercúrio: metas combinadas
    { kinds: 5, goals: [col(1, 15), pts(900)] },
    { kinds: 5, goals: [ice(), col(2, 12)], ice: 'cols' },
    { kinds: 6, goals: [col(3, 12), col(4, 12), col(5, 12)] },
    { kinds: 5, goals: [rocket(2), pts(1000)] },
    { kinds: 5, goals: [ice(), pts(1200)], ice: 'middleRows' },
    // Mundo 7 — Urano: asteroides
    { kinds: 5, goals: [rock(4)], rocks: 4, tut: 'rock' },
    { kinds: 5, goals: [rock(6)], rocks: 6 },
    { kinds: 5, goals: [rock(6), col(0, 15)], rocks: 6 },
    { kinds: 5, goals: [rock(6), ice()], rocks: 6, ice: 'mid4' },
    { kinds: 5, goals: [rock(8), pts(1200)], rocks: 8 },
    // Mundo 8 — Netuno: mistura de tudo
    { kinds: 5, goals: [ice(), col(4, 12)], ice: 'cross' },
    { kinds: 5, goals: [rock(8), rocket(2)], rocks: 8 },
    { kinds: 6, goals: [col(0, 12), col(1, 12), col(2, 12), col(3, 12)] },
    { kinds: 4, goals: [ice()], ice: 'checker' },
    { kinds: 5, goals: [rock(8), ice(), pts(1500)], rocks: 8, ice: 'center' }
  ];

  list.forEach(function (lv, i) {
    var w = Math.floor(i / 5);
    lv.p = 0.95 - w * 0.03;
    lv.moves = Tuning ? Tuning.moves[i] : 20;
    lv.s2 = Tuning ? Tuning.s2[i] : 600;
    lv.s3 = Tuning ? Tuning.s3[i] : 1000;
  });

  var pieceNames = ['Sol', 'Terra', 'Marte', 'Lua', 'Estrela', 'Saturno'];

  // Cartas: uma por mundo. "ic" é o desenho de cada curiosidade.
  var cards = [
    { name: 'Lua', facts: [
      { ic: 'i-near', text: 'É a vizinha mais perto da Terra' },
      { ic: 'i-astro', text: 'Astronautas já andaram nela' },
      { ic: 'i-up', text: 'Lá você pula 6 vezes mais alto' }] },
    { name: 'Marte', facts: [
      { ic: 'p1', text: 'É o planeta vermelho' },
      { ic: 'i-mount', text: 'Tem o maior vulcão de todos os planetas' },
      { ic: 'i-robot', text: 'Robôs passeiam por lá' }] },
    { name: 'Júpiter', facts: [
      { ic: 'i-big', text: 'É o maior planeta de todos' },
      { ic: 'i-wind', text: 'Tem uma tempestade vermelha gigante' },
      { ic: 'i-cloud', text: 'É feito de gás, não dá para pisar' }] },
    { name: 'Saturno', facts: [
      { ic: 'i-ring', text: 'Tem anéis de gelo e pedra' },
      { ic: 'i-globe', text: 'Cabem mais de 700 Terras dentro dele' },
      { ic: 'i-water', text: 'É tão leve que boiaria na água' }] },
    { name: 'Vênus', facts: [
      { ic: 'i-hot', text: 'É o planeta mais quente' },
      { ic: 'i-star', text: 'Brilha muito forte no céu' },
      { ic: 'i-spin', text: 'Gira ao contrário da Terra' }] },
    { name: 'Mercúrio', facts: [
      { ic: 'i-small', text: 'É o menor planeta' },
      { ic: 'i-sun', text: 'É o mais perto do Sol' },
      { ic: 'i-cal', text: 'Um ano lá dura só 88 dias' }] },
    { name: 'Urano', facts: [
      { ic: 'i-spin', text: 'Gira deitado de lado' },
      { ic: 'i-cold', text: 'É gelado e azul bem clarinho' },
      { ic: 'i-ring', text: 'Tem anéis bem fininhos' }] },
    { name: 'Netuno', facts: [
      { ic: 'i-far', text: 'É o planeta mais longe do Sol' },
      { ic: 'i-wind', text: 'Tem os ventos mais fortes' },
      { ic: 'i-cold', text: 'Lá é muito, muito frio' }] }
  ];

  // Explicações faladas e desenhadas das novidades.
  var tuts = {
    rocket: 'Junte quatro iguais para ganhar um foguete! Ele limpa uma fila inteira.',
    ice: 'Tem gelo no tabuleiro! Junte peças em cima do gelo para quebrar.',
    rainbow: 'Junte cinco iguais para ganhar a peça arco-íris! Ela combina com qualquer uma.',
    rock: 'Cuidado com os asteroides! Junte peças ao lado deles para quebrar.'
  };

  return { list: list, cards: cards, tuts: tuts, pieceNames: pieceNames };
});
