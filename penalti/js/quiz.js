/* Gerador das contas. São 6 campeonatos (tipos de conta) com 4 partidas cada,
   e cada partida é um pouco mais difícil que a anterior.
   Cada pergunta sai assim:
     { text: '8 + 7 = ?', answer: 15, options: [15, 13, 16, 17], say: '8 mais 7', hint: {...} }
   "hint" descreve o desenho que explica a conta quando ele erra. */
'use strict';
(function (root) {
  const STAGES = [
    { name: 'Soma e subtração até 20', sample: '8 + 7' },
    { name: 'Número que falta', sample: '6 + ? = 13' },
    { name: 'Dezenas', sample: '20 + 30' },
    { name: 'Dobro e metade', sample: 'dobro de 6' },
    { name: 'Multiplicação', sample: '3 × 2' },
    { name: 'Sequências', sample: '2, 4, 6, ?' }
  ];
  const MATCHES = 4;   // partidas por campeonato
  const KICKS = 5;     // cobranças por partida

  const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const pick = arr => arr[ri(0, arr.length - 1)];
  function shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) { const j = ri(0, i); const t = arr[i]; arr[i] = arr[j]; arr[j] = t; }
    return arr;
  }

  /* ---------- Tipos de conta ---------- */
  function add(a, b) {
    const s = a + b;
    let hint;
    if (s <= 20 && a <= 10) hint = { t: 'add', a: a, b: b };
    else if (s <= 20) hint = { t: 'steps', lines: [(a - 10) + ' + ' + b + ' = ' + (a - 10 + b), '10 + ' + (a - 10 + b) + ' = ' + s] };
    else hint = { t: 'steps', lines: [a + ' + ' + b + ' = ' + s] };
    return { text: a + ' + ' + b + ' = ?', answer: s, say: a + ' mais ' + b, hint: hint, wrong: [Math.abs(a - b), s + 10, s - 10] };
  }
  function sub(c, b) {
    const hint = c <= 20 ? { t: 'sub', c: c, b: b } : { t: 'steps', lines: [c + ' − ' + b + ' = ' + (c - b)] };
    return { text: c + ' − ' + b + ' = ?', answer: c - b, say: c + ' menos ' + b, hint: hint, wrong: [c + b, c - b + 10, c - b - 10] };
  }
  function missing(a, b, form) {   // a + b = c, com um dos números escondido
    const c = a + b;
    if (form === 0) return { text: a + ' + ? = ' + c, answer: b, say: a + ' mais quanto é ' + c, hint: { t: 'add', a: a, b: b }, wrong: [c, a + c, a] };
    if (form === 1) return { text: '? + ' + b + ' = ' + c, answer: a, say: 'Quanto mais ' + b + ' é ' + c, hint: { t: 'add', a: a, b: b }, wrong: [c, b + c, b] };
    return { text: c + ' − ? = ' + a, answer: b, say: c + ' menos quanto é ' + a, hint: { t: 'sub', c: c, b: b }, wrong: [c, a + c, a] };
  }
  function withSteps(q, lines) { q.hint = { t: 'steps', lines: lines }; return q; }

  function tensOnly() {            // 20 + 30, 80 − 50
    if (ri(0, 1)) {
      const a = ri(1, 8), b = ri(1, 9 - a);
      return withSteps(add(a * 10, b * 10), [a + ' + ' + b + ' = ' + (a + b), a * 10 + ' + ' + b * 10 + ' = ' + (a + b) * 10]);
    }
    const a = ri(3, 10), b = ri(1, a - 1);
    return withSteps(sub(a * 10, b * 10), [a + ' − ' + b + ' = ' + (a - b), a * 10 + ' − ' + b * 10 + ' = ' + (a - b) * 10]);
  }
  function plusTens() {            // 34 + 20, 67 − 30
    const d = ri(1, 7), u = ri(1, 9), a = d * 10 + u;
    if (ri(0, 1)) {
      const t = ri(1, 9 - d);
      return withSteps(add(a, t * 10), [d * 10 + ' + ' + t * 10 + ' = ' + (d + t) * 10, (d + t) * 10 + ' + ' + u + ' = ' + (a + t * 10)]);
    }
    const dd = ri(2, 9), aa = dd * 10 + u, t = ri(1, dd - 1);
    return withSteps(sub(aa, t * 10), [dd * 10 + ' − ' + t * 10 + ' = ' + (dd - t) * 10, (dd - t) * 10 + ' + ' + u + ' = ' + (aa - t * 10)]);
  }
  function crossTen() {            // 47 + 5, 63 − 4
    if (ri(0, 1)) {
      const u = ri(4, 9), b = ri(11 - u, 9), a = ri(1, 8) * 10 + u, up = 10 - u;
      return withSteps(add(a, b), [a + ' + ' + up + ' = ' + (a + up), (a + up) + ' + ' + (b - up) + ' = ' + (a + b)]);
    }
    const u = ri(1, 5), b = ri(u + 1, 9), a = ri(2, 9) * 10 + u;
    return withSteps(sub(a, b), [a + ' − ' + u + ' = ' + (a - u), (a - u) + ' − ' + (b - u) + ' = ' + (a - b)]);
  }
  function twoDigits() {           // 36 + 12, sem "vai um"
    const ta = ri(1, 5), ua = ri(1, 4), tb = ri(1, 3), ub = ri(1, 5);
    return withSteps(add(ta * 10 + ua, tb * 10 + ub), [ta * 10 + ' + ' + tb * 10 + ' = ' + (ta + tb) * 10, ua + ' + ' + ub + ' = ' + (ua + ub)]);
  }

  function double(n) {
    let hint;
    if (n <= 10) hint = { t: 'add', a: n, b: n };
    else if (n % 10 === 0) hint = { t: 'steps', lines: [n / 10 + ' + ' + n / 10 + ' = ' + n / 5, n + ' + ' + n + ' = ' + 2 * n] };
    else { const d = Math.floor(n / 10) * 10, u = n % 10; hint = { t: 'steps', lines: [d + ' + ' + d + ' = ' + 2 * d, u + ' + ' + u + ' = ' + 2 * u] }; }
    return { text: 'dobro de ' + n + ' = ?', answer: 2 * n, say: 'Qual é o dobro de ' + n, hint: hint, wrong: [n + 2, n, 2 * n + 10] };
  }
  function half(n) {
    let hint;
    if (n <= 20) hint = { t: 'groups', rows: 2, cols: n / 2 };
    else if (n % 10 === 0) hint = { t: 'steps', lines: [n / 2 + ' + ' + n / 2 + ' = ' + n] };
    else { const d = Math.floor(n / 10) * 10, u = n % 10; hint = { t: 'steps', lines: ['metade de ' + d + ' = ' + d / 2, 'metade de ' + u + ' = ' + u / 2] }; }
    return { text: 'metade de ' + n + ' = ?', answer: n / 2, say: 'Qual é a metade de ' + n, hint: hint, wrong: [n * 2, n - 2, n / 2 + 10] };
  }
  function times(a, b) {
    if (ri(0, 1)) { const t = a; a = b; b = t; }
    return { text: a + ' × ' + b + ' = ?', answer: a * b, say: a + ' vezes ' + b, hint: { t: 'groups', rows: a, cols: b }, wrong: [a + b, a * (b + 1), a * (b - 1), (a + 1) * b] };
  }
  function sequence(start, step, len, hide) {
    const items = [];
    for (let i = 0; i < len; i++) items.push(start + step * i);
    const shown = items.map((v, i) => (i === hide ? '?' : v)).join(', ');
    return {
      text: shown, answer: items[hide], say: hide === len - 1 ? 'Qual é o próximo número?' : 'Qual número está faltando?',
      hint: { t: 'seq', items: items, step: step, hide: hide }, wrong: [items[hide] + step, items[hide] - step, items[hide] + 1, items[hide] - 1]
    };
  }

  /* ---------- Uma conta para o campeonato s, partida m ---------- */
  function make(s, m) {
    switch (s) {
      case 0: {
        const crossAdd = () => { const a = ri(3, 9); return add(a, ri(Math.max(2, 11 - a), 9)); };
        const crossSub = () => { const c = ri(11, 18); return sub(c, ri(c - 9, 9)); };
        if (m === 0) return crossAdd();
        if (m === 1) return crossSub();
        if (m === 2) return ri(0, 1) ? crossAdd() : crossSub();
        const k = ri(0, 3);
        if (k === 0) { const a = ri(11, 15); return add(a, ri(3, 20 - a)); }
        if (k === 1) return sub(ri(15, 20), ri(3, 9));
        return k === 2 ? crossAdd() : crossSub();
      }
      case 1: {
        const max = [10, 15, 20, 20][m], min = [6, 11, 11, 12][m];
        const c = ri(min, max), a = ri(2, Math.min(c - 2, 10)), b = c - a;
        const form = m === 0 ? 0 : m === 1 ? ri(0, 1) : ri(0, 2);
        return missing(Math.max(a, b) <= 10 && form !== 1 ? a : Math.min(a, b), Math.max(a, b) <= 10 && form !== 1 ? b : Math.max(a, b), form);
      }
      case 2:
        if (m === 0) return tensOnly();
        if (m === 1) return plusTens();
        if (m === 2) return crossTen();
        return pick([plusTens, crossTen, twoDigits, twoDigits])();
      case 3: {
        const bigHalf = [22, 24, 26, 28, 40, 42, 44, 46, 48, 60, 80, 100];
        if (m === 0) return double(ri(2, 10));
        if (m === 1) return half(2 * ri(2, 10));
        if (m === 2) return double(ri(0, 2) ? ri(11, 25) : pick([30, 40, 50]));
        const k = ri(0, 3);
        return k === 0 ? double(ri(6, 10)) : k === 1 ? half(2 * ri(5, 10)) : k === 2 ? double(ri(11, 25)) : half(pick(bigHalf));
      }
      case 4:
        if (m === 0) return times(2, ri(1, 10));
        if (m === 1) return times(pick([5, 10]), ri(1, 10));
        if (m === 2) return times(3, ri(1, 10));
        return times(pick([2, 3, 4, 5, 10]), ri(2, 10));
      default: {
        if (m === 0) { const st = pick([2, 5, 10]); return sequence(st * ri(1, 4), st, 4, 3); }
        if (m === 1) { const st = pick([3, 4]); return sequence(ri(1, 6), st, 4, 3); }
        if (m === 2) { const st = pick([1, 2, 5, 10]); return sequence(st * ri(6, 10), -st, 4, 3); }
        const st = pick([2, 3, 4, 5, 10]), hide = ri(1, 3);
        return ri(0, 1) ? sequence(ri(1, 9), st, 5, hide) : sequence(st * ri(6, 10), -st, 5, hide);
      }
    }
  }

  /* Três respostas erradas, mas parecidas com a certa (erros que uma criança faria). */
  function options(q) {
    const seen = {}; seen[q.answer] = true;
    const out = [];
    const take = list => shuffle(list).forEach(v => { if (out.length < 3 && v >= 0 && Number.isInteger(v) && !seen[v]) { seen[v] = true; out.push(v); } });
    take(q.wrong.slice(0, 2));
    take([q.answer + 1, q.answer - 1, q.answer + 2, q.answer - 2].concat(q.wrong.slice(2)));
    take([q.answer + 3, q.answer + 4, q.answer + 5, q.answer + 6]);
    return shuffle(out.concat([q.answer]));
  }

  /* As 5 contas de uma partida, sem repetir. */
  function makeMatch(s, m) {
    const list = [], texts = {};
    let guard = 0;
    while (list.length < KICKS && guard++ < 200) {
      const q = make(s, m);
      if (texts[q.text] && guard < 150) continue;
      texts[q.text] = true;
      q.options = options(q);
      delete q.wrong;
      list.push(q);
    }
    return list;
  }

  const api = { STAGES: STAGES, MATCHES: MATCHES, KICKS: KICKS, makeMatch: makeMatch };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Quiz = api;
})(typeof window !== 'undefined' ? window : this);
