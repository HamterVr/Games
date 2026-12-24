(function () {
  window.CrateGame = window.CrateGame || {};

  let svgCounter = 0;

  // Clean vector silhouettes centered in viewBox 0 0 220 110
  const SILHOUETTES = {
    rifle: `
      <path d="M18 58 L30 56 L35 50 L62 49 L68 44 L106 44 L112 38 L124 38 L127 44 L156 44 L160 47 L200 47 L202 52 L160 53 L156 58 L126 58 L123 64 L113 64 L109 79 L97 78 L99 61 L88 61 L83 78 L71 76 L73 59 L55 59 L47 68 L22 72 L18 65 Z"/>
      <rect x="132" y="40" width="8" height="4" rx="1"/>
      <path d="M196 47 L206 47 L206 52 L196 52 Z"/>
    `,
    sniper: `
      <path d="M12 58 L26 55 L42 52 L64 51 L68 48 L126 48 L130 50 L206 50 L208 54 L131 55 L124 60 L92 60 L88 73 L76 72 L78 60 L60 60 L50 67 L16 71 L12 64 Z"/>
      <path d="M74 36 L118 36 L122 40 L118 44 L74 44 L70 40 Z"/>
      <rect x="82" y="44" width="5" height="5"/>
      <rect x="106" y="44" width="5" height="5"/>
      <rect x="180" y="54" width="4" height="15" rx="1"/>
      <path d="M204 49 L213 48 L213 56 L204 55 Z"/>
    `,
    smg: `
      <path d="M36 53 L50 47 L68 44 L126 44 L131 48 L166 48 L169 52 L132 54 L128 60 L108 60 L106 82 L95 82 L95 60 L78 60 L71 77 L58 76 L62 60 L44 60 L36 62 Z"/>
      <rect x="82" y="38" width="22" height="6" rx="2"/>
      <rect x="166" y="49" width="14" height="4" rx="1"/>
    `,
    shotgun: `
      <path d="M16 62 L38 56 L58 50 L132 46 L198 46 L200 52 L138 53 L132 58 L70 59 L56 66 L24 75 L16 68 Z"/>
      <rect x="116" y="55" width="38" height="7" rx="2"/>
      <rect x="132" y="43" width="6" height="4" rx="1"/>
    `,
    pistol: `
      <path d="M56 36 L146 36 L151 42 L149 52 L104 53 L95 84 L74 84 L76 58 L59 56 L54 49 Z"/>
      <rect x="148" y="39" width="18" height="7" rx="2"/>
      <path d="M98 53 L114 53 L111 64 L96 64 Z" opacity="0.55"/>
    `,
    karambit: `
      <path d="M158 32 C170 28 180 39 175 51 C171 61 157 65 147 59 L136 53 C112 41 79 44 50 66 C45 70 38 69 44 62 C68 35 108 26 142 39 L151 35 C154 33 156 32 158 32 Z"/>
      <circle cx="163" cy="44" r="7" fill="#0d121a" opacity="0.9"/>
    `,
    butterfly: `
      <path d="M110 50 L176 34 C188 31 196 36 184 44 L112 58 Z"/>
      <rect x="44" y="41" width="66" height="10" rx="4" transform="rotate(-12 77 46)"/>
      <rect x="46" y="58" width="66" height="10" rx="4" transform="rotate(14 79 63)"/>
      <circle cx="110" cy="54" r="5"/>
    `,
    bayonet: `
      <path d="M36 51 L86 49 L86 60 L36 62 C32 62 31 51 36 51 Z"/>
      <rect x="84" y="40" width="8" height="30" rx="2"/>
      <path d="M92 46 L184 46 C192 46 198 50 202 55 C192 60 174 63 148 63 L92 62 Z"/>
      <path d="M104 51 L156 51 L152 55 L104 55 Z" fill="#0d121a" opacity="0.45"/>
    `,
    gloves: `
      <path d="M56 76 L62 42 C63 36 69 36 70 42 L71 54 L76 33 C77 27 84 27 85 33 L85 52 L91 31 C93 25 100 26 100 32 L98 53 L106 39 C109 34 115 37 113 43 L104 68 C102 76 96 81 86 82 L64 82 C58 82 55 79 56 76 Z"/>
      <path d="M164 76 L158 42 C157 36 151 36 150 42 L149 54 L144 33 C143 27 136 27 135 33 L135 52 L129 31 C127 25 120 26 120 32 L122 53 L114 39 C111 34 105 37 107 43 L116 68 C118 76 124 81 134 82 L156 82 C162 82 165 79 164 76 Z"/>
    `,
    lmg: `
      <path d="M14 55 L34 52 L42 46 L76 44 L80 40 L124 40 L128 45 L192 45 L195 51 L130 53 L126 60 L108 60 L108 82 L86 82 L86 60 L72 60 L66 76 L54 75 L57 60 L40 60 L18 67 L14 61 Z"/>
      <rect x="88" y="61" width="18" height="19" rx="2" opacity="0.7"/>
      <rect x="150" y="51" width="32" height="5" rx="1"/>
      <path d="M194 44 L208 44 L208 52 L194 52 Z"/>
    `,
    revolver: `
      <path d="M52 38 L150 38 L156 42 L154 50 L118 52 L116 64 L96 64 L82 86 L62 83 L66 56 L50 51 Z"/>
      <circle cx="96" cy="49" r="9" fill="#0d121a" opacity="0.55"/>
      <rect x="154" y="40" width="18" height="6" rx="1"/>
    `,
    dualies: `
      <path d="M36 28 L108 28 L112 33 L110 41 L74 42 L67 66 L52 66 L54 45 L38 43 Z"/>
      <path d="M112 46 L184 46 L188 51 L186 59 L150 60 L143 84 L128 84 L130 63 L114 61 Z"/>
    `,
    crossbow: `
      <path d="M22 55 L110 51 L182 51 L190 55 L182 59 L110 59 L22 65 Z"/>
      <path d="M142 20 Q168 55 142 90 L132 86 Q152 55 132 24 Z"/>
      <line x1="138" y1="22" x2="90" y2="55" stroke="#e2e8f0" stroke-width="2"/>
      <line x1="138" y1="88" x2="90" y2="55" stroke="#e2e8f0" stroke-width="2"/>
      <rect x="78" y="42" width="30" height="7" rx="2"/>
    `,
    katana: `
      <path d="M28 70 L66 56 L70 63 L31 77 Z"/>
      <rect x="66" y="48" width="6" height="22" rx="1" transform="rotate(-18 69 59)"/>
      <path d="M72 54 Q136 38 198 20 Q204 22 196 30 Q138 50 74 62 Z"/>
    `,
    scythe: `
      <rect x="30" y="56" width="150" height="7" rx="3" transform="rotate(-10 105 59)"/>
      <path d="M158 32 C196 34 210 60 182 88 C184 68 176 54 152 46 Z"/>
      <path d="M152 30 L166 28 L162 48 L148 45 Z" opacity="0.65"/>
    `,
  };

  function buildPatternDefs(id, patternType, palette) {
    const [c1, c2, c3] = palette || ["#1e293b", "#38bdf8", "#0f172a"];
    switch (patternType) {
      case "fade":
        return `
          <linearGradient id="g_${id}" x1="0%" y1="0%" x2="100%" y2="40%">
            <stop offset="0%" stop-color="${c1}"/>
            <stop offset="50%" stop-color="${c2}"/>
            <stop offset="100%" stop-color="${c3}"/>
          </linearGradient>
        `;
      case "stripes":
        return `
          <pattern id="p_${id}" width="18" height="18" patternUnits="userSpaceOnUse" patternTransform="rotate(-28)">
            <rect width="18" height="18" fill="${c1}"/>
            <rect x="0" y="0" width="7" height="18" fill="${c2}"/>
            <rect x="10" y="0" width="2.5" height="18" fill="${c3}" opacity="0.85"/>
          </pattern>
        `;
      case "tiger":
        return `
          <pattern id="p_${id}" width="32" height="32" patternUnits="userSpaceOnUse" patternTransform="rotate(-12)">
            <rect width="32" height="32" fill="${c2}"/>
            <path d="M0 4 Q10 12 20 3 T32 8 L32 14 Q22 10 12 18 T0 11 Z" fill="${c1}"/>
            <path d="M0 24 Q14 19 22 27 T32 22 L32 28 Q18 33 8 27 T0 30 Z" fill="${c1}" opacity="0.85"/>
            <path d="M0 15 Q16 12 32 17" stroke="${c3}" stroke-width="2" fill="none" opacity="0.5"/>
          </pattern>
        `;
      case "camo":
        return `
          <pattern id="p_${id}" width="44" height="32" patternUnits="userSpaceOnUse">
            <rect width="44" height="32" fill="${c1}"/>
            <path d="M2 6 L16 2 L24 14 L8 18 Z" fill="${c2}" opacity="0.85"/>
            <path d="M24 12 L42 6 L40 24 L26 26 Z" fill="${c3}" opacity="0.72"/>
            <path d="M0 22 L14 18 L20 32 L0 32 Z" fill="${c2}" opacity="0.5"/>
          </pattern>
        `;
      case "geo":
        return `
          <pattern id="p_${id}" width="26" height="26" patternUnits="userSpaceOnUse">
            <rect width="26" height="26" fill="${c1}"/>
            <polygon points="0,0 13,0 6,13" fill="${c2}" opacity="0.88"/>
            <polygon points="13,26 26,26 20,13" fill="${c3}" opacity="0.72"/>
            <line x1="0" y1="26" x2="26" y2="0" stroke="${c2}" stroke-width="1.2" opacity="0.6"/>
          </pattern>
        `;
      case "circuit":
        return `
          <pattern id="p_${id}" width="28" height="28" patternUnits="userSpaceOnUse">
            <rect width="28" height="28" fill="${c1}"/>
            <path d="M0 14 H10 L14 10 H28" stroke="${c2}" stroke-width="2" fill="none"/>
            <path d="M8 28 V20 L18 10 V0" stroke="${c3}" stroke-width="1.4" fill="none" opacity="0.75"/>
            <circle cx="10" cy="14" r="2" fill="${c3}"/>
            <circle cx="18" cy="10" r="1.8" fill="${c2}"/>
          </pattern>
        `;
      case "crimson":
        return `
          <pattern id="p_${id}" width="36" height="36" patternUnits="userSpaceOnUse">
            <rect width="36" height="36" fill="${c2}"/>
            <path d="M0 0 L36 36 M36 0 L0 36 M18 0 V36 M0 18 H36" stroke="${c1}" stroke-width="1.4" opacity="0.7"/>
            <circle cx="18" cy="18" r="10" stroke="${c1}" stroke-width="1.2" fill="none" opacity="0.5"/>
            <circle cx="18" cy="18" r="3" fill="${c3}" opacity="0.4"/>
          </pattern>
        `;
      case "doppler":
        return `
          <radialGradient id="g_${id}" cx="35%" cy="40%" r="80%">
            <stop offset="0%" stop-color="${c3}"/>
            <stop offset="48%" stop-color="${c2}"/>
            <stop offset="100%" stop-color="${c1}"/>
          </radialGradient>
        `;
      default:
        return `
          <linearGradient id="g_${id}" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="${c1}"/>
            <stop offset="55%" stop-color="${c2}"/>
            <stop offset="100%" stop-color="${c3}"/>
          </linearGradient>
        `;
    }
  }

  function buildFinishOverlay(id, finishId) {
    switch (finishId) {
      case "gold":
        return {
          def: `<linearGradient id="fin_${id}" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#fef08a" stop-opacity="0.72"/>
            <stop offset="45%" stop-color="#f59e0b" stop-opacity="0.58"/>
            <stop offset="100%" stop-color="#78350f" stop-opacity="0.48"/>
          </linearGradient>`,
          layer: `<rect x="0" y="0" width="220" height="110" fill="url(#fin_${id})" style="mix-blend-mode:color"/>`,
          stroke: "#ffd700",
        };
      case "foil":
        return {
          def: `<linearGradient id="fin_${id}" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stop-color="#be123c" stop-opacity="0.5"/>
            <stop offset="50%" stop-color="#fb7185" stop-opacity="0.7"/>
            <stop offset="100%" stop-color="#881337" stop-opacity="0.5"/>
          </linearGradient>`,
          layer: `<rect x="0" y="0" width="220" height="110" fill="url(#fin_${id})" style="mix-blend-mode:overlay"/>`,
          stroke: "#fb7185",
        };
      case "holo":
        return {
          def: `<linearGradient id="fin_${id}" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#22d3ee" stop-opacity="0.65"/>
            <stop offset="50%" stop-color="#a855f7" stop-opacity="0.55"/>
            <stop offset="100%" stop-color="#34d399" stop-opacity="0.6"/>
          </linearGradient>`,
          layer: `<rect x="0" y="0" width="220" height="110" fill="url(#fin_${id})" style="mix-blend-mode:screen" opacity="0.75"/>`,
          stroke: "#22d3ee",
        };
      case "diamond":
        return {
          def: `<linearGradient id="fin_${id}" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#ffffff" stop-opacity="0.9"/>
            <stop offset="38%" stop-color="#bae6fd" stop-opacity="0.72"/>
            <stop offset="72%" stop-color="#e0f2fe" stop-opacity="0.82"/>
            <stop offset="100%" stop-color="#38bdf8" stop-opacity="0.6"/>
          </linearGradient>`,
          layer: `<rect x="0" y="0" width="220" height="110" fill="url(#fin_${id})" style="mix-blend-mode:hard-light" opacity="0.75"/>
            <polygon points="75,35 80,45 75,55 70,45" fill="#fff" opacity="0.9"/>
            <polygon points="145,42 149,50 145,58 141,50" fill="#e0f2fe" opacity="0.95"/>`,
          stroke: "#e0f2fe",
        };
      case "rainbow":
        return {
          def: `<linearGradient id="fin_${id}" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stop-color="#ff3b3b" stop-opacity="0.85"/>
            <stop offset="20%" stop-color="#ffaa00" stop-opacity="0.85"/>
            <stop offset="40%" stop-color="#ffe600" stop-opacity="0.85"/>
            <stop offset="60%" stop-color="#22c55e" stop-opacity="0.85"/>
            <stop offset="80%" stop-color="#38bdf8" stop-opacity="0.85"/>
            <stop offset="100%" stop-color="#d946ef" stop-opacity="0.85"/>
          </linearGradient>`,
          layer: `<rect x="0" y="0" width="220" height="110" fill="url(#fin_${id})" opacity="0.68"/>`,
          stroke: "#fde047",
        };
      case "cosmic":
        return {
          def: `<radialGradient id="fin_${id}" cx="45%" cy="45%" r="70%">
            <stop offset="0%" stop-color="#f0abfc" stop-opacity="0.75"/>
            <stop offset="45%" stop-color="#6b21a8" stop-opacity="0.8"/>
            <stop offset="100%" stop-color="#090118" stop-opacity="0.9"/>
          </radialGradient>`,
          layer: `<rect x="0" y="0" width="220" height="110" fill="url(#fin_${id})" opacity="0.72"/>
            <circle cx="62" cy="48" r="1.8" fill="#fff"/>
            <circle cx="95" cy="58" r="1.3" fill="#e0f2fe"/>
            <circle cx="132" cy="42" r="2" fill="#fde047"/>
            <circle cx="164" cy="52" r="1.4" fill="#f0abfc"/>`,
          stroke: "#e879f9",
        };
      default:
        return null;
    }
  }

  function renderWeaponSVG(item, options = {}) {
    const id = ++svgCounter;
    const width = options.width || 220;
    const height = options.height || 110;
    const className = options.className || "item-svg";

    // Hidden Secret Mystery tile for spin animation
    if (item.isSecretMystery || item.type === "secret_mystery") {
      return `
        <svg class="${className}" viewBox="0 0 220 110" width="${width}" height="${height}" aria-hidden="true">
          <defs>
            <linearGradient id="secGrad_${id}" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="#ff2e97"/>
              <stop offset="50%" stop-color="#a855f7"/>
              <stop offset="100%" stop-color="#22d3ee"/>
            </linearGradient>
            <radialGradient id="secGlow_${id}" cx="50%" cy="50%" r="55%">
              <stop offset="0%" stop-color="#ff2e97" stop-opacity="0.8"/>
              <stop offset="55%" stop-color="#22d3ee" stop-opacity="0.35"/>
              <stop offset="100%" stop-color="#090118" stop-opacity="0"/>
            </radialGradient>
          </defs>
          <circle cx="110" cy="55" r="50" fill="url(#secGlow_${id})"/>
          <polygon points="110,10 156,55 110,100 64,55" fill="#0b0316" stroke="url(#secGrad_${id})" stroke-width="3.2"/>
          <polygon points="110,20 144,55 110,90 76,55" fill="url(#secGrad_${id})" opacity="0.28"/>
          <text x="110" y="65" text-anchor="middle" font-family="ui-monospace, monospace" font-weight="900" font-size="30" fill="#ffffff">???</text>
        </svg>
      `;
    }

    // Mystery Rare Special golden tile
    if (item.isMysterySpecial || item.type === "mystery") {
      return `
        <svg class="${className}" viewBox="0 0 220 110" width="${width}" height="${height}" aria-hidden="true">
          <defs>
            <radialGradient id="goldGlow_${id}" cx="50%" cy="50%" r="55%">
              <stop offset="0%" stop-color="#fff7cc" stop-opacity="0.95"/>
              <stop offset="45%" stop-color="#ffd700" stop-opacity="0.7"/>
              <stop offset="100%" stop-color="#b45309" stop-opacity="0"/>
            </radialGradient>
            <linearGradient id="goldGrad_${id}" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="#fef08a"/>
              <stop offset="50%" stop-color="#f59e0b"/>
              <stop offset="100%" stop-color="#b45309"/>
            </linearGradient>
          </defs>
          <circle cx="110" cy="55" r="46" fill="url(#goldGlow_${id})"/>
          <polygon points="110,12 121,40 151,42 128,61 135,90 110,74 85,90 92,61 69,42 99,40"
            fill="url(#goldGrad_${id})" stroke="#fff8dc" stroke-width="1.8" opacity="0.95"/>
          <text x="110" y="64" text-anchor="middle" font-family="system-ui, sans-serif" font-weight="900" font-size="30" fill="#451a03">?</text>
        </svg>
      `;
    }

    const shape = SILHOUETTES[item.type] || SILHOUETTES.rifle;
    const isGradient = item.pattern === "fade" || item.pattern === "doppler" || item.pattern === "gradient" || !item.pattern;
    const fillUrl = isGradient ? `url(#g_${id})` : `url(#p_${id})`;
    const patternDefs = buildPatternDefs(id, item.pattern, item.palette);
    const finishOverlay = item.finishId && item.finishId !== "standard" ? buildFinishOverlay(id, item.finishId) : null;
    const strokeColor = (finishOverlay && finishOverlay.stroke) || (item.palette && item.palette[2]) || "#e2e8f0";
    const wearOpacity = typeof item.float === "number" ? Math.min(0.4, Math.max(0, (item.float - 0.18) * 0.5)) : 0;

    return `
      <svg class="${className}" viewBox="0 0 220 110" width="${width}" height="${height}" aria-hidden="true">
        <defs>
          ${patternDefs}
          ${finishOverlay ? finishOverlay.def : ""}
          <linearGradient id="sheen_${id}" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#ffffff" stop-opacity="0.34"/>
            <stop offset="48%" stop-color="#ffffff" stop-opacity="0.06"/>
            <stop offset="100%" stop-color="#000000" stop-opacity="0.38"/>
          </linearGradient>
          <clipPath id="clip_${id}">
            ${shape}
          </clipPath>
        </defs>
        <g transform="translate(0,2)">
          <g fill="#000000" opacity="0.45" transform="translate(0,5)">
            ${shape}
          </g>
          <g fill="${fillUrl}" stroke="${strokeColor}" stroke-width="${finishOverlay ? 1.8 : 1.35}" stroke-opacity="${finishOverlay ? 0.92 : 0.65}" stroke-linejoin="round">
            ${shape}
          </g>
          <g clip-path="url(#clip_${id})">
            ${finishOverlay ? finishOverlay.layer : ""}
            <rect x="0" y="0" width="220" height="110" fill="url(#sheen_${id})"/>
            ${wearOpacity > 0.02 ? `<path d="M35 30 L52 80 M76 25 L92 85 M128 28 L118 82 M162 32 L152 78" stroke="#111" stroke-width="6" opacity="${wearOpacity.toFixed(2)}" stroke-dasharray="6 9"/>` : ""}
          </g>
        </g>
      </svg>
    `;
  }

  function renderCrateIconSVG(accent) {
    const id = ++svgCounter;
    return `
      <svg viewBox="0 0 88 68" width="68" height="52" aria-hidden="true">
        <defs>
          <linearGradient id="boxTop_${id}" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#334155"/>
            <stop offset="100%" stop-color="#1e293b"/>
          </linearGradient>
          <linearGradient id="boxFront_${id}" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#1e293b"/>
            <stop offset="100%" stop-color="#0b1120"/>
          </linearGradient>
        </defs>
        <polygon points="10,20 44,6 78,20 44,34" fill="url(#boxTop_${id})" stroke="${accent}" stroke-width="1.5"/>
        <polygon points="10,20 44,34 44,62 10,48" fill="url(#boxFront_${id})" stroke="${accent}" stroke-opacity="0.6" stroke-width="1.2"/>
        <polygon points="44,34 78,20 78,48 44,62" fill="#0f172a" stroke="${accent}" stroke-opacity="0.45" stroke-width="1.2"/>
        <rect x="38" y="30" width="12" height="10" rx="2" fill="${accent}" stroke="#0b1120" stroke-width="1.5"/>
        <line x1="18" y1="24" x2="18" y2="51" stroke="${accent}" stroke-width="2" opacity="0.55"/>
        <line x1="70" y1="24" x2="70" y2="51" stroke="${accent}" stroke-width="2" opacity="0.35"/>
      </svg>
    `;
  }

  window.CrateGame.ART = {
    renderWeaponSVG,
    renderCrateIconSVG,
  };
})();
