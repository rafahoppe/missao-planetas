/* Desenhos do jogo (estádio, gol, batedor do Grêmio, goleiro, bola), em SVG.
   Ficam guardados uma vez na página e cada tela só aponta para eles com <use>. */
'use strict';
(function () {
  const DEFS = `
    <pattern id="tricolor" width="20" height="20" patternUnits="userSpaceOnUse">
      <rect width="20" height="20" fill="#FFFFFF"/><rect width="8" height="20" fill="#1E9FDC"/><rect x="10" width="8" height="20" fill="#14181C"/>
    </pattern>
    <pattern id="net" width="12" height="12" patternUnits="userSpaceOnUse">
      <path d="M0 0H12M0 0V12" stroke="#FFFFFF" stroke-opacity=".55" stroke-width="1.2" fill="none"/>
    </pattern>
    <pattern id="crowd" width="24" height="14" patternUnits="userSpaceOnUse">
      <circle cx="4" cy="4" r="3" fill="#1E9FDC"/><circle cx="12" cy="4" r="3" fill="#E8EDF2"/><circle cx="20" cy="4" r="3" fill="#3B4A57"/>
      <circle cx="8" cy="11" r="3" fill="#E8EDF2"/><circle cx="16" cy="11" r="3" fill="#1E9FDC"/><circle cx="0" cy="11" r="3" fill="#3B4A57"/><circle cx="24" cy="11" r="3" fill="#3B4A57"/>
    </pattern>

    <symbol id="crest" viewBox="0 0 100 100">
      <circle cx="50" cy="50" r="49" fill="#FFFFFF"/>
      <circle cx="50" cy="50" r="44" fill="#1E9FDC"/>
      <rect x="6" y="36" width="88" height="28" fill="#FFFFFF"/>
      <rect x="6" y="39" width="88" height="22" fill="#14181C"/>
      <text x="50" y="57" text-anchor="middle" font-size="19" fill="#FFFFFF" textLength="72" lengthAdjust="spacingAndGlyphs">GRÊMIO</text>
      <text x="50" y="82" text-anchor="middle" font-size="12" fill="#FFFFFF">FBPA</text>
      <g fill="#F2B705"><polygon points="50,12 52.5,19 60,19 54,23.5 56,31 50,26.5 44,31 46,23.5 40,19 47.5,19"/></g>
    </symbol>

    <symbol id="ball" viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="11" fill="#FFFFFF" stroke="#14181C" stroke-width="1.5"/>
      <polygon points="12,7 16.5,10.3 14.8,15.5 9.2,15.5 7.5,10.3" fill="#14181C"/>
      <path d="M12 7V2M16.5 10.3L21.5 8.5M14.8 15.5L18 20M9.2 15.5L6 20M7.5 10.3L2.5 8.5" stroke="#14181C" stroke-width="1.5"/>
    </symbol>

    <symbol id="star" viewBox="0 0 24 24"><polygon points="12,1 15,9 23,9 17,14 19,22 12,17 5,22 7,14 1,9 9,9"/></symbol>

    <symbol id="trophy" viewBox="0 0 24 24">
      <path d="M6 3h12v5a6 6 0 0 1-12 0z"/><path d="M6 4.5H3V6a3 3 0 0 0 3 3M18 4.5h3V6a3 3 0 0 1-3 3" fill="none" stroke="currentColor" stroke-width="1.8"/>
      <rect x="11" y="13" width="2" height="4"/><rect x="7" y="17" width="10" height="3" rx="1"/>
    </symbol>

    <symbol id="lock" viewBox="0 0 24 24">
      <path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" stroke-width="2.4"/><rect x="5.5" y="11" width="13" height="10" rx="2.5"/>
    </symbol>

    <!-- ===== Jogadores com proporções mais realistas ===== -->
    <pattern id="tricolor2" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="translate(1 0)">
      <rect width="14" height="14" fill="#FFFFFF"/><rect width="6" height="14" fill="#1E9FDC"/><rect x="7" width="6" height="14" fill="#14181C"/>
    </pattern>
    <linearGradient id="skinG" x1="0" x2="1"><stop offset="0" stop-color="#F2C8A0"/><stop offset="1" stop-color="#D49B6C"/></linearGradient>
    <linearGradient id="shadeG" x1="0" x2="1">
      <stop offset="0" stop-color="#000" stop-opacity=".38"/><stop offset=".28" stop-color="#000" stop-opacity="0"/>
      <stop offset=".72" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".38"/>
    </linearGradient>

    <g id="pl-leg">
      <path d="M29 128L47 130L45 158Q44 163 45 168H32Q30 162 31 158Z" fill="url(#skinG)"/>
      <path d="M31 164H45Q48 180 44 200H34Q28 181 31 164Z" fill="#F4F6FA"/>
      <path d="M31 164H45V170H31Z" fill="#1E9FDC"/>
      <path d="M34 175Q30 186 35 198" stroke="#C3CDD6" stroke-width="2.2" fill="none" stroke-linecap="round"/>
      <path d="M33 199H45L46 208Q39 213 30 209Q30 203 33 199Z" fill="#14181C"/>
      <path d="M31 208.5Q38 212 46 207.5" stroke="#1E9FDC" stroke-width="1.4" fill="none"/>
    </g>
    <g id="pl-arm">
      <path d="M15 70L26 74L23 103Q22 112 17 113Q11 112 12 103Z" fill="url(#skinG)"/>
      <path d="M30 43Q19 46 16 58L13 72L27 76L32 60Z" fill="url(#tricolor2)" stroke="#0E171E" stroke-width=".8"/>
      <path d="M13 72L27 76" stroke="#FFFFFF" stroke-width="2.6"/>
    </g>
    <g id="pl-armUp">
      <path d="M11 24L23 17L17 -12Q15 -21 10 -20Q4 -18 5 -10Z" fill="url(#skinG)"/>
      <path d="M31 43Q20 41 15 31L10 23L24 15L30 27Q35 36 34 47Z" fill="url(#tricolor2)" stroke="#0E171E" stroke-width=".8"/>
      <path d="M10 23L24 15" stroke="#FFFFFF" stroke-width="2.6"/>
    </g>
    <path id="pl-torso" d="M30 43Q50 37 70 43L69 74Q68 90 70 102Q50 106 30 102Q32 90 31 74Z"/>
    <g id="pl-shorts">
      <path d="M29 100Q50 104 71 100L74 132L53 135L50 118L47 135L26 132Z" fill="#14181C"/>
      <path d="M29 104L27 130M71 104L73 130" stroke="#FFFFFF" stroke-width="1.6" stroke-opacity=".75"/>
    </g>
    <g id="pl-lower">
      <ellipse cx="50" cy="211" rx="32" ry="5" fill="#000" fill-opacity=".25"/>
      <use href="#pl-leg"/><use href="#pl-leg" transform="translate(100 0) scale(-1 1)"/>
      <use href="#pl-shorts"/>
    </g>
    <g id="pl-headBack">
      <path d="M44 28H56V43Q50 46 44 43Z" fill="#D49B6C"/>
      <ellipse cx="37.6" cy="22" rx="2.6" ry="4" fill="#D49B6C"/><ellipse cx="62.4" cy="22" rx="2.6" ry="4" fill="#D49B6C"/>
      <ellipse cx="50" cy="19" rx="12" ry="14" fill="#3E2A1A"/>
      <path d="M41 27Q50 37 59 27Q58 34 50 35Q42 34 41 27Z" fill="#D49B6C"/>
      <path d="M43 10Q50 5 57 10M41 17Q50 11 59 17" stroke="#5A3F29" stroke-width="1.6" fill="none" stroke-linecap="round"/>
    </g>
    <g id="pl-headFront">
      <path d="M44 28H56V43Q50 46 44 43Z" fill="#C98F62"/>
      <ellipse cx="37.8" cy="22" rx="2.6" ry="4" fill="#D49B6C"/><ellipse cx="62.2" cy="22" rx="2.6" ry="4" fill="#D49B6C"/>
      <ellipse cx="50" cy="20" rx="11.5" ry="14" fill="url(#skinG)"/>
      <path d="M38 19Q35 3 50 3Q65 3 62 19Q60 11 54 10Q46 13 38 19Z" fill="#3E2A1A"/>
      <path d="M42.5 17.5Q45 16 47.5 17.5M52.5 17.5Q55 16 57.5 17.5" stroke="#3E2A1A" stroke-width="1.4" fill="none" stroke-linecap="round"/>
      <ellipse cx="45" cy="21.5" rx="2.6" ry="1.8" fill="#FFFFFF"/><ellipse cx="55" cy="21.5" rx="2.6" ry="1.8" fill="#FFFFFF"/>
      <circle cx="45" cy="21.5" r="1.4" fill="#3A2616"/><circle cx="55" cy="21.5" r="1.4" fill="#3A2616"/>
      <path d="M50 22Q48.6 27 50.8 28" stroke="#B07E55" stroke-width="1.2" fill="none" stroke-linecap="round"/>
      <path d="M45.5 30.5Q50 34.5 54.5 30.5" stroke="#8A4B3A" stroke-width="1.5" fill="none" stroke-linecap="round"/>
    </g>

    <!-- Batedor de costas (visão da cobrança) -->
    <symbol id="kickerBack" viewBox="0 0 100 220">
      <use href="#pl-lower"/>
      <use href="#pl-arm"/><use href="#pl-arm" transform="translate(100 0) scale(-1 1)"/>
      <use href="#pl-torso" fill="url(#tricolor2)" stroke="#0E171E" stroke-width=".8"/><use href="#pl-torso" fill="url(#shadeG)"/>
      <use href="#pl-headBack"/>
      <text x="50" y="59" text-anchor="middle" font-size="8" fill="#FFFFFF" stroke="#14181C" stroke-width="2" paint-order="stroke" textLength="28" lengthAdjust="spacingAndGlyphs">ARTHUR</text>
      <text x="50" y="90" text-anchor="middle" font-size="27" fill="#FFFFFF" stroke="#14181C" stroke-width="3" paint-order="stroke">10</text>
    </symbol>

    <!-- Batedor de costas comemorando (braços para cima) -->
    <symbol id="kickerCheer" viewBox="0 -30 100 250">
      <use href="#pl-lower"/>
      <use href="#pl-armUp"/><use href="#pl-armUp" transform="translate(100 0) scale(-1 1)"/>
      <use href="#pl-torso" fill="url(#tricolor2)" stroke="#0E171E" stroke-width=".8"/><use href="#pl-torso" fill="url(#shadeG)"/>
      <use href="#pl-headBack"/>
      <text x="50" y="59" text-anchor="middle" font-size="8" fill="#FFFFFF" stroke="#14181C" stroke-width="2" paint-order="stroke" textLength="28" lengthAdjust="spacingAndGlyphs">ARTHUR</text>
      <text x="50" y="90" text-anchor="middle" font-size="27" fill="#FFFFFF" stroke="#14181C" stroke-width="3" paint-order="stroke">10</text>
    </symbol>

    <!-- Batedor de frente (tela inicial), com o distintivo no peito -->
    <symbol id="kickerFront" viewBox="0 0 100 220">
      <use href="#pl-lower"/>
      <use href="#pl-arm"/><use href="#pl-arm" transform="translate(100 0) scale(-1 1)"/>
      <use href="#pl-torso" fill="url(#tricolor2)" stroke="#0E171E" stroke-width=".8"/><use href="#pl-torso" fill="url(#shadeG)"/>
      <use href="#pl-headFront"/>
      <path d="M43 40L50 50L57 40" fill="#C98F62" stroke="#FFFFFF" stroke-width="2.6" stroke-linejoin="round"/>
      <use href="#crest" x="54" y="53" width="12" height="12"/>
    </symbol>

    <!-- Goleiro adversário (cor neutra, sem time) -->
    <g id="gk-leg">
      <path d="M62 128L79 130L75 162H62Z" fill="url(#skinG)"/>
      <path d="M61 158H75Q77 176 72 196H62Q57 177 61 158Z" fill="#5B34A0"/>
      <path d="M61 195H73L74 204Q67 209 58 205Q58 199 61 195Z" fill="#14181C"/>
    </g>
    <g id="gk-arm">
      <path d="M62 44Q50 43 41 32L27 13L16 22L33 45Q46 62 62 64Z" fill="#7B4BC4" stroke="#0E171E" stroke-width=".8"/>
      <rect x="7" y="-4" width="20" height="24" rx="8" fill="#FFFFFF" stroke="#14181C" stroke-width="1.4" transform="rotate(-38 17 8)"/>
      <path d="M17 23L28 14" stroke="#F2B705" stroke-width="3.2"/>
    </g>
    <symbol id="keeper" viewBox="0 -10 160 220">
      <ellipse cx="80" cy="207" rx="36" ry="5" fill="#000" fill-opacity=".25"/>
      <use href="#gk-leg"/><use href="#gk-leg" transform="translate(160 0) scale(-1 1)"/>
      <path d="M61 100Q80 104 99 100L102 132L82 135L80 120L78 135L58 132Z" fill="#14181C"/>
      <use href="#gk-arm"/><use href="#gk-arm" transform="translate(160 0) scale(-1 1)"/>
      <g transform="translate(30 0)">
        <use href="#pl-torso" fill="#7B4BC4" stroke="#0E171E" stroke-width=".8"/><use href="#pl-torso" fill="url(#shadeG)"/>
        <use href="#pl-headFront"/>
        <path d="M43 40Q50 46 57 40" fill="none" stroke="#5B34A0" stroke-width="3"/>
      </g>
    </symbol>

    <!-- Estádio: torcida tricolor, placas com o distintivo e gramado -->
    <symbol id="stadium" viewBox="0 0 640 360">
      <rect width="640" height="360" fill="#7CC4EE"/>
      <rect y="22" width="640" height="130" fill="#16222C"/><rect y="30" width="640" height="122" fill="url(#crowd)"/>
      <rect y="18" width="640" height="12" fill="#0E171E"/>
      <rect y="150" width="640" height="24" fill="#F4F6FA"/>
      <g>
        <rect x="0" y="152" width="150" height="20" fill="#1E9FDC"/><text x="88" y="168" text-anchor="middle" font-size="15" fill="#FFFFFF">GRÊMIO</text><use href="#crest" x="8" y="153" width="18" height="18"/>
        <rect x="490" y="152" width="150" height="20" fill="#14181C"/><text x="552" y="168" text-anchor="middle" font-size="15" fill="#FFFFFF">GRÊMIO</text><use href="#crest" x="614" y="153" width="18" height="18"/>
      </g>
      <rect y="174" width="640" height="186" fill="#3F9A4A"/>
      <rect y="174" width="640" height="20" fill="#4AA856"/><rect y="220" width="640" height="34" fill="#4AA856"/><rect y="296" width="640" height="64" fill="#4AA856"/>
      <path d="M0 190H640M150 190L100 238H540L490 190" fill="none" stroke="#FFFFFF" stroke-width="3" stroke-opacity=".9"/>
      <ellipse cx="320" cy="312" rx="7" ry="3" fill="#FFFFFF"/>
    </symbol>

    <symbol id="goal" viewBox="0 0 640 360">
      <rect x="160" y="62" width="320" height="128" fill="#0E171E" fill-opacity=".35"/>
      <rect x="160" y="62" width="320" height="128" fill="url(#net)"/>
      <path d="M160 190V62H480V190" fill="none" stroke="#FFFFFF" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"/>
    </symbol>
  `;
  const holder = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  holder.setAttribute('width', '0'); holder.setAttribute('height', '0'); holder.setAttribute('aria-hidden', 'true');
  holder.style.position = 'absolute';
  holder.innerHTML = '<defs>' + DEFS + '</defs>';
  document.body.appendChild(holder);
})();
