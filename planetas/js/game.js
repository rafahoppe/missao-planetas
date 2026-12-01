/* Telas do jogo: mapa, fase, janelas, sons e progresso salvo. */
(function () {
  'use strict';

  var E = window.Engine, LV = window.Levels.list, CARDS = window.Levels.cards, TUTS = window.Levels.tuts;
  var NAMES = window.Levels.pieceNames;
  var KEY = 'missao-planetas-v1';

  function $(id) { return document.getElementById(id); }
  function use(id, cls) { return '<svg class="' + (cls || '') + '" aria-hidden="true"><use href="#' + id + '"/></svg>'; }
  function fmt(n) { return n.toLocaleString('pt-BR'); }
  function wait(ms) { return new Promise(function (res) { setTimeout(res, ms); }); }

  /* ---------- Progresso salvo no aparelho ---------- */
  var save = (function () {
    try {
      var s = JSON.parse(localStorage.getItem(KEY));
      if (s && s.stars) return s;
    } catch (e) { /* sem progresso salvo */ }
    return null;
  })() || blank(true);

  function blank(sound) { return { stars: [], best: [], fails: [], seen: [], tut: {}, sound: sound, time: 0, plays: 0 }; }

  function persist() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* armazenamento indisponível */ } }
  function current() { var n = 0; while (n < LV.length && save.stars[n] > 0) n++; return n; }
  function cardOpen(w) { return save.stars[w * 5 + 4] > 0; }

  /* ---------- Sons (gerados na hora, sem arquivos) ---------- */
  var actx = null;
  function tone(freq, dur, type, vol, when, slideTo) {
    if (!save.sound) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      if (actx.state === 'suspended') actx.resume();
      var t = actx.currentTime + (when || 0), o = actx.createOscillator(), g = actx.createGain();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(freq, t);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
      g.gain.setValueAtTime(vol || 0.15, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(g); g.connect(actx.destination);
      o.start(t); o.stop(t + dur + 0.02);
    } catch (e) { /* sem áudio */ }
  }
  var SCALE = [523, 587, 659, 784, 880, 988, 1047];
  var sfx = {
    tap: function () { tone(520, 0.07, 'triangle', 0.1); },
    swap: function () { tone(380, 0.1, 'sine', 0.12, 0, 560); },
    nope: function () { tone(220, 0.14, 'square', 0.05, 0, 160); },
    match: function (n) { var f = SCALE[Math.min(n - 1, 6)]; tone(f, 0.16, 'triangle', 0.16); tone(f * 1.5, 0.2, 'sine', 0.08, 0.05); },
    rocket: function () { tone(300, 0.35, 'sawtooth', 0.07, 0, 1400); },
    rainbow: function () { [523, 659, 784, 1047].forEach(function (f, i) { tone(f, 0.25, 'triangle', 0.12, i * 0.07); }); },
    star: function (i) { tone(784 + i * 200, 0.25, 'triangle', 0.15); },
    win: function () { [523, 659, 784, 1047].forEach(function (f, i) { tone(f, 0.25, 'triangle', 0.13, i * 0.1); }); },
    lose: function () { [392, 330, 262].forEach(function (f, i) { tone(f, 0.3, 'sine', 0.12, i * 0.18); }); }
  };

  /* ---------- Música de fundo (melodia própria, tocada pelo sintetizador) ---------- */
  var N = { F2: 87.31, G2: 98, A2: 110, C3: 130.81, F3: 174.61, G3: 196, A3: 220, B3: 246.94, C4: 261.63, D4: 293.66, E4: 329.63,
    G4: 392, A4: 440, C5: 523.25, D5: 587.33, E5: 659.25, G5: 783.99 };
  // 8 compassos de 8 tempos curtos; "-" é pausa.
  var MELODY = ('E5 - G5 - E5 - C5 - ' + 'A4 - C5 - E5 - C5 - ' + 'A4 - C5 - A4 - G4 - ' + 'G4 - D5 - G4 - D5 - ' +
    'E5 G5 E5 - C5 - G4 - ' + 'A4 C5 E5 - C5 - A4 - ' + 'C5 - A4 - C5 D5 E5 - ' + 'D5 - - - G4 - - -').split(' ');
  var CHORDS = [['C3', 'C4', 'E4', 'G4'], ['A2', 'A3', 'C4', 'E4'], ['F2', 'F3', 'A3', 'C4'], ['G2', 'G3', 'B3', 'D4']];
  var STEP = 0.3125;
  var music = { timer: null, next: 0, step: 0, gain: null };

  function mnote(freq, t, dur, type, vol) {
    var o = actx.createOscillator(), g = actx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(music.gain);
    o.start(t); o.stop(t + dur + 0.05);
  }

  function musicTick() {
    while (music.next < actx.currentTime + 0.4) {
      var i = music.step, t = music.next, bar = Math.floor(i / 8), ch = CHORDS[bar % 4];
      if (MELODY[i] !== '-') mnote(N[MELODY[i]], t, STEP * 1.8, 'triangle', 0.05);
      if (i % 8 === 0) {
        mnote(N[ch[1]], t, STEP * 8, 'sine', 0.014);
        mnote(N[ch[2]], t, STEP * 8, 'sine', 0.014);
        mnote(N[ch[3]], t, STEP * 8, 'sine', 0.014);
      }
      if (i % 4 === 0) mnote(N[ch[0]], t, STEP * 3, 'sine', 0.06);
      music.next += STEP;
      music.step = (i + 1) % MELODY.length;
    }
  }

  // Liga ou desliga a música conforme o som, a preferência dos pais e se o jogo está visível.
  function syncMusic() {
    var want = save.sound && save.music !== false && !document.hidden;
    try {
      if (want && !music.timer) {
        actx = actx || new (window.AudioContext || window.webkitAudioContext)();
        if (actx.state === 'suspended') actx.resume();
        if (!music.gain) { music.gain = actx.createGain(); music.gain.connect(actx.destination); }
        music.gain.gain.cancelScheduledValues(actx.currentTime);
        music.gain.gain.setValueAtTime(1, actx.currentTime);
        music.next = actx.currentTime + 0.08;
        music.timer = setInterval(musicTick, 100);
      } else if (!want && music.timer) {
        clearInterval(music.timer);
        music.timer = null;
        music.gain.gain.setTargetAtTime(0, actx.currentTime, 0.05);
      }
    } catch (e) { /* sem áudio */ }
  }

  // Abaixa a música enquanto a voz lê uma carta.
  function duck(low) {
    try { if (music.gain && music.timer) music.gain.gain.setTargetAtTime(low ? 0.2 : 1, actx.currentTime, 0.15); } catch (e) { /* nada */ }
  }

  function speak(text) {
    try {
      var ss = window.speechSynthesis;
      if (!ss) return;
      ss.cancel();
      var u = new SpeechSynthesisUtterance(text);
      u.lang = 'pt-BR'; u.rate = 0.9; u.pitch = 1.1;
      var vs = ss.getVoices().filter(function (v) { return /^pt/i.test(v.lang); });
      var v = vs.filter(function (x) { return /BR/i.test(x.lang); })[0] || vs[0];
      if (v) u.voice = v;
      u.onend = u.onerror = function () { duck(false); };
      duck(true);
      ss.speak(u);
    } catch (e) { /* sem voz no aparelho */ }
  }
  function stopSpeak() { duck(false); try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) { /* nada */ } }

  function soundIcons() {
    var h = use(save.sound ? 'i-sound' : 'i-mute', 'line');
    $('btnSound').innerHTML = h; $('btnSoundMap').innerHTML = h;
    var label = save.sound ? 'Som ligado' : 'Som desligado';
    $('btnSound').setAttribute('aria-label', label); $('btnSoundMap').setAttribute('aria-label', label);
  }
  function toggleSound() { save.sound = !save.sound; persist(); soundIcons(); if (!save.sound) stopSpeak(); else sfx.tap(); syncMusic(); }

  function show(id) {
    $('map').classList.toggle('hidden', id !== 'map');
    $('game').classList.toggle('hidden', id !== 'game');
  }

  /* ---------- Mapa ---------- */
  function renderMap() {
    var inner = $('mapInner'), cur = current(), items = [], i;
    for (i = 0; i < LV.length; i++) {
      items.push({ lv: i });
      if (i % 5 === 4) items.push({ pl: (i - 4) / 5 });
    }
    var SP = 96, H = items.length * SP + 260, d = '', prev = null, curY = 0, html;
    items.forEach(function (it, j) {
      it.x = Math.round((50 + 28 * Math.sin(j * 0.85)) * 10) / 10;
      it.y = H - 190 - j * SP;
      if (!prev) d = 'M' + it.x + ' ' + it.y;
      else { var my = (prev.y + it.y) / 2; d += ' C' + prev.x + ' ' + my + ' ' + it.x + ' ' + my + ' ' + it.x + ' ' + it.y; }
      prev = it;
    });
    html = '<svg class="path" viewBox="0 0 100 ' + H + '" preserveAspectRatio="none" aria-hidden="true"><path d="' + d +
      '" fill="none" stroke="#5B66C9" stroke-width="5" stroke-linecap="round" stroke-dasharray="1 14" vector-effect="non-scaling-stroke"/></svg>' +
      '<div class="earth"><i style="left:60px;top:40px;width:130px;height:70px"></i><i style="left:240px;top:24px;width:110px;height:56px"></i></div>';
    items.forEach(function (it) {
      var pos = 'left:' + it.x + '%;top:' + it.y + 'px';
      if (it.lv !== undefined) {
        var n = it.lv, st = save.stars[n] || 0;
        if (n < cur) {
          html += '<button class="node done" data-lv="' + n + '" style="' + pos + '" aria-label="Fase ' + (n + 1) + ', ' + st + ' de 3 estrelas">' + (n + 1) + '</button>' +
            '<div class="nodeStars" style="left:' + it.x + '%;top:' + (it.y + 34) + 'px">' +
            use('star', st >= 1 ? 'on' : '') + use('star', st >= 2 ? 'on' : '') + use('star', st >= 3 ? 'on' : '') + '</div>';
        } else if (n === cur) {
          curY = it.y;
          html += '<button class="node current" data-lv="' + n + '" style="' + pos + '" aria-label="Fase ' + (n + 1) + ', jogar agora">' + (n + 1) + '</button>' +
            '<svg class="ship" style="' + pos + '" aria-hidden="true"><use href="#rocket"/></svg>';
        } else {
          html += '<div class="node locked" style="' + pos + '" role="img" aria-label="Fase ' + (n + 1) + ', trancada">' + use('i-lock', 'line') + '</div>';
        }
      } else {
        var w = it.pl, name = CARDS[w].name;
        if (cardOpen(w)) {
          var fresh = !save.seen[w];
          html += '<button class="planet' + (fresh ? ' fresh' : '') + '" data-card="' + w + '" style="' + pos + '" aria-label="Carta: ' + name + '">' +
            use('p' + w) + '<span class="tag">' + use(fresh ? 'i-cards' : 'i-check', 'line') + '</span></button>';
          if (fresh && !curY) curY = it.y;
        } else {
          html += '<div class="planet locked" style="' + pos + '" role="img" aria-label="Carta trancada: ' + name + '">' + use('i-lock', 'line') + '</div>';
        }
      }
    });
    inner.style.height = H + 'px';
    inner.style.overflow = 'hidden';
    inner.innerHTML = html;
    var total = 0, cards = 0;
    for (i = 0; i < LV.length; i++) total += save.stars[i] || 0;
    for (i = 0; i < CARDS.length; i++) if (cardOpen(i)) cards++;
    $('starTotal').textContent = total;
    $('starTotalWrap').setAttribute('aria-label', total + ' estrelas');
    $('cardTotal').textContent = cards + '/' + CARDS.length;
    var sc = $('mapScroll');
    sc.scrollTop = (curY || 0) - sc.clientHeight / 2;
  }

  /* ---------- Fase ---------- */
  var game = null, lvIdx = 0, pieces = {}, cellEls = [], busy = false, sel = null, drag = null, hintTimer = null, cellSize = 52;

  function pos(el, r, c) { el.style.setProperty('--r', r); el.style.setProperty('--c', c); }

  function pieceHtml(p) {
    if (p.kind === E.ROCK) return use('rock', 'main');
    if (p.kind === E.RAINBOW) return use('rainbow', 'main');
    return use('k' + p.kind, 'main') + (p.sp ? use('rocket', 'badge ' + (p.sp === 'H' ? 'h' : 'v')) : '');
  }

  function mkPiece(p, r, c) {
    var d = document.createElement('div');
    d.className = 'piece' + (p.kind === E.RAINBOW ? ' rainbow special' : p.sp ? ' special' : '');
    d.innerHTML = pieceHtml(p);
    pos(d, r, c);
    pieces[p.id] = d;
    $('pieces').appendChild(d);
    return d;
  }

  function drawPieces(cls) {
    $('pieces').innerHTML = '';
    pieces = {};
    for (var r = 0; r < E.ROWS; r++) for (var c = 0; c < E.COLS; c++) {
      var d = mkPiece(game.grid[r][c], r, c);
      if (cls) d.classList.add(cls);
    }
  }

  function buildBoard() {
    var h = '';
    for (var r = 0; r < E.ROWS; r++) for (var c = 0; c < E.COLS; c++) {
      h += '<div class="cell' + (game.ice[r][c] ? ' ice' : '') + '" style="--r:' + r + ';--c:' + c + '"><i></i></div>';
    }
    $('cells').innerHTML = h;
    cellEls = Array.prototype.slice.call($('cells').children);
    $('fx').innerHTML = '';
    drawPieces();
  }

  function layout() {
    if (!game) return;
    var w = $('boardWrap'), cs = getComputedStyle(w);
    var aw = w.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - 12;
    var ah = w.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - 12;
    cellSize = Math.max(24, Math.floor(Math.min(aw / E.COLS, ah / E.ROWS, 84)));
    var b = $('board');
    b.style.setProperty('--cell', cellSize + 'px');
    b.style.width = cellSize * E.COLS + 'px';
    b.style.height = cellSize * E.ROWS + 'px';
  }

  function goalIcon(g) {
    if (g.t === 'collect') return use('k' + g.k);
    if (g.t === 'score') return use('star', 'gold');
    if (g.t === 'ice') return use('icecube');
    if (g.t === 'rock') return use('rock');
    return use('rocket');
  }
  function goalLabel(g) {
    if (g.t === 'collect') return 'Juntar ' + NAMES[g.k];
    if (g.t === 'score') return 'Fazer pontos';
    if (g.t === 'ice') return 'Quebrar o gelo';
    if (g.t === 'rock') return 'Quebrar asteroides';
    return 'Soltar foguetes';
  }

  function renderHud() {
    var gs = game.level.goals, h = '';
    gs.forEach(function (g, i) {
      h += '<div class="goal' + (gs.length >= 3 ? ' small' : '') + '" id="goal' + i + '" role="img" aria-label="' + goalLabel(g) + '">' + goalIcon(g) + '<span></span></div>';
    });
    $('goals').innerHTML = h;
    var max = game.level.s3 * 1.15;
    $('mark1').style.left = (game.level.s2 * 0.4 / max * 100) + '%';
    $('mark2').style.left = (game.level.s2 / max * 100) + '%';
    $('mark3').style.left = (game.level.s3 / max * 100) + '%';
    updateHud(game.snap());
  }

  function updateHud(snap) {
    var gs = game.level.goals;
    gs.forEach(function (g, i) {
      var el = $('goal' + i), left = Math.max(0, game.target(g) - snap.prog[i]);
      if (!el) return;
      if (left === 0) {
        if (!el.classList.contains('done')) {
          el.classList.add('done');
          el.lastChild.outerHTML = '<span class="ok">' + use('i-check', 'line') + '</span>';
        }
      } else el.lastChild.textContent = fmt(left);
    });
    $('moves').textContent = snap.moves;
    $('moves').parentNode.classList.toggle('low', snap.moves <= 3);
    $('score').textContent = fmt(snap.score);
    var lv = game.level, max = lv.s3 * 1.15;
    $('barFill').style.width = Math.min(100, snap.score / max * 100) + '%';
    $('mark1').classList.toggle('on', snap.score >= lv.s2 * 0.4);
    $('mark2').classList.toggle('on', snap.score >= lv.s2);
    $('mark3').classList.toggle('on', snap.score >= lv.s3);
  }

  function startLevel(i) {
    var base = LV[i], extra = Math.min(save.fails[i] || 0, 5) * 2;   // uma ajudinha depois de cada tentativa perdida
    var lv = Object.assign({}, base, { moves: base.moves + extra });
    lvIdx = i;
    save.plays = (save.plays || 0) + 1;
    persist();
    game = new E.Game(lv, ((Date.now() ^ (i * 7919)) >>> 0) || 1);
    closeModal();
    show('game');
    $('lvlLabel').textContent = i + 1;
    $('lvlLabel').setAttribute('aria-label', 'Fase ' + (i + 1));
    busy = false; sel = null; drag = null;
    layout();
    buildBoard();
    renderHud();
    if (base.tut && !save.tut[base.tut]) showTut(base.tut);
    else armHint();
  }

  function goMap() {
    clearHint();
    closeModal();
    game = null;
    show('map');
    renderMap();
  }

  /* ---------- Efeitos ---------- */
  function fx(cls, text) {
    var d = document.createElement('div');
    d.className = cls;
    if (text) d.textContent = text;
    $('fx').appendChild(d);
    setTimeout(function () { d.remove(); }, 900);
    return d;
  }

  var H = {
    swap: async function (e) {
      pos(pieces[e.ida], e.a[0], e.a[1]);
      pos(pieces[e.idb], e.b[0], e.b[1]);
      sfx.swap();
      $('moves').textContent = e.moves;
      await wait(210);
    },
    nope: async function (e) {
      pos(pieces[e.ida], e.b[0], e.b[1]);
      pos(pieces[e.idb], e.a[0], e.a[1]);
      await wait(190);
      sfx.nope();
      pos(pieces[e.ida], e.a[0], e.a[1]);
      pos(pieces[e.idb], e.b[0], e.b[1]);
      await wait(200);
    },
    clear: async function (e) {
      var rocket = false, bow = false, sr = 0, sc = 0;
      e.beams.forEach(function (b) {
        if (b.dir === 'R') { fx('flash'); bow = true; }
        else {
          var d = fx('beam ' + (b.dir === 'H' ? 'h' : 'v'));
          d.style.setProperty('--r', b.r); d.style.setProperty('--c', b.c);
          rocket = true;
        }
      });
      e.cells.forEach(function (c) {
        if (pieces[c.id]) pieces[c.id].classList.add('pop');
        sr += c.r; sc += c.c;
      });
      e.ice.forEach(function (rc) { cellEls[rc[0] * E.COLS + rc[1]].classList.remove('ice'); });
      if (bow) sfx.rainbow(); else if (rocket) sfx.rocket();
      sfx.match(e.cascade);
      if (e.cells.length) {
        var f = fx('float', '+' + e.gained);
        f.style.left = ((sc / e.cells.length + 0.5) * cellSize) + 'px';
        f.style.top = ((sr / e.cells.length + 0.5) * cellSize) + 'px';
      }
      if (e.cascade >= 2) {
        var k = fx('float combo', 'x' + e.cascade);
        k.style.left = '50%'; k.style.top = '38%';
      }
      await wait(240);
      e.cells.forEach(function (c) {
        if (pieces[c.id]) { pieces[c.id].remove(); delete pieces[c.id]; }
      });
      e.made.forEach(function (m) { mkPiece(m.piece, m.r, m.c).classList.add('born'); });
      updateHud(e.snap);
    },
    fall: async function (e) {
      var fresh = e.spawned.map(function (s) {
        var d = mkPiece(s.piece, s.from, s.c);
        d.classList.add('notrans');
        return d;
      });
      void $('pieces').offsetWidth;   // aplica a posição inicial antes de animar a queda
      e.moved.forEach(function (m) { if (pieces[m.id]) pos(pieces[m.id], m.r, m.c); });
      e.spawned.forEach(function (s, i) { fresh[i].classList.remove('notrans'); pos(fresh[i], s.r, s.c); });
      await wait(250);
    },
    shuffle: async function () {
      Object.keys(pieces).forEach(function (id) { pieces[id].style.animation = 'shuffleOut .25s forwards'; });
      await wait(280);
      drawPieces('born');
      await wait(380);
    },
    end: async function (e) {
      await wait(450);
      if (e.won) win(e); else lose();
    }
  };

  async function play(ev) {
    var g = game;
    busy = true;
    clearHint();
    setSel(null);
    for (var i = 0; i < ev.length; i++) {
      if (game !== g) return;
      await H[ev[i].t](ev[i]);
    }
    if (game !== g) return;
    busy = false;
    if (!game.over) armHint();
  }

  /* ---------- Toque ---------- */
  function cellAt(e) {
    var rect = $('pieces').getBoundingClientRect();
    var c = Math.floor((e.clientX - rect.left) / cellSize), r = Math.floor((e.clientY - rect.top) / cellSize);
    if (r < 0 || c < 0 || r >= E.ROWS || c >= E.COLS) return null;
    return { r: r, c: c };
  }

  function setSel(s) {
    if (sel && game) {
      var p = game.grid[sel.r][sel.c];
      if (p && pieces[p.id]) pieces[p.id].classList.remove('sel');
    }
    sel = s;
    if (s) {
      var q = game.grid[s.r][s.c];
      if (q && pieces[q.id]) pieces[q.id].classList.add('sel');
    }
  }

  function attempt(r1, c1, r2, c2) {
    var ev = game.swap(r1, c1, r2, c2);
    if (!ev) { armHint(); return; }
    play(ev);
  }

  function tap(r, c) {
    var p = game.grid[r][c];
    if (!p || p.kind === E.ROCK) { setSel(null); armHint(); return; }
    if (sel && Math.abs(sel.r - r) + Math.abs(sel.c - c) === 1) {
      var s = sel;
      setSel(null);
      attempt(s.r, s.c, r, c);
      return;
    }
    if (sel && sel.r === r && sel.c === c) setSel(null);
    else { setSel({ r: r, c: c }); sfx.tap(); }
    armHint();
  }

  var board = $('board');
  board.addEventListener('pointerdown', function (e) {
    if (busy || !game || game.over) return;
    var p = cellAt(e);
    if (!p) return;
    drag = { r: p.r, c: p.c, x: e.clientX, y: e.clientY };
    clearHint();
    try { board.setPointerCapture(e.pointerId); } catch (err) { /* sem captura */ }
    e.preventDefault();
  });
  board.addEventListener('pointermove', function (e) {
    if (!drag || busy) return;
    var dx = e.clientX - drag.x, dy = e.clientY - drag.y, th = cellSize * 0.33;
    if (Math.abs(dx) < th && Math.abs(dy) < th) return;
    var d = drag, dr = 0, dc = 0;
    drag = null;
    if (Math.abs(dx) > Math.abs(dy)) dc = dx > 0 ? 1 : -1; else dr = dy > 0 ? 1 : -1;
    setSel(null);
    attempt(d.r, d.c, d.r + dr, d.c + dc);
  });
  board.addEventListener('pointerup', function () {
    if (!drag) return;
    var d = drag;
    drag = null;
    if (!busy && game && !game.over) tap(d.r, d.c);
  });
  board.addEventListener('pointercancel', function () { drag = null; });

  /* ---------- Dica ---------- */
  function clearHint() {
    clearTimeout(hintTimer);
    var hs = document.querySelectorAll('.piece.hint'), i;
    for (i = 0; i < hs.length; i++) hs[i].classList.remove('hint');
    var hand = document.querySelector('.hand');
    if (hand) hand.remove();
  }
  function armHint() {
    clearHint();
    if (!game || game.over) return;
    hintTimer = setTimeout(showHint, lvIdx < 2 ? 1800 : 5000);
  }
  function showHint() {
    if (busy || !game || game.over || !$('modal').classList.contains('hidden')) return;
    var m = game.bestMove();
    if (!m) return;
    [m.a, m.b].forEach(function (rc) {
      var p = game.grid[rc[0]][rc[1]];
      if (p && pieces[p.id]) pieces[p.id].classList.add('hint');
    });
    if (lvIdx < 3) {
      var h = document.createElement('div');
      h.className = 'hand';
      h.innerHTML = use('i-hand', 'line');
      $('fx').appendChild(h);
      var from = 'translate(' + ((m.a[1] + 0.3) * cellSize) + 'px,' + ((m.a[0] + 0.35) * cellSize) + 'px)';
      var to = 'translate(' + ((m.b[1] + 0.3) * cellSize) + 'px,' + ((m.b[0] + 0.35) * cellSize) + 'px)';
      h.style.transform = from;
      if (h.animate) h.animate([{ transform: from }, { transform: from, offset: 0.2 }, { transform: to, offset: 0.8 }, { transform: to }],
        { duration: 1400, iterations: Infinity });
    }
  }

  /* ---------- Janelas ---------- */
  function openModal(html, cls) {
    var b = $('modalBox');
    b.className = cls || '';
    b.innerHTML = html;
    $('modal').classList.remove('hidden');
    b.scrollTop = 0;
  }
  function closeModal() { $('modal').classList.add('hidden'); stopSpeak(); }
  function btn(act, icon, label, cls, arg) {
    return '<button class="btn ' + (cls || '') + '" data-act="' + act + '"' + (arg !== undefined ? ' data-arg="' + arg + '"' : '') +
      ' aria-label="' + label + '">' + use(icon, 'line' + (cls === 'gold' ? ' dark' : '')) + '</button>';
  }

  function win(e) {
    var i = lvIdx, prevBest = save.best[i] || 0;
    save.stars[i] = Math.max(save.stars[i] || 0, e.stars);
    save.best[i] = Math.max(prevBest, e.score);
    persist();
    $('score').textContent = fmt(e.score);
    var titles = ['', 'Boa!', 'Muito bem!', 'Incrível!'];
    openModal('<div class="bigstars" role="img" aria-label="' + e.stars + ' de 3 estrelas">' + use('star') + use('star') + use('star') + '</div>' +
      '<h1>' + titles[e.stars] + '</h1><div class="points">' + fmt(e.score) + '</div>' +
      (prevBest > 0 && e.score > prevBest ? '<div class="record">' + use('i-trophy', 'line cyan') + 'Novo recorde</div>' : '') +
      '<div class="btns">' + btn('replay', 'i-replay', 'Jogar de novo') + btn('next', 'i-play', 'Próxima fase', 'main') + btn('map', 'i-map', 'Voltar ao mapa') + '</div>');
    sfx.win();
    var svgs = $('modalBox').querySelectorAll('.bigstars svg');
    for (var n = 0; n < e.stars; n++) (function (k) {
      setTimeout(function () { if (svgs[k].isConnected) { svgs[k].classList.add('on'); sfx.star(k); } }, 500 + k * 350);
    })(n);
  }

  function lose() {
    save.fails[lvIdx] = (save.fails[lvIdx] || 0) + 1;
    persist();
    sfx.lose();
    openModal('<svg class="cardArt" style="width:110px;height:110px" aria-hidden="true"><use href="#rocket"/></svg>' +
      '<h1>Quase!</h1><div class="tutText">Vamos tentar de novo?</div>' +
      '<div class="btns">' + btn('map', 'i-map', 'Voltar ao mapa') + btn('replay', 'i-replay', 'Tentar de novo', 'main') + '</div>');
  }

  function pauseMenu() {
    if (busy || !game || game.over) return;
    clearHint();
    openModal('<h1>Fase ' + (lvIdx + 1) + '</h1><div class="btns">' + btn('map', 'i-map', 'Voltar ao mapa') +
      btn('resume', 'i-play', 'Continuar jogando', 'main') + btn('replay', 'i-replay', 'Recomeçar a fase') + '</div>');
  }

  function cardText(w) {
    var c = CARDS[w];
    return c.name + '. ' + c.facts.map(function (f) { return f.text; }).join('. ') + '.';
  }

  function showCard(w, after) {
    var c = CARDS[w], fresh = !save.seen[w], dots = '';
    save.seen[w] = true;
    persist();
    for (var i = 0; i < CARDS.length; i++) dots += '<i class="' + (i === w ? 'on' : '') + '"></i>';
    openModal((fresh ? '<h2>' + use('i-star', 'line') + 'Carta nova!</h2>' : '') +
      '<svg class="cardArt" role="img" aria-label="' + c.name + '"><use href="#p' + w + '"/></svg>' +
      '<div class="cardName">' + c.name + '</div><div class="facts">' +
      c.facts.map(function (f) {
        return '<div class="fact"><span class="ic">' + use(f.ic, f.ic.charAt(0) === 'i' ? 'line' : '') + '</span><span>' + f.text + '</span></div>';
      }).join('') + '</div><div class="dots" role="img" aria-label="Carta ' + (w + 1) + ' de ' + CARDS.length + '">' + dots + '</div>' +
      '<div class="btns">' + btn('speak', 'i-sound', 'Ouvir a carta', 'gold', w) + btn('cardClose', 'i-arrow', 'Continuar', 'main', after) + '</div>', 'card');
    if (save.sound) speak(cardText(w));
  }

  function showAlbum() {
    var h = '<h2>' + use('i-cards', 'line cyan') + 'Cartas</h2><div class="album">';
    CARDS.forEach(function (c, w) {
      h += cardOpen(w)
        ? '<button data-act="card" data-arg="' + w + '" aria-label="Carta: ' + c.name + '">' + use('p' + w) + c.name + '</button>'
        : '<button class="locked" disabled aria-label="Carta trancada">' + use('i-lock', 'line') + '</button>';
    });
    openModal(h + '</div><div class="btns">' + btn('close', 'i-close', 'Fechar') + '</div>');
  }

  /* ---------- Painel dos pais ---------- */
  // Conta o tempo só enquanto uma fase está aberta e a tela está visível.
  setInterval(function () {
    if (!game || document.hidden) return;
    save.time = (save.time || 0) + 1;
    if (save.time % 15 === 0) persist();
  }, 1000);

  var gateAnswer = 0;
  function showGate() {
    var a = 3 + Math.floor(Math.random() * 7), b = 3 + Math.floor(Math.random() * 7), opts = [a * b];
    gateAnswer = a * b;
    while (opts.length < 4) {
      var v = gateAnswer + (Math.floor(Math.random() * 13) - 6);
      if (v > 0 && opts.indexOf(v) < 0) opts.push(v);
    }
    opts.sort(function () { return Math.random() - 0.5; });
    openModal('<h2>' + use('i-parents', 'line') + 'Só para adultos</h2><div class="tutText">Quanto é ' + a + ' × ' + b + '?</div><div class="answers">' +
      opts.map(function (o) { return '<button class="tbtn" data-act="gate" data-arg="' + o + '">' + o + '</button>'; }).join('') +
      '</div><div class="btns">' + btn('close', 'i-close', 'Fechar') + '</div>');
  }

  function playTime() {
    var m = Math.round((save.time || 0) / 60), h = Math.floor(m / 60);
    return h ? h + ' h ' + (m % 60) + ' min' : m + ' min';
  }

  function showParents(confirming) {
    var done = current(), stars = 0, cards = 0, fails = 0, hard = -1, i;
    for (i = 0; i < LV.length; i++) {
      stars += save.stars[i] || 0;
      fails += save.fails[i] || 0;
      if ((save.fails[i] || 0) > 0 && (hard < 0 || save.fails[i] > save.fails[hard])) hard = i;
    }
    for (i = 0; i < CARDS.length; i++) if (cardOpen(i)) cards++;
    function stat(v, label) { return '<div class="stat"><b>' + v + '</b><span>' + label + '</span></div>'; }
    openModal('<h2>' + use('i-parents', 'line') + 'Painel dos pais</h2><div class="stats">' +
      stat(done + '/' + LV.length, 'Fases concluídas') + stat(stars + '/' + LV.length * 3, 'Estrelas') +
      stat(cards + '/' + CARDS.length, 'Cartas de planetas') + stat(playTime(), 'Tempo jogando') +
      stat(save.plays || 0, 'Partidas iniciadas') + stat(fails, 'Tentativas perdidas') + '</div>' +
      '<div class="note">' + (hard < 0 ? 'Nenhuma fase perdida até agora.' :
        'Fase mais difícil até agora: fase ' + (hard + 1) + ' (' + save.fails[hard] + (save.fails[hard] === 1 ? ' tentativa perdida' : ' tentativas perdidas') + ').') + '</div>' +
      (confirming
        ? '<div class="note" style="color:#fff">Apagar fases, estrelas, cartas e tempo de jogo? Não dá para desfazer.</div>' +
          '<div class="btnrow"><button class="tbtn" data-act="parents">Cancelar</button><button class="tbtn danger" data-act="resetYes">Sim, apagar tudo</button></div>'
        : '<div class="btnrow"><button class="tbtn" data-act="music">Música: ' + (save.music !== false ? 'ligada' : 'desligada') + '</button>' +
          '<button class="tbtn danger" data-act="resetAsk">Zerar progresso</button></div>') +
      '<div class="btns">' + btn('close', 'i-close', 'Fechar') + '</div>');
  }

  var TUT_ART = {
    rocket: use('k0') + use('k0') + use('k0') + use('k0') + use('i-arrow', 'line') + '<span class="combo">' + use('k0') + use('rocket', 'badge') + '</span>',
    rainbow: use('k1') + use('k1') + use('k1') + use('k1') + use('k1') + use('i-arrow', 'line') + use('rainbow'),
    ice: '<span class="tile">' + use('k2') + '</span><span class="tile">' + use('k2') + '</span><span class="tile">' + use('k2') + '</span>' + use('i-arrow', 'line') + use('i-check', 'line'),
    rock: use('k4') + use('k4') + use('k4') + use('rock') + use('i-arrow', 'line') + use('i-check', 'line')
  };

  function showTut(key) {
    openModal('<h2>' + use('i-star', 'line') + 'Novidade!</h2><div class="tutRow">' + TUT_ART[key] + '</div>' +
      '<div class="tutText">' + TUTS[key] + '</div><div class="btns">' + btn('speakTut', 'i-sound', 'Ouvir', 'gold', key) + btn('tutOk', 'i-play', 'Jogar', 'main', key) + '</div>');
    if (save.sound) speak(TUTS[key]);
  }

  function act(a, arg) {
    sfx.tap();
    switch (a) {
      case 'replay': startLevel(lvIdx); break;
      case 'resume': closeModal(); armHint(); break;
      case 'map':
      case 'next':
        var w = (lvIdx - 4) / 5;
        if (game && game.over && game.goalsDone() && lvIdx % 5 === 4 && !save.seen[w]) showCard(w, 'map');
        else if (a === 'next' && lvIdx + 1 < LV.length) startLevel(lvIdx + 1);
        else goMap();
        break;
      case 'speak': speak(cardText(+arg)); break;
      case 'speakTut': speak(TUTS[arg]); break;
      case 'tutOk': save.tut[arg] = true; persist(); closeModal(); armHint(); break;
      case 'card': showCard(+arg, 'album'); break;
      case 'cardClose':
        if (arg === 'album') showAlbum();
        else if (arg === 'map') goMap();
        else { closeModal(); renderMap(); }
        break;
      case 'close': closeModal(); break;
      case 'gate': if (+arg === gateAnswer) showParents(false); else closeModal(); break;
      case 'parents': showParents(false); break;
      case 'music': save.music = save.music === false; persist(); syncMusic(); showParents(false); break;
      case 'resetAsk': showParents(true); break;
      case 'resetYes':
        var mus = save.music;
        save = blank(save.sound);
        save.music = mus;
        persist();
        closeModal();
        renderMap();
        break;
    }
  }

  $('modalBox').addEventListener('click', function (e) {
    var b = e.target.closest('[data-act]');
    if (b) act(b.getAttribute('data-act'), b.getAttribute('data-arg'));
  });
  $('mapInner').addEventListener('click', function (e) {
    var b = e.target.closest('[data-lv],[data-card]');
    if (!b) return;
    sfx.tap();
    if (b.hasAttribute('data-lv')) startLevel(+b.getAttribute('data-lv'));
    else showCard(+b.getAttribute('data-card'), 'close');
  });
  $('btnAlbum').addEventListener('click', function () { sfx.tap(); showAlbum(); });
  $('btnHome').addEventListener('click', function () { persist(); location.href = '../'; });
  $('btnParents').addEventListener('click', function () { sfx.tap(); showGate(); });
  $('btnPause').addEventListener('click', pauseMenu);
  $('btnSound').addEventListener('click', toggleSound);
  $('btnSoundMap').addEventListener('click', toggleSound);
  window.addEventListener('resize', layout);
  document.addEventListener('contextmenu', function (e) { e.preventDefault(); });

  // O navegador só deixa tocar áudio depois do primeiro toque na tela.
  document.addEventListener('pointerdown', syncMusic);
  document.addEventListener('visibilitychange', syncMusic);

  soundIcons();
  show('map');
  renderMap();

  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    navigator.serviceWorker.register('../sw.js').catch(function () { /* segue sem modo offline */ });
  }
})();
