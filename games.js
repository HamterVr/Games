// Single source of truth for all games in Game Vault!
// To add a new HTML game made by Antigravity:
//   1. Put the game's HTML/assets into: games/<slug>/index.html
//   2. Add one entry object to window.ARCADE_GAMES below.
// Works identically on GitHub Pages (https://hamtervr.github.io/Games/) and locally (file://).

window.ARCADE_GAMES = [
  {
    id: "chrono-drift",
    title: "CHRONO DRIFT: OVERDRIVE",
    category: "Action Roguelite",
    icon: "⚡",
    thumbnail: "games/chrono-drift/thumbnail.svg",
    accent: "#38bdf8",
    featured: true,
    controls: "WASD / Arrows: Move  •  Space / Shift / Right-Click: Dash  •  Q / E: Chrono Overdrive  •  M: Toggle Aim  •  F: Fullscreen",
    description:
      "Tactical bullet-heaven roguelite with 6 playable ship frames, active bullet-grazing Chrono Overdrive, 12 Mythic Weapon Evolutions, 8 Boss Relics, and 6 multi-phase Bosses.",
    tags: ["6 Ships", "12 Evolutions", "Boss Rush", "Synth SFX"],
    path: "games/chrono-drift/index.html",
  },
  {
    id: "caseforge",
    title: "CASEFORGE",
    category: "Simulator",
    icon: "★",
    thumbnail: "games/caseforge/thumbnail.svg",
    accent: "#fbbf24",
    featured: true,
    controls: "Mouse: Open Cases, Craft & Navigate  •  WASD + Mouse Click: Move & Shoot in Shadow Dungeon / Range",
    description:
      "CS-style crate opening simulator featuring 24 themed cases, 12 rarities + hidden Secrets, Forge crafting, 32 exclusive Runes, 4 Skill Trees, Shooting Range, and a top-down shadow Dungeon.",
    tags: ["24 Cases", "Dungeon", "32 Runes", "Skill Trees"],
    path: "games/caseforge/index.html",
  },
  {
    id: "chaos",
    title: "CHAOS",
    category: "3D Arcade",
    icon: "🌪️",
    thumbnail: "games/chaos/thumbnail.svg",
    accent: "#e879f9",
    controls: "Click Arena: Lock Mouse  •  WASD: Move  •  Mouse: Look  •  Space: Jump  •  Esc: Release Cursor / Pause",
    description:
      "First-person 3D physics survival sandbox packed with falling meteors, explosive barrels, tornadoes, wild random events, chasers, and procedural WebAudio explosions.",
    tags: ["3D WebGL", "First-Person", "Physics", "Random Events"],
    path: "games/chaos/index.html",
  },
  {
    id: "hash-and-trade",
    title: "HASH & TRADE",
    category: "Strategy / Tycoon",
    icon: "📈",
    thumbnail: "games/hash-and-trade/thumbnail.svg",
    accent: "#22c55e",
    controls: "Click Grid Tiles: Place GPUs & Coolers  •  Candlestick Terminal: Buy / Sell Coins  •  Top Bar: 1x / 2x Market Speed",
    description:
      "Build and cool a 2D GPU crypto-mining grid while trading live candlestick price swings, market regimes, and breaking news across a simulated stock & coin exchange.",
    tags: ["2D Mining Grid", "Candlestick Charts", "Live Market", "Tycoon"],
    path: "games/hash-and-trade/index.html",
  },
];
