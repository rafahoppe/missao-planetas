/* Pênalti do Arthur: cada cobrança é uma conta. A resposta certa é gol; a errada o goleiro defende
   e o jogo mostra a conta desenhada. Não existe "perder": dá para repetir a partida quando quiser.
   A tela inteira é um SVG de 640 x 360 que estica para caber no celular deitado. */
'use strict';
(function () {
  const SAVE_KEY = 'penalti-do-arthur-v1';
  const STAGES = Quiz.STAGES, MATCHES = Quiz.MATCHES, KICKS = Quiz.KICKS;
  const LEVELS = STAGES.length * MATCHES;
  const TARGETS = [[212, 98], [428, 98], [212, 158], [428, 158]];   // centro dos 4 alvos do gol
  const BALL0 = [333, 311], KEEPER0 = [320, 132];
  const BLUE = '#1E9FDC', DARK = '#14181C', GOLD = '#F2B705', GREEN = '#52D17C', RED = '#E5533D', NIGHT = '#0E171E';

  const stage = document.getElementById('stage');
  const modal = document.getElementById('modal');
  const $ = id => document.getElementById(id);

  // ---- Progresso guardado no aparelho ----
  let save = { stars: [], right: [], wrong: [], sound: true, timer: true, unlockAll: false };
  try { const s = JSON.parse(localStorage.getItem(SAVE_KEY)); if (s && s.stars) save = Object.assign(save, s); } catch (e) { /* começa do zero */ }
  function persist() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* armazenamento indisponível */ } }
  const starsOf = i => save.stars[i] || 0;
  const totalStars = () => save.stars.reduce((a, b) => a + (b || 0), 0);
  const levelOpen = i => i < LEVELS && (save.unlockAll || i === 0 || starsOf(i - 1) >= 1);
  const stageOpen = s => levelOpen(s * MATCHES);
  const stageStars = s => { let n = 0; for (let m = 0; m < MATCHES; m++) n += starsOf(s * MATCHES + m); return n; };
  const stageDone = s => { for (let m = 0; m < MATCHES; m++) if (!starsOf(s * MATCHES + m)) return false; return true; };
  /* Partida que abre ao tocar num campeonato: a primeira ainda sem estrela; se todas têm, a mais fraca. */
  function nextMatch(s) {
    let best = s * MATCHES;
    for (let m = 0; m < MATCHES; m++) {
      const i = s * MATCHES + m;
      if (!levelOpen(i)) break;
      if (!starsOf(i)) return i;
      if (starsOf(i) < starsOf(best)) best = i;
    }
    return best;
  }

  // ---- Som ----
  let ac = null;
  function initAudio() {
    if (!save.sound) return;
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ac = null; }
  }
  function tone(freq, dur, type, vol, slide, delay) {
    if (!ac || !save.sound) return;
    const t0 = ac.currentTime + (delay || 0);
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t0);
    if (slide) o.frequency.exponentialRampToValueAtTime(freq * slide, t0 + dur);
    g.gain.setValueAtTime(vol || 0.12, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    o.connect(g); g.connect(ac.destination);
    o.start(t0); o.stop(t0 + dur + 0.02);
  }
  /* Barulho de torcida: ruído filtrado que cresce e some. */
  function crowd(dur, vol, freq) {
    if (!ac || !save.sound) return;
    const n = Math.floor(ac.sampleRate * dur), buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), t0 = ac.currentTime;
    src.buffer = buf; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 0.6;
    g.gain.setValueAtTime(0.001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + dur * 0.2);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(f); f.connect(g); g.connect(ac.destination);
    src.start(t0);
  }
  const sfx = {
    tap: () => tone(520, 0.08, 'triangle', 0.08),
    whistle: () => { tone(2300, 0.12, 'square', 0.03); tone(2300, 0.3, 'square', 0.03, 0, 0.16); },
    kick: () => tone(150, 0.14, 'sine', 0.3, 0.45),
    goal: () => { crowd(1.8, 0.3, 1100); [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.12, 0, 0.1 + i * 0.12)); },
    saved: () => { crowd(0.9, 0.12, 420); tone(330, 0.3, 'sine', 0.12, 0.6, 0.05); },
    star: n => tone(660 + n * 220, 0.2, 'triangle', 0.12),
    win: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.25, 'triangle', 0.12, 0, i * 0.13))
  };
  function say(text) {
    try {
      if (!save.sound || !window.speechSynthesis) return;
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'pt-BR'; u.rate = 0.95; u.pitch = 1.1;
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(u);
    } catch (e) { /* sem voz neste aparelho: segue só com o som */ }
  }
  function hush() { try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) { /* sem voz */ } }

  // ---- Troca de tela e animação ----
  /* "gen" muda a cada tela nova; animações e esperas de uma tela antiga se cancelam sozinhas. */
  let gen = 0, timerId = 0;
  function show(html) { gen++; clearInterval(timerId); hush(); stage.innerHTML = html; }
  function later(ms, fn) { const g = gen; setTimeout(() => { if (g === gen) fn(); }, ms); }
  function tween(ms, fn, done) {
    const g = gen, t0 = performance.now();
    let over = false;
    function finish() { if (over || g !== gen) return; over = true; fn(1); if (done) done(); }
    function step(t) {
      if (over || g !== gen) return;
      const p = (t - t0) / ms;
      if (p >= 1) { finish(); return; }
      fn(Math.max(0, p)); requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
    setTimeout(finish, ms + 250);   // garante o fim mesmo se a tela estiver escondida
  }
  const easeOut = p => 1 - (1 - p) * (1 - p);
  const lerp = (a, b, p) => a + (b - a) * p;

  // ---- Pedaços de desenho usados em várias telas ----
  const scene = '<use href="#stadium"/><use href="#goal"/>';
  const starAt = (x, y, size, fill, extra) => '<use href="#star" x="' + x + '" y="' + y + '" width="' + size + '" height="' + size + '" fill="' + fill + '" ' + (extra || '') + '/>';
  function roundBtn(act, cx, cy, r, fill, icon, arg, cls) {
    return '<g data-act="' + act + '"' + (arg !== undefined ? ' data-arg="' + arg + '"' : '') + ' class="press ' + (cls || '') + '">' +
      '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + fill + '" stroke="#FFFFFF" stroke-width="' + (r > 30 ? 5 : 3) + '"/>' +
      '<g transform="translate(' + cx + ' ' + cy + ') scale(' + (r / 30).toFixed(2) + ')">' + icon + '</g></g>';
  }
  const ICON = {
    play: c => '<polygon points="-9,-15 -9,15 16,0" fill="' + (c || DARK) + '"/>',
    back: '<path d="M6 -11L-6 0L6 11" fill="none" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>',
    home: '<path d="M-13 1L0 -12L13 1V13H4V4H-4V13H-13Z" fill="#FFFFFF"/>',
    gear: '<circle r="9" fill="none" stroke="#B9C6CC" stroke-width="5" stroke-dasharray="4.7 4.7"/><circle r="5.5" fill="none" stroke="#B9C6CC" stroke-width="3"/>',
    again: '<path d="M-10 4a11 11 0 1 0 4-12" fill="none" stroke="#FFFFFF" stroke-width="4.5" stroke-linecap="round"/><polygon points="-14,-12 -2,-11 -9,-1" fill="#FFFFFF"/>',
    list: '<rect x="-12" y="-11" width="10" height="9" rx="2" fill="#FFFFFF"/><rect x="2" y="-11" width="10" height="9" rx="2" fill="#FFFFFF"/><rect x="-12" y="2" width="10" height="9" rx="2" fill="#FFFFFF"/><rect x="2" y="2" width="10" height="9" rx="2" fill="#FFFFFF"/>',
    cards: '<rect x="-13" y="-12" width="15" height="21" rx="3" fill="' + BLUE + '" stroke="#FFFFFF" stroke-width="2" transform="rotate(-10)"/><rect x="-3" y="-10" width="15" height="21" rx="3" fill="#FFFFFF" stroke="' + DARK + '" stroke-width="2" transform="rotate(8)"/>'
  };
  /* Jogador de costas com qualquer número na camisa (usado nas figurinhas). */
  function playerBack(x, y, w, h, num) {
    return '<svg x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" viewBox="0 0 100 220"><use href="#pl-lower"/>' +
      '<use href="#pl-arm"/><use href="#pl-arm" transform="translate(100 0) scale(-1 1)"/>' +
      '<use href="#pl-torso" fill="url(#tricolor2)" stroke="' + NIGHT + '" stroke-width=".8"/><use href="#pl-torso" fill="url(#shadeG)"/><use href="#pl-headBack"/>' +
      '<text x="50" y="88" text-anchor="middle" font-size="30" fill="#FFFFFF" stroke="' + DARK + '" stroke-width="3" paint-order="stroke">' + num + '</text></svg>';
  }
  function sticker(i, x, y, w) {   // figurinha da partida i, com w de largura
    const n = i + 1, k = w / 160;
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + k.toFixed(3) + ')">' +
      '<rect width="160" height="232" rx="14" fill="#F4EFD8" stroke="' + GOLD + '" stroke-width="6"/><rect x="12" y="12" width="136" height="150" rx="8" fill="' + BLUE + '"/>' +
      playerBack(47, 16, 66, 145, n) +
      '<text x="80" y="190" text-anchor="middle" font-size="20" fill="' + DARK + '">CAMISA ' + n + '</text>' +
      '<text x="80" y="216" text-anchor="middle" font-size="16" fill="#6E828E">' + n + ' + ' + n + ' = ' + 2 * n + '</text></g>';
  }

  // ---- Tela inicial ----
  function home() {
    show(scene +
      '<rect x="150" y="6" width="340" height="48" rx="14" fill="' + NIGHT + '" stroke="' + GOLD + '" stroke-width="3"/>' +
      '<text x="320" y="40" text-anchor="middle" font-size="27" fill="#FFFFFF">PÊNALTI DO ARTHUR</text>' +
      '<use href="#kickerFront" x="132" y="146" width="94" height="206"/><use href="#ball" x="236" y="314" width="34" height="34"/>' +
      roundBtn('map', 430, 252, 58, GOLD, ICON.play(), undefined, 'pulse') +
      roundBtn('album', 560, 262, 30, NIGHT, ICON.cards) +
      roundBtn('exit', 32, 32, 22, NIGHT, ICON.home) +
      roundBtn('gate', 608, 32, 22, NIGHT, ICON.gear));
  }

  // ---- Campeonatos ----
  function map() {
    const current = (() => { for (let s = 0; s < STAGES.length; s++) if (stageOpen(s) && !stageDone(s)) return s; return -1; })();
    let cards = '';
    STAGES.forEach((st, s) => {
      const x = 24 + (s % 3) * 204, y = 66 + Math.floor(s / 3) * 146, fs = st.sample.length > 8 ? 21 : 27;
      if (!stageOpen(s)) {
        cards += '<g><rect x="' + x + '" y="' + y + '" width="184" height="128" rx="16" fill="#243846" stroke="#3B4A57" stroke-width="3"/>' +
          '<use href="#lock" x="' + (x + 72) + '" y="' + (y + 12) + '" width="40" height="40" fill="#6E828E" color="#6E828E"/>' +
          '<text x="' + (x + 92) + '" y="' + (y + 96) + '" text-anchor="middle" font-size="' + fs + '" fill="#6E828E">' + st.sample + '</text></g>';
        return;
      }
      const cur = s === current, done = stageDone(s), gold = stageStars(s) === MATCHES * 3, next = nextMatch(s);
      const cup = gold ? GOLD : done ? '#D5DDE3' : cur ? '#FFFFFF' : '#6E828E';
      let pips = '';
      for (let m = 0; m < MATCHES; m++) {
        const i = s * MATCHES + m, n = starsOf(i), px = x + 38 + m * 36, py = y + 100;
        const fill = n === 3 ? GOLD : n === 2 ? '#D5DDE3' : n === 1 ? '#C97B3A' : levelOpen(i) ? '#3B4A57' : '#1A2A36';
        pips += '<circle cx="' + px + '" cy="' + py + '" r="13" fill="' + fill + '" stroke="' + (i === next && !done ? '#FFFFFF' : 'none') + '" stroke-width="3"/>' +
          (n ? '<text x="' + px + '" y="' + (py + 6) + '" text-anchor="middle" font-size="16" fill="' + DARK + '">' + n + '</text>' : '');
      }
      cards += '<g data-act="stage" data-arg="' + s + '" class="press">' +
        '<rect x="' + x + '" y="' + y + '" width="184" height="128" rx="16" fill="' + (cur ? BLUE : '#1B3445') + '" stroke="' + (cur ? '#FFFFFF' : done ? GOLD : '#3B4A57') + '" stroke-width="' + (cur ? 5 : 3) + '"/>' +
        '<use href="#trophy" x="' + (x + 12) + '" y="' + (y + 14) + '" width="40" height="40" fill="' + cup + '" color="' + cup + '"/>' +
        '<text x="' + (x + 116) + '" y="' + (y + 46) + '" text-anchor="middle" font-size="' + fs + '" fill="#FFFFFF">' + st.sample + '</text>' + pips + '</g>';
    });
    show('<rect width="640" height="360" fill="#12222E"/><rect width="640" height="52" fill="' + NIGHT + '"/>' +
      roundBtn('home', 30, 26, 19, '#243846', ICON.back) + '<use href="#crest" x="62" y="8" width="36" height="36"/>' +
      '<text x="320" y="35" text-anchor="middle" font-size="24" fill="#FFFFFF">CAMPEONATOS</text>' +
      starAt(540, 14, 24, GOLD) + '<text x="570" y="35" font-size="22" fill="#FFFFFF">' + totalStars() + '</text>' + cards);
  }

  // ---- Álbum de figurinhas ----
  function album() {
    let cards = '';
    for (let i = 0; i < LEVELS; i++) {
      const x = 20 + (i % 8) * 76, y = 62 + Math.floor(i / 8) * 98;
      cards += starsOf(i) ? '<g data-act="card" data-arg="' + i + '" class="press">' + sticker(i, x, y, 62) + '</g>'
        : '<rect x="' + x + '" y="' + y + '" width="62" height="90" rx="6" fill="#243846" stroke="#3B4A57" stroke-width="2" stroke-dasharray="5 4"/>' +
          '<text x="' + (x + 31) + '" y="' + (y + 56) + '" text-anchor="middle" font-size="30" fill="#3B4A57">?</text>';
    }
    show('<rect width="640" height="360" fill="#12222E"/><rect width="640" height="52" fill="' + NIGHT + '"/>' +
      roundBtn('home', 30, 26, 19, '#243846', ICON.back) + '<use href="#crest" x="62" y="8" width="36" height="36"/>' +
      '<text x="320" y="35" text-anchor="middle" font-size="24" fill="#FFFFFF">FIGURINHAS</text>' + cards);
  }

  // ---- Partida ----
  let S = null;
  function startMatch(level) {
    const s = Math.floor(level / MATCHES), m = level % MATCHES;
    S = { level: level, s: s, m: m, qs: Quiz.makeMatch(s, m), k: 0, results: [], phase: 'idle', q: null, left: 0,
      total: Math.max(10, 30 - s * 3 - m * 2),   // segundos para chutar: de 30 (primeira partida) a 10 (últimas)
      quick: level / (LEVELS - 1) };             // 0 a 1: quanto o goleiro está esperto nesta partida
    let targets = '', pips = '';
    TARGETS.forEach((t, i) => {
      targets += '<g id="t' + i + '" data-act="kick" data-arg="' + i + '"><circle cx="' + t[0] + '" cy="' + t[1] + '" r="36" fill="#000" fill-opacity="0"/>' +
        '<circle id="tc' + i + '" cx="' + t[0] + '" cy="' + t[1] + '" r="27" fill="#FFFFFF" stroke="' + BLUE + '" stroke-width="5"/>' +
        '<text id="tn' + i + '" x="' + t[0] + '" y="' + (t[1] + 10) + '" text-anchor="middle" font-size="28" fill="' + DARK + '"></text></g>';
    });
    for (let i = 0; i < KICKS; i++) pips += '<circle id="p' + i + '" cx="' + (494 + i * 28) + '" cy="30" r="10" fill="#3B4A57"/>';
    show(scene +
      '<rect id="board" x="162" y="4" width="296" height="52" rx="14" fill="' + NIGHT + '" stroke="' + GOLD + '" stroke-width="3"/>' +
      '<text id="q" x="310" y="37" text-anchor="middle" font-size="30" fill="#FFFFFF"></text>' +
      '<g id="timer"' + (save.timer ? '' : ' display="none"') + '><rect x="204" y="45" width="212" height="5" rx="2.5" fill="#3B4A57"/><rect id="tbar" x="204" y="45" width="212" height="5" rx="2.5" fill="' + GOLD + '"/></g>' +
      '<g id="gKeeper"><g id="gSway"><use href="#keeper" x="-48" y="-66" width="96" height="132"/></g></g>' + targets +
      '<use id="kicker" href="#kickerBack" x="232" y="196" width="72" height="158"/>' +
      '<g id="gBall"><use href="#ball" x="-13" y="-13" width="26" height="26"/></g>' +
      roundBtn('map', 30, 30, 19, NIGHT, ICON.back) +
      '<rect x="472" y="12" width="156" height="36" rx="18" fill="' + NIGHT + '" fill-opacity=".8"/>' + pips +
      '<g id="fx"></g>');
    sfx.whistle();
    nextKick();
  }
  const poseKeeper = (x, y, r) => $('gKeeper').setAttribute('transform', 'translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ') rotate(' + r.toFixed(1) + ')');
  const poseBall = (x, y, k) => $('gBall').setAttribute('transform', 'translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ') scale(' + k.toFixed(3) + ')');
  function setKicker(sym, x) {
    const el = $('kicker'), cheer = sym === 'kickerCheer';
    el.setAttribute('href', '#' + sym); el.setAttribute('x', x);
    el.setAttribute('y', cheer ? 174.5 : 196); el.setAttribute('height', cheer ? 179.5 : 158);
  }
  function setBoard(html, color) {
    const q = $('q'), len = q ? html.replace(/<[^>]+>/g, '').length : 0;
    q.innerHTML = html;
    q.setAttribute('font-size', len <= 11 ? 30 : len <= 15 ? 25 : 21);
    q.setAttribute('y', save.timer ? 37 : 41);
    $('board').setAttribute('stroke', color || GOLD);
  }
  const solved = q => q.text.replace('?', '<tspan fill="' + GREEN + '">' + q.answer + '</tspan>');

  function nextKick() {
    if (S.k >= KICKS) { finish(); return; }
    const q = S.q = S.qs[S.k];
    $('fx').innerHTML = '';
    setBoard(q.text);
    TARGETS.forEach((t, i) => {
      $('tn' + i).textContent = q.options[i];
      $('tn' + i).setAttribute('font-size', q.options[i] > 99 ? 22 : 28);
      $('tc' + i).setAttribute('fill', '#FFFFFF'); $('tc' + i).setAttribute('stroke', BLUE);
      $('t' + i).setAttribute('opacity', 1); $('t' + i).removeAttribute('class');
    });
    $('p' + S.k).setAttribute('stroke', GOLD); $('p' + S.k).setAttribute('stroke-width', 3);
    poseKeeper(KEEPER0[0], KEEPER0[1], 0); poseBall(BALL0[0], BALL0[1], 1); setKicker('kickerBack', 232);
    // enquanto espera o chute, o goleiro balança de um lado para o outro: mais longe e mais depressa nas fases finais
    $('gSway').setAttribute('class', 'sway');
    $('gSway').setAttribute('style', '--sway:' + (5 + 21 * S.quick).toFixed(0) + 'px;animation-duration:' + (1.5 - 0.95 * S.quick).toFixed(2) + 's');
    S.phase = 'aim';
    say(q.say);
    clearInterval(timerId);
    S.left = S.total;
    $('tbar').setAttribute('width', 212);
    if (save.timer) {
      const g = gen;
      timerId = setInterval(() => {
        if (g !== gen || S.phase !== 'aim' || modal.classList.contains('open')) return;
        S.left -= 0.1;
        $('tbar').setAttribute('width', Math.max(0, 212 * S.left / S.total).toFixed(1));
        $('tbar').setAttribute('fill', S.left < 6 ? RED : GOLD);
        if (S.left <= 0) kick(-1);
      }, 100);
    }
  }

  /* Onde o goleiro precisa estar (e quanto inclinar) para as luvas chegarem no alvo i. */
  function diveTo(i) {
    const t = TARGETS[i], side = t[0] < 320 ? -1 : 1, top = t[1] < 120, r = top ? 62 : 86, L = 52, rad = r * Math.PI / 180;
    return [t[0] - side * L * Math.sin(rad), t[1] + L * Math.cos(rad) + (top ? 0 : -6), side * r];
  }
  function kick(i) {   // i = alvo tocado; -1 = o tempo acabou e o chute sai fraco, no meio
    if (!S || S.phase !== 'aim') return;
    S.phase = 'anim';
    clearInterval(timerId); hush();
    $('gSway').removeAttribute('class');
    const q = S.q, right = i >= 0 && q.options[i] === q.answer;
    const to = i >= 0 ? TARGETS[i] : [320, 150];
    let dive = [KEEPER0[0], KEEPER0[1], 0];
    if (right) { const other = TARGETS.map((t, j) => j).filter(j => TARGETS[j][0] !== to[0]); dive = diveTo(other[Math.floor(Math.random() * other.length)]); }
    else if (i >= 0) dive = diveTo(i);
    // corridinha do batedor e chute
    tween(160, p => $('kicker').setAttribute('x', lerp(232, 258, easeOut(p))), () => {
      sfx.kick();
      tween(430, p => {
        const e = easeOut(p);
        poseBall(lerp(BALL0[0], to[0], e), lerp(BALL0[1], to[1], e) - Math.sin(Math.PI * p) * 18, lerp(1, 0.78, e));
        const d = easeOut(Math.min(1, p * (1.25 + 1.5 * S.quick)));   // nas fases finais ele chega bem antes da bola
        poseKeeper(lerp(KEEPER0[0], dive[0], d), lerp(KEEPER0[1], dive[1], d), lerp(0, dive[2], d));
      }, () => { if (right) goal(i); else saved(i); });
    });
  }
  function mark(ok) {
    const p = $('p' + S.k);
    p.setAttribute('fill', ok ? GREEN : RED); p.removeAttribute('stroke');
    S.results.push(ok);
    const list = ok ? save.right : save.wrong;
    list[S.s] = (list[S.s] || 0) + 1;
    persist();
  }
  function goal(i) {
    mark(true);
    sfx.goal();
    setBoard(solved(S.q), GREEN);
    $('tc' + i).setAttribute('fill', GREEN); $('tc' + i).setAttribute('stroke', '#FFFFFF'); $('tn' + i).textContent = '';
    setKicker('kickerCheer', 110);
    const colors = [BLUE, '#FFFFFF', DARK, GOLD];
    let conf = '';
    for (let n = 0; n < 26; n++) {
      const x = 200 + Math.random() * 420, y = 190 + Math.random() * 60;
      conf += '<rect class="fall" style="animation-delay:' + (Math.random() * 0.5).toFixed(2) + 's" x="' + x.toFixed(0) + '" y="' + y.toFixed(0) + '" width="12" height="7" fill="' + colors[n % 4] + '"/>';
    }
    $('fx').innerHTML = conf + '<text class="pop" x="408" y="294" text-anchor="middle" font-size="74" fill="' + GOLD + '" stroke="' + NIGHT + '" stroke-width="10" paint-order="stroke" stroke-linejoin="round">GOOOL!</text>';
    later(1900, () => { S.k++; nextKick(); });
  }
  function saved(i) {
    mark(false);
    sfx.saved();
    const q = S.q, c = q.options.indexOf(q.answer);
    setBoard(solved(q));
    TARGETS.forEach((t, j) => { if (j !== c) $('t' + j).setAttribute('opacity', j === i ? 0 : 0.35); });
    $('tc' + c).setAttribute('stroke', GREEN); $('t' + c).setAttribute('class', 'blink');
    later(650, () => {
      setKicker('kickerBack', 70);
      $('fx').innerHTML = '<g class="fade"><rect x="156" y="230" width="404" height="112" rx="16" fill="#FFFFFF" stroke="' + NIGHT + '" stroke-width="3"/>' + hintArt(q) + '</g>' +
        roundBtn('cont', 598, 286, 30, GOLD, ICON.play(), undefined, 'pulse');
      S.phase = 'wait';
    });
  }

  // ---- Desenho que explica a conta (dentro do quadro branco: x 156 a 560, y 230 a 342) ----
  function hintArt(q) {
    const h = q.hint, ox = 172, oy = 246, dot = (x, y, r, fill) => '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + fill + '"/>';
    const eq = (x, n) => '<text x="' + x + '" y="298" text-anchor="middle" font-size="36" fill="' + DARK + '">= ' + n + '</text>';
    let out = '';
    if (h.t === 'add') {            // quadro de dez: completa a dezena e vê quanto sobra
      const fill = Math.min(h.b, 10 - h.a), rest = h.b - fill;
      out += '<g fill="none" stroke="#B9C6CC" stroke-width="2"><rect x="' + ox + '" y="' + oy + '" width="130" height="52" rx="6"/>' +
        '<path d="M' + (ox + 26) + ' ' + oy + 'v52M' + (ox + 52) + ' ' + oy + 'v52M' + (ox + 78) + ' ' + oy + 'v52M' + (ox + 104) + ' ' + oy + 'v52M' + ox + ' ' + (oy + 26) + 'h130"/></g>';
      for (let n = 0; n < h.a + fill; n++) out += dot(ox + 13 + (n % 5) * 26, oy + 13 + Math.floor(n / 5) * 26, 9, n < h.a ? BLUE : DARK);
      for (let n = 0; n < rest; n++) out += dot(ox + 160 + (n % 5) * 24, oy + (rest > 5 ? 13 : 26) + Math.floor(n / 5) * 26, 9, DARK);
      if (rest) out += '<text x="' + (ox + 65) + '" y="330" text-anchor="middle" font-size="20" fill="' + BLUE + '">10</text>' +
        '<text x="' + (ox + 160 + (Math.min(rest, 5) - 1) * 12) + '" y="330" text-anchor="middle" font-size="20" fill="' + DARK + '">+ ' + rest + '</text>';
      else out += '<text x="' + (ox + 65) + '" y="330" text-anchor="middle" font-size="20" fill="' + DARK + '"><tspan fill="' + BLUE + '">' + h.a + '</tspan> + ' + h.b + '</text>';
      out += eq(ox + 326, h.a + h.b);
    } else if (h.t === 'sub') {     // todas as bolinhas, com as que saem riscadas
      for (let n = 0; n < h.c; n++) {
        const x = ox + 12 + (n % 10) * 24 + (n % 10 >= 5 ? 8 : 0), y = oy + (h.c > 10 ? 13 : 26) + Math.floor(n / 10) * 28, gone = n >= h.c - h.b;
        out += dot(x, y, 9, gone ? '#D5DDE3' : BLUE) + (gone ? '<path d="M' + (x - 8) + ' ' + (y + 8) + 'L' + (x + 8) + ' ' + (y - 8) + '" stroke="' + RED + '" stroke-width="3" stroke-linecap="round"/>' : '');
      }
      out += '<text x="' + (ox + 125) + '" y="330" text-anchor="middle" font-size="20" fill="' + DARK + '">' + h.c + ' − <tspan fill="' + RED + '">' + h.b + '</tspan></text>' + eq(ox + 330, h.c - h.b);
    } else if (h.t === 'groups') {  // linhas iguais de bolinhas
      const sp = Math.min(22, 92 / h.rows, 230 / h.cols), r = Math.min(8, sp * 0.4);
      const x0 = ox + 125 - (h.cols - 1) * sp / 2, y0 = 286 - (h.rows - 1) * sp / 2;
      for (let a = 0; a < h.rows; a++) for (let b = 0; b < h.cols; b++) out += dot(x0 + b * sp, y0 + a * sp, r, a % 2 ? DARK : BLUE);
      out += eq(ox + 326, h.rows * h.cols);
    } else if (h.t === 'seq') {     // os pulos entre um número e o próximo
      const n = h.items.length, sp = 372 / n, lab = (h.step > 0 ? '+' : '−') + Math.abs(h.step);
      h.items.forEach((v, j) => {
        const x = ox + sp / 2 + j * sp;
        out += '<text x="' + x + '" y="314" text-anchor="middle" font-size="30" fill="' + (j === h.hide ? GREEN : DARK) + '">' + v + '</text>';
        if (j < n - 1) out += '<path d="M' + (x + 6) + ' 282Q' + (x + sp / 2) + ' 252 ' + (x + sp - 6) + ' 282" fill="none" stroke="' + BLUE + '" stroke-width="3" stroke-linecap="round"/>' +
          '<text x="' + (x + sp / 2) + '" y="258" text-anchor="middle" font-size="17" fill="' + BLUE + '">' + lab + '</text>';
      });
    } else {                        // contas maiores: o caminho em dois passos
      const fs = h.lines.length > 1 ? 30 : 36, y0 = h.lines.length > 1 ? 276 : 298;
      h.lines.forEach((l, j) => { out += '<text x="358" y="' + (y0 + j * 40) + '" text-anchor="middle" font-size="' + fs + '" fill="' + (j === h.lines.length - 1 ? DARK : BLUE) + '">' + l + '</text>'; });
    }
    return out;
  }

  // ---- Fim da partida ----
  function finish() {
    const goals = S.results.filter(Boolean).length, stars = goals >= 5 ? 3 : goals === 4 ? 2 : goals === 3 ? 1 : 0;
    const level = S.level, isNew = stars > 0 && !starsOf(level);
    if (stars > starsOf(level)) { save.stars[level] = stars; persist(); }
    const canNext = level + 1 < LEVELS && levelOpen(level + 1);
    const px = isNew ? 60 : 150;   // sem figurinha nova, o quadro fica no meio
    let starsArt = '';
    for (let n = 0; n < 3; n++) starsArt += n < stars
      ? starAt(px + 38 + n * 94, n === 1 ? 132 : 142, 76, GOLD, 'class="pop" style="animation-delay:' + (0.3 + n * 0.35) + 's"')
      : starAt(px + 38 + n * 94, n === 1 ? 132 : 142, 76, '#243846', 'stroke="#3B4A57" stroke-width="1"');
    show(scene + '<rect width="640" height="360" fill="' + NIGHT + '" fill-opacity=".72"/>' +
      '<rect x="' + px + '" y="28" width="340" height="304" rx="22" fill="#12222E" stroke="#F4EFD8" stroke-width="4"/>' +
      '<use href="#crest" x="' + (px + 32) + '" y="52" width="72" height="72"/>' +
      '<use href="#ball" x="' + (px + 132) + '" y="68" width="40" height="40"/><text x="' + (px + 194) + '" y="106" text-anchor="middle" font-size="52" fill="#FFFFFF">' + goals + '</text>' +
      '<text x="' + (px + 236) + '" y="100" text-anchor="middle" font-size="30" fill="#6E828E">×</text>' +
      '<text x="' + (px + 276) + '" y="106" text-anchor="middle" font-size="52" fill="#6E828E">' + (KICKS - goals) + '</text>' + starsArt +
      roundBtn('map', px + 70, 274, 30, '#243846', ICON.list) +
      roundBtn('again', px + 170, 274, 36, stars && canNext ? '#243846' : GOLD, stars && canNext ? ICON.again : ICON.again.replace(/#FFFFFF/g, DARK), level, stars && canNext ? '' : 'pulse') +
      (stars && canNext ? roundBtn('level', px + 270, 274, 36, GOLD, ICON.play(), level + 1, 'pulse') : '') +
      (isNew ? '<g class="pop" style="animation-delay:1.3s"><g transform="rotate(6 512 180)">' + sticker(level, 432, 62, 160) + '</g>' +
        '<circle cx="590" cy="60" r="30" fill="' + RED + '" stroke="#FFFFFF" stroke-width="4"/><text x="590" y="66" text-anchor="middle" font-size="15" fill="#FFFFFF">NOVA!</text></g>' : ''));
    for (let n = 0; n < stars; n++) later(300 + n * 350, () => sfx.star(n));
    if (stars === 3) later(1400, sfx.win);
    S = null;
  }

  // ---- Painel dos pais ----
  let gateAnswer = 0;
  function openModal(html) { modal.innerHTML = '<div class="sheet">' + html + '</div>'; modal.classList.add('open'); }
  function closeModal() { modal.classList.remove('open'); modal.innerHTML = ''; }
  function showGate() {
    const a = 12 + Math.floor(Math.random() * 7), b = 6 + Math.floor(Math.random() * 4);
    gateAnswer = a * b;
    const opts = [gateAnswer, gateAnswer + 10, gateAnswer - b].sort(() => Math.random() - 0.5);
    openModal('<h2>Só para adultos</h2><div class="gateQ">Quanto é ' + a + ' × ' + b + '?</div><div class="row">' +
      opts.map(o => '<button class="tbtn" data-act="gateAns" data-arg="' + o + '">' + o + '</button>').join('') + '</div>');
  }
  function showParents(confirming) {
    let rows = '';
    STAGES.forEach((st, s) => {
      const r = save.right[s] || 0, w = save.wrong[s] || 0;
      rows += '<tr><td>' + (s + 1) + '. ' + st.name + '</td><td class="n">' + stageStars(s) + ' / ' + MATCHES * 3 + '</td><td class="n">' + r + '</td><td class="n">' + w + '</td><td class="n">' + (r + w ? Math.round(100 * r / (r + w)) + '%' : '–') + '</td></tr>';
    });
    openModal('<h2>Painel dos pais</h2><table><tr><th>Campeonato</th><th class="n">Estrelas</th><th class="n">Gols</th><th class="n">Erros</th><th class="n">Acerto</th></tr>' + rows + '</table>' +
      (confirming
        ? '<p class="note">Apagar estrelas, figurinhas e contagem de acertos deste jogo? Não dá para desfazer.</p><div class="row"><button class="tbtn" data-act="parents">Cancelar</button><button class="tbtn danger" data-act="resetYes">Sim, apagar tudo</button></div>'
        : '<div class="row"><button class="tbtn' + (save.sound ? ' on' : '') + '" data-act="sound">Som e voz: ' + (save.sound ? 'ligados' : 'desligados') + '</button>' +
          '<button class="tbtn' + (save.timer ? ' on' : '') + '" data-act="timer">Tempo para chutar: ' + (save.timer ? 'ligado' : 'desligado') + '</button></div>' +
          '<div class="row"><button class="tbtn' + (save.unlockAll ? ' on' : '') + '" data-act="unlock">Todos os campeonatos abertos: ' + (save.unlockAll ? 'sim' : 'não') + '</button></div>' +
          '<div class="row"><button class="tbtn danger" data-act="resetAsk">Zerar progresso</button><button class="tbtn" data-act="close">Fechar</button></div>'));
  }

  // ---- Toques ----
  function act(name, arg) {
    initAudio();
    switch (name) {
      case 'kick': kick(arg); return;
      case 'cont': if (S && S.phase === 'wait') { S.phase = 'idle'; sfx.tap(); S.k++; nextKick(); } return;
      case 'home': sfx.tap(); home(); return;
      case 'map': sfx.tap(); S = null; map(); return;
      case 'album': sfx.tap(); album(); return;
      case 'exit': location.href = '../'; return;
      case 'stage': sfx.tap(); startMatch(nextMatch(arg)); return;
      case 'again': case 'level': sfx.tap(); startMatch(arg); return;
      case 'card': say('Camisa ' + (arg + 1) + '. ' + (arg + 1) + ' mais ' + (arg + 1) + ' é ' + 2 * (arg + 1)); return;
      case 'gate': sfx.tap(); showGate(); return;
      case 'gateAns': if (arg === gateAnswer) showParents(false); else closeModal(); return;
      case 'parents': showParents(false); return;
      case 'sound': save.sound = !save.sound; persist(); if (!save.sound) hush(); else initAudio(); showParents(false); return;
      case 'timer': save.timer = !save.timer; persist(); showParents(false); return;
      case 'unlock': save.unlockAll = !save.unlockAll; persist(); showParents(false); return;
      case 'resetAsk': showParents(true); return;
      case 'resetYes': save.stars = []; save.right = []; save.wrong = []; save.unlockAll = false; persist(); closeModal(); home(); return;
      case 'close': closeModal(); home(); return;
    }
  }
  function onTap(e) {
    const el = e.target.closest ? e.target.closest('[data-act]') : null;
    if (!el) return;
    const arg = el.getAttribute('data-arg');
    act(el.getAttribute('data-act'), arg === null ? undefined : +arg);
  }
  stage.addEventListener('click', onTap);
  modal.addEventListener('click', onTap);

  home();
})();
