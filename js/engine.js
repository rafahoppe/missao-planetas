/* Motor do jogo: regras puras, sem tela. Usado pelo jogo (navegador) e pelo simulador (Node). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Engine = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var ROWS = 7, COLS = 6, RAINBOW = 8, ROCK = 9;

  function rng(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Desenhos de gelo: cada função diz se a casa (linha, coluna) começa com gelo.
  var ICE = {
    none: function () { return false; },
    mid4: function (r, c) { return r >= 3 && r <= 4 && c >= 1 && c <= 4; },
    midrow2: function (r) { return r === 3 || r === 4; },
    cols: function (r, c) { return c === 2 || c === 3; },
    ring: function (r, c) { return r >= 1 && r <= 5 && c >= 1 && c <= 4 && (r === 1 || r === 5 || c === 1 || c === 4); },
    bottom: function (r) { return r >= 5; },
    bottom3: function (r) { return r >= 4; },
    center: function (r, c) { return r >= 2 && r <= 4 && c >= 1 && c <= 4; },
    sides: function (r, c) { return c === 0 || c === 5; },
    middleRows: function (r) { return r >= 2 && r <= 4; },
    corners: function (r, c) { return (r < 2 || r > 4) && (c < 2 || c > 3); },
    frame: function (r, c) { return r === 0 || r === 6 || c === 0 || c === 5; },
    checker: function (r, c) { return (r + c) % 2 === 0; },
    cross: function (r, c) { return c === 2 || c === 3 || r === 3; },
    full: function () { return true; }
  };

  function Game(level, seed) {
    this.level = level;
    this.kinds = level.kinds;
    this.rand = rng(seed || 1);
    this.nextId = 1;
    this.moves = level.moves;
    this.score = 0;
    this.collected = [0, 0, 0, 0, 0, 0];
    this.rocks = 0;
    this.rockets = 0;
    this.over = false;
    this.ice = [];
    this.iceTotal = 0;
    var f = ICE[level.ice || 'none'];
    for (var r = 0; r < ROWS; r++) {
      var row = [];
      for (var c = 0; c < COLS; c++) {
        var v = f(r, c) ? 1 : 0;
        this.iceTotal += v;
        row.push(v);
      }
      this.ice.push(row);
    }
    this.iceLeft = this.iceTotal;
    this.build();
  }

  Game.prototype.piece = function (kind, sp) {
    return { id: this.nextId++, kind: kind, sp: sp || null };
  };

  Game.prototype.randKind = function () {
    return Math.floor(this.rand() * this.kinds);
  };

  Game.prototype.build = function () {
    var tries = 0, r, c;
    do {
      this.grid = [];
      for (r = 0; r < ROWS; r++) {
        var row = [];
        for (c = 0; c < COLS; c++) {
          var k;
          do { k = this.randKind(); }
          while ((c >= 2 && row[c - 1].kind === k && row[c - 2].kind === k) ||
                 (r >= 2 && this.grid[r - 1][c].kind === k && this.grid[r - 2][c].kind === k));
          row.push(this.piece(k));
        }
        this.grid.push(row);
      }
      var n = this.level.rocks || 0, placed = 0, guard = 0;
      while (placed < n && guard++ < 500) {
        r = 2 + Math.floor(this.rand() * (ROWS - 2));
        c = Math.floor(this.rand() * COLS);
        if (this.grid[r][c].kind !== ROCK) { this.grid[r][c] = this.piece(ROCK); placed++; }
      }
    } while ((this.findRuns().length || !this.findMoves().length) && ++tries < 200);
  };

  Game.prototype.findRuns = function () {
    var runs = [], g = this.grid, r, c, k, s, i, cells;
    for (r = 0; r < ROWS; r++) {
      c = 0;
      while (c < COLS) {
        k = g[r][c] ? g[r][c].kind : -1; s = c; c++;
        if (k < 0 || k > 5) continue;
        while (c < COLS && g[r][c] && g[r][c].kind === k) c++;
        if (c - s >= 3) {
          cells = [];
          for (i = s; i < c; i++) cells.push([r, i]);
          runs.push({ dir: 'H', kind: k, cells: cells });
        }
      }
    }
    for (c = 0; c < COLS; c++) {
      r = 0;
      while (r < ROWS) {
        k = g[r][c] ? g[r][c].kind : -1; s = r; r++;
        if (k < 0 || k > 5) continue;
        while (r < ROWS && g[r][c] && g[r][c].kind === k) r++;
        if (r - s >= 3) {
          cells = [];
          for (i = s; i < r; i++) cells.push([i, c]);
          runs.push({ dir: 'V', kind: k, cells: cells });
        }
      }
    }
    return runs;
  };

  // Todas as jogadas possíveis. "n" mede o tamanho do resultado (usado para a dica).
  Game.prototype.findMoves = function () {
    var g = this.grid, moves = [], dirs = [[0, 1], [1, 0]];
    for (var r = 0; r < ROWS; r++) {
      for (var c = 0; c < COLS; c++) {
        for (var d = 0; d < 2; d++) {
          var r2 = r + dirs[d][0], c2 = c + dirs[d][1];
          if (r2 >= ROWS || c2 >= COLS) continue;
          var A = g[r][c], B = g[r2][c2];
          if (!A || !B || A.kind === ROCK || B.kind === ROCK) continue;
          if (A.kind === RAINBOW || B.kind === RAINBOW) { moves.push({ a: [r, c], b: [r2, c2], n: 10, max: 0, cells: [] }); continue; }
          if (A.sp && B.sp) { moves.push({ a: [r, c], b: [r2, c2], n: 12, max: 0, cells: [] }); continue; }
          if (A.kind === B.kind) continue;
          g[r][c] = B; g[r2][c2] = A;
          var runs = this.findRuns();
          g[r][c] = A; g[r2][c2] = B;
          if (runs.length) {
            var n = 0, max = 0, cells = [];
            for (var i = 0; i < runs.length; i++) {
              n += runs[i].cells.length;
              if (runs[i].cells.length > max) max = runs[i].cells.length;
              for (var j = 0; j < runs[i].cells.length; j++) cells.push([runs[i].cells[j][0], runs[i].cells[j][1], runs[i].kind]);
            }
            moves.push({ a: [r, c], b: [r2, c2], n: n + (max >= 4 ? 5 : 0), max: max, cells: cells });
          }
        }
      }
    }
    return moves;
  };

  // Nota de uma jogada levando em conta as metas da fase (usada pela dica).
  Game.prototype.rateMove = function (m) {
    var v = m.n, gs = this.level.goals, g = this.grid, nb = [[0, 1], [0, -1], [1, 0], [-1, 0]];
    for (var i = 0; i < gs.length; i++) {
      var goal = gs[i];
      if (this.progress(goal) >= this.target(goal)) continue;
      if (goal.t === 'rocket' && m.max >= 4) v += 12;
      for (var j = 0; j < m.cells.length; j++) {
        var r = m.cells[j][0], c = m.cells[j][1];
        if (goal.t === 'ice' && this.ice[r][c]) v += 6;
        if (goal.t === 'collect' && m.cells[j][2] === goal.k) v += 3;
        if (goal.t === 'rock') {
          for (var d = 0; d < 4; d++) {
            var nr = r + nb[d][0], nc = c + nb[d][1];
            if (nr >= 0 && nc >= 0 && nr < ROWS && nc < COLS && g[nr][nc] && g[nr][nc].kind === ROCK) v += 4;
          }
        }
      }
    }
    return v;
  };

  Game.prototype.bestMove = function () {
    var ms = this.findMoves(), best = null, bv = -1;
    for (var i = 0; i < ms.length; i++) {
      var v = this.rateMove(ms[i]);
      if (v > bv) { bv = v; best = ms[i]; }
    }
    return best;
  };

  Game.prototype.progress = function (goal) {
    switch (goal.t) {
      case 'collect': return this.collected[goal.k];
      case 'score': return this.score;
      case 'ice': return this.iceTotal - this.iceLeft;
      case 'rock': return this.rocks;
      case 'rocket': return this.rockets;
    }
    return 0;
  };

  Game.prototype.target = function (goal) {
    return goal.t === 'ice' ? this.iceTotal : goal.n;
  };

  Game.prototype.goalsDone = function () {
    var gs = this.level.goals;
    for (var i = 0; i < gs.length; i++) if (this.progress(gs[i]) < this.target(gs[i])) return false;
    return true;
  };

  Game.prototype.stars = function () {
    return this.score >= this.level.s3 ? 3 : this.score >= this.level.s2 ? 2 : 1;
  };

  Game.prototype.snap = function () {
    var self = this;
    return {
      score: this.score,
      moves: this.moves,
      prog: this.level.goals.map(function (g) { return self.progress(g); })
    };
  };

  Game.prototype.commonKind = function () {
    var n = [0, 0, 0, 0, 0, 0], best = 0;
    for (var r = 0; r < ROWS; r++) for (var c = 0; c < COLS; c++) {
      var p = this.grid[r][c];
      if (p && p.kind <= 5) n[p.kind]++;
    }
    for (var k = 1; k < 6; k++) if (n[k] > n[best]) best = k;
    return best;
  };

  Game.prototype.cellsOfKind = function (kind) {
    var out = [];
    for (var r = 0; r < ROWS; r++) for (var c = 0; c < COLS; c++) {
      var p = this.grid[r][c];
      if (p && (kind === null ? true : p.kind === kind)) out.push([r, c]);
    }
    return out;
  };

  // Troca duas peças vizinhas. Devolve a lista de acontecimentos para a tela animar,
  // ou null se a troca nem pode ser tentada.
  Game.prototype.swap = function (r1, c1, r2, c2) {
    if (this.over) return null;
    if (r1 < 0 || r2 < 0 || c1 < 0 || c2 < 0 || r1 >= ROWS || r2 >= ROWS || c1 >= COLS || c2 >= COLS) return null;
    if (Math.abs(r1 - r2) + Math.abs(c1 - c2) !== 1) return null;
    var g = this.grid, A = g[r1][c1], B = g[r2][c2];
    if (!A || !B || A.kind === ROCK || B.kind === ROCK) return null;
    var ev = [], init = null;
    g[r1][c1] = B; g[r2][c2] = A;
    if (A.kind === RAINBOW || B.kind === RAINBOW) {
      if (A.kind === RAINBOW && B.kind === RAINBOW) {
        A.used = B.used = true;
        init = this.cellsOfKind(null);
      } else {
        var bow = A.kind === RAINBOW ? A : B, other = A.kind === RAINBOW ? B : A;
        bow.used = true;
        init = this.cellsOfKind(other.kind);
        init.push(A.kind === RAINBOW ? [r2, c2] : [r1, c1]);
      }
    } else if (A.sp && B.sp) {
      init = [[r1, c1], [r2, c2]];
    } else if (!this.findRuns().length) {
      g[r1][c1] = A; g[r2][c2] = B;
      return [{ t: 'nope', ida: A.id, idb: B.id, a: [r1, c1], b: [r2, c2] }];
    }
    this.moves--;
    ev.push({ t: 'swap', ida: A.id, idb: B.id, a: [r2, c2], b: [r1, c1], moves: this.moves });
    this.resolve(ev, init, [[r2, c2], [r1, c1]]);
    return ev;
  };

  Game.prototype.resolve = function (ev, init, swapped) {
    var cascade = 1;
    for (;;) {
      var cells, creates = [];
      if (init) { cells = init; init = null; }
      else {
        var runs = this.findRuns();
        if (!runs.length) break;
        cells = [];
        for (var i = 0; i < runs.length; i++) {
          var run = runs[i], len = run.cells.length, j;
          for (j = 0; j < len; j++) cells.push(run.cells[j]);
          if (len >= 4) {
            var pos = null;
            if (swapped) {
              for (j = 0; j < len && !pos; j++) {
                for (var s = 0; s < swapped.length; s++) {
                  if (run.cells[j][0] === swapped[s][0] && run.cells[j][1] === swapped[s][1]) pos = run.cells[j];
                }
              }
            }
            if (!pos) pos = run.cells[Math.floor(len / 2)];
            var dup = false;
            for (j = 0; j < creates.length; j++) if (creates[j].r === pos[0] && creates[j].c === pos[1]) dup = true;
            if (!dup) creates.push({ r: pos[0], c: pos[1], kind: len >= 5 ? RAINBOW : run.kind, sp: len >= 5 ? 'R' : run.dir });
          }
        }
      }
      this.clear(ev, cells, creates, cascade);
      this.fall(ev);
      swapped = null;
      cascade++;
    }
    if (this.goalsDone()) {
      this.over = true;
      var bonus = this.moves * 30;
      this.score += bonus;
      ev.push({ t: 'end', won: true, bonus: bonus, score: this.score, stars: this.stars() });
    } else if (this.moves <= 0) {
      this.over = true;
      ev.push({ t: 'end', won: false });
    } else if (!this.findMoves().length) {
      this.shuffle(ev);
    }
  };

  Game.prototype.clear = function (ev, cells, creates, cascade) {
    var g = this.grid, self = this, mark = {}, list = [], queue = cells.slice(), beams = [], gained = 0, i, r, c, p;
    function key(rr, cc) { return rr * COLS + cc; }
    while (queue.length) {
      var rc = queue.pop();
      r = rc[0]; c = rc[1];
      p = g[r][c];
      if (mark[key(r, c)] || !p) continue;
      mark[key(r, c)] = 1;
      list.push([r, c]);
      if (p.sp === 'H') {
        beams.push({ r: r, c: c, dir: 'H' });
        this.rockets++;
        for (i = 0; i < COLS; i++) queue.push([r, i]);
      } else if (p.sp === 'V') {
        beams.push({ r: r, c: c, dir: 'V' });
        this.rockets++;
        for (i = 0; i < ROWS; i++) queue.push([i, c]);
      } else if (p.sp === 'R') {
        beams.push({ r: r, c: c, dir: 'R' });
        if (!p.used) {
          p.used = true;
          var more = this.cellsOfKind(this.commonKind());
          for (i = 0; i < more.length; i++) queue.push(more[i]);
        }
      }
    }
    // Asteroides vizinhos de peças removidas também quebram.
    var extra = [], nb = [[0, 1], [0, -1], [1, 0], [-1, 0]];
    for (i = 0; i < list.length; i++) {
      r = list[i][0]; c = list[i][1];
      if (g[r][c].kind === ROCK) continue;
      for (var d = 0; d < 4; d++) {
        var nr = r + nb[d][0], nc = c + nb[d][1];
        if (nr < 0 || nc < 0 || nr >= ROWS || nc >= COLS) continue;
        if (g[nr][nc] && g[nr][nc].kind === ROCK && !mark[key(nr, nc)]) { mark[key(nr, nc)] = 1; extra.push([nr, nc]); }
      }
    }
    list = list.concat(extra);
    var out = [], iceOut = [];
    for (i = 0; i < list.length; i++) {
      r = list[i][0]; c = list[i][1]; p = g[r][c];
      out.push({ id: p.id, r: r, c: c, kind: p.kind });
      if (p.kind <= 5) { self.collected[p.kind]++; gained += 10 * cascade; }
      else if (p.kind === ROCK) { self.rocks++; gained += 20 * cascade; }
      else gained += 30 * cascade;
      if (self.ice[r][c]) { self.ice[r][c] = 0; self.iceLeft--; iceOut.push([r, c]); gained += 15; }
      g[r][c] = null;
    }
    var made = [];
    for (i = 0; i < creates.length; i++) {
      var np = this.piece(creates[i].kind, creates[i].sp);
      g[creates[i].r][creates[i].c] = np;
      made.push({ r: creates[i].r, c: creates[i].c, piece: np });
      gained += 40;
    }
    this.score += gained;
    ev.push({ t: 'clear', cells: out, beams: beams, ice: iceOut, made: made, cascade: cascade, gained: gained, snap: this.snap() });
  };

  Game.prototype.fall = function (ev) {
    var g = this.grid, moved = [], spawned = [];
    for (var c = 0; c < COLS; c++) {
      var w = ROWS - 1, r;
      for (r = ROWS - 1; r >= 0; r--) {
        if (g[r][c]) {
          if (r !== w) { g[w][c] = g[r][c]; g[r][c] = null; moved.push({ id: g[w][c].id, r: w, c: c }); }
          w--;
        }
      }
      var n = w + 1;
      for (r = w; r >= 0; r--) {
        var p = this.piece(this.randKind());
        g[r][c] = p;
        spawned.push({ piece: p, r: r, c: c, from: r - n });
      }
    }
    ev.push({ t: 'fall', moved: moved, spawned: spawned });
  };

  // Sem jogadas possíveis: embaralha as peças (asteroides ficam onde estão).
  Game.prototype.shuffle = function (ev) {
    var g = this.grid, spots = [], pieces = [], r, c, i, ok = false;
    for (r = 0; r < ROWS; r++) for (c = 0; c < COLS; c++) {
      if (g[r][c].kind !== ROCK) { spots.push([r, c]); pieces.push(g[r][c]); }
    }
    for (var t = 0; t < 200 && !ok; t++) {
      for (i = pieces.length - 1; i > 0; i--) {
        var j = Math.floor(this.rand() * (i + 1)), tmp = pieces[i];
        pieces[i] = pieces[j]; pieces[j] = tmp;
      }
      for (i = 0; i < spots.length; i++) g[spots[i][0]][spots[i][1]] = pieces[i];
      ok = !this.findRuns().length && this.findMoves().length > 0;
    }
    if (!ok) this.build();
    ev.push({ t: 'shuffle' });
  };

  return { Game: Game, rng: rng, ROWS: ROWS, COLS: COLS, RAINBOW: RAINBOW, ROCK: ROCK };
});
