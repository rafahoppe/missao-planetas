/* Desenhos do jogo, feitos direto no canvas (sem imagens externas). */
'use strict';
const Art = (() => {
  const P = d => new Path2D(d);

  // Filhote (caixa de 120 x 100, pés em y = 97, olhando para a direita)
  const baby = {
    farLeg: P('M44 58 Q58 60 56 72 L50 80 L54 92 L64 94 L64 97 L48 97 L42 82 L40 70Z'),
    body: P('M0 56 Q22 46 40 44 Q58 38 70 40 Q74 30 76 24 Q78 6 98 6 Q114 8 117 20 Q117 28 104 30 Q92 32 88 36 Q88 54 74 62 Q58 70 42 66 Q22 62 0 58Z'),
    belly: P('M22 60 Q42 65 58 67 Q74 62 82 50 Q88 42 88 36 Q80 50 70 56 Q56 62 40 60Z'),
    stripes: P('M16 51 L21 55 M28 47 L33 53 M42 44 L46 51 M56 41 L59 48 M68 40 L70 46'),
    tuft: P('M84 9 L81 2 M90 7 L89 0 M96 6 L97 0'),
    nearLeg: P('M54 56 Q70 58 68 72 L62 80 L66 92 L78 94 L78 97 L60 97 L54 82 L52 70Z'),
    arm: P('M74 52 L80 62 L86 63 L85 66 L77 66 L70 55Z'),
    smile: P('M100 27 Q109 28 115 23')
  };

  // Adulto (caixa de 160 x 100, pés em y = 97)
  const adult = {
    farLeg: P('M52 44 Q72 46 70 62 L62 74 L68 92 L80 94 L80 97 L62 97 L54 76 L50 62Z'),
    body: P('M0 48 Q40 40 62 38 Q85 32 100 36 Q112 30 118 18 Q122 8 134 8 L150 13 L151 18 L136 22 Q128 24 126 30 Q124 44 112 52 Q92 62 70 58 Q50 54 30 52 L0 50Z'),
    belly: P('M30 51 Q50 53 70 57 Q92 61 112 51 Q121 43 126 30 Q117 42 107 46 Q90 53 70 51 Q50 49 30 50Z'),
    stripes: P('M20 45 L26 49 M34 42 L40 48 M48 40 L54 47 M62 38 L67 46 M76 36 L80 44 M90 35 L93 42 M104 33 L105 40 M114 24 L118 29 M120 14 L125 18'),
    nearLeg: P('M64 44 Q84 46 82 62 L74 74 L80 92 L92 94 L92 97 L74 97 L66 76 L62 62Z'),
    arm: P('M108 48 L114 60 L120 62 L119 65 L110 64 L103 52Z'),
    mouth: P('M139 19 L150 16.5')
  };

  const fernPath = P('M40 60 Q36 30 10 14 M40 60 Q38 26 26 4 M40 60 Q40 24 42 0 M40 60 Q44 26 58 6 M40 60 Q46 32 72 18 M40 60 Q30 44 2 38 M40 60 Q52 44 78 40');
  const eggShade = P('M15 6 Q26 10 26 22 Q26 34 15 36 Q22 30 22 21 Q22 12 15 6Z');

  function leg(ctx, path, hx, hy, angle, color) {
    ctx.save();
    ctx.translate(hx, hy); ctx.rotate(angle); ctx.translate(-hx, -hy);
    ctx.fillStyle = color; ctx.fill(path);
    ctx.restore();
  }

  /* x = centro dos pés, feetY = altura dos pés. o: { phase, run, air, eyesClosed, flip } (flip = olhando para a esquerda) */
  function drawBaby(ctx, x, feetY, s, o) {
    o = o || {};
    const swing = o.air ? 0.55 : (o.run ? Math.sin(o.phase) * 0.5 : 0);
    const bob = o.run && !o.air ? Math.abs(Math.sin(o.phase)) * 2 : 0;
    ctx.save();
    ctx.translate(x, feetY); ctx.scale(o.flip ? -s : s, s);
    if (o.air) ctx.rotate(-0.16);
    ctx.translate(-62, -97 - bob);
    ctx.lineCap = 'round';
    leg(ctx, baby.farLeg, 48, 60, -swing, '#5C6F2E');
    ctx.fillStyle = '#7C9440'; ctx.fill(baby.body);
    ctx.fillStyle = '#DDD3A0'; ctx.fill(baby.belly);
    ctx.strokeStyle = '#566A2B'; ctx.lineWidth = 3; ctx.stroke(baby.stripes);
    ctx.lineWidth = 2.5; ctx.stroke(baby.tuft);
    leg(ctx, baby.nearLeg, 60, 58, swing, '#6E8436');
    ctx.fillStyle = '#6E8436'; ctx.fill(baby.arm);
    ctx.fillStyle = '#93AB55'; ctx.beginPath(); ctx.arc(98, 17, 7, 0, 7); ctx.fill();
    if (o.eyesClosed) {
      ctx.strokeStyle = '#1E1A14'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(98, 16, 4.5, 0.2, Math.PI - 0.2); ctx.stroke();
    } else {
      ctx.fillStyle = '#1E1A14'; ctx.beginPath(); ctx.arc(98, 17, 5.5, 0, 7); ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath(); ctx.arc(99.8, 15.2, 1.8, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(96.4, 19, 0.9, 0, 7); ctx.fill();
    }
    ctx.fillStyle = '#47552A'; ctx.beginPath(); ctx.arc(112, 17, 1, 0, 7); ctx.fill();
    ctx.strokeStyle = '#47552A'; ctx.lineWidth = 1.5; ctx.stroke(baby.smile);
    ctx.restore();
  }

  function drawAdult(ctx, x, feetY, s, flip) {
    ctx.save();
    ctx.translate(x, feetY); ctx.scale(flip ? -s : s, s); ctx.translate(-77, -97);
    ctx.lineCap = 'round';
    ctx.fillStyle = '#4E5B29'; ctx.fill(adult.farLeg);
    ctx.fillStyle = '#6E7F3A'; ctx.fill(adult.body);
    ctx.fillStyle = '#C9BE8A'; ctx.fill(adult.belly);
    ctx.strokeStyle = '#47552A'; ctx.lineWidth = 3; ctx.stroke(adult.stripes);
    ctx.fillStyle = '#62722F'; ctx.fill(adult.nearLeg); ctx.fill(adult.arm);
    ctx.fillStyle = '#1E1A14'; ctx.beginPath(); ctx.arc(136, 13, 2.2, 0, 7); ctx.fill();
    ctx.fillStyle = '#F4EFD8'; ctx.beginPath(); ctx.arc(136.7, 12.4, 0.7, 0, 7); ctx.fill();
    ctx.strokeStyle = '#3B4720'; ctx.lineWidth = 1; ctx.stroke(adult.mouth);
    ctx.restore();
  }

  /* Ovo centrado em (x, y); h = altura */
  function drawEgg(ctx, x, y, h) {
    const k = h / 38;
    ctx.save();
    ctx.translate(x - 15 * k, y - 21 * k); ctx.scale(k, k);
    ctx.fillStyle = '#E9E1CC'; ctx.beginPath(); ctx.ellipse(15, 21, 11, 15, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#CFC5A8'; ctx.fill(eggShade);
    ctx.fillStyle = '#9A8C6B';
    [[10, 17, 1.2], [14, 26, 1.4], [11, 30, 1], [17, 13, 1]].forEach(d => { ctx.beginPath(); ctx.arc(d[0], d[1], d[2], 0, 7); ctx.fill(); });
    ctx.restore();
  }

  /* Osso centrado em (x, y); w = largura */
  function drawBone(ctx, x, y, w, alpha, angle) {
    const k = w / 40;
    ctx.save();
    ctx.globalAlpha *= alpha == null ? 1 : alpha;
    ctx.translate(x, y); ctx.rotate(angle || 0); ctx.scale(k, k); ctx.translate(-20, -10);
    ctx.fillStyle = '#EFE6CF';
    ctx.fillRect(8, 7.5, 24, 5);
    [[8, 6], [8, 14], [32, 6], [32, 14]].forEach(d => { ctx.beginPath(); ctx.arc(d[0], d[1], 4.5, 0, 7); ctx.fill(); });
    ctx.restore();
  }

  /* Samambaia com a base em (x, baseY) */
  function drawFern(ctx, x, baseY, w, color) {
    const k = w / 80;
    ctx.save();
    ctx.translate(x - 40 * k, baseY - 60 * k); ctx.scale(k, k);
    ctx.strokeStyle = color; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.stroke(fernPath);
    ctx.restore();
  }

  /* Conífera com a base em (x, baseY) */
  function drawPine(ctx, x, baseY, h, color) {
    const k = h / 160;
    ctx.save();
    ctx.translate(x - 30 * k, baseY - h); ctx.scale(k, k);
    ctx.fillStyle = color;
    ctx.fillRect(27, 40, 6, 120);
    [[30, 0, 44, 34, 16], [30, 22, 50, 62, 10], [30, 50, 56, 96, 4]].forEach(t => {
      ctx.beginPath(); ctx.moveTo(t[0], t[1]); ctx.lineTo(t[2], t[3]); ctx.lineTo(t[4], t[3]); ctx.closePath(); ctx.fill();
    });
    ctx.restore();
  }

  function drawStar(ctx, x, y, r, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r;
      ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    ctx.closePath(); ctx.fill();
  }

  function drawHeart(ctx, x, y, s, color) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = color;
    ctx.fill(P('M0 -4 C0 -16 -16 -16 -16 -4 C-16 6 0 14 0 18 C0 14 16 6 16 -4 C16 -16 0 -16 0 -4Z'));
    ctx.restore();
  }

  /* Bichinho de casca (parecido com um tatuzinho) andando no chão; dir = 1 olha para a direita */
  function drawBug(ctx, x, groundY, dir, t) {
    ctx.save();
    ctx.translate(x, groundY); ctx.scale(dir, 1);
    ctx.strokeStyle = '#3B2A1C'; ctx.lineWidth = 2; ctx.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      const lx = -10 + i * 6.5, sw = Math.sin(t * 12 + i * 1.6) * 2.5;
      ctx.beginPath(); ctx.moveTo(lx, -5); ctx.lineTo(lx + sw, 0); ctx.stroke();
    }
    ctx.fillStyle = '#7A4B2A'; ctx.beginPath(); ctx.ellipse(0, -10, 16, 10, 0, Math.PI, 0); ctx.lineTo(16, -5); ctx.lineTo(-16, -5); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#5A3620'; ctx.lineWidth = 1.5;
    [-7, 0, 7].forEach(sx => { ctx.beginPath(); ctx.moveTo(sx, -19 + Math.abs(sx) * 0.25); ctx.lineTo(sx, -5); ctx.stroke(); });
    ctx.fillStyle = '#A87548'; ctx.beginPath(); ctx.ellipse(15, -8, 6, 5, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#1E1A14'; ctx.beginPath(); ctx.arc(17, -9, 1.6, 0, 7); ctx.fill();
    ctx.strokeStyle = '#3B2A1C'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(19, -12); ctx.lineTo(24, -17); ctx.moveTo(17, -13); ctx.lineTo(19, -19); ctx.stroke();
    ctx.restore();
  }

  /* Folha-trampolim no chão; squash (0 a 1) amassa a folha logo depois do pulo */
  function drawPad(ctx, x, w, groundY, squash) {
    const cx = x + w / 2, h = 14 - 7 * (squash || 0);
    ctx.fillStyle = '#5E4A2E'; ctx.fillRect(cx - 4, groundY - h, 8, h);
    ctx.fillStyle = '#C9603C'; ctx.beginPath(); ctx.ellipse(cx, groundY - h, w / 2 + 5, 8 - 3 * (squash || 0), 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#F1D9B0';
    [[-12, -2, 3.5], [2, -4, 3], [13, -1, 2.5]].forEach(d => { ctx.beginPath(); ctx.ellipse(cx + d[0], groundY - h + d[1], d[2], d[2] * 0.6, 0, 0, 7); ctx.fill(); });
  }

  /* Pterossauro pequeno batendo asas, centrado em (x, y); dir = 1 olha para a direita */
  function drawFlyer(ctx, x, y, dir, t) {
    const flap = Math.sin(t * 9) * 9;
    ctx.save();
    ctx.translate(x, y); ctx.scale(dir, 1);
    ctx.fillStyle = '#8C6A44';
    ctx.beginPath(); ctx.moveTo(-4, 0); ctx.lineTo(-26, -8 - flap); ctx.lineTo(-10, 4); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#B08B5B';
    ctx.beginPath(); ctx.ellipse(0, 2, 11, 5, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.moveTo(2, 0); ctx.lineTo(-18, -12 - flap); ctx.lineTo(-4, 5); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#C9603C'; ctx.beginPath(); ctx.moveTo(8, -2); ctx.lineTo(0, -10); ctx.lineTo(12, -4); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#D9C9A0'; ctx.beginPath(); ctx.moveTo(9, -1); ctx.lineTo(27, 3); ctx.lineTo(9, 5); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#1E1A14'; ctx.beginPath(); ctx.arc(10, 0, 1.5, 0, 7); ctx.fill();
    ctx.restore();
  }

  return { drawPad, drawFlyer, drawBug, drawBaby, drawAdult, drawEgg, drawBone, drawFern, drawPine, drawStar, drawHeart };
})();
