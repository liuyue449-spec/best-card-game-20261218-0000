// art.js — every picture in Emberfall Duel is drawn here as inline SVG:
// five element glyphs told apart by shape and colour, and one small scene
// per card. No image files, no borrowed art.

export function elementIcon(shape, color, size = 18) {
  const paths = {
    flame: 'M12 2 C15 7 19 9 19 14 a7 7 0 1 1 -14 0 C5 9 9 7 12 2 Z',
    drop: 'M12 2 C12 2 5 11 5 15 a7 7 0 0 0 14 0 C19 11 12 2 12 2 Z',
    leaf: 'M20 4 C10 4 4 10 4 20 C14 20 20 14 20 4 Z M4 20 C8 14 13 9 19 5',
    star: 'M12 2 L14.5 9 L22 9.3 L16.2 14 L18 21.5 L12 17.3 L6 21.5 L7.8 14 L2 9.3 L9.5 9 Z',
    moon: 'M20 15 A9 9 0 1 1 9 4 A7.5 7.5 0 0 0 20 15 Z',
  };
  return `<svg class="el-icon" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[shape]}" fill="${color}" stroke="rgba(0,0,0,.45)" stroke-width="1"/></svg>`;
}

// A tiny silhouette scene per card, drawn over the element-coloured sky.
const SCENES = {
  imp: '<circle cx="50" cy="38" r="14"/><path d="M38 30 L30 14 L46 24 M62 30 L70 14 L54 24"/><circle cx="45" cy="36" r="2.4" fill="#fff"/><circle cx="55" cy="36" r="2.4" fill="#fff"/><path d="M42 46 Q50 52 58 46" stroke="#fff" fill="none" stroke-width="2.4"/>',
  moth: '<ellipse cx="34" cy="34" rx="18" ry="11" transform="rotate(-28 34 34)"/><ellipse cx="66" cy="34" rx="18" ry="11" transform="rotate(28 66 34)"/><rect x="46" y="26" width="8" height="34" rx="4"/><circle cx="50" cy="66" r="7" fill="#ffe9a8"/>',
  pup: '<circle cx="50" cy="42" r="17"/><path d="M36 32 L28 16 L46 26 M64 32 L72 16 L54 26"/><circle cx="44" cy="40" r="2.6" fill="#fff"/><circle cx="56" cy="40" r="2.6" fill="#fff"/><ellipse cx="50" cy="50" rx="5" ry="3.6" fill="#fff"/><path d="M14 74 Q26 66 38 74 T62 74 T86 74" stroke="#bfe9ff" fill="none" stroke-width="3.4"/>',
  cub: '<circle cx="50" cy="44" r="18"/><circle cx="34" cy="30" r="8"/><circle cx="66" cy="30" r="8"/><circle cx="44" cy="42" r="2.6" fill="#fff"/><circle cx="56" cy="42" r="2.6" fill="#fff"/><path d="M40 56 L46 62 L50 56 L54 62 L60 56" stroke="#fff" fill="none" stroke-width="2.4"/>',
  knight: '<path d="M50 12 L72 22 V44 C72 60 62 70 50 76 C38 70 28 60 28 44 V22 Z"/><path d="M50 20 V68 M36 34 H64" stroke="#ffe9a8" stroke-width="4"/><path d="M50 12 C58 4 68 4 76 8 C66 12 58 16 50 12Z" fill="#ffd23f"/>',
  oracle: '<circle cx="50" cy="34" r="15"/><path d="M28 78 C32 56 68 56 72 78 Z"/><circle cx="50" cy="34" r="6" fill="#bfe9ff"/><path d="M18 24 a34 34 0 0 1 64 0" stroke="#bfe9ff" fill="none" stroke-width="3" stroke-dasharray="5 6"/>',
  stag: '<ellipse cx="50" cy="54" rx="22" ry="15"/><circle cx="72" cy="36" r="10"/><path d="M70 28 L60 8 M70 28 L80 8 M64 16 L54 12 M76 16 L86 12" stroke-width="4" stroke-linecap="round"/><path d="M36 66 V80 M62 66 V80" stroke-width="5" stroke-linecap="round"/>',
  roc: '<path d="M50 44 C34 22 14 16 4 22 C18 34 30 50 44 56 Z"/><path d="M50 44 C66 22 86 16 96 22 C82 34 70 50 56 56 Z"/><ellipse cx="50" cy="54" rx="9" ry="16"/><path d="M46 40 L54 40 L50 32 Z" fill="#ffd23f"/>',
  golem: '<rect x="30" y="26" width="40" height="40" rx="8"/><rect x="16" y="34" width="14" height="30" rx="6"/><rect x="70" y="34" width="14" height="30" rx="6"/><circle cx="42" cy="44" r="3.4" fill="#d9c6ff"/><circle cx="58" cy="44" r="3.4" fill="#d9c6ff"/><path d="M38 58 H62" stroke="#d9c6ff" stroke-width="3.4"/>',
  phoenix: '<path d="M50 70 C30 52 26 30 38 12 C42 26 48 30 50 22 C52 30 58 26 62 12 C74 30 70 52 50 70Z"/><path d="M50 70 C40 60 38 48 50 38 C62 48 60 60 50 70Z" fill="#ffd23f"/>',
  reaper: '<path d="M38 78 C36 48 40 26 50 14 C60 26 64 48 62 78 L56 70 L50 78 L44 70 Z"/><circle cx="50" cy="34" r="9" fill="#efe8ff"/><circle cx="46" cy="34" r="2.2" fill="#221133"/><circle cx="54" cy="34" r="2.2" fill="#221133"/><path d="M70 12 C84 24 86 40 78 54 C86 36 82 20 70 12Z" fill="#d9c6ff"/>',
  leviathan: '<path d="M8 62 C28 34 56 26 78 38 L94 24 L90 48 C96 62 84 74 64 76 C38 78 16 72 8 62Z"/><circle cx="72" cy="46" r="3.4" fill="#fff"/><path d="M30 40 L40 22 L48 40 M52 34 L62 18 L68 36" stroke-linecap="round" stroke-width="4"/>',
  bolt: '<path d="M56 4 L26 50 L46 50 L38 84 L76 36 L54 36 Z" fill="#ffe9a8"/>',
  frost: '<path d="M50 8 V80 M16 26 L84 64 M84 26 L16 64 M50 8 L40 20 M50 8 L60 20 M50 80 L40 68 M50 80 L60 68" stroke="#bfe9ff" stroke-width="5" stroke-linecap="round" fill="none"/>',
  dawn: '<circle cx="50" cy="58" r="20" fill="#ffe9a8"/><path d="M8 78 H92 M20 68 H80" stroke="#fff" stroke-width="4" stroke-linecap="round"/><path d="M50 14 V26 M24 24 L32 34 M76 24 L68 34" stroke="#ffe9a8" stroke-width="5" stroke-linecap="round"/>',
  fall: '<path d="M28 8 L14 44 M52 4 L38 48 M78 10 L62 52" stroke="#ffe9a8" stroke-width="4" stroke-linecap="round"/><circle cx="14" cy="50" r="7" fill="#ffd23f"/><circle cx="38" cy="56" r="9" fill="#ffd23f"/><circle cx="62" cy="60" r="7" fill="#ffd23f"/><path d="M6 80 Q50 66 94 80" stroke="#fff" fill="none" stroke-width="3.4"/>',
  snare: '<path d="M14 78 C30 44 70 44 86 78 M24 78 C36 56 64 56 76 78" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M34 58 L28 44 M50 52 L50 36 M66 58 L72 44" stroke-width="4" stroke-linecap="round"/>',
  pact: '<circle cx="50" cy="44" r="26" fill="none" stroke="#d9c6ff" stroke-width="4"/><path d="M50 22 L66 60 H34 Z M34 34 H66 L50 66 Z" fill="none" stroke="#d9c6ff" stroke-width="3"/>',
};

export function cardArt(art, element) {
  const scene = SCENES[art] || SCENES.bolt;
  return `<svg class="card-art" viewBox="0 0 100 88" aria-hidden="true">
    <defs><linearGradient id="sky-${art}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${element.color}"/><stop offset="1" stop-color="${element.deep}"/>
    </linearGradient></defs>
    <rect width="100" height="88" fill="url(#sky-${art})"/>
    <circle cx="82" cy="16" r="9" fill="rgba(255,255,255,.35)"/>
    <path d="M0 88 L26 62 L48 80 L70 58 L100 84 L100 88 Z" fill="rgba(0,0,0,.28)"/>
    <g fill="rgba(16,10,24,.88)" stroke="rgba(16,10,24,.88)">${scene}</g>
  </svg>`;
}

export function heroPortrait(who) {
  if (who === 'enemy') {
    return `<svg viewBox="0 0 100 100" class="portrait-svg" aria-hidden="true">
      <rect width="100" height="100" fill="#2a1020"/>
      <path d="M28 92 C26 52 34 24 50 10 C66 24 74 52 72 92 L62 82 L50 92 L38 82 Z" fill="#17101f"/>
      <circle cx="50" cy="42" r="15" fill="#e8dcc8"/>
      <path d="M34 30 L26 12 L44 24 M66 30 L74 12 L56 24" fill="#ff6b35"/>
      <circle cx="44" cy="42" r="3" fill="#ff3b30"/><circle cx="56" cy="42" r="3" fill="#ff3b30"/>
      <path d="M42 54 Q50 49 58 54" stroke="#5a4632" fill="none" stroke-width="3"/>
    </svg>`;
  }
  return `<svg viewBox="0 0 100 100" class="portrait-svg" aria-hidden="true">
    <rect width="100" height="100" fill="#10263a"/>
    <circle cx="50" cy="40" r="17" fill="#f2c99a"/>
    <path d="M30 38 C30 18 70 18 70 38 C60 28 40 28 30 38Z" fill="#3a2a18"/>
    <path d="M26 94 C30 66 70 66 74 94 Z" fill="#1f6f5b"/>
    <rect x="70" y="52" width="16" height="22" rx="3" fill="#ffd23f" stroke="#6b4e00" stroke-width="2"/>
    <circle cx="78" cy="63" r="5" fill="#fff3c4"/>
    <circle cx="44" cy="40" r="2.6" fill="#221133"/><circle cx="56" cy="40" r="2.6" fill="#221133"/>
    <path d="M43 50 Q50 55 57 50" stroke="#8a5a34" fill="none" stroke-width="3"/>
  </svg>`;
}
