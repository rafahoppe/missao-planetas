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
     T   folha-trampolim: joga o filhote bem alto, sozinha
     p   pterossauro pequeno voando baixo: aqui é melhor NÃO pular
     _   trecho livre para respirar
   Um * depois de l, s ou T põe um osso (l*, s*, T*). Cada fase tem exatamente 3 ossos. */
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
    { theme: 'costa', speed: 142, map: 'e2 i3 b R G s* b i4 R l* G b R i5 h b G R s b g e3' },
    // Mundo 4 — deserto (trampolins e pterossauros)
    { theme: 'deserto', speed: 142, map: 'e1 T r g p l* b G T* R i2 h p g s e2' },
    { theme: 'deserto', speed: 142, map: 'e1 p R G b T* i3 l p r s* G b T h g e2' },
    { theme: 'deserto', speed: 142, map: 'e2 i3 T b p R l* G T* p i2 b s R g h e1' },
    { theme: 'deserto', speed: 142, map: 'e1 b p G R T* i4 p s* b R G T l p h g e2' },
    { theme: 'deserto', speed: 142, map: 'e1 R p i3 b T* G l* p R b i4 T s* G p e2' },
    // Mundo 5 — vulcão (lava no lugar da água)
    { theme: 'vulcao', speed: 146, map: 'e1 G T p R b i3 s* p G T* R b l p h i2 e2' },
    { theme: 'vulcao', speed: 146, map: 'e2 p i4 R T* b G p l* R i3 b T p s G h e1' },
    { theme: 'vulcao', speed: 146, map: 'e1 b G p T R i5 s* b p G T* R l* p b i2 e2' },
    { theme: 'vulcao', speed: 146, map: 'e1 T* p R G b i4 p l R T b G s* p i3 h b e2' },
    { theme: 'vulcao', speed: 146, map: 'e2 p G R T* b i5 p s* R G T b p l* i4 R T G b e3' }
  ];
  const MAX_EGGS = 20; // o ninho conta em voz alta até 20

  function build(spec, idx) {
    const L = { theme: spec.theme, speed: spec.speed, ground: [], rocks: [], logs: [], eggs: [], bones: [], bugs: [], pads: [], flyers: [] };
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
        case 'T':
          L.pads.push({ x: x + 80, w: 40 });
          if (bone) L.bones.push([x + 150, 190]); else egg(x + 150, 185, true);
          x += 330; break;
        case 'p': L.flyers.push({ x0: x + 90, x1: x + 190 }); egg(x + 110, 30, true); egg(x + 170, 30, true); x += 290; break;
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
