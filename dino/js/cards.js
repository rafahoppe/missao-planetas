/* Cartas do Volta ao Ninho: uma por fase (na mesma ordem das fases), liberada ao juntar os 3 ossos daquela fase.
   Cada animal é desenhado numa caixa de 200 x 120, olhando para a direita, com o chão em y = 110.
   Desenho: ['f', cor, caminho] preenche · ['s', cor, espessura, caminho] traça · ['e', x, y] olho.
   len = comprimento em metros (no pteranodonte, a largura das asas abertas).
   food: 'planta', 'carne' ou 'peixe'. place: 'terra', 'mar' ou 'ceu'. */
'use strict';
const Cards = (() => {
  const LIST = [
    { name: 'Tricerátops', fact: 'Tinha três chifres na cabeça e comia plantas.', len: 9, food: 'planta', place: 'terra', art: [
      ['f', '#6E5636', 'M52 88 L54 108 L66 108 L66 90Z M120 84 L124 108 L136 108 L134 80Z'],
      ['f', '#9A7B4F', 'M20 70 Q8 74 2 86 Q14 80 26 82 L30 108 L44 108 L46 90 Q70 96 96 90 L98 108 L112 108 L116 86 Q128 80 134 72 Q150 80 168 78 L182 82 Q190 80 188 72 L176 60 Q166 50 150 50 Q130 46 116 46 Q90 34 60 40 Q34 46 20 70Z'],
      ['f', '#7C5F3A', 'M118 52 Q110 26 132 14 Q152 22 154 48 Q138 42 118 52Z'],
      ['s', '#5E4628', 2, 'M124 44 L130 22 M134 42 L138 20 M144 44 L146 26'],
      ['f', '#E9E1CC', 'M150 50 L164 26 L158 54Z M160 52 L178 30 L168 58Z M178 64 L187 52 L185 68Z'],
      ['f', '#C9B38A', 'M48 90 Q70 96 96 90 Q72 88 48 86Z'],
      ['e', 162, 62] ] },
    { name: 'Estegossauro', fact: 'Tinha placas nas costas e espinhos na ponta da cauda.', len: 9, food: 'planta', place: 'terra', art: [
      ['f', '#5C6736', 'M84 88 L86 108 L96 108 L96 88Z M146 82 L150 108 L160 108 L156 80Z'],
      ['f', '#C9783C', 'M50 52 L56 30 L68 46Z M70 42 L80 14 L94 38Z M94 36 L108 8 L120 38Z M120 42 L132 20 L142 50Z M142 56 L152 40 L158 64Z'],
      ['f', '#E9E1CC', 'M12 72 L2 54 L18 70Z M22 68 L14 50 L28 66Z'],
      ['f', '#7E8B4A', 'M4 74 Q30 60 56 50 Q90 30 124 46 Q146 56 160 70 Q172 76 186 78 Q194 80 192 86 Q184 90 172 86 Q156 84 144 82 L142 108 L130 108 L128 88 Q100 94 76 88 L74 108 L62 108 L58 84 Q30 78 4 78Z'],
      ['f', '#C5C48C', 'M60 84 Q100 94 128 88 Q100 86 60 80Z'],
      ['e', 183, 82] ] },
    { name: 'Velociraptor', fact: 'Era do tamanho de um peru grande, corria muito e tinha penas.', len: 2, food: 'carne', place: 'terra', art: [
      ['f', '#7E4C28', 'M70 56 Q88 60 84 76 L78 88 L84 104 L96 106 L96 110 L78 110 L70 90 L66 74Z'],
      ['f', '#E0C9A0', 'M0 42 L20 48 L20 56 L0 62 L8 52Z'],
      ['f', '#A8683A', 'M2 50 Q40 46 70 48 Q96 40 112 44 Q124 38 130 24 Q136 12 150 12 L176 18 L178 24 L156 28 Q146 30 142 38 Q138 54 122 62 Q100 70 76 62 Q40 58 2 54Z'],
      ['f', '#E0C9A0', 'M40 56 Q76 62 100 66 Q122 60 138 44 Q124 54 108 56 Q76 58 40 54Z'],
      ['f', '#A8683A', 'M84 56 Q104 60 100 76 L92 88 L100 104 L114 106 L114 110 L92 110 L84 90 L78 74Z'],
      ['f', '#E0C9A0', 'M118 52 L134 68 L114 80 L98 78 L108 60Z'],
      ['s', '#7E4C28', 2, 'M104 76 L112 62 M112 78 L120 64 M122 74 L126 62'],
      ['s', '#7E4C28', 3, 'M134 16 L128 7 M141 13 L139 4'],
      ['e', 154, 19] ] },
    { name: 'Braquiossauro', fact: 'Era alto como um prédio de quatro andares e comia as folhas do topo das árvores.', len: 22, food: 'planta', place: 'terra', art: [
      ['f', '#666A4C', 'M88 86 L90 110 L100 110 L100 88Z M134 78 L136 110 L146 110 L144 70Z'],
      ['f', '#8B8F6A', 'M4 92 Q30 76 56 68 Q84 54 112 56 Q126 40 134 14 Q138 2 150 4 Q162 6 164 14 Q160 20 150 20 Q146 44 144 62 Q142 76 132 82 L132 110 L118 110 L116 88 Q96 92 78 88 L78 110 L64 110 L60 84 Q34 86 4 96Z'],
      ['f', '#C4C39A', 'M62 84 Q96 92 116 88 Q128 82 138 66 Q124 78 110 80 Q90 84 62 80Z'],
      ['f', '#73775A', 'M70 66 a5 4 0 1 0 10 0 a5 4 0 1 0 -10 0Z M92 62 a6 4 0 1 0 12 0 a6 4 0 1 0 -12 0Z M50 74 a4 3 0 1 0 8 0 a4 3 0 1 0 -8 0Z M128 40 a3 4 0 1 0 6 0 a3 4 0 1 0 -6 0Z'],
      ['e', 156, 11] ] },
    { name: 'Parassaurolofo', fact: 'A crista comprida da cabeça era oca. Os cientistas acham que ela fazia um som parecido com o de uma trombeta.', len: 9.5, food: 'planta', place: 'terra', art: [
      ['f', '#4E6B5A', 'M66 58 Q86 62 84 78 L76 90 L82 106 L96 106 L96 110 L74 110 L66 92 L62 76Z'],
      ['f', '#C9603C', 'M134 14 Q118 2 96 2 Q112 10 126 24Z'],
      ['f', '#6E8F7A', 'M2 56 Q40 48 68 44 Q92 36 110 40 Q122 34 128 22 Q132 12 144 12 L166 18 Q172 20 170 26 L150 28 Q140 30 138 38 Q136 54 120 62 Q98 72 74 66 Q40 62 2 60Z'],
      ['f', '#CFD9B4', 'M40 60 Q76 68 98 70 Q120 62 136 44 Q122 54 106 58 Q76 62 40 58Z'],
      ['f', '#6E8F7A', 'M80 58 Q100 62 98 78 L90 90 L96 106 L110 106 L110 110 L88 110 L80 92 L76 76Z M118 56 L122 80 L130 82 L129 86 L120 86 L112 60Z'],
      ['s', '#4E6B5A', 3, 'M24 52 L28 58 M40 49 L44 56 M56 46 L60 53 M74 42 L77 49 M92 39 L94 46'],
      ['e', 150, 19] ] },
    { name: 'Anquilossauro', fact: 'Tinha o corpo coberto por uma armadura e uma clava na ponta da cauda.', len: 7, food: 'planta', place: 'terra', art: [
      ['f', '#665839', 'M70 94 L72 108 L82 108 L82 94Z M146 88 L150 108 L160 108 L156 86Z'],
      ['f', '#6E5F40', 'M0 84 A10 8 0 1 0 20 84 A10 8 0 1 0 0 84Z'],
      ['f', '#C8B88A', 'M50 64 L58 46 L68 58Z M74 54 L82 38 L92 52Z M98 50 L108 36 L118 50Z M124 52 L134 40 L142 56Z M146 60 L155 50 L160 64Z M168 70 L176 58 L180 72Z'],
      ['f', '#8C7A56', 'M22 80 Q10 78 8 84 L22 88 Q40 92 46 92 L48 108 L62 108 L64 94 Q96 98 124 92 L126 108 L140 108 L142 88 Q156 84 164 86 Q176 90 186 86 Q192 80 186 74 Q176 66 162 68 Q150 52 110 50 Q64 50 44 68 Q30 76 22 80Z'],
      ['s', '#6E5F40', 2, 'M58 70 Q100 56 150 68 M52 80 Q100 68 156 78'],
      ['e', 176, 77] ] },
    { name: 'Espinossauro', fact: 'Tinha uma vela enorme nas costas e gostava de comer peixe.', len: 14, food: 'peixe', place: 'terra', art: [
      ['f', '#525F65', 'M70 64 Q88 68 86 82 L80 92 L86 106 L98 106 L98 110 L78 110 L70 94 L66 80Z'],
      ['f', '#C96F3C', 'M54 58 Q58 12 90 6 Q120 10 126 52 Q96 46 54 58Z'],
      ['s', '#9C4F26', 2, 'M68 52 L72 22 M82 50 L86 10 M96 48 L98 8 M110 50 L110 14'],
      ['f', '#6F7F86', 'M2 62 Q40 56 70 54 Q96 48 114 50 Q128 46 136 36 Q142 28 154 28 L192 34 Q196 36 194 40 L160 43 Q150 43 146 48 Q140 62 124 68 Q100 76 76 70 Q40 66 2 66Z'],
      ['f', '#C3CBC0', 'M40 66 Q76 72 100 74 Q124 68 142 52 Q126 62 108 64 Q76 68 40 64Z'],
      ['f', '#6F7F86', 'M84 64 Q102 68 100 82 L94 92 L100 106 L112 106 L112 110 L92 110 L84 94 L80 80Z M122 62 L128 76 L136 78 L135 82 L126 81 L116 66Z'],
      ['s', '#525F65', 1.5, 'M160 39 L192 37'],
      ['e', 156, 34] ] },
    { name: 'Elasmossauro', fact: 'Não era um dinossauro: era um réptil que vivia no mar. Tinha um pescoço compridíssimo.', len: 10, food: 'peixe', place: 'mar', art: [
      ['f', '#3B6472', 'M84 78 Q84 98 98 108 Q100 92 98 76Z M124 70 Q130 90 146 96 Q142 80 136 66Z'],
      ['f', '#4F7F8F', 'M6 72 Q30 60 56 56 Q84 50 104 58 Q124 62 140 50 Q160 34 178 30 Q190 28 194 34 Q192 40 182 40 Q166 44 150 62 Q130 82 100 84 Q60 88 6 76Z'],
      ['f', '#B9D3D6', 'M30 76 Q64 86 100 84 Q130 80 148 62 Q128 74 100 78 Q64 80 30 74Z'],
      ['f', '#3F6D7C', 'M62 76 Q50 98 32 106 Q54 104 78 82Z M106 80 Q108 100 122 108 Q124 92 120 78Z'],
      ['e', 186, 33] ] },
    { name: 'Pteranodonte', fact: 'Não era um dinossauro: era um réptil voador. Suas asas abertas eram maiores que um carro.', len: 6.5, food: 'peixe', place: 'ceu', art: [
      ['f', '#B08B5B', 'M100 56 Q60 18 4 26 Q30 36 50 54 Q72 74 96 76 Q100 78 104 76 Q128 74 150 54 Q170 36 196 26 Q140 18 100 56Z'],
      ['s', '#8C6A44', 2, 'M96 70 Q60 40 14 28 M104 70 Q140 40 186 28'],
      ['f', '#8C6A44', 'M92 58 Q100 50 108 58 L106 96 L100 104 L94 96Z'],
      ['f', '#C9603C', 'M98 50 L66 30 L94 58Z'],
      ['f', '#D9C9A0', 'M96 46 L158 40 L98 60Z'],
      ['f', '#8C6A44', 'M90 52 a10 8 0 1 0 20 0 a10 8 0 1 0 -20 0Z'],
      ['e', 104, 50] ] },
    { name: 'Tiranossauro rex', fact: 'Tinha dentes do tamanho de uma banana e uma mordida muito forte.', len: 12, food: 'carne', place: 'terra', art: [
      ['f', '#5A4332', 'M62 60 Q86 62 84 80 L74 92 L82 106 L98 106 L98 110 L74 110 L64 94 L58 78Z'],
      ['f', '#7A5C44', 'M2 50 Q36 44 64 42 Q90 34 108 36 Q118 30 122 20 Q126 6 144 6 L176 10 Q184 12 184 20 L182 30 L150 34 Q140 36 138 44 Q136 60 118 68 Q96 78 72 70 Q36 62 2 54Z'],
      ['f', '#C9B38A', 'M36 60 Q72 70 96 74 Q120 66 136 48 Q122 58 104 62 Q72 64 36 58Z'],
      ['f', '#7A5C44', 'M78 60 Q102 62 100 80 L90 92 L98 106 L114 106 L114 110 L90 110 L80 94 L74 78Z M120 56 L126 64 L132 64 L131 67 L124 68 L116 60Z'],
      ['s', '#4A3626', 1.5, 'M150 26 L183 22'],
      ['f', '#F4EFD8', 'M154 26 L156 31 L158 26Z M161 25 L163 30 L165 25Z M168 24 L170 29 L172 24Z M175 23 L177 28 L179 23Z'],
      ['s', '#5A4332', 3, 'M20 46 L24 52 M36 44 L40 50 M52 42 L56 48 M70 38 L73 45 M88 35 L90 42'],
      ['e', 148, 15] ] },
    { name: 'Estauricossauro', fact: 'É um dos dinossauros mais antigos do mundo, e seus ossos foram encontrados no Brasil.', len: 2.2, food: 'carne', place: 'terra', art: [
      ['f', '#75672C', 'M71 54 Q87 58 85 72 L77 86 L85 104 L97 106 L97 110 L77 110 L69 88 L65 72Z'],
      ['f', '#9C8A3F', 'M2 52 Q40 48 72 48 Q96 42 110 44 Q120 38 126 26 Q130 16 142 16 L164 20 L165 25 L146 28 Q138 30 136 38 Q134 52 120 58 Q100 66 78 60 Q40 58 2 55Z'],
      ['f', '#DDD3A0', 'M40 56 Q76 60 98 62 Q118 56 132 42 Q120 50 104 52 Q76 56 40 54Z'],
      ['f', '#9C8A3F', 'M84 54 Q100 58 98 72 L90 86 L98 104 L110 106 L110 110 L90 110 L82 88 L78 72Z M116 52 L122 64 L128 66 L127 69 L119 68 L111 56Z'],
      ['s', '#6B5E28', 3, 'M22 49 L26 54 M38 48 L42 53 M54 47 L58 52 M72 46 L75 52 M90 43 L92 49 M106 42 L107 48 M120 32 L124 36'],
      ['e', 146, 21] ] },
    // ---- fases 12 a 21 ----
    { name: 'Microraptor', fact: 'Era pequeno como um corvo e tinha quatro asas: duas nos braços e duas nas pernas.', len: 0.8, food: 'carne', place: 'terra', art: [
      ['f', '#232830', 'M70 56 Q88 60 84 76 L78 88 L84 104 L96 106 L96 110 L78 110 L70 90 L66 74Z'],
      ['f', '#4C5A7A', 'M0 40 L22 47 L22 57 L0 64 L8 52Z M70 72 L50 98 L66 102 L84 84Z'],
      ['f', '#2E3440', 'M2 50 Q40 46 70 48 Q96 40 112 44 Q124 38 130 24 Q136 12 150 12 L176 18 L178 24 L156 28 Q146 30 142 38 Q138 54 122 62 Q100 70 76 62 Q40 58 2 54Z'],
      ['f', '#2E3440', 'M84 56 Q104 60 100 76 L92 88 L100 104 L114 106 L114 110 L92 110 L84 90 L78 74Z'],
      ['f', '#4C5A7A', 'M118 50 L140 72 L116 86 L94 82 L106 60Z M86 74 L68 100 L84 104 L100 86Z'],
      ['s', '#8FA3C8', 2, 'M102 80 L112 62 M112 82 L122 64 M124 78 L130 64 M76 98 L88 80 M84 100 L94 84'],
      ['s', '#232830', 3, 'M134 16 L128 7 M141 13 L139 4'],
      ['e', 154, 19] ] },
    { name: 'Paquicefalossauro', fact: 'O topo da cabeça era um osso grosso e duro, como um capacete.', len: 4.5, food: 'planta', place: 'terra', art: [
      ['f', '#75512A', 'M66 58 Q86 62 84 78 L76 90 L82 106 L96 106 L96 110 L74 110 L66 92 L62 76Z'],
      ['f', '#A0703C', 'M2 56 Q40 48 68 44 Q92 36 110 40 Q122 34 128 22 Q132 12 144 12 L166 18 Q172 20 170 26 L150 28 Q140 30 138 38 Q136 54 120 62 Q98 72 74 66 Q40 62 2 60Z'],
      ['f', '#E0C9A0', 'M40 60 Q76 68 98 70 Q120 62 136 44 Q122 54 106 58 Q76 62 40 58Z'],
      ['f', '#A0703C', 'M80 58 Q100 62 98 78 L90 90 L96 106 L110 106 L110 110 L88 110 L80 92 L76 76Z M118 56 L122 72 L129 74 L128 78 L119 77 L112 60Z'],
      ['f', '#D9B27A', 'M126 20 Q130 0 150 4 Q160 8 162 16 Q146 10 128 24Z'],
      ['f', '#75512A', 'M124 22 a3 3 0 1 0 6 0 a3 3 0 1 0 -6 0Z M120 28 a2.5 2.5 0 1 0 5 0 a2.5 2.5 0 1 0 -5 0Z M163 17 a2 2 0 1 0 4 0 a2 2 0 1 0 -4 0Z'],
      ['e', 150, 19] ] },
    { name: 'Iguanodonte', fact: 'Tinha um espinho no lugar do polegar, em cada mão.', len: 10, food: 'planta', place: 'terra', art: [
      ['f', '#46603A', 'M66 58 Q86 62 84 78 L76 90 L82 106 L96 106 L96 110 L74 110 L66 92 L62 76Z'],
      ['f', '#5F7F4F', 'M2 56 Q40 48 68 44 Q92 36 110 40 Q122 34 128 22 Q132 12 144 12 L166 18 Q172 20 170 26 L150 28 Q140 30 138 38 Q136 54 120 62 Q98 72 74 66 Q40 62 2 60Z'],
      ['f', '#CFD9B4', 'M40 60 Q76 68 98 70 Q120 62 136 44 Q122 54 106 58 Q76 62 40 58Z'],
      ['f', '#5F7F4F', 'M80 58 Q100 62 98 78 L90 90 L96 106 L110 106 L110 110 L88 110 L80 92 L76 76Z M118 56 L124 80 L132 82 L131 86 L122 86 L112 60Z'],
      ['f', '#E9E1CC', 'M126 80 L130 64 L132 82Z'],
      ['s', '#46603A', 3, 'M24 52 L28 58 M40 49 L44 56 M56 46 L60 53 M74 42 L77 49 M92 39 L94 46 M108 39 L109 45'],
      ['e', 150, 19] ] },
    { name: 'Carnotauro', fact: 'Tinha dois chifres em cima dos olhos e bracinhos bem pequenos.', len: 8, food: 'carne', place: 'terra', art: [
      ['f', '#66332A', 'M62 60 Q86 62 84 80 L74 92 L82 106 L98 106 L98 110 L74 110 L64 94 L58 78Z'],
      ['f', '#E9E1CC', 'M138 9 L136 0 L146 6Z M149 8 L151 0 L157 9Z'],
      ['f', '#8C4A3A', 'M2 50 Q36 44 64 42 Q90 34 108 36 Q118 30 122 20 Q126 6 144 6 L172 10 Q180 12 180 20 L178 30 L150 34 Q140 36 138 44 Q136 60 118 68 Q96 78 72 70 Q36 62 2 54Z'],
      ['f', '#D9B79A', 'M36 60 Q72 70 96 74 Q120 66 136 48 Q122 58 104 62 Q72 64 36 58Z'],
      ['f', '#8C4A3A', 'M78 60 Q102 62 100 80 L90 92 L98 106 L114 106 L114 110 L90 110 L80 94 L74 78Z M120 58 L124 63 L128 63 L127 66 L122 66 L117 61Z'],
      ['s', '#4A2620', 1.5, 'M150 26 L179 22'],
      ['f', '#66332A', 'M30 46 a4 3 0 1 0 8 0 a4 3 0 1 0 -8 0Z M54 42 a4 3 0 1 0 8 0 a4 3 0 1 0 -8 0Z M78 38 a4 3 0 1 0 8 0 a4 3 0 1 0 -8 0Z M100 38 a3 3 0 1 0 6 0 a3 3 0 1 0 -6 0Z'],
      ['e', 148, 15] ] },
    { name: 'Maiassaura', fact: 'O nome dela quer dizer boa mãe lagarto, porque cuidava dos filhotes no ninho.', len: 9, food: 'planta', place: 'terra', art: [
      ['f', '#5C6642', 'M66 58 Q86 62 84 78 L76 90 L82 106 L96 106 L96 110 L74 110 L66 92 L62 76Z'],
      ['f', '#7F8B5A', 'M2 56 Q40 48 68 44 Q92 36 110 40 Q122 34 128 22 Q132 12 144 12 L166 18 Q172 20 170 26 L150 28 Q140 30 138 38 Q136 54 120 62 Q98 72 74 66 Q40 62 2 60Z'],
      ['f', '#D6D4A8', 'M40 60 Q76 68 98 70 Q120 62 136 44 Q122 54 106 58 Q76 62 40 58Z'],
      ['f', '#7F8B5A', 'M80 58 Q100 62 98 78 L90 90 L96 106 L110 106 L110 110 L88 110 L80 92 L76 76Z M118 56 L122 80 L130 82 L129 86 L120 86 L112 60Z'],
      ['f', '#A9743A', 'M146 106 a25 8 0 1 0 50 0 a25 8 0 1 0 -50 0Z'],
      ['f', '#E9E1CC', 'M154 98 a6 8 0 1 0 12 0 a6 8 0 1 0 -12 0Z M166 97 a6 8 0 1 0 12 0 a6 8 0 1 0 -12 0Z M178 99 a6 8 0 1 0 12 0 a6 8 0 1 0 -12 0Z'],
      ['s', '#C98A4B', 5, 'M148 108 Q171 116 194 108'],
      ['e', 150, 19] ] },
    { name: 'Dilofossauro', fact: 'Tinha duas cristas finas no alto da cabeça.', len: 6.5, food: 'carne', place: 'terra', art: [
      ['f', '#42655A', 'M71 54 Q87 58 85 72 L77 86 L85 104 L97 106 L97 110 L77 110 L69 88 L65 72Z'],
      ['f', '#D9703C', 'M124 24 Q128 4 146 8 L160 18 Q144 12 126 28Z'],
      ['f', '#5F8C7A', 'M2 52 Q40 48 72 48 Q96 42 110 44 Q120 38 126 26 Q130 16 142 16 L164 20 L165 25 L146 28 Q138 30 136 38 Q134 52 120 58 Q100 66 78 60 Q40 58 2 55Z'],
      ['f', '#F0996B', 'M128 24 Q134 10 148 12 L156 18 Q144 14 130 26Z'],
      ['f', '#CFDCC6', 'M40 56 Q76 60 98 62 Q118 56 132 42 Q120 50 104 52 Q76 56 40 54Z'],
      ['f', '#5F8C7A', 'M84 54 Q100 58 98 72 L90 86 L98 104 L110 106 L110 110 L90 110 L82 88 L78 72Z M116 52 L122 64 L128 66 L127 69 L119 68 L111 56Z'],
      ['e', 146, 21] ] },
    { name: 'Mosassauro', fact: 'Não era um dinossauro: era um lagarto gigante que vivia no mar, maior que um ônibus.', len: 13, food: 'peixe', place: 'mar', art: [
      ['f', '#2F4854', 'M66 78 Q58 98 44 104 Q62 102 80 82Z M124 78 Q124 96 136 104 Q138 90 136 76Z'],
      ['f', '#3F5F6F', 'M4 60 Q10 44 22 56 Q50 60 80 56 Q110 50 136 54 Q160 56 176 60 L196 64 Q198 68 194 70 L172 74 Q150 82 120 82 Q80 84 50 76 Q30 72 20 78 Q10 90 2 84 Q12 74 12 66Z'],
      ['f', '#B7CDD0', 'M40 74 Q80 84 120 82 Q150 80 172 74 Q150 76 120 76 Q80 78 40 72Z'],
      ['s', '#2F4854', 1.5, 'M170 68 L195 67'],
      ['f', '#F4EFD8', 'M174 68 L176 72 L178 68Z M181 68 L183 72 L185 68Z M188 67 L190 71 L192 67Z'],
      ['s', '#2F4854', 3, 'M40 58 L44 64 M60 57 L64 63 M82 54 L86 60 M104 52 L108 58 M126 53 L130 59'],
      ['e', 166, 62] ] },
    { name: 'Quetzalcoatlus', fact: 'Não era um dinossauro: era o maior réptil voador. No chão, era alto como uma girafa.', len: 9, food: 'carne', place: 'terra', art: [
      ['f', '#8C6A44', 'M82 68 L76 108 L84 108 L92 72Z M100 58 L78 28 L86 26 L110 54Z'],
      ['f', '#C9603C', 'M126 12 L112 0 L132 10Z'],
      ['f', '#B08B5B', 'M70 62 Q84 50 104 54 Q112 40 120 22 Q124 10 136 10 L198 20 L140 24 Q132 26 130 34 Q126 52 116 64 Q100 74 80 72 Q72 70 70 62Z'],
      ['f', '#D9C9A0', 'M140 15 L198 20 L140 24Z'],
      ['f', '#B08B5B', 'M106 60 L116 108 L123 108 L120 84 L128 58Z'],
      ['f', '#8C6A44', 'M70 62 Q60 60 54 66 Q62 68 72 68Z'],
      ['e', 136, 15] ] },
    { name: 'Terizinossauro', fact: 'Tinha as maiores garras de todos os dinossauros, mais compridas que o seu braço, e comia plantas.', len: 10, food: 'planta', place: 'terra', art: [
      ['f', '#6A5C44', 'M66 58 Q86 62 84 78 L76 90 L82 106 L96 106 L96 110 L74 110 L66 92 L62 76Z'],
      ['f', '#8C7A5A', 'M6 60 Q40 50 68 44 Q92 36 108 40 Q118 30 124 16 Q128 6 138 6 L156 10 Q160 12 158 17 L144 19 Q136 20 134 28 Q134 50 122 64 Q100 78 74 70 Q40 64 6 63Z'],
      ['f', '#D6C8A0', 'M40 62 Q76 72 98 74 Q120 66 132 46 Q122 58 106 62 Q76 66 40 60Z'],
      ['f', '#8C7A5A', 'M80 58 Q100 62 98 78 L90 90 L96 106 L110 106 L110 110 L88 110 L80 92 L76 76Z M114 54 L120 78 L128 80 L126 84 L116 82 L108 58Z'],
      ['f', '#E9E1CC', 'M118 80 L128 104 L124 82Z M122 80 L138 102 L130 80Z M126 78 L148 96 L134 76Z'],
      ['s', '#6A5C44', 3, 'M2 58 L10 62 M2 64 L10 62 M30 52 L34 58 M50 48 L54 54 M70 43 L73 50 M90 40 L92 46'],
      ['e', 144, 12] ] },
    { name: 'Argentinossauro', fact: 'Foi um dos maiores animais que já andaram na Terra, comprido como três ônibus em fila.', len: 33, food: 'planta', place: 'terra', art: [
      ['f', '#665D4C', 'M88 88 L90 110 L100 110 L100 88Z M132 80 L134 110 L144 110 L142 74Z'],
      ['f', '#8A7F6A', 'M0 80 Q30 70 56 66 Q84 54 112 58 Q136 50 160 34 Q172 26 186 28 Q194 30 194 36 Q188 40 180 40 Q160 50 144 66 Q138 76 130 82 L130 110 L116 110 L114 88 Q96 92 80 88 L80 110 L66 110 L62 84 Q34 82 0 84Z'],
      ['f', '#C9C0A4', 'M62 84 Q96 92 114 88 Q130 82 142 68 Q126 78 110 80 Q90 84 62 80Z'],
      ['s', '#665D4C', 2, 'M60 66 Q90 58 114 60 M70 74 Q96 68 120 70'],
      ['e', 186, 33] ] }
  ];

  // Path2D é criado só quando a carta é desenhada pela primeira vez
  function compiled(card) {
    if (!card._c) card._c = card.art.map(a => a[0] === 'e' ? a : a.slice(0, -1).concat([new Path2D(a[a.length - 1])]));
    return card._c;
  }

  /* Desenha o animal i com o canto de cima da caixa em (x, y) e largura w. silhouette = cor única (sombra). */
  function drawAnimal(ctx, i, x, y, w, silhouette) {
    const k = w / 200;
    ctx.save();
    ctx.translate(x, y); ctx.scale(k, k);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const a of compiled(LIST[i])) {
      if (a[0] === 'f') { ctx.fillStyle = silhouette || a[1]; ctx.fill(a[2]); }
      else if (a[0] === 's') { if (silhouette) continue; ctx.strokeStyle = a[1]; ctx.lineWidth = a[2]; ctx.stroke(a[3]); }
      else if (!silhouette) {
        ctx.fillStyle = '#1E1A14'; ctx.beginPath(); ctx.arc(a[1], a[2], 2.6, 0, 7); ctx.fill();
        ctx.fillStyle = '#F4EFD8'; ctx.beginPath(); ctx.arc(a[1] + 0.8, a[2] - 0.8, 0.9, 0, 7); ctx.fill();
      }
    }
    ctx.restore();
  }

  /* Criança de 1,20 m com os pés em (x, groundY) e altura h */
  function drawChild(ctx, x, groundY, h, color) {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(x, groundY - h * 0.86, h * 0.14, 0, 7); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x - h * 0.13, groundY - h * 0.68); ctx.lineTo(x + h * 0.13, groundY - h * 0.68);
    ctx.lineTo(x + h * 0.17, groundY); ctx.lineTo(x - h * 0.17, groundY); ctx.closePath(); ctx.fill();
  }

  /* Ícone do que o animal comia, centrado em (x, y) */
  function drawFood(ctx, food, x, y, s) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.lineCap = 'round';
    if (food === 'planta') {
      ctx.fillStyle = '#3F8F4A';
      ctx.fill(new Path2D('M-16 14 Q-22 -12 2 -18 Q8 8 -16 14Z M2 16 Q0 -4 20 -10 Q22 10 2 16Z'));
      ctx.strokeStyle = '#2F6B37'; ctx.lineWidth = 2;
      ctx.stroke(new Path2D('M-15 13 Q-8 -2 0 -14 M3 15 Q10 2 18 -7'));
    } else if (food === 'carne') {
      ctx.strokeStyle = '#EFE6CF'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(4, 4); ctx.lineTo(17, 15); ctx.stroke();
      ctx.fillStyle = '#EFE6CF'; ctx.beginPath(); ctx.arc(19, 13, 4, 0, 7); ctx.arc(15, 18, 4, 0, 7); ctx.fill();
      ctx.fillStyle = '#B5503C'; ctx.beginPath(); ctx.ellipse(-4, -4, 15, 12, 0.7, 0, 7); ctx.fill();
      ctx.fillStyle = '#D97A60'; ctx.beginPath(); ctx.ellipse(-7, -7, 6, 4, 0.7, 0, 7); ctx.fill();
    } else {
      ctx.fillStyle = '#4F8FA8';
      ctx.beginPath(); ctx.ellipse(-3, 0, 16, 9, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(22, -9); ctx.lineTo(22, 9); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#F4EFD8'; ctx.beginPath(); ctx.arc(-11, -2, 2.2, 0, 7); ctx.fill();
      ctx.fillStyle = '#1E1A14'; ctx.beginPath(); ctx.arc(-11, -2, 1, 0, 7); ctx.fill();
    }
    ctx.restore();
  }

  return { list: LIST, drawAnimal, drawChild, drawFood };
})();
