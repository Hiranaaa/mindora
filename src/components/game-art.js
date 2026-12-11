/**
 * MINDORA Custom Geometric SVG Art & Avatar Library
 * Strict Tactile Editorial palette: solid fills, crisp strokes, zero gradients/blur.
 */

export function getBrandMarkSvg(size = 32) {
  return `
    <svg width="${size}" height="${size}" viewBox="0 0 64 64" fill="none" aria-hidden="true" class="brand-mark__icon">
      <rect width="64" height="64" rx="16" fill="#253C78"/>
      <rect x="12" y="12" width="17" height="17" rx="5" fill="#FFFFFF"/>
      <rect x="35" y="12" width="17" height="17" rx="5" fill="#31BFC0"/>
      <rect x="12" y="35" width="17" height="17" rx="5" fill="#F4C85C"/>
      <circle cx="43.5" cy="43.5" r="8.5" fill="#F6A9BD"/>
    </svg>
  `;
}

const GAME_SVGS = {
  chess: `
    <svg viewBox="0 0 280 160" fill="none" aria-hidden="true">
      <rect width="280" height="160" fill="#F7F8FC"/>
      <g transform="translate(56, 16)">
        <rect width="168" height="128" rx="10" fill="#FFFFFF" stroke="#20233A" stroke-width="2"/>
        <rect x="12" y="12" width="36" height="26" fill="#EBF0FA"/>
        <rect x="84" y="12" width="36" height="26" fill="#EBF0FA"/>
        <rect x="48" y="38" width="36" height="26" fill="#253C78"/>
        <rect x="120" y="38" width="36" height="26" fill="#EBF0FA"/>
        <rect x="12" y="64" width="36" height="26" fill="#EBF0FA"/>
        <rect x="84" y="64" width="36" height="26" fill="#F4C85C"/>
        <rect x="48" y="90" width="36" height="26" fill="#EBF0FA"/>
        <rect x="120" y="90" width="36" height="26" fill="#253C78"/>
        <!-- Geometric Rook & Knight -->
        <path d="M58 56h16v-4h-3v-7h3v-3h-4v2h-3v-2h-4v2h-3v-2h-4v3h3v7h-3v4z" fill="#FFFFFF"/>
        <circle cx="102" cy="77" r="6" fill="#20233A"/>
        <path d="M132 110h14l-2-10c2-3 2-8-3-10l-3 3-4-2-2 4 4 2-4 13z" fill="#FFFFFF"/>
      </g>
    </svg>
  `,

  ludo: `
    <svg viewBox="0 0 280 160" fill="none" aria-hidden="true">
      <rect width="280" height="160" fill="#F7F8FC"/>
      <g transform="translate(76, 16)">
        <rect width="128" height="128" rx="12" fill="#FFFFFF" stroke="#20233A" stroke-width="2"/>
        <rect x="8" y="8" width="44" height="44" rx="8" fill="#253C78"/>
        <rect x="76" y="8" width="44" height="44" rx="8" fill="#31BFC0"/>
        <rect x="8" y="76" width="44" height="44" rx="8" fill="#F6A9BD"/>
        <rect x="76" y="76" width="44" height="44" rx="8" fill="#F4C85C"/>
        <polygon points="52,52 76,52 64,64" fill="#31BFC0"/>
        <polygon points="76,52 76,76 64,64" fill="#F4C85C"/>
        <polygon points="52,76 76,76 64,64" fill="#F6A9BD"/>
        <polygon points="52,52 52,76 64,64" fill="#253C78"/>
        <circle cx="22" cy="22" r="6" fill="#FFFFFF"/>
        <circle cx="38" cy="38" r="6" fill="#FFFFFF"/>
        <circle cx="90" cy="22" r="6" fill="#FFFFFF"/>
        <circle cx="106" cy="38" r="6" fill="#FFFFFF"/>
        <circle cx="22" cy="90" r="6" fill="#20233A"/>
        <circle cx="106" cy="106" r="6" fill="#20233A"/>
      </g>
    </svg>
  `,

  checkers: `
    <svg viewBox="0 0 280 160" fill="none" aria-hidden="true">
      <rect width="280" height="160" fill="#F7F8FC"/>
      <g transform="translate(64, 20)">
        <rect width="152" height="120" rx="10" fill="#FFFFFF" stroke="#20233A" stroke-width="2"/>
        <rect x="12" y="12" width="32" height="32" fill="#EEF1F7"/>
        <rect x="76" y="12" width="32" height="32" fill="#EEF1F7"/>
        <rect x="44" y="44" width="32" height="32" fill="#EEF1F7"/>
        <rect x="108" y="44" width="32" height="32" fill="#EEF1F7"/>
        <rect x="12" y="76" width="32" height="32" fill="#EEF1F7"/>
        <rect x="76" y="76" width="32" height="32" fill="#EEF1F7"/>
        <circle cx="28" cy="28" r="11" fill="#253C78"/>
        <circle cx="92" cy="28" r="11" fill="#253C78"/>
        <circle cx="60" cy="60" r="11" fill="#F4C85C" stroke="#20233A" stroke-width="2"/>
        <circle cx="60" cy="60" r="4" fill="#20233A"/>
        <circle cx="92" cy="92" r="11" fill="#FFFFFF" stroke="#20233A" stroke-width="2"/>
        <path d="M68 52l16-16" stroke="#253C78" stroke-width="2" stroke-dasharray="4 3"/>
      </g>
    </svg>
  `,

  'connect-four': `
    <svg viewBox="0 0 280 160" fill="none" aria-hidden="true">
      <rect width="280" height="160" fill="#F7F8FC"/>
      <rect x="52" y="20" width="176" height="120" rx="12" fill="#253C78" stroke="#20233A" stroke-width="2"/>
      <g fill="#FFFFFF">
        <circle cx="80" cy="46" r="11"/><circle cx="110" cy="46" r="11"/><circle cx="140" cy="46" r="11"/><circle cx="170" cy="46" r="11"/><circle cx="200" cy="46" r="11"/>
        <circle cx="80" cy="78" r="11"/><circle cx="110" cy="78" r="11"/><circle cx="140" cy="78" r="11"/><circle cx="170" cy="78" r="11"/><circle cx="200" cy="78" r="11"/>
        <circle cx="80" cy="110" r="11"/><circle cx="110" cy="110" r="11"/><circle cx="140" cy="110" r="11"/><circle cx="170" cy="110" r="11"/><circle cx="200" cy="110" r="11"/>
      </g>
      <circle cx="80" cy="110" r="11" fill="#F4C85C"/>
      <circle cx="110" cy="110" r="11" fill="#F6A9BD"/>
      <circle cx="140" cy="110" r="11" fill="#F6A9BD"/>
      <circle cx="110" cy="78" r="11" fill="#F4C85C"/>
      <circle cx="140" cy="78" r="11" fill="#F4C85C"/>
      <circle cx="170" cy="46" r="11" fill="#F4C85C"/>
      <circle cx="170" cy="78" r="11" fill="#F6A9BD"/>
      <circle cx="170" cy="110" r="11" fill="#F4C85C"/>
      <line x1="80" y1="110" x2="170" y2="46" stroke="#20233A" stroke-width="3" stroke-linecap="round"/>
    </svg>
  `,

  'tic-tac-toe': `
    <svg viewBox="0 0 280 160" fill="none" aria-hidden="true">
      <rect width="280" height="160" fill="#F7F8FC"/>
      <rect x="76" y="16" width="128" height="128" rx="14" fill="#FFFFFF" stroke="#20233A" stroke-width="2"/>
      <line x1="119" y1="26" x2="119" y2="134" stroke="#E2E6F0" stroke-width="3" stroke-linecap="round"/>
      <line x1="161" y1="26" x2="161" y2="134" stroke="#E2E6F0" stroke-width="3" stroke-linecap="round"/>
      <line x1="86" y1="59" x2="194" y2="59" stroke="#E2E6F0" stroke-width="3" stroke-linecap="round"/>
      <line x1="86" y1="101" x2="194" y2="101" stroke="#E2E6F0" stroke-width="3" stroke-linecap="round"/>
      <path d="M92 32l16 16M108 32L92 48" stroke="#253C78" stroke-width="3.5" stroke-linecap="round"/>
      <path d="M132 72l16 16M148 72l-16 16" stroke="#253C78" stroke-width="3.5" stroke-linecap="round"/>
      <path d="M172 112l16 16M188 112l-16 16" stroke="#253C78" stroke-width="3.5" stroke-linecap="round"/>
      <circle cx="140" cy="40" r="9" stroke="#31BFC0" stroke-width="3.5"/>
      <circle cx="100" cy="120" r="9" stroke="#31BFC0" stroke-width="3.5"/>
      <line x1="92" y1="32" x2="188" y2="128" stroke="#F4C85C" stroke-width="3" stroke-linecap="round"/>
    </svg>
  `,

  uno: `
    <svg viewBox="0 0 280 160" fill="none" aria-hidden="true">
      <rect width="280" height="160" fill="#FDF0F4"/>
      <g transform="translate(88, 22) rotate(-12)">
        <rect width="62" height="94" rx="10" fill="#253C78" stroke="#20233A" stroke-width="2"/>
        <ellipse cx="31" cy="47" rx="20" ry="30" transform="rotate(20 31 47)" fill="#FFFFFF"/>
        <text x="31" y="55" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-weight="800" font-size="24" fill="#253C78">7</text>
      </g>
      <g transform="translate(132, 18) rotate(10)">
        <rect width="62" height="94" rx="10" fill="#F6A9BD" stroke="#20233A" stroke-width="2"/>
        <ellipse cx="31" cy="47" rx="20" ry="30" transform="rotate(20 31 47)" fill="#FFFFFF"/>
        <text x="31" y="55" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-weight="800" font-size="21" fill="#20233A">+2</text>
      </g>
    </svg>
  `,

  'uno-2v2': `
    <svg viewBox="0 0 280 160" fill="none" aria-hidden="true">
      <rect width="280" height="160" fill="#FDF0F4"/>
      <g transform="translate(56, 30) rotate(-10)">
        <rect width="54" height="82" rx="9" fill="#253C78" stroke="#20233A" stroke-width="2"/>
        <circle cx="27" cy="41" r="14" fill="#FFFFFF"/>
        <text x="27" y="47" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-weight="800" font-size="16" fill="#253C78">A</text>
      </g>
      <g transform="translate(172, 22) rotate(10)">
        <rect width="54" height="82" rx="9" fill="#31BFC0" stroke="#20233A" stroke-width="2"/>
        <circle cx="27" cy="41" r="14" fill="#FFFFFF"/>
        <text x="27" y="47" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-weight="800" font-size="16" fill="#20233A">B</text>
      </g>
      <g transform="translate(112, 24)">
        <rect width="58" height="88" rx="9" fill="#FFFFFF" stroke="#20233A" stroke-width="2"/>
        <rect x="9" y="10" width="40" height="68" rx="6" fill="#F4C85C"/>
        <text x="29" y="50" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-weight="800" font-size="16" fill="#20233A">2v2</text>
      </g>
    </svg>
  `,

  sudoku: `
    <svg viewBox="0 0 280 160" fill="none" aria-hidden="true">
      <rect width="280" height="160" fill="#F1EDFC"/>
      <g transform="translate(76, 16)">
        <rect width="128" height="128" rx="10" fill="#FFFFFF" stroke="#20233A" stroke-width="2.5"/>
        <rect x="44" y="44" width="40" height="40" fill="#F1EDFC"/>
        <line x1="43" y1="2" x2="43" y2="126" stroke="#20233A" stroke-width="2"/>
        <line x1="85" y1="2" x2="85" y2="126" stroke="#20233A" stroke-width="2"/>
        <line x1="2" y1="43" x2="126" y2="43" stroke="#20233A" stroke-width="2"/>
        <line x1="2" y1="85" x2="126" y2="85" stroke="#20233A" stroke-width="2"/>
        <g font-family="Plus Jakarta Sans, sans-serif" font-weight="800" font-size="18" text-anchor="middle">
          <text x="22" y="29" fill="#20233A">5</text>
          <text x="106" y="29" fill="#20233A">9</text>
          <text x="64" y="71" fill="#7255D9">7</text>
          <text x="22" y="112" fill="#20233A">3</text>
          <text x="106" y="112" fill="#7255D9">4</text>
        </g>
      </g>
    </svg>
  `,

  'number-sequence': `
    <svg viewBox="0 0 280 160" fill="none" aria-hidden="true">
      <rect width="280" height="160" fill="#F1EDFC"/>
      <path d="M52 72c18-24 38-24 56 0M116 72c18-24 38-24 56 0M180 72c18-24 38-24 56 0" stroke="#7255D9" stroke-width="2" stroke-dasharray="4 3"/>
      <g font-family="Plus Jakarta Sans, sans-serif" font-weight="800" font-size="18" text-anchor="middle">
        <rect x="26" y="76" width="46" height="46" rx="10" fill="#FFFFFF" stroke="#20233A" stroke-width="2"/>
        <text x="49" y="105" fill="#20233A">3</text>
        <rect x="86" y="76" width="46" height="46" rx="10" fill="#FFFFFF" stroke="#20233A" stroke-width="2"/>
        <text x="109" y="105" fill="#20233A">7</text>
        <rect x="146" y="76" width="46" height="46" rx="10" fill="#FFFFFF" stroke="#20233A" stroke-width="2"/>
        <text x="169" y="105" fill="#20233A">15</text>
        <rect x="206" y="76" width="46" height="46" rx="10" fill="#7255D9" stroke="#20233A" stroke-width="2"/>
        <text x="229" y="105" fill="#FFFFFF">?</text>
      </g>
    </svg>
  `,

  'word-scramble': `
    <svg viewBox="0 0 280 160" fill="none" aria-hidden="true">
      <rect width="280" height="160" fill="#F1EDFC"/>
      <g font-family="Plus Jakarta Sans, sans-serif" font-weight="800" font-size="20" text-anchor="middle">
        <g transform="translate(36, 46) rotate(-6)">
          <rect width="46" height="50" rx="10" fill="#FFFFFF" stroke="#20233A" stroke-width="2"/>
          <text x="23" y="32" fill="#20233A">N</text>
        </g>
        <g transform="translate(92, 54) rotate(5)">
          <rect width="46" height="50" rx="10" fill="#7255D9" stroke="#20233A" stroke-width="2"/>
          <text x="23" y="32" fill="#FFFFFF">M</text>
        </g>
        <g transform="translate(148, 46) rotate(-4)">
          <rect width="46" height="50" rx="10" fill="#FFFFFF" stroke="#20233A" stroke-width="2"/>
          <text x="23" y="32" fill="#20233A">D</text>
        </g>
        <g transform="translate(202, 54) rotate(6)">
          <rect width="46" height="50" rx="10" fill="#F4C85C" stroke="#20233A" stroke-width="2"/>
          <text x="23" y="32" fill="#20233A">I</text>
        </g>
      </g>
      <path d="M58 118c34 14 70 14 104 0" stroke="#7255D9" stroke-width="2" stroke-linecap="round"/>
    </svg>
  `,

  'shape-rotation': `
    <svg viewBox="0 0 280 160" fill="none" aria-hidden="true">
      <rect width="280" height="160" fill="#F1EDFC"/>
      <rect x="34" y="32" width="84" height="96" rx="12" fill="#FFFFFF" stroke="#20233A" stroke-width="2"/>
      <polygon points="56,52 94,52 94,72 76,72 76,104 56,104" fill="#253C78"/>
      <path d="M128 74h24" stroke="#7255D9" stroke-width="2.5" stroke-linecap="round"/>
      <path d="M145 67l7 7-7 7" stroke="#7255D9" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
      <rect x="162" y="32" width="84" height="96" rx="12" fill="#FFFFFF" stroke="#7255D9" stroke-width="2"/>
      <polygon points="182,62 224,62 224,98 204,98 204,82 182,82" fill="#7255D9"/>
    </svg>
  `,

  'spot-difference': `
    <svg viewBox="0 0 280 160" fill="none" aria-hidden="true">
      <rect width="280" height="160" fill="#F1EDFC"/>
      <rect x="28" y="26" width="102" height="108" rx="12" fill="#FFFFFF" stroke="#20233A" stroke-width="2"/>
      <rect x="150" y="26" width="102" height="108" rx="12" fill="#FFFFFF" stroke="#20233A" stroke-width="2"/>
      <circle cx="58" cy="58" r="12" fill="#253C78"/>
      <rect x="86" y="46" width="24" height="24" rx="4" fill="#31BFC0"/>
      <polygon points="58,90 72,114 44,114" fill="#F4C85C"/>
      <circle cx="180" cy="58" r="12" fill="#253C78"/>
      <rect x="208" y="46" width="24" height="24" rx="4" fill="#31BFC0"/>
      <circle cx="180" cy="102" r="13" stroke="#7255D9" stroke-width="2.5" stroke-dasharray="4 3"/>
      <rect x="208" y="92" width="22" height="22" rx="11" fill="#F4C85C"/>
    </svg>
  `,

  'math-challenge': `
    <svg viewBox="0 0 280 160" fill="none" aria-hidden="true">
      <rect width="280" height="160" fill="#F1EDFC"/>
      <rect x="34" y="26" width="212" height="108" rx="14" fill="#FFFFFF" stroke="#20233A" stroke-width="2"/>
      <rect x="52" y="44" width="44" height="34" rx="8" fill="#7255D9"/>
      <text x="74" y="67" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-weight="800" font-size="18" fill="#FFFFFF">48</text>
      <text x="114" y="67" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-weight="800" font-size="22" fill="#20233A">×</text>
      <rect x="132" y="44" width="38" height="34" rx="8" fill="#EEF1F7" stroke="#20233A" stroke-width="1.5"/>
      <text x="151" y="67" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-weight="800" font-size="18" fill="#20233A">7</text>
      <text x="188" y="67" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-weight="800" font-size="20" fill="#20233A">=</text>
      <rect x="202" y="44" width="28" height="34" rx="8" fill="#F4C85C"/>
      <text x="216" y="67" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-weight="800" font-size="18" fill="#20233A">?</text>
      <rect x="52" y="94" width="178" height="14" rx="7" fill="#EEF1F7"/>
      <rect x="52" y="94" width="120" height="14" rx="7" fill="#249FA0"/>
    </svg>
  `,

  'iq-logic': `
    <svg viewBox="0 0 280 160" fill="none" aria-hidden="true">
      <rect width="280" height="160" fill="#F1EDFC"/>
      <rect x="64" y="18" width="152" height="124" rx="12" fill="#FFFFFF" stroke="#20233A" stroke-width="2"/>
      <circle cx="94" cy="46" r="10" fill="#253C78"/>
      <rect x="130" y="36" width="20" height="20" rx="3" fill="#253C78"/>
      <polygon points="186,36 196,56 176,56" fill="#253C78"/>
      <circle cx="94" cy="80" r="10" stroke="#7255D9" stroke-width="2.5"/>
      <rect x="130" y="70" width="20" height="20" rx="3" stroke="#7255D9" stroke-width="2.5"/>
      <polygon points="186,70 196,90 176,90" stroke="#7255D9" stroke-width="2.5"/>
      <circle cx="94" cy="114" r="10" fill="#F4C85C"/>
      <rect x="130" y="104" width="20" height="20" rx="3" fill="#F4C85C"/>
      <rect x="174" y="102" width="24" height="24" rx="6" fill="#7255D9"/>
      <text x="186" y="119" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-weight="800" font-size="14" fill="#FFFFFF">?</text>
    </svg>
  `,

  'memory-match': `
    <svg viewBox="0 0 280 160" fill="none" aria-hidden="true">
      <rect width="280" height="160" fill="#F1EDFC"/>
      <rect x="54" y="22" width="50" height="52" rx="10" fill="#FFFFFF" stroke="#7255D9" stroke-width="2"/>
      <polygon points="79,34 91,58 67,58" fill="#7255D9"/>
      <rect x="115" y="22" width="50" height="52" rx="10" fill="#253C78" stroke="#20233A" stroke-width="2"/>
      <circle cx="140" cy="48" r="8" fill="#31BFC0"/>
      <rect x="176" y="22" width="50" height="52" rx="10" fill="#253C78" stroke="#20233A" stroke-width="2"/>
      <circle cx="201" cy="48" r="8" fill="#31BFC0"/>
      <rect x="54" y="86" width="50" height="52" rx="10" fill="#253C78" stroke="#20233A" stroke-width="2"/>
      <rect x="115" y="86" width="50" height="52" rx="10" fill="#FFFFFF" stroke="#7255D9" stroke-width="2"/>
      <polygon points="140,98 152,122 128,122" fill="#7255D9"/>
      <rect x="176" y="86" width="50" height="52" rx="10" fill="#253C78" stroke="#20233A" stroke-width="2"/>
    </svg>
  `,

  'visual-search': `
    <svg viewBox="0 0 280 160" fill="none" aria-hidden="true">
      <rect width="280" height="160" fill="#F1EDFC"/>
      <rect x="44" y="20" width="192" height="120" rx="12" fill="#FFFFFF" stroke="#20233A" stroke-width="2"/>
      <g fill="#E2E6F0">
        <circle cx="76" cy="48" r="9"/><circle cx="118" cy="48" r="9"/><circle cx="160" cy="48" r="9"/><circle cx="202" cy="48" r="9"/>
        <circle cx="76" cy="80" r="9"/><circle cx="118" cy="80" r="9"/><circle cx="202" cy="80" r="9"/>
        <circle cx="76" cy="112" r="9"/><circle cx="118" cy="112" r="9"/><circle cx="160" cy="112" r="9"/><circle cx="202" cy="112" r="9"/>
      </g>
      <circle cx="160" cy="80" r="14" stroke="#7255D9" stroke-width="2.5"/>
      <polygon points="160,71 169,87 151,87" fill="#31BFC0"/>
    </svg>
  `,

  'attention-challenge': `
    <svg viewBox="0 0 280 160" fill="none" aria-hidden="true">
      <rect width="280" height="160" fill="#F1EDFC"/>
      <rect x="44" y="26" width="192" height="108" rx="14" fill="#FFFFFF" stroke="#20233A" stroke-width="2"/>
      <rect x="64" y="44" width="152" height="32" rx="8" fill="#EEF1F7"/>
      <text x="140" y="66" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-weight="800" font-size="18" fill="#7255D9">TEAL</text>
      <rect x="64" y="88" width="44" height="28" rx="8" fill="#7255D9"/>
      <rect x="118" y="88" width="44" height="28" rx="8" fill="#31BFC0"/>
      <rect x="172" y="88" width="44" height="28" rx="8" fill="#F4C85C"/>
    </svg>
  `,

  'reaction-test': `
    <svg viewBox="0 0 280 160" fill="none" aria-hidden="true">
      <rect width="280" height="160" fill="#E8F8F8"/>
      <circle cx="140" cy="80" r="56" fill="#FFFFFF" stroke="#20233A" stroke-width="2"/>
      <circle cx="140" cy="80" r="40" stroke="#31BFC0" stroke-width="3" stroke-dasharray="6 4"/>
      <circle cx="140" cy="80" r="24" fill="#249FA0"/>
      <path d="M144 64l-12 18h10l-4 14 14-18h-10l2-14z" fill="#FFFFFF"/>
    </svg>
  `,

  'quiz-battle': `
    <svg viewBox="0 0 280 160" fill="none" aria-hidden="true">
      <rect width="280" height="160" fill="#E8F8F8"/>
      <rect x="42" y="20" width="196" height="44" rx="10" fill="#253C78" stroke="#20233A" stroke-width="2"/>
      <rect x="58" y="36" width="110" height="10" rx="5" fill="#FFFFFF"/>
      <circle cx="212" cy="42" r="11" fill="#31BFC0"/>
      <rect x="42" y="76" width="92" height="26" rx="8" fill="#FFFFFF" stroke="#20233A" stroke-width="1.5"/>
      <rect x="146" y="76" width="92" height="26" rx="8" fill="#31BFC0" stroke="#20233A" stroke-width="2"/>
      <rect x="42" y="112" width="92" height="26" rx="8" fill="#FFFFFF" stroke="#20233A" stroke-width="1.5"/>
      <rect x="146" y="112" width="92" height="26" rx="8" fill="#FFFFFF" stroke="#20233A" stroke-width="1.5"/>
    </svg>
  `,

  'memory-battle': `
    <svg viewBox="0 0 280 160" fill="none" aria-hidden="true">
      <rect width="280" height="160" fill="#E8F8F8"/>
      <rect x="34" y="26" width="92" height="108" rx="12" fill="#FFFFFF" stroke="#253C78" stroke-width="2"/>
      <rect x="154" y="26" width="92" height="108" rx="12" fill="#FFFFFF" stroke="#249FA0" stroke-width="2"/>
      <line x1="140" y1="22" x2="140" y2="138" stroke="#20233A" stroke-width="2" stroke-dasharray="4 4"/>
      <rect x="48" y="42" width="28" height="32" rx="6" fill="#253C78"/>
      <rect x="84" y="42" width="28" height="32" rx="6" fill="#EEF1F7"/>
      <rect x="48" y="84" width="28" height="32" rx="6" fill="#EEF1F7"/>
      <rect x="84" y="84" width="28" height="32" rx="6" fill="#F4C85C"/>
      <rect x="168" y="42" width="28" height="32" rx="6" fill="#31BFC0"/>
      <rect x="204" y="42" width="28" height="32" rx="6" fill="#EEF1F7"/>
      <rect x="168" y="84" width="28" height="32" rx="6" fill="#EEF1F7"/>
      <rect x="204" y="84" width="28" height="32" rx="6" fill="#31BFC0"/>
    </svg>
  `,

  'typing-race': `
    <svg viewBox="0 0 280 160" fill="none" aria-hidden="true">
      <rect width="280" height="160" fill="#E8F8F8"/>
      <rect x="36" y="24" width="208" height="112" rx="14" fill="#FFFFFF" stroke="#20233A" stroke-width="2"/>
      <line x1="214" y1="36" x2="214" y2="124" stroke="#20233A" stroke-width="2" stroke-dasharray="4 3"/>
      <rect x="52" y="42" width="144" height="14" rx="7" fill="#EEF1F7"/>
      <rect x="52" y="42" width="128" height="14" rx="7" fill="#249FA0"/>
      <rect x="52" y="72" width="144" height="14" rx="7" fill="#EEF1F7"/>
      <rect x="52" y="72" width="96" height="14" rx="7" fill="#253C78"/>
      <rect x="52" y="102" width="144" height="14" rx="7" fill="#EEF1F7"/>
      <rect x="52" y="102" width="76" height="14" rx="7" fill="#F4C85C"/>
    </svg>
  `
};

export function getGameArtSvg(gameId) {
  return GAME_SVGS[gameId] || GAME_SVGS.sudoku;
}

const AVATAR_SVGS = {
  'avatar-01': `<rect width="64" height="64" rx="16" fill="#253C78"/><polygon points="32,12 50,22 50,42 32,52 14,42 14,22" fill="#31BFC0"/><circle cx="32" cy="32" r="8" fill="#FFFFFF"/>`,
  'avatar-02': `<rect width="64" height="64" rx="16" fill="#7255D9"/><polygon points="32,10 38,26 54,32 38,38 32,54 26,38 10,32 26,26" fill="#F4C85C"/><circle cx="32" cy="32" r="5" fill="#20233A"/>`,
  'avatar-03': `<rect width="64" height="64" rx="16" fill="#F4C85C"/><path d="M16 44h32l-3-20-7 8-6-12-6 12-7-8-3 20z" fill="#253C78"/><rect x="18" y="47" width="28" height="4" rx="2" fill="#20233A"/>`,
  'avatar-04': `<rect width="64" height="64" rx="16" fill="#249FA0"/><circle cx="32" cy="32" r="16" stroke="#FFFFFF" stroke-width="5"/><circle cx="32" cy="32" r="6" fill="#F4C85C"/>`,
  'avatar-05': `<rect width="64" height="64" rx="16" fill="#F6A9BD"/><path d="M16 48V32a16 16 0 0 1 32 0v16H16z" fill="#253C78"/><circle cx="32" cy="30" r="6" fill="#FFFFFF"/>`,
  'avatar-06': `<rect width="64" height="64" rx="16" fill="#EEF1F7"/><polygon points="32,10 52,32 32,54 12,32" fill="#253C78"/><polygon points="32,18 44,32 32,46 20,32" fill="#31BFC0"/>`,
  'avatar-07': `<rect width="64" height="64" rx="16" fill="#20233A"/><rect x="18" y="18" width="28" height="28" rx="6" transform="rotate(45 32 32)" fill="#7255D9"/><rect x="24" y="24" width="16" height="16" rx="3" fill="#FFFFFF"/>`,
  'avatar-08': `<rect width="64" height="64" rx="16" fill="#253C78"/><path d="M32 14a18 18 0 0 1 0 36V14z" fill="#F4C85C"/><path d="M32 14a18 18 0 0 0 0 36V14z" fill="#F6A9BD"/>`,
  'avatar-09': `<rect width="64" height="64" rx="16" fill="#31BFC0"/><rect x="14" y="14" width="16" height="16" rx="4" fill="#FFFFFF"/><rect x="34" y="34" width="16" height="16" rx="4" fill="#253C78"/><circle cx="42" cy="22" r="7" fill="#F4C85C"/>`,
  'avatar-10': `<rect width="64" height="64" rx="16" fill="#7255D9"/><polygon points="32,12 50,22 32,32 14,22" fill="#FFFFFF"/><polygon points="14,22 32,32 32,52 14,42" fill="#31BFC0"/><polygon points="50,22 50,42 32,52 32,32" fill="#253C78"/>`,
  'avatar-11': `<rect width="64" height="64" rx="16" fill="#F1EDFC"/><circle cx="32" cy="32" r="18" fill="#253C78"/><circle cx="32" cy="32" r="11" fill="#FFFFFF"/><circle cx="32" cy="32" r="5" fill="#7255D9"/>`,
  'avatar-12': `<rect width="64" height="64" rx="16" fill="#253C78"/><rect x="14" y="16" width="36" height="8" rx="4" fill="#FFFFFF"/><rect x="14" y="28" width="28" height="8" rx="4" fill="#31BFC0"/><rect x="14" y="40" width="36" height="8" rx="4" fill="#F4C85C"/>`
};

export function getAvatarSvg(avatarId, sizeClass = 'avatar--md') {
  const inner = AVATAR_SVGS[avatarId] || AVATAR_SVGS['avatar-01'];
  return `
    <span class="avatar ${sizeClass}" aria-hidden="true">
      <svg viewBox="0 0 64 64" fill="none">${inner}</svg>
    </span>
  `;
}

export function getEmptyStateSvg() {
  return `
    <svg width="112" height="88" viewBox="0 0 112 88" fill="none" aria-hidden="true">
      <rect x="16" y="14" width="60" height="60" rx="12" fill="#FFFFFF" stroke="#20233A" stroke-width="2"/>
      <rect x="26" y="26" width="16" height="16" rx="4" fill="#EEF1F7"/>
      <rect x="48" y="26" width="16" height="16" rx="4" fill="#EBF0FA"/>
      <rect x="26" y="48" width="16" height="16" rx="4" fill="#F1EDFC"/>
      <circle cx="78" cy="54" r="18" fill="#FFFFFF" stroke="#253C78" stroke-width="2.5"/>
      <line x1="91" y1="67" x2="102" y2="78" stroke="#253C78" stroke-width="3.5" stroke-linecap="round"/>
    </svg>
  `;
}

export function getTrophyIllustrationSvg() {
  return `
    <svg width="96" height="96" viewBox="0 0 96 96" fill="none" aria-hidden="true">
      <circle cx="48" cy="48" r="44" fill="#FEF7E4" stroke="#F4C85C" stroke-width="2"/>
      <path d="M32 28h32v18a16 16 0 0 1-32 0V28z" fill="#F4C85C" stroke="#20233A" stroke-width="2"/>
      <path d="M32 34H22a6 6 0 0 0 0 12h10M64 34h10a6 6 0 0 1 0 12H64" stroke="#20233A" stroke-width="2"/>
      <rect x="44" y="62" width="8" height="10" fill="#20233A"/>
      <rect x="34" y="70" width="28" height="6" rx="3" fill="#253C78"/>
    </svg>
  `;
}
