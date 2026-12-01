/* Fases do Volta ao Ninho.
   Cada fase é escrita como uma sequência de "trechos" e montada pelo build() abaixo.
   Medidas em unidades de jogo: a tela tem 360 de altura e o chão fica em y = 290; "up" é a altura acima do chão.

   Trechos:
     e2  dois ovos no chão (o número diz quantos)
     r   pedra            R   pedra alta
     g   riacho           G   riacho mais largo
     i3  três riachos seguidos, com ilhotas entre eles
     l   tronco suspenso  s   escada de dois troncos
     b   bichinho andando (encostar nele empurra o filhote para trás)
     h   osso no alto (pulo cheio)
     _   trecho livre para respirar
   Um * depois de l ou s põe um osso em cima (l*, s*). Cada fase tem exatamente 3 ossos. */
'use strict';
const Levels = (() => {
  const SPECS = [
    // Mundo 1 — floresta
    { theme: 'floresta', speed: 130, map: 'e1 r g l* h r g s r g r r l g s* r g e2' },
    { theme: 'floresta', speed: 130, map: 'e2 r g g l* r s g r h g l r g s* e2' },
    { theme: 'floresta', speed: 130, map: 'e1 b r g l* b g s r g h i2 b l g s* e2' },
    { theme: 'floresta', speed: 130, map: 'e1 g r g b s* r b i3 l h r g b s g l* e1' },
    // Mundo 2 — pântano ao entardecer (mais água)
    { theme: 'pantano', speed: 136, map: 'e1 i3 l* r i2 b g s h G r b i3 s* g e2' },
    { theme: 'pantano', speed: 136, map: 'e1 R g b l* i3 R g s* b G h r i2 b l g e2' },
    { theme: 'pantano', speed: 136, map: 'e2 i4 b R s* g b G l r i3 h b R g s i2 l* e1' },
    { theme: 'pantano', speed: 136, map: 'e1 G R b i3 s* R G b l* g i4 R b h G s e2' },
    // Mundo 3 — costa ao anoitecer (um pouco mais rápido)
    { theme: 'costa', speed: 142, map: 'e1 R G b i4 l* R b G s R i3 b h G R s* b g e2' },
    { theme: 'costa', speed: 142, map: 'e1 b G R i5 s* b R G l b i3 R h G b s R i2 l* e2' },
    { theme: 'costa', speed: 142, map: 'e2 i3 b R G s* b i4 R l* G b R i5 h b G R s b g e3' }
  ];
  const MAX_EGGS = 20; // o ninho conta em voz alta até 20

  function build(spec, idx) {
    const L = { theme: spec.theme, speed: spec.speed, ground: [], rocks: [], logs: [], eggs: [], bones: [], bugs: [] };
    let x = 0, segStart = -300;
    const egg = (ex, up, easy) => L.eggs.push([ex, up, !!easy]); // easy = dá para pegar sem subir em tronco
    const gap = (lead, w, tail) => {
      L.ground.push([segStart, x + lead]); segStart = x + lead + w;
      egg(x + lead + w / 2, 85, true);
      x += lead + w + tail;
    };
    spec.map.split(' ').forEach(tok => {
      const m = /^([a-zA-Z_])(\*?)(\d*)$/.exec(tok);
      if (!m) throw new Error('trecho desconhecido: ' + tok);
      const kind = m[1], bone = m[2] === '*', n = parseInt(m[3] || '1', 10);
      switch (kind) {
        case '_': x += 120; break;
        case 'e': for (let i = 0; i < n; i++) egg(x + 50 + i * 60, 30, true); x += 40 + n * 60; break;
        case 'r': L.rocks.push({ x: x + 80, w: 34, h: 26 }); egg(x + 97, 78, true); x += 200; break;
        case 'R': L.rocks.push({ x: x + 80, w: 40, h: 40 }); egg(x + 100, 92, true); x += 210; break;
        case 'g': gap(60, 55, 90); break;
        case 'G': gap(60, 64, 95); break;
        case 'i': for (let i = 0; i < n; i++) gap(40, 55, 80); x += 20; break;
        case 'l':
          L.logs.push({ x: x + 60, w: 110, up: 66 });
          egg(x + 90, 96);
          if (bone) L.bones.push([x + 145, 98]); else egg(x + 140, 96);
          x += 240; break;
        case 's':
          L.logs.push({ x: x + 60, w: 100, up: 66 }, { x: x + 200, w: 110, up: 130 });
          egg(x + 95, 96);
          if (bone) L.bones.push([x + 270, 162]); else egg(x + 255, 160);
          x += 390; break;
        case 'h': L.bones.push([x + 80, 108]); x += 170; break;
        case 'b': L.bugs.push({ x0: x + 100, x1: x + 200 }); egg(x + 150, 82, true); x += 290; break;
        default: throw new Error('trecho desconhecido: ' + tok);
      }
    });
    L.nestX = x + 260;
    L.end = L.nestX + 340;
    L.ground.push([segStart, L.nestX + 800]);
    if (L.bones.length !== 3) throw new Error('a fase precisa de 3 ossos: ' + spec.map);
    if (L.eggs.length > MAX_EGGS) { // espalha os ovos para não passar de 20
      const n = L.eggs.length, keep = new Set();
      for (let i = 0; i < MAX_EGGS; i++) keep.add(Math.round(i * (n - 1) / (MAX_EGGS - 1)));
      L.eggs = L.eggs.filter((e, i) => keep.has(i));
    }
    const easy = L.eggs.filter(e => e[2]).length;
    // ovos que o ninho pede: começa folgado e aperta aos poucos
    L.target = Math.max(5, Math.min(12, Math.floor(easy * (0.55 + 0.025 * idx))));
    return L;
  }

  return SPECS.map(build);
})();
if (typeof module !== 'undefined') module.exports = Levels;
