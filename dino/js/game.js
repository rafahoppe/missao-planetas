/* Volta ao Ninho — fase 1. O filhote corre sozinho; tocar na tela faz pular
   (segurar o dedo = pulo mais alto). Não existe "perder": cair no riacho só volta um pouco. */
'use strict';
(() => {
  const cv = document.getElementById('game');
  const ctx = cv.getContext('2d');

  // ---- Ajustes do jogo ----
  const VH = 360;            // altura da tela em unidades de jogo
  const GY = 290;            // altura do chão
  const SPEED = 130;         // corrida (unidades por segundo)
  const GRAV = 1700;
  const JUMP = 600;          // impulso do pulo
  const MIN_HOLD = 0.12;     // tempo mínimo de subida, mesmo com toque bem curto
  const JUMP_CUT = 220;      // ao soltar o dedo, a subida é limitada a isto
  const HB_W = 30, HB_H = 44; // "corpo" do filhote para colisões
  const DINO_SCALE = 0.6;
  const NUMBERS = ['um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez',
    'onze', 'doze', 'treze', 'catorze', 'quinze', 'dezesseis', 'dezessete', 'dezoito', 'dezenove', 'vinte'];

  let VW = 640, scale = 1;
  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.round(window.innerWidth * dpr);
    cv.height = Math.round(window.innerHeight * dpr);
    scale = cv.height / VH;
    VW = cv.width / scale;
  }
  window.addEventListener('resize', resize);
  resize();

  // ---- Superfícies onde dá para pisar ----
  const surfaces = [];
  Level.ground.forEach(g => surfaces.push({ x0: g[0], x1: g[1], y: GY, ground: true }));
  Level.logs.forEach(l => surfaces.push({ x0: l.x, x1: l.x + l.w, y: GY - l.up }));
  Level.rocks.forEach(r => surfaces.push({ x0: r.x, x1: r.x + r.w, y: GY - r.h }));

  let S;
  function reset(mode) {
    const items = [];
    Level.eggs.forEach(e => items.push({ kind: 'egg', x: e[0], y: GY - e[1], got: false }));
    Level.bones.forEach((b, i) => items.push({ kind: 'bone', i: i, x: b[0], y: GY - b[1], got: false }));
    S = {
      mode: mode || 'title', paused: false, t: 0,
      x: 80, y: GY, vy: 0, onGround: true, sup: surfaces[0], coyote: 0, buffer: 0, holding: false,
      jumped: false, jumpT: 0, blocked: false, respawn: 0, blink: 0, safeX: 80, phase: 0,
      eggs: 0, bones: [false, false, false], items: items, fx: [],
      camX: 0, shown: 0, countTimer: 0, stars: 0, doneT: 0
    };
  }
  reset('title');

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
    jump: () => tone(320, 0.16, 'sine', 0.1, 1.9),
    egg: () => { tone(880, 0.1, 'triangle', 0.12); tone(1320, 0.14, 'triangle', 0.1, 0, 0.07); },
    bone: () => { tone(660, 0.12, 'triangle', 0.12); tone(880, 0.12, 'triangle', 0.12, 0, 0.1); tone(1320, 0.22, 'triangle', 0.12, 0, 0.2); },
    splash: () => tone(240, 0.3, 'sine', 0.14, 0.35),
    bump: () => tone(140, 0.08, 'square', 0.05),
    count: n => tone(440 + n * 40, 0.14, 'triangle', 0.1),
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

  // ---- Progresso salvo no aparelho (a tela inicial lê as estrelas daqui) ----
  const SAVE_KEY = 'volta-ao-ninho-v1';
  function saveStars(level, stars) {
    try {
      const s = JSON.parse(localStorage.getItem(SAVE_KEY)) || { stars: [] };
      s.stars[level] = Math.max(s.stars[level] || 0, stars);
      localStorage.setItem(SAVE_KEY, JSON.stringify(s));
    } catch (e) { /* armazenamento indisponível */ }
  }

  // ---- Botão de casa: volta para a tela inicial (aparece com o jogo parado) ----
  const HOME_X = 46, HOME_Y = VH - 46;
  function homeVisible() { return S.mode === 'title' || S.paused || (S.mode === 'done' && S.doneT > 1); }
  function drawHome() {
    ctx.fillStyle = '#F4EFD8'; ctx.beginPath(); ctx.arc(HOME_X, HOME_Y, 26, 0, 7); ctx.fill();
    ctx.strokeStyle = '#3F6B3A'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(HOME_X - 14, HOME_Y - 1); ctx.lineTo(HOME_X, HOME_Y - 14); ctx.lineTo(HOME_X + 14, HOME_Y - 1);
    ctx.moveTo(HOME_X - 9, HOME_Y - 3); ctx.lineTo(HOME_X - 9, HOME_Y + 12); ctx.lineTo(HOME_X + 9, HOME_Y + 12); ctx.lineTo(HOME_X + 9, HOME_Y - 3);
    ctx.stroke();
  }

  // ---- Controles ----
  function press(px, py) {
    initAudio();
    if (homeVisible() && Math.hypot(px - HOME_X, py - HOME_Y) < 36) { location.href = '../'; return; }
    if (S.mode === 'title') { S.mode = 'play'; return; }
    if (S.mode === 'done') { if (S.doneT > 1) reset('play'); return; }
    if (S.mode !== 'play') return;
    if (S.paused) { S.paused = false; return; }
    if (px > VW - 72 && py < 68) { S.paused = true; return; }
    S.holding = true; S.buffer = 0.14;
  }
  function release() { S.holding = false; }
  cv.addEventListener('pointerdown', e => { e.preventDefault(); press(e.clientX / window.innerWidth * VW, e.clientY / window.innerHeight * VH); });
  window.addEventListener('pointerup', release);
  window.addEventListener('pointercancel', release);
  window.addEventListener('keydown', e => { if ((e.code === 'Space' || e.code === 'ArrowUp') && !e.repeat) { e.preventDefault(); press(0, VH); } });
  window.addEventListener('keyup', e => { if (e.code === 'Space' || e.code === 'ArrowUp') release(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && S.mode === 'play') S.paused = true; });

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
    if (S.mode === 'title' || S.paused) return;
    S.t += dt;

    let camTarget = S.x - VW * 0.28;
    if (S.mode === 'count' || S.mode === 'done') camTarget = Level.nestX + 40 - VW * 0.5;
    camTarget = Math.max(0, Math.min(Level.end - VW, camTarget));
    S.camX += (camTarget - S.camX) * Math.min(1, dt * 6);

    if (S.mode === 'count') { updateCount(dt); return; }
    if (S.mode === 'done') { S.doneT += dt; return; }

    if (S.blink > 0) S.blink -= dt;
    if (S.respawn > 0) {
      S.respawn -= dt;
      if (S.respawn <= 0) {
        S.x = S.safeX; S.y = GY; S.vy = 0; S.onGround = true; S.blink = 1.2; S.buffer = 0;
        S.sup = surfaces.find(s => s.ground && S.x >= s.x0 && S.x <= s.x1) || surfaces[0];
      }
      return;
    }
    S.buffer -= dt; S.coyote -= dt;
    S.phase += dt * 14;

    // corrida para a frente, parando em pedras
    let nx = S.x + SPEED * dt;
    const wasBlocked = S.blocked;
    S.blocked = false;
    if (S.y > GY + 2) nx = S.x; // caindo no riacho
    else {
      for (const r of Level.rocks) {
        if (S.y > GY - r.h + 3 && S.x < r.x && nx + HB_W / 2 > r.x) { nx = r.x - HB_W / 2; S.blocked = true; }
      }
    }
    if (S.blocked && !wasBlocked) sfx.bump();

    if (S.onGround && !(nx >= S.sup.x0 - 6 && nx <= S.sup.x1 + 6)) { S.onGround = false; S.coyote = 0.1; }
    if (S.buffer > 0 && (S.onGround || S.coyote > 0)) {
      S.vy = -JUMP; S.onGround = false; S.coyote = 0; S.buffer = 0; S.jumped = true; S.jumpT = 0; sfx.jump();
    }
    if (!S.onGround) {
      S.vy += GRAV * dt;
      S.jumpT += dt;
      if (!S.holding && S.jumpT > MIN_HOLD && S.vy < -JUMP_CUT) S.vy = -JUMP_CUT; // toque rapidinho ainda dá um pulo que atravessa o riacho
      const ny = S.y + S.vy * dt;
      let land = null;
      if (S.vy >= 0) {
        for (const s of surfaces) {
          if (nx >= s.x0 - 6 && nx <= s.x1 + 6 && S.y <= s.y + 0.5 && ny >= s.y && (!land || s.y < land.y)) land = s;
        }
      }
      if (land) { S.y = land.y; S.vy = 0; S.onGround = true; S.sup = land; }
      else S.y = ny;
    }
    S.x = nx;
    if (S.onGround && S.sup.ground && S.x < S.sup.x1 - 60) S.safeX = S.x;

    if (S.y > GY + 70) {
      burst(S.x, GY + 30, '#BFE0E6', 14, true);
      sfx.splash(); S.respawn = 0.7;
      return;
    }

    // pegar ovos e ossos
    const cy = S.y - HB_H / 2;
    for (const it of S.items) {
      if (it.got) continue;
      if (Math.abs(it.x - S.x) < HB_W / 2 + 14 && Math.abs(it.y - cy) < HB_H / 2 + 14) {
        it.got = true;
        if (it.kind === 'egg') { S.eggs++; sfx.egg(); burst(it.x, it.y, '#F4EFD8', 6); }
        else { S.bones[it.i] = true; sfx.bone(); burst(it.x, it.y, '#FFE9A8', 12); }
      }
    }

    if (S.onGround && S.x >= Level.nestX - 90) { S.mode = 'count'; S.countTimer = 0.9; S.shown = 0; }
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
      S.stars = 1 + (S.eggs >= Level.target ? 1 : 0) + (S.bones.every(Boolean) ? 1 : 0);
      S.mode = 'done'; S.doneT = 0;
      saveStars(0, S.stars);
      sfx.win();
      burst(Level.nestX, GY - 60, '#FFD76A', 24);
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
      if (par !== 1 && Math.abs(wx - off - (Level.nestX - S.camX)) < 120) continue; // não tapar o ninho
      if (par === 1 && !Level.ground.some(g => wx > g[0] + 25 && wx < g[1] - 25)) continue; // nada de planta em cima do riacho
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

  function drawBackground() {
    ctx.fillStyle = '#DCE8E2'; ctx.fillRect(0, 0, VW, VH);
    ctx.fillStyle = '#F3EFD9'; ctx.beginPath(); ctx.arc(VW * 0.78, 84, 46, 0, 7); ctx.fill();
    // montanhas ao longe
    const off = (S.camX * 0.06) % 680;
    ctx.fillStyle = '#C3D4CE';
    for (let ox = -off; ox < VW; ox += 680) {
      ctx.beginPath(); ctx.moveTo(ox, VH);
      [[0, 228], [90, 148], [150, 188], [250, 114], [290, 126], [400, 208], [520, 168], [680, 228]].forEach(p => ctx.lineTo(ox + p[0], p[1]));
      ctx.lineTo(ox + 680, VH); ctx.closePath(); ctx.fill();
    }
    pines(0.2, 170, 262, 110, 50, '#8FAC9C', 3);
    hills(0.2, 252, 8, '#8FAC9C');
    pines(0.45, 260, 276, 150, 50, '#557A5F', 11);
    hills(0.45, 268, 6, '#557A5F');
  }

  function drawWorld() {
    const x0 = S.camX - 40, x1 = S.camX + VW + 40;
    // riacho por baixo de tudo
    ctx.fillStyle = '#3F6F7A'; ctx.fillRect(x0, GY + 26, VW + 80, VH - GY);
    ctx.strokeStyle = '#7FA9B0'; ctx.lineWidth = 2; ctx.lineCap = 'round';
    Level.ground.forEach((g, i) => {
      const nxt = Level.ground[i + 1]; if (!nxt) return;
      const w = Math.sin(S.t * 2 + i) * 3;
      ctx.beginPath();
      ctx.moveTo(g[1] + 8 + w, GY + 36); ctx.lineTo(g[1] + 26 + w, GY + 36);
      ctx.moveTo(g[1] + 22 - w, GY + 48); ctx.lineTo(nxt[0] - 8 - w, GY + 48);
      ctx.stroke();
    });
    // chão
    for (const g of Level.ground) {
      if (g[1] < x0 || g[0] > x1) continue;
      ctx.fillStyle = '#54402D'; ctx.fillRect(g[0], GY, g[1] - g[0], VH - GY);
      ctx.fillStyle = '#5E7B3A'; ctx.fillRect(g[0], GY, g[1] - g[0], 9);
      ctx.fillStyle = '#6A5642';
      for (let i = Math.ceil(g[0] / 140); i * 140 < g[1] - 30; i++) {
        const sx = i * 140 + rnd(i) * 60;
        if (sx < g[0] + 20) continue;
        ctx.beginPath(); ctx.ellipse(sx, GY + 34 + rnd(i + 9) * 20, 12 + rnd(i + 2) * 10, 6, 0, 0, 7); ctx.fill();
      }
    }
    // troncos
    for (const l of Level.logs) {
      if (l.x + l.w < x0 || l.x > x1) continue;
      const y = GY - l.up;
      ctx.fillStyle = '#6B4E36';
      ctx.beginPath();
      ctx.arc(l.x + 9, y + 9, 9, Math.PI / 2, Math.PI * 1.5); ctx.arc(l.x + l.w - 9, y + 9, 9, Math.PI * 1.5, Math.PI / 2);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#A58762'; ctx.beginPath(); ctx.ellipse(l.x + l.w - 4, y + 9, 4, 8, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = '#5E7B3A'; ctx.lineWidth = 5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(l.x + 4, y + 1); ctx.quadraticCurveTo(l.x + l.w / 2, y - 4, l.x + l.w - 6, y + 1); ctx.stroke();
    }
    // pedras
    for (const r of Level.rocks) {
      if (r.x + r.w < x0 || r.x > x1) continue;
      const t = GY - r.h;
      ctx.fillStyle = '#8A8378';
      ctx.beginPath();
      ctx.moveTo(r.x - 3, GY + 2); ctx.lineTo(r.x + 2, t + 8); ctx.quadraticCurveTo(r.x + 6, t, r.x + 14, t);
      ctx.lineTo(r.x + r.w - 8, t); ctx.quadraticCurveTo(r.x + r.w, t + 2, r.x + r.w + 1, t + 12); ctx.lineTo(r.x + r.w + 4, GY + 2);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#6F695F';
      ctx.beginPath(); ctx.moveTo(r.x + r.w - 12, t + 4); ctx.lineTo(r.x + r.w, t + 12); ctx.lineTo(r.x + r.w + 4, GY + 2); ctx.lineTo(r.x + r.w - 8, GY + 2); ctx.closePath(); ctx.fill();
    }

    drawNest();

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
        phase: S.phase, run: !still, air: !S.onGround,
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
    const nx = Level.nestX;
    if (nx + 400 < S.camX || nx - 200 > S.camX + VW) return;
    Art.drawAdult(ctx, nx + 175, GY, 1.5, true);
    ctx.fillStyle = '#A9743A'; ctx.beginPath(); ctx.ellipse(nx, GY - 2, 74, 20, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#7A5230'; ctx.beginPath(); ctx.ellipse(nx, GY - 7, 62, 13, 0, 0, 7); ctx.fill();
    const counting = S.mode === 'count' || S.mode === 'done';
    const slots = Math.max(Level.target, counting ? S.shown : 0);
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
      ctx.strokeText(String(S.shown), nx, GY - 120);
      ctx.fillStyle = '#F4EFD8'; ctx.fillText(String(S.shown), nx, GY - 120);
    }
    if (S.mode === 'done') Art.drawHeart(ctx, nx + 96, GY - 150 + Math.sin(S.doneT * 3) * 4, 1, '#D9627F');
  }

  function drawHud() {
    pill(16, 14, 108, 38);
    Art.drawEgg(ctx, 38, 33, 30);
    ctx.font = '500 19px system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.fillStyle = '#F1EBD8';
    ctx.fillText(S.eggs + '/' + Level.target, 58, 40);
    pill(VW / 2 - 60, 14, 120, 38);
    for (let i = 0; i < 3; i++) Art.drawBone(ctx, VW / 2 - 35 + i * 35, 33, 30, S.bones[i] ? 1 : 0.28);
    if (S.mode === 'play') {
      ctx.fillStyle = 'rgba(31,42,36,0.6)'; ctx.beginPath(); ctx.arc(VW - 36, 33, 19, 0, 7); ctx.fill();
      ctx.fillStyle = '#F1EBD8'; ctx.fillRect(VW - 43, 25, 5, 16); ctx.fillRect(VW - 34, 25, 5, 16);
    }
  }

  function playButton(pulse) {
    const r = 46 + Math.sin(pulse * 4) * 3;
    ctx.fillStyle = 'rgba(31,42,36,0.35)'; ctx.fillRect(0, 0, VW, VH);
    ctx.fillStyle = '#F4EFD8'; ctx.beginPath(); ctx.arc(VW / 2, VH / 2, r, 0, 7); ctx.fill();
    ctx.fillStyle = '#3F6B3A';
    ctx.beginPath(); ctx.moveTo(VW / 2 - 14, VH / 2 - 22); ctx.lineTo(VW / 2 + 24, VH / 2); ctx.lineTo(VW / 2 - 14, VH / 2 + 22); ctx.closePath(); ctx.fill();
  }

  function drawOverlays(now) {
    if (S.mode === 'title' || S.paused) { playButton(now); drawHome(); return; }
    // dica de "toque para pular": até o primeiro pulo, e sempre que ficar preso numa pedra
    if (S.mode === 'play' && ((!S.jumped && S.x > 380) || S.blocked)) {
      const x = VW - 78, y = VH - 78, r = 30 + Math.sin(now * 6) * 4;
      ctx.fillStyle = 'rgba(244,239,216,0.35)'; ctx.strokeStyle = '#F4EFD8'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.stroke();
      ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(x, y + 12); ctx.lineTo(x, y - 12); ctx.moveTo(x - 10, y - 2); ctx.lineTo(x, y - 13); ctx.lineTo(x + 10, y - 2); ctx.stroke();
    }
    if (S.mode === 'done') {
      for (let i = 0; i < 3; i++) {
        const appear = Math.max(0, Math.min(1, (S.doneT - i * 0.3) * 4));
        Art.drawStar(ctx, VW / 2 - 56 + i * 56, 96, 24 * (i < S.stars ? appear : 1), i < S.stars ? '#F2B705' : 'rgba(31,42,36,0.35)');
      }
      if (S.doneT > 1) {
        drawHome();
        // botão de jogar de novo
        const x = VW / 2 - 150, y = VH / 2 + 10;
        ctx.fillStyle = '#F4EFD8'; ctx.beginPath(); ctx.arc(x, y, 34 + Math.sin(now * 4) * 2, 0, 7); ctx.fill();
        ctx.strokeStyle = '#3F6B3A'; ctx.lineWidth = 6; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.arc(x, y, 15, -0.4, Math.PI * 1.45); ctx.stroke();
        ctx.fillStyle = '#3F6B3A';
        ctx.beginPath(); ctx.moveTo(x + 6, y - 22); ctx.lineTo(x + 22, y - 9); ctx.lineTo(x + 5, y - 3); ctx.closePath(); ctx.fill();
      }
    }
  }

  function draw(now) {
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    drawBackground();
    ferns(1, 190, GY + 2, 50, '#3F6B3A', 5);
    ctx.save();
    ctx.translate(-S.camX, 0);
    drawWorld();
    ctx.restore();
    ferns(1.25, 330, VH + 6, 96, '#2F4A2A', 21);
    drawHud();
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
  window.DinoTest = { state: () => S, update: update, press: press, release: release, reset: reset, surfaces: surfaces };
})();
