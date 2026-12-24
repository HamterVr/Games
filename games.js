// Single source of truth for all games in Game Vault!
// To add a new HTML game made by Antigravity:
//   1. Put the game's HTML/assets into: games/<slug>/index.html
//   2. Add one entry object to window.ARCADE_GAMES below.
// Works identically on GitHub Pages (https://hamtervr.github.io/Games/) and locally (file://).

window.ARCADE_GAMES = [
  {
    id: "caseforge",
    title: "CASEFORGE",
    category: "Simulator",
    icon: "★",
    accent: "#38bdf8",
    description:
      "CS-style crate opening simulator featuring 24 themed cases, 12 rarities + hidden Secrets, Forge crafting, 32 exclusive Runes, 4 Skill Trees, Shooting Range, and a top-down shadow Dungeon.",
    tags: ["24 Cases", "Dungeon", "Runes", "Skill Trees"],
    path: "games/caseforge/index.html",
  },
  {
    id: "chrono-drift",
    title: "CHRONO DRIFT: OVERDRIVE",
    category: "Action Roguelite",
    icon: "⚡",
    thumbnail: "games/chrono-drift/thumbnail.svg",
    accent: "#f472b6",
    description:
      "Tactical bullet-heaven roguelite with 6 playable ship frames, active bullet-grazing Chrono Overdrive, 12 Mythic Weapon Evolutions, 8 Boss Relics, and 6 multi-phase Bosses.",
    tags: ["6 Ships", "12 Evolutions", "Boss Rush", "Synth SFX"],
    path: "games/chrono-drift/index.html",
  },
  {
    id: "chaos",
    title: "CHAOS",
    category: "3D Arcade",
    icon: "🌪️",
    accent: "#c084fc",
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
    accent: "#22c55e",
    description:
      "Build and cool a 2D GPU crypto-mining grid while trading live candlestick price swings, market regimes, and breaking news across a simulated stock & coin exchange.",
    tags: ["2D Mining Grid", "Candlestick Charts", "Live Market", "Tycoon"],
    path: "games/hash-and-trade/index.html",
  },
];
