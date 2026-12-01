/* Volta ao Ninho. O Arthur comanda o filhote: setas para andar para trás e para a frente (lado esquerdo
   da tela) e botão de pular (lado direito; segurar o dedo = pulo mais alto).
   Não existe "perder": cair no riacho só volta um pouco. */
'use strict';
(() => {
  const cv = document.getElementById('game');
  const ctx = cv.getContext('2d');

  // ---- Ajustes do jogo ----
  const VH = 360;            // altura da tela em unidades de jogo
  const GY = 290;            // altura do chão
  const GRAV = 1700;
  const JUMP = 600;          // impulso do pulo
  const MIN_HOLD = 0.12;     // tempo mínimo de subida, mesmo com toque bem curto
  const PAD_JUMP = 820;      // impulso da folha-trampolim
  const JUMP_CUT = 220;      // ao soltar o dedo, a subida é limitada a isto
  const FLY_UP = 74;         // altura em que os pterossauros voam
  const HB_W = 30, HB_H = 44; // "corpo" do filhote para colisões
  const DINO_SCALE = 0.6;
  const NUMBERS = ['um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez',
    'onze', 'doze', 'treze', 'catorze', 'quinze', 'dezesseis', 'dezessete', 'dezoito', 'dezenove', 'vinte'];

  // ---- Cenários ----
  const THEMES = {
    floresta: { sky: '#DCE8E2', sun: '#F3EFD9', mount: '#C3D4CE', far: '#8FAC9C', near: '#557A5F', water: '#3F6F7A', wave: '#7FA9B0',
      dirt: '#54402D', grass: '#5E7B3A', stone: '#6A5642', rock: '#8A8378', rockDark: '#6F695F', fernBack: '#3F6B3A', fernFront: '#2F4A2A', button: '#3F6B3A' },
    pantano: { sky: '#EFE0C8', sun: '#F6C98F', mount: '#D6C3AA', far: '#A9A27E', near: '#6C6F47', water: '#4E6B58', wave: '#8FAE96',
      dirt: '#4A3D2B', grass: '#6F7A35', stone: '#5F503C', rock: '#8C8272', rockDark: '#6E6557', fernBack: '#566B2E', fernFront: '#39431F', button: '#6C6F47' },
    costa: { sky: '#B7C3DA', sun: '#F4F1E4', mount: '#93A1BF', far: '#66789A', near: '#3F4F6B', water: '#2C4A6B', wave: '#6F8FB3',
      dirt: '#3C3842', grass: '#4B6A5A', stone: '#55505E', rock: '#7F7C8A', rockDark: '#5F5C6B', fernBack: '#3A5A4E', fernFront: '#24343A', button: '#3F4F6B' },
    deserto: { sky: '#F2DEB8', sun: '#FBF0CF', mount: '#DDB98A', far: '#C79A62', near: '#A8743F', water: '#3F7F8A', wave: '#8FC0C4',
      dirt: '#8A5E36', grass: '#C9A25A', stone: '#74502F', rock: '#B08A62', rockDark: '#8C6A48', fernBack: '#7F8B3A', fernFront: '#4A5A28', button: '#A8743F', sparse: true },
    vulcao: { sky: '#5B4A55', sun: '#F2A65A', mount: '#3F3540', far: '#4A3F45', near: '#2F282E', water: '#D9541E', wave: '#F6A04A',
      dirt: '#2B2629', grass: '#4A4046', stone: '#3A3337', rock: '#6A6068', rockDark: '#4A424A', fernBack: '#4F5A3F', fernFront: '#1F1B1E', button: '#B5503C', splash: '#F6A04A' }
  };

  let VW = 640, scale = 1;
  // O jogo é sempre deitado. Com o celular em pé (ou com a rotação travada), a tela do jogo é
  // desenhada girada: é só virar o aparelho de lado, sem depender do giro automático do Android.
  let portrait = false;
  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2), iw = window.innerWidth, ih = window.innerHeight;
    portrait = ih > iw;
    const w = portrait ? ih : iw, h = portrait ? iw : ih;
    cv.style.width = w + 'px'; cv.style.height = h + 'px';
    cv.style.transform = portrait ? 'translateX(' + iw + 'px) rotate(90deg)' : 'none';
    cv.width = Math.round(w * dpr);
    cv.height = Math.round(h * dpr);
    scale = cv.height / VH;
    VW = cv.width / scale;
  }
  // posição do toque em unidades de jogo, já desfazendo o giro
  function touchPos(e) {
    const iw = window.innerWidth, ih = window.innerHeight;
    return portrait ? [e.clientY / ih * VW, (iw - e.clientX) / iw * VH] : [e.clientX / iw * VW, e.clientY / ih * VH];
  }
  window.addEventListener('resize', resize);
  resize();

  // ---- Progresso salvo no aparelho (a tela inicial lê as estrelas daqui) ----
  const SAVE_KEY = 'volta-ao-ninho-v1';
  let save = { stars: [], bones: [], seen: [] }; // bones[fase] = [achou1, achou2, achou3]; seen[fase] = carta já mostrada
  try { const s = JSON.parse(localStorage.getItem(SAVE_KEY)); if (s && s.stars) save = Object.assign(save, s); } catch (e) { /* começa do zero */ }
  // quem já tinha 3 estrelas antes de as cartas existirem achou os 3 ossos: a carta daquela fase já abre
  save.stars.forEach((st, i) => { if (st === 3 && !save.bones[i]) save.bones[i] = [true, true, true]; });
  function persist() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* armazenamento indisponível */ } }
  function saveStars(level, stars) { save.stars[level] = Math.max(save.stars[level] || 0, stars); persist(); }
  const bonesFound = i => (save.bones[i] || []).filter(Boolean).length;
  const cardOpen = i => bonesFound(i) === 3; // a carta da fase abre com os 3 ossos, mesmo achados em partidas diferentes
  const cardsOpen = () => Levels.filter((l, i) => cardOpen(i)).length;
  const unlocked = i => i === 0 || (save.stars[i - 1] || 0) > 0;
  function nextToPlay() { let i = 0; while (i < Levels.length - 1 && (save.stars[i] || 0) > 0) i++; return i; }

  // ---- Controles: o que está sendo apertado agora ----
  const touches = new Map();                    // dedo -> 'left' | 'right' | 'jump'
  const keys = { left: false, right: false };   // teclado, para testar no computador
  const test = { move: 0 };                     // usado só pelos testes automáticos
  function moveInput() {
    let l = keys.left, r = keys.right;
    touches.forEach(v => { if (v === 'left') l = true; if (v === 'right') r = true; });
    return test.move || ((r ? 1 : 0) - (l ? 1 : 0));
  }

  // ---- Fase atual ----
  let L, T, surfaces, S;
  function loadLevel(i) {
    L = Levels[i]; T = THEMES[L.theme];
    surfaces = []; // onde dá para pisar
    L.ground.forEach(g => surfaces.push({ x0: g[0], x1: g[1], y: GY, ground: true }));
    L.logs.forEach(l => surfaces.push({ x0: l.x, x1: l.x + l.w, y: GY - l.up }));
    L.rocks.forEach(r => surfaces.push({ x0: r.x, x1: r.x + r.w, y: GY - r.h }));
  }
  function reset(mode, lv) {
    if (lv == null) lv = S ? S.lv : nextToPlay();
    loadLevel(lv);
    touches.clear(); test.move = 0;
    const items = [];
    L.eggs.forEach(e => items.push({ kind: 'egg', x: e[0], y: GY - e[1], got: false }));
    const had = save.bones[lv] || [];
    L.bones.forEach((b, i) => items.push({ kind: 'bone', i: i, x: b[0], y: GY - b[1], got: !!had[i] }));
    S = {
      mode: mode, lv: lv, paused: false, t: 0,
      x: 80, y: GY, vy: 0, onGround: true, sup: surfaces[0], coyote: 0, buffer: 0, holding: false,
      jumped: false, jumpT: 0, moved: false, moving: false, face: 1, blocked: false, respawn: 0, blink: 0, hitCool: 0, safeX: 80, phase: 0,
      eggs: 0, bones: [!!had[0], !!had[1], !!had[2]], items: items, fx: [],
      bugs: L.bugs.map((b, i) => ({ x0: b.x0, x1: b.x1, x: b.x0, dir: 1, ph: i * 1.7 })),
      flyers: L.flyers.map((f, i) => ({ x0: f.x0, x1: f.x1, x: f.x0, dir: 1, ph: i * 2.3 })),
      pads: L.pads.map(p => ({ x: p.x, w: p.w, squash: 0 })), bounce: false,
      camX: 0, shown: 0, countTimer: 0, stars: 0, doneT: 0, newCard: false, card: -1, cardBack: 'album', cardT: 0
    };
  }
  reset('map');

  // ---- Som ----
  let ac = null;
  function initAudio() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ac = null; }
  }
  function tone(freq, dur, type, vol, slide, delay) {
    if (!ac) return;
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
  const sfx = {
    tap: () => tone(520, 0.08, 'triangle', 0.08),
    jump: () => tone(320, 0.16, 'sine', 0.1, 1.9),
    egg: () => { tone(880, 0.1, 'triangle', 0.12); tone(1320, 0.14, 'triangle', 0.1, 0, 0.07); },
    bone: () => { tone(660, 0.12, 'triangle', 0.12); tone(880, 0.12, 'triangle', 0.12, 0, 0.1); tone(1320, 0.22, 'triangle', 0.12, 0, 0.2); },
    splash: () => tone(240, 0.3, 'sine', 0.14, 0.35),
    bump: () => tone(140, 0.08, 'square', 0.05),
    count: n => tone(440 + n * 30, 0.14, 'triangle', 0.1),
    win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.12, 0, i * 0.13))
  };
  function say(word) {
    try {
      if (!window.speechSynthesis) return;
      const u = new SpeechSynthesisUtterance(word);
      u.lang = 'pt-BR'; u.rate = 1.05; u.pitch = 1.2;
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(u);
    } catch (e) { /* sem voz neste aparelho: segue só com o som */ }
  }

  // ---- Botões desenhados na tela ----
  const hit = (b, px, py) => Math.hypot(px - b.x, py - b.y) < b.r + 10;
  const cornerBtn = () => ({ x: 46, y: VH - 46, r: 26 });                 // casa (no mapa) ou mapa (na pausa)
  const pauseBtn = () => ({ x: VW - 36, y: 33, r: 19 });
  const doneBtns = () => ({
    map: { x: VW / 2 - 84, y: VH - 34, r: 24 },
    replay: { x: VW / 2, y: VH - 34, r: 24 },
    next: { x: VW / 2 + 84, y: VH - 34, r: 24 }
  });
  const COLS = 7; // 7 colunas x 3 linhas = 21 fases
  function levelBtn(i) {
    const row = Math.floor(i / COLS), col = i % COLS;
    const inRow = Math.min(COLS, Levels.length - row * COLS);
    return { x: VW * (col + 0.5 + (COLS - inRow) / 2) / COLS, y: 64 + row * 82, r: 24 };
  }

  // ---- Cartas ----
  const CARD_W = 540, CARD_H = 290;
  function sayCard(i) { const c = Cards.list[i]; say(c.name + '. ' + c.fact); }
  function openCard(i, back) {
    S.card = i; S.cardBack = back; S.cardT = 0; S.mode = 'card'; S.newCard = false;
    save.seen[i] = true; persist();
    sfx.bone(); sayCard(i);
  }
  function closeCard() {
    try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) { /* sem voz */ }
    S.mode = S.cardBack;
  }
  const cardScale = () => Math.min(1, (VW - 40) / CARD_W);
  // converte um toque na tela para a posição dentro da carta aberta
  function cardLocal(px, py) { const k = cardScale(); return { x: (px - VW / 2) / k + CARD_W / 2, y: (py - VH / 2) / k + CARD_H / 2 }; }
  const SPEAK_BTN = { x: CARD_W - 44, y: CARD_H - 42, r: 24 }, CLOSE_BTN = { x: CARD_W - 8, y: 8, r: 19 };
  const albumBtn = () => ({ x: VW - 46, y: VH - 46, r: 26 });
  function thumbRect(i) {
    const b = levelBtn(i), w = Math.min(74, VW / COLS - 8);
    return { x: b.x - w / 2, y: b.y - 28, w: w, h: 72 };
  }

  // ---- Controles ----
  function press(px, py) {
    initAudio();
    if (S.mode === 'map') {
      if (hit(cornerBtn(), px, py)) { location.href = '../'; return; }
      if (hit(albumBtn(), px, py)) { sfx.tap(); S.mode = 'album'; return; }
      for (let i = 0; i < Levels.length; i++) {
        if (hit(levelBtn(i), px, py)) { if (unlocked(i)) { sfx.tap(); reset('play', i); } else sfx.bump(); return; }
      }
      return;
    }
    if (S.mode === 'album') {
      if (hit(cornerBtn(), px, py)) { sfx.tap(); S.mode = 'map'; return; }
      for (let i = 0; i < Levels.length; i++) {
        const r = thumbRect(i);
        if (px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h) { if (cardOpen(i)) openCard(i, 'album'); else sfx.bump(); return; }
      }
      return;
    }
    if (S.mode === 'card') {
      if (S.cardT < 0.4) return;
      const p = cardLocal(px, py);
      if (hit(CLOSE_BTN, p.x, p.y)) { sfx.tap(); closeCard(); }
      else if (p.x >= 0 && p.x <= CARD_W && p.y >= 0 && p.y <= CARD_H) sayCard(S.card); // tocar na carta repete a fala
      else closeCard();
      return;
    }
    if (S.mode === 'done') {
      if (S.doneT <= 1 || S.newCard) return;
      const b = doneBtns();
      if (hit(b.map, px, py)) { sfx.tap(); reset('map'); }
      else if (hit(b.replay, px, py)) { sfx.tap(); reset('play', S.lv); }
      else if (S.lv < Levels.length - 1 && hit(b.next, px, py)) { sfx.tap(); reset('play', S.lv + 1); }
      return;
    }
    if (S.mode !== 'play') return;
    if (S.paused) {
      if (hit(cornerBtn(), px, py)) { sfx.tap(); reset('map'); } else S.paused = false;
      return;
    }
    if (hit(pauseBtn(), px, py)) { S.paused = true; return; }
    return moveRole(px) || 'jump';
  }
  // lado esquerdo da tela anda (seta de voltar ou seta de ir); o resto da tela pula
  function moveRole(px) { return px < VW * 0.45 ? (px < 94 ? 'left' : 'right') : null; }
  function startJump() { S.holding = true; S.buffer = 0.14; }
  function release() { S.holding = false; }
  cv.addEventListener('pointerdown', e => {
    e.preventDefault();
    const p = touchPos(e), role = press(p[0], p[1]);
    if (role) { touches.set(e.pointerId, role); if (role === 'jump') startJump(); }
  });
  cv.addEventListener('pointermove', e => { // deslizar o dedo de uma seta para a outra troca o sentido
    const role = touches.get(e.pointerId);
    if (role === 'left' || role === 'right') { const m = moveRole(touchPos(e)[0]); if (m) touches.set(e.pointerId, m); }
  });
  function pointerEnd(e) { if (touches.get(e.pointerId) === 'jump') release(); touches.delete(e.pointerId); }
  window.addEventListener('pointerup', pointerEnd);
  window.addEventListener('pointercancel', pointerEnd);
  window.addEventListener('keydown', e => {
    if (e.code === 'ArrowLeft') keys.left = true;
    else if (e.code === 'ArrowRight') keys.right = true;
    else if ((e.code === 'Space' || e.code === 'ArrowUp') && !e.repeat && S.mode === 'play' && !S.paused) startJump();
    else return;
    e.preventDefault();
  });
  window.addEventListener('keyup', e => {
    if (e.code === 'ArrowLeft') keys.left = false;
    else if (e.code === 'ArrowRight') keys.right = false;
    else if (e.code === 'Space' || e.code === 'ArrowUp') release();
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { touches.clear(); keys.left = keys.right = false; if (S.mode === 'play') S.paused = true; } });

  // ---- Efeitos ----
  function burst(x, y, color, n, up) {
    for (let i = 0; i < n; i++) {
      const a = up ? -Math.PI * (0.15 + 0.7 * Math.random()) : Math.random() * 6.28;
      const v = 60 + Math.random() * 120;
      S.fx.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.5 + Math.random() * 0.3, r: 2 + Math.random() * 2.5, color: color });
    }
  }

  // ---- Lógica ----
  function update(dt) {
    S.fx.forEach(p => { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 500 * dt; });
    S.fx = S.fx.filter(p => p.life > 0);
    if (S.mode === 'map' || S.mode === 'album') { S.t += dt; S.camX = (S.t * 14) % 1500; return; }
    if (S.mode === 'card') { S.cardT += dt; return; }
    if (S.paused) return;
    S.t += dt;

    let camTarget = S.x - VW * 0.38;
    if (S.mode === 'count' || S.mode === 'done') camTarget = L.nestX + 40 - VW * 0.5;
    camTarget = Math.max(0, Math.min(L.end - VW, camTarget));
    S.camX += (camTarget - S.camX) * Math.min(1, dt * 6);

    if (S.mode === 'count') { updateCount(dt); return; }
    if (S.mode === 'done') { S.doneT += dt; if (S.newCard && S.doneT > 2.2) openCard(S.lv, 'done'); return; }

    // bichinhos andando de um lado para o outro
    for (const b of S.bugs) {
      const k = 0.5 + 0.5 * Math.sin(S.t * 0.9 + b.ph), nx = b.x0 + (b.x1 - b.x0) * k;
      b.dir = nx >= b.x ? 1 : -1; b.x = nx;
    }
    for (const f of S.flyers) {
      const k = 0.5 + 0.5 * Math.sin(S.t * 1.1 + f.ph), nx = f.x0 + (f.x1 - f.x0) * k;
      f.dir = nx >= f.x ? 1 : -1; f.x = nx;
    }
    for (const p of S.pads) if (p.squash > 0) p.squash = Math.max(0, p.squash - dt * 3);

    if (S.blink > 0) S.blink -= dt;
    if (S.hitCool > 0) S.hitCool -= dt;
    if (S.respawn > 0) {
      S.respawn -= dt;
      if (S.respawn <= 0) {
        S.x = S.safeX; S.y = GY; S.vy = 0; S.onGround = true; S.blink = 1.2; S.buffer = 0;
        S.sup = surfaces.find(s => s.ground && S.x >= s.x0 && S.x <= s.x1) || surfaces[0];
      }
      return;
    }
    S.buffer -= dt; S.coyote -= dt;

    // o filhote só anda enquanto uma seta está apertada; pedras param o caminho dos dois lados
    const mv = moveInput();
    S.moving = mv !== 0;
    if (mv) { S.face = mv; S.moved = true; S.phase += dt * 14; }
    let nx = Math.max(20, S.x + mv * L.speed * dt);
    const wasBlocked = S.blocked;
    S.blocked = false;
    if (S.y > GY + 2) nx = S.x; // caindo no riacho
    else {
      for (const r of L.rocks) {
        if (S.y <= GY - r.h + 3) continue;
        if (S.x < r.x && nx + HB_W / 2 > r.x) { nx = r.x - HB_W / 2; S.blocked = true; }
        else if (S.x > r.x + r.w && nx - HB_W / 2 < r.x + r.w) nx = r.x + r.w + HB_W / 2;
      }
    }
    if (S.blocked && !wasBlocked) sfx.bump();

    if (S.onGround && !(nx >= S.sup.x0 - 6 && nx <= S.sup.x1 + 6)) { S.onGround = false; S.coyote = 0.1; }
    if (S.onGround && S.sup.ground) {
      for (const p of S.pads) {
        if (nx >= p.x && nx <= p.x + p.w) { // pisou na folha-trampolim: sobe sozinho, bem alto
          S.vy = -PAD_JUMP; S.onGround = false; S.coyote = 0; S.buffer = 0; S.bounce = true; S.jumped = true; p.squash = 1;
          tone(260, 0.28, 'sine', 0.12, 2.6);
          break;
        }
      }
    }
    if (S.buffer > 0 && (S.onGround || S.coyote > 0)) {
      S.bounce = false;
      S.vy = -JUMP; S.onGround = false; S.coyote = 0; S.buffer = 0; S.jumped = true; S.jumpT = 0; sfx.jump();
    }
    if (!S.onGround) {
      S.vy += GRAV * dt;
      S.jumpT += dt;
      if (!S.bounce && !S.holding && S.jumpT > MIN_HOLD && S.vy < -JUMP_CUT) S.vy = -JUMP_CUT; // toque rapidinho ainda dá um pulo que atravessa o riacho
      const ny = S.y + S.vy * dt;
      let land = null;
      if (S.vy >= 0) {
        for (const s of surfaces) {
          if (nx >= s.x0 - 6 && nx <= s.x1 + 6 && S.y <= s.y + 0.5 && ny >= s.y && (!land || s.y < land.y)) land = s;
        }
      }
      if (land) { S.y = land.y; S.vy = 0; S.onGround = true; S.sup = land; S.bounce = false; }
      else S.y = ny;
    }
    S.x = nx;
    if (S.onGround && S.sup.ground && S.x < S.sup.x1 - 60 && S.x > S.sup.x0 + 40) S.safeX = S.x;

    if (S.y > GY + 70) {
      burst(S.x, GY + 30, T.splash || '#BFE0E6', 14, true);
      sfx.splash(); S.respawn = 0.7;
      return;
    }

    // encostar num bichinho empurra o filhote para trás (sem perder nada)
    if (S.hitCool <= 0) {
      for (const b of S.bugs) {
        if (Math.abs(b.x - S.x) < 24 && S.y > GY - 20) {
          const onSeg = S.onGround && S.sup.ground, lo = onSeg ? S.sup.x0 + 20 : 20, hi = onSeg ? S.sup.x1 - 20 : 1e9;
          S.x = Math.max(lo, Math.min(hi, S.x + (S.x <= b.x ? -90 : 90))); // empurra para o lado de onde ele veio
          S.blink = 0.8; S.hitCool = 0.5; S.hits = (S.hits || 0) + 1;
          sfx.bump(); burst(b.x, GY - 14, '#F4EFD8', 6);
          break;
        }
      }
    }

    // pular em cima de um pterossauro também empurra para trás: debaixo dele é só passar correndo
    if (S.hitCool <= 0) {
      for (const f of S.flyers) {
        const up = GY - S.y;
        if (Math.abs(f.x - S.x) < 24 && up > 18 && up < 86) {
          S.x = Math.max(20, S.x + (S.x <= f.x ? -90 : 90)); S.vy = Math.max(S.vy, 0);
          S.blink = 0.8; S.hitCool = 0.5; S.hits = (S.hits || 0) + 1;
          sfx.bump(); burst(f.x, GY - FLY_UP, '#F4EFD8', 6);
          break;
        }
      }
    }

    // pegar ovos e ossos
    const cy = S.y - HB_H / 2;
    for (const it of S.items) {
      if (it.got) continue;
      if (Math.abs(it.x - S.x) < HB_W / 2 + 14 && Math.abs(it.y - cy) < HB_H / 2 + 14) {
        it.got = true;
        if (it.kind === 'egg') { S.eggs++; sfx.egg(); burst(it.x, it.y, '#F4EFD8', 6); }
        else { S.bones[it.i] = true; save.bones[S.lv] = S.bones.slice(); persist(); sfx.bone(); burst(it.x, it.y, '#FFE9A8', 12); }
      }
    }

    if (S.onGround && S.x >= L.nestX - 90) { S.mode = 'count'; S.countTimer = 0.9; S.shown = 0; S.face = 1; S.moving = false; }
  }

  function updateCount(dt) {
    S.countTimer -= dt;
    if (S.countTimer > 0) return;
    if (S.shown < S.eggs) {
      S.shown++;
      sfx.count(S.shown);
      say(NUMBERS[S.shown - 1] || String(S.shown));
      S.countTimer = S.shown === S.eggs ? 1.1 : 0.62;
    } else {
      S.stars = 1 + (S.eggs >= L.target ? 1 : 0) + (S.bones.every(Boolean) ? 1 : 0);
      S.mode = 'done'; S.doneT = 0;
      saveStars(S.lv, S.stars);
      S.newCard = cardOpen(S.lv) && !save.seen[S.lv];
      sfx.win();
      burst(L.nestX, GY - 60, '#FFD76A', 24);
    }
  }

  // ---- Desenho ----
  const rnd = i => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

  function hills(par, base, amp, color) {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.moveTo(0, VH);
    for (let x = 0; x <= VW + 20; x += 20) {
      const wx = x + S.camX * par;
      ctx.lineTo(x, base + Math.sin(wx * 0.006) * amp + Math.sin(wx * 0.017 + 1) * amp * 0.4);
    }
    ctx.lineTo(VW + 20, VH); ctx.closePath(); ctx.fill();
  }
  function pines(par, spacing, baseY, hMin, hVar, color, seed) {
    const off = S.camX * par;
    for (let i = Math.floor((off - 80) / spacing); i <= Math.ceil((off + VW + 80) / spacing); i++) {
      const wx = i * spacing + rnd(i + seed) * spacing * 0.6;
      Art.drawPine(ctx, wx - off, baseY, hMin + rnd(i * 3 + seed) * hVar, color);
    }
  }
  function ferns(par, spacing, baseY, w, color, seed) {
    const off = S.camX * par;
    for (let i = Math.floor((off - 80) / spacing); i <= Math.ceil((off + VW + 80) / spacing); i++) {
      if (rnd(i * 5 + seed) < 0.3) continue;
      const wx = i * spacing + rnd(i + seed) * spacing * 0.7;
      if (par !== 1 && Math.abs(wx - off - (L.nestX - S.camX)) < 120) continue; // não tapar o ninho
      if (par === 1 && !L.ground.some(g => wx > g[0] + 25 && wx < g[1] - 25)) continue; // nada de planta em cima do riacho
      Art.drawFern(ctx, wx - off, baseY, w * (0.8 + rnd(i * 7 + seed) * 0.5), color);
    }
  }
  function pill(x, y, w, h) {
    ctx.fillStyle = 'rgba(31,42,36,0.6)';
    ctx.beginPath();
    ctx.arc(x + h / 2, y + h / 2, h / 2, Math.PI / 2, Math.PI * 1.5);
    ctx.arc(x + w - h / 2, y + h / 2, h / 2, Math.PI * 1.5, Math.PI / 2);
    ctx.closePath(); ctx.fill();
  }
  function disc(b, color, grow) {
    ctx.fillStyle = color; ctx.beginPath(); ctx.arc(b.x, b.y, b.r + (grow || 0), 0, 7); ctx.fill();
  }

  function drawBackground() {
    ctx.fillStyle = T.sky; ctx.fillRect(0, 0, VW, VH);
    ctx.fillStyle = T.sun; ctx.beginPath(); ctx.arc(VW * 0.78, 84, 46, 0, 7); ctx.fill();
    // montanhas ao longe
    const off = (S.camX * 0.06) % 680;
    ctx.fillStyle = T.mount;
    for (let ox = -off; ox < VW; ox += 680) {
      ctx.beginPath(); ctx.moveTo(ox, VH);
      [[0, 228], [90, 148], [150, 188], [250, 114], [290, 126], [400, 208], [520, 168], [680, 228]].forEach(p => ctx.lineTo(ox + p[0], p[1]));
      ctx.lineTo(ox + 680, VH); ctx.closePath(); ctx.fill();
    }
    pines(0.2, T.sparse ? 430 : 170, 262, 110, 50, T.far, 3);
    hills(0.2, 252, 8, T.far);
    if (!T.sparse) pines(0.45, 260, 276, 150, 50, T.near, 11);
    hills(0.45, 268, 6, T.near);
  }

  function drawWorld() {
    const x0 = S.camX - 40, x1 = S.camX + VW + 40;
    // riacho por baixo de tudo
    ctx.fillStyle = T.water; ctx.fillRect(x0, GY + 26, VW + 80, VH - GY);
    ctx.strokeStyle = T.wave; ctx.lineWidth = 2; ctx.lineCap = 'round';
    L.ground.forEach((g, i) => {
      const nxt = L.ground[i + 1]; if (!nxt || nxt[0] < x0 || g[1] > x1) return;
      const w = Math.sin(S.t * 2 + i) * 3;
      ctx.beginPath();
      ctx.moveTo(g[1] + 8 + w, GY + 36); ctx.lineTo(g[1] + 26 + w, GY + 36);
      ctx.moveTo(g[1] + 22 - w, GY + 48); ctx.lineTo(nxt[0] - 8 - w, GY + 48);
      ctx.stroke();
    });
    // chão
    for (const g of L.ground) {
      if (g[1] < x0 || g[0] > x1) continue;
      const a = Math.max(g[0], x0), b = Math.min(g[1], x1);
      ctx.fillStyle = T.dirt; ctx.fillRect(a, GY, b - a, VH - GY);
      ctx.fillStyle = T.grass; ctx.fillRect(a, GY, b - a, 9);
      ctx.fillStyle = T.stone;
      for (let i = Math.ceil(a / 140) - 1; i * 140 < b; i++) {
        const sx = i * 140 + rnd(i) * 60;
        if (sx < g[0] + 24 || sx > g[1] - 24) continue;
        ctx.beginPath(); ctx.ellipse(sx, GY + 34 + rnd(i + 9) * 20, 12 + rnd(i + 2) * 10, 6, 0, 0, 7); ctx.fill();
      }
    }
    // troncos
    for (const l of L.logs) {
      if (l.x + l.w < x0 || l.x > x1) continue;
      const y = GY - l.up;
      ctx.fillStyle = '#6B4E36';
      ctx.beginPath();
      ctx.arc(l.x + 9, y + 9, 9, Math.PI / 2, Math.PI * 1.5); ctx.arc(l.x + l.w - 9, y + 9, 9, Math.PI * 1.5, Math.PI / 2);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#A58762'; ctx.beginPath(); ctx.ellipse(l.x + l.w - 4, y + 9, 4, 8, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = T.grass; ctx.lineWidth = 5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(l.x + 4, y + 1); ctx.quadraticCurveTo(l.x + l.w / 2, y - 4, l.x + l.w - 6, y + 1); ctx.stroke();
    }
    // pedras
    for (const r of L.rocks) {
      if (r.x + r.w < x0 || r.x > x1) continue;
      const t = GY - r.h;
      ctx.fillStyle = T.rock;
      ctx.beginPath();
      ctx.moveTo(r.x - 3, GY + 2); ctx.lineTo(r.x + 2, t + 8); ctx.quadraticCurveTo(r.x + 6, t, r.x + 14, t);
      ctx.lineTo(r.x + r.w - 8, t); ctx.quadraticCurveTo(r.x + r.w, t + 2, r.x + r.w + 1, t + 12); ctx.lineTo(r.x + r.w + 4, GY + 2);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = T.rockDark;
      ctx.beginPath(); ctx.moveTo(r.x + r.w - 12, t + 4); ctx.lineTo(r.x + r.w, t + 12); ctx.lineTo(r.x + r.w + 4, GY + 2); ctx.lineTo(r.x + r.w - 8, GY + 2); ctx.closePath(); ctx.fill();
    }

    for (const p of S.pads) if (p.x + p.w > x0 && p.x < x1) Art.drawPad(ctx, p.x, p.w, GY, p.squash);

    drawNest();

    for (const f of S.flyers) if (f.x > x0 && f.x < x1) Art.drawFlyer(ctx, f.x, GY - FLY_UP + Math.sin(S.t * 3 + f.ph) * 3, f.dir, S.t);
    for (const b of S.bugs) if (b.x > x0 && b.x < x1) Art.drawBug(ctx, b.x, GY, b.dir, S.t);

    // ovos e ossos
    for (const it of S.items) {
      if (it.got || it.x < x0 || it.x > x1) continue;
      const bob = Math.sin(S.t * 3 + it.x * 0.05) * 3;
      if (it.kind === 'egg') Art.drawEgg(ctx, it.x, it.y + bob, 28);
      else {
        ctx.fillStyle = 'rgba(255,233,168,' + (0.3 + 0.15 * Math.sin(S.t * 4)) + ')';
        ctx.beginPath(); ctx.arc(it.x, it.y + bob, 20, 0, 7); ctx.fill();
        Art.drawBone(ctx, it.x, it.y + bob, 32, 1, -0.4);
      }
    }

    // filhote
    if (S.respawn <= 0 && !(S.blink > 0 && Math.floor(S.blink * 10) % 2 === 0)) {
      const still = S.mode !== 'play' || S.paused;
      if (S.onGround) {
        ctx.fillStyle = 'rgba(40,50,30,0.3)';
        ctx.beginPath(); ctx.ellipse(S.x, S.y + 2, 20, 4, 0, 0, 7); ctx.fill();
      }
      Art.drawBaby(ctx, S.x, S.y, DINO_SCALE, {
        phase: S.phase, run: !still && S.moving, air: !S.onGround, flip: S.face < 0,
        eyesClosed: S.mode === 'done' && Math.sin(S.doneT * 3) > 0.6
      });
    }

    for (const p of S.fx) {
      ctx.globalAlpha = Math.min(1, p.life * 2.5);
      ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawNest() {
    const nx = L.nestX;
    if (nx + 400 < S.camX || nx - 200 > S.camX + VW) return;
    Art.drawAdult(ctx, nx + 175, GY, 1.5, true);
    ctx.fillStyle = '#A9743A'; ctx.beginPath(); ctx.ellipse(nx, GY - 2, 74, 20, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#7A5230'; ctx.beginPath(); ctx.ellipse(nx, GY - 7, 62, 13, 0, 0, 7); ctx.fill();
    const counting = S.mode === 'count' || S.mode === 'done';
    const slots = Math.max(L.target, counting ? S.shown : 0);
    for (let k = 0; k < slots; k++) {
      const row = Math.floor(k / 5), col = k % 5;
      const ex = nx - 44 + col * 22 + (row % 2) * 6, ey = GY - 18 - row * 15;
      if (counting && k < S.shown) Art.drawEgg(ctx, ex, ey, 26);
      else {
        ctx.strokeStyle = 'rgba(244,239,216,0.7)'; ctx.lineWidth = 1.5; ctx.setLineDash([3, 3]);
        ctx.beginPath(); ctx.ellipse(ex, ey, 8, 11, 0, 0, 7); ctx.stroke(); ctx.setLineDash([]);
      }
    }
    ctx.strokeStyle = '#C98A4B'; ctx.lineWidth = 8; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(nx - 68, GY + 2); ctx.quadraticCurveTo(nx, GY + 16, nx + 68, GY + 2); ctx.stroke();
    if (counting && S.shown > 0) {
      ctx.font = '500 64px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.lineWidth = 8; ctx.strokeStyle = '#2E3A33'; ctx.lineJoin = 'round';
      ctx.strokeText(String(S.shown), nx - 150, GY - 110);
      ctx.fillStyle = '#F4EFD8'; ctx.fillText(String(S.shown), nx - 150, GY - 110);
    }
    if (S.mode === 'done') Art.drawHeart(ctx, nx + 96, GY - 150 + Math.sin(S.doneT * 3) * 4, 1, '#D9627F');
  }

  function drawHud() {
    pill(16, 14, 116, 38);
    Art.drawEgg(ctx, 38, 33, 30);
    ctx.font = '500 19px system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.fillStyle = '#F1EBD8';
    ctx.fillText(S.eggs + '/' + L.target, 58, 40);
    pill(VW / 2 - 60, 14, 120, 38);
    for (let i = 0; i < 3; i++) Art.drawBone(ctx, VW / 2 - 35 + i * 35, 33, 30, S.bones[i] ? 1 : 0.28);
    if (S.mode === 'play') {
      const b = pauseBtn();
      disc(b, 'rgba(31,42,36,0.6)');
      ctx.fillStyle = '#F1EBD8'; ctx.fillRect(b.x - 7, b.y - 8, 5, 16); ctx.fillRect(b.x + 2, b.y - 8, 5, 16);
    }
  }

  // ---- Ícones dos botões ----
  function iconPlay(b, color) {
    const k = b.r / 46;
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.moveTo(b.x - 14 * k, b.y - 22 * k); ctx.lineTo(b.x + 24 * k, b.y); ctx.lineTo(b.x - 14 * k, b.y + 22 * k); ctx.closePath(); ctx.fill();
  }
  function iconReplay(b, color) {
    const k = b.r / 34;
    ctx.strokeStyle = color; ctx.lineWidth = 6 * k; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(b.x, b.y, 15 * k, -0.4, Math.PI * 1.45); ctx.stroke();
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.moveTo(b.x + 6 * k, b.y - 22 * k); ctx.lineTo(b.x + 22 * k, b.y - 9 * k); ctx.lineTo(b.x + 5 * k, b.y - 3 * k); ctx.closePath(); ctx.fill();
  }
  function iconHome(b, color) {
    ctx.strokeStyle = color; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(b.x - 14, b.y - 1); ctx.lineTo(b.x, b.y - 14); ctx.lineTo(b.x + 14, b.y - 1);
    ctx.moveTo(b.x - 9, b.y - 3); ctx.lineTo(b.x - 9, b.y + 12); ctx.lineTo(b.x + 9, b.y + 12); ctx.lineTo(b.x + 9, b.y - 3);
    ctx.stroke();
  }
  function iconMap(b, color) { // seis bolinhas = "todas as fases"
    ctx.fillStyle = color;
    for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) { ctx.beginPath(); ctx.arc(b.x - 10 + c * 10, b.y - 5 + r * 10, 3.4, 0, 7); ctx.fill(); }
  }
  function iconLock(b, color) {
    ctx.strokeStyle = color; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(b.x, b.y - 4, 7, Math.PI, 0); ctx.stroke();
    ctx.fillStyle = color; ctx.fillRect(b.x - 10, b.y - 4, 20, 15);
  }

  function drawMap(now) {
    ctx.fillStyle = 'rgba(31,42,36,0.45)'; ctx.fillRect(0, 0, VW, VH);
    const current = nextToPlay();
    for (let i = 0; i < Levels.length; i++) {
      const b = levelBtn(i), th = THEMES[Levels[i].theme], open = unlocked(i), st = save.stars[i] || 0;
      if (!open) { disc(b, 'rgba(31,42,36,0.75)'); iconLock(b, '#8FA39A'); continue; }
      const grow = i === current && st === 0 ? 3 + Math.sin(now * 5) * 3 : 0;
      disc(b, th.button, grow + 4);
      disc(b, '#F4EFD8', grow);
      ctx.font = '500 22px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = th.button;
      ctx.fillText(String(i + 1), b.x, b.y + 8);
      for (let k = 0; k < 3; k++) Art.drawStar(ctx, b.x - 15 + k * 15, b.y + b.r + 15, 7, k < st ? '#F2B705' : 'rgba(244,239,216,0.3)');
    }
    const h = cornerBtn(); disc(h, '#F4EFD8'); iconHome(h, '#3F6B3A');
    const a = albumBtn(), fresh = Levels.some((l, i) => cardOpen(i) && !save.seen[i]);
    pill(a.x - 104, a.y - 17, 84, 34);
    ctx.font = '500 17px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#F1EBD8';
    ctx.fillText(cardsOpen() + '/' + Levels.length, a.x - 68, a.y + 6);
    disc(a, '#F4EFD8', fresh ? 2 + Math.sin(now * 5) * 2 : 0); iconCards(a, '#3F6B3A', '#F4EFD8');
  }

  // Setas de andar (esquerda) e botão de pular (direita). Piscam para ensinar: a seta de ir no começo
  // da primeira fase, e o botão de pular quando o filhote está parado numa pedra.
  function ctrlBtn(x, y, r, on, pulse) {
    const g = pulse ? 3 + Math.sin(pulse * 6) * 3 : 0;
    ctx.fillStyle = on ? 'rgba(244,239,216,0.75)' : 'rgba(244,239,216,0.32)'; ctx.strokeStyle = '#F4EFD8'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(x, y, r + g, 0, 7); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = on ? '#3F6B3A' : '#F4EFD8'; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  }
  function drawControls(now) {
    const mv = moveInput(), y = VH - 50;
    [[50, -1], [138, 1]].forEach(b => {
      ctrlBtn(b[0], y, 34, mv === b[1], b[1] === 1 && S.lv === 0 && !S.moved ? now : 0);
      ctx.beginPath(); ctx.moveTo(b[0] - 8 * b[1], y - 13); ctx.lineTo(b[0] + 7 * b[1], y); ctx.lineTo(b[0] - 8 * b[1], y + 13); ctx.stroke();
    });
    const jx = VW - 64, jy = VH - 58;
    ctrlBtn(jx, jy, 40, S.holding, S.blocked ? now : 0);
    ctx.beginPath(); ctx.moveTo(jx, jy + 14); ctx.lineTo(jx, jy - 13); ctx.moveTo(jx - 12, jy - 2); ctx.lineTo(jx, jy - 15); ctx.lineTo(jx + 12, jy - 2); ctx.stroke();
  }

  function rrect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function iconCards(b, color, paper) {
    ctx.fillStyle = color; rrect(b.x - 5, b.y - 14, 17, 22, 3); ctx.fill();
    ctx.fillStyle = paper; rrect(b.x - 11, b.y - 9, 17, 22, 3); ctx.fill();
    ctx.strokeStyle = color; ctx.lineWidth = 2.5; rrect(b.x - 11, b.y - 9, 17, 22, 3); ctx.stroke();
  }

  function drawAlbum(now) {
    ctx.fillStyle = 'rgba(31,42,36,0.6)'; ctx.fillRect(0, 0, VW, VH);
    for (let i = 0; i < Levels.length; i++) {
      const r = thumbRect(i);
      if (cardOpen(i)) {
        const fresh = !save.seen[i], g = fresh ? 2 + Math.sin(now * 5) * 2 : 0;
        ctx.fillStyle = '#B89B5E'; rrect(r.x - 3 - g, r.y - 3 - g, r.w + 6 + g * 2, r.h + 6 + g * 2, 10); ctx.fill();
        ctx.fillStyle = '#F1E7D0'; rrect(r.x, r.y, r.w, r.h, 8); ctx.fill();
        const aw = r.w - 8;
        Cards.drawAnimal(ctx, i, r.x + 4, r.y + (r.h - aw * 0.6) / 2, aw);
      } else {
        ctx.fillStyle = 'rgba(138,127,112,0.85)'; rrect(r.x, r.y, r.w, r.h, 8); ctx.fill();
        Cards.drawAnimal(ctx, i, r.x + 8, r.y + 8, r.w - 16, '#6F665A'); // só a sombra do animal
        const have = save.bones[i] || [];
        for (let k = 0; k < 3; k++) Art.drawBone(ctx, r.x + r.w / 2 - 20 + k * 20, r.y + r.h - 12, 17, have[k] ? 1 : 0.25);
      }
    }
    const m = cornerBtn(); disc(m, '#F4EFD8'); iconMap(m, '#3F6B3A');
  }

  function drawCard(now) {
    const i = S.card, c = Cards.list[i], k = cardScale() * Math.min(1, 0.6 + S.cardT * 2.5);
    ctx.fillStyle = 'rgba(20,28,24,0.7)'; ctx.fillRect(0, 0, VW, VH);
    ctx.save();
    ctx.translate(VW / 2, VH / 2); ctx.scale(k, k); ctx.translate(-CARD_W / 2, -CARD_H / 2);
    ctx.fillStyle = '#B89B5E'; rrect(-4, -4, CARD_W + 8, CARD_H + 8, 18); ctx.fill();
    ctx.fillStyle = '#F1E7D0'; rrect(0, 0, CARD_W, CARD_H, 14); ctx.fill();

    // retrato do animal no lugar onde vivia
    const px = 14, py = 14, pw = 286, ph = 196;
    ctx.save(); rrect(px, py, pw, ph, 8); ctx.clip();
    if (c.place === 'mar') {
      ctx.fillStyle = '#7FB2C4'; ctx.fillRect(px, py, pw, ph);
      ctx.fillStyle = '#5E97AD'; ctx.fillRect(px, py + ph * 0.62, pw, ph);
      ctx.strokeStyle = '#B9D9E2'; ctx.lineWidth = 2; ctx.lineCap = 'round';
      [[30, 34, 26], [150, 22, 34], [230, 44, 22]].forEach(w => { ctx.beginPath(); ctx.moveTo(px + w[0], py + w[1]); ctx.lineTo(px + w[0] + w[2], py + w[1]); ctx.stroke(); });
      Cards.drawAnimal(ctx, i, px + 18, py + 30, 250);
    } else if (c.place === 'ceu') {
      ctx.fillStyle = '#BFDDEA'; ctx.fillRect(px, py, pw, ph);
      ctx.fillStyle = '#F4F6F2';
      [[60, 150, 34], [100, 158, 26], [220, 40, 30], [250, 46, 22]].forEach(w => { ctx.beginPath(); ctx.ellipse(px + w[0], py + w[1], w[2], w[2] * 0.4, 0, 0, 7); ctx.fill(); });
      Cards.drawAnimal(ctx, i, px + 18, py + 22, 250);
    } else {
      ctx.fillStyle = '#DCE8E2'; ctx.fillRect(px, py, pw, ph);
      ctx.fillStyle = '#C3D4CE';
      ctx.beginPath(); ctx.moveTo(px, py + 150); ctx.lineTo(px + 60, py + 96); ctx.lineTo(px + 110, py + 124); ctx.lineTo(px + 180, py + 80); ctx.lineTo(px + pw, py + 140); ctx.lineTo(px + pw, py + ph); ctx.lineTo(px, py + ph); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#6F8B55'; ctx.fillRect(px, py + ph - 36, pw, 36);
      Cards.drawAnimal(ctx, i, px + 18, py + ph - 28 - 137.5, 250);
    }
    ctx.restore();

    // tamanho ao lado de uma criança
    const sx = 312, sw = 214;
    ctx.fillStyle = '#E4D6B4'; rrect(sx, 14, sw, 112, 8); ctx.fill();
    const base = 14 + 96, ppm = Math.min(150 / c.len, 30), aw = c.len * ppm;
    ctx.strokeStyle = '#9A8C6B'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(sx + 10, base + 1); ctx.lineTo(sx + sw - 10, base + 1); ctx.stroke();
    Cards.drawChild(ctx, sx + 26, base, Math.max(6, 1.2 * ppm), '#B5503C');
    Cards.drawAnimal(ctx, i, sx + 48, base - aw * 0.55, aw, '#4A3B2C');

    // o que comia
    ctx.fillStyle = { planta: '#D5DDB8', carne: '#EBCFC0', peixe: '#C5DDE6' }[c.food]; rrect(sx, 136, sw, 74, 8); ctx.fill();
    Cards.drawFood(ctx, c.food, sx + sw / 2, 173, 1.5);

    // nome (a voz lê o nome e a curiosidade)
    ctx.font = '700 26px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#4A3B2C';
    ctx.fillText(c.name, 14 + 143, 256);
    disc(SPEAK_BTN, '#3F6B3A', Math.sin(now * 4) * 1.5);
    ctx.fillStyle = '#F4EFD8';
    ctx.beginPath(); ctx.moveTo(SPEAK_BTN.x - 12, SPEAK_BTN.y - 5); ctx.lineTo(SPEAK_BTN.x - 6, SPEAK_BTN.y - 5); ctx.lineTo(SPEAK_BTN.x + 1, SPEAK_BTN.y - 11); ctx.lineTo(SPEAK_BTN.x + 1, SPEAK_BTN.y + 11); ctx.lineTo(SPEAK_BTN.x - 6, SPEAK_BTN.y + 5); ctx.lineTo(SPEAK_BTN.x - 12, SPEAK_BTN.y + 5); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#F4EFD8'; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(SPEAK_BTN.x + 3, SPEAK_BTN.y, 6, -0.9, 0.9); ctx.stroke();
    ctx.beginPath(); ctx.arc(SPEAK_BTN.x + 3, SPEAK_BTN.y, 11, -0.9, 0.9); ctx.stroke();
    disc(CLOSE_BTN, '#4A3B2C');
    ctx.strokeStyle = '#F4EFD8'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(CLOSE_BTN.x - 6, CLOSE_BTN.y - 6); ctx.lineTo(CLOSE_BTN.x + 6, CLOSE_BTN.y + 6); ctx.moveTo(CLOSE_BTN.x + 6, CLOSE_BTN.y - 6); ctx.lineTo(CLOSE_BTN.x - 6, CLOSE_BTN.y + 6); ctx.stroke();
    ctx.restore();
  }

  function drawOverlays(now) {
    if (S.mode === 'map') { drawMap(now); return; }
    if (S.mode === 'album') { drawAlbum(now); return; }
    if (S.mode === 'card') { if (S.cardBack === 'album') drawAlbum(now); drawCard(now); return; }
    if (S.paused) {
      ctx.fillStyle = 'rgba(31,42,36,0.35)'; ctx.fillRect(0, 0, VW, VH);
      const p = { x: VW / 2, y: VH / 2, r: 46 + Math.sin(now * 4) * 3 };
      disc(p, '#F4EFD8'); iconPlay({ x: p.x, y: p.y, r: 46 }, '#3F6B3A');
      const m = cornerBtn(); disc(m, '#F4EFD8'); iconMap(m, '#3F6B3A');
      return;
    }
    if (S.mode === 'play') drawControls(now);
    if (S.mode === 'done') {
      for (let i = 0; i < 3; i++) {
        const appear = Math.max(0, Math.min(1, (S.doneT - i * 0.3) * 4));
        Art.drawStar(ctx, VW / 2 - 56 + i * 56, 96, 24 * (i < S.stars ? appear : 1), i < S.stars ? '#F2B705' : 'rgba(31,42,36,0.35)');
      }
      if (S.doneT > 1 && !S.newCard) {
        const b = doneBtns();
        disc(b.map, '#F4EFD8'); iconMap(b.map, '#3F6B3A');
        disc(b.replay, '#F4EFD8'); iconReplay(b.replay, '#3F6B3A');
        if (S.lv < Levels.length - 1) { disc(b.next, '#F2B705', 2 + Math.sin(now * 5) * 2); iconPlay(b.next, '#3B2A10'); }
      }
    }
  }

  function draw(now) {
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    drawBackground();
    ferns(1, 190, GY + 2, 50, T.fernBack, 5);
    ctx.save();
    ctx.translate(-S.camX, 0);
    drawWorld();
    ctx.restore();
    ferns(1.25, 330, VH + 6, 96, T.fernFront, 21);
    if (S.mode === 'play' || S.mode === 'count' || S.mode === 'done' || (S.mode === 'card' && S.cardBack === 'done')) drawHud();
    drawOverlays(now);
  }

  // ---- Laço principal ----
  let last = 0;
  function frame(ms) {
    const now = ms / 1000;
    let rem = Math.min(0.05, now - last || 0);
    last = now;
    while (rem > 0) { const d = Math.min(rem, 1 / 60); update(d); rem -= d; }
    draw(now);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // usado só para testes automáticos
  window.DinoTest = { hold: d => { test.move = d; }, jump: startJump, state: () => S, save: () => save, openCard: openCard, thumbRect: thumbRect, level: () => L, update: update, press: press, release: release, reset: reset, levelBtn: levelBtn, doneBtns: doneBtns };
})();
