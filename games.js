// Single source of truth for all games in Game Vault!
// To add a new HTML game made by Antigravity:
//   1. Put the game's HTML/assets into: games/<slug>/index.html
//   2. Optional: add a 16:9 cover image at assets/covers/<slug>.svg
//   3. Add one entry object to window.ARCADE_GAMES below.

window.ARCADE_GAMES = [
  {
    id: "chrono-drift",
    title: "Chrono Drift: Overdrive",
    tagline: "Graze enemy fire to bend time, fuse 12 Mythic Weapon Evolutions, and survive escalating Siege Bosses.",
    category: "Action Roguelite",
    icon: "⚡",
    thumbnail: "assets/covers/chrono-drift.svg?v=4",
    accent: "#38bdf8",
    featured: true,
    controls: "WASD / Arrows: Move  •  Space / Shift / Right-Click: Dash  •  Q / E: Chrono Overdrive  •  M: Toggle Auto-Aim  •  F: Fullscreen",
    description:
      "High-octane bullet-heaven roguelite featuring 6 unique ship frames, active bullet-grazing Chrono Overdrive, 12 Mythic Evolutions, 8 Boss Relics, and 6 multi-phase Bosses.",
    tags: ["6 Ship Frames", "12 Evolutions", "Boss Rush", "WebAudio Synth"],
    path: "games/chrono-drift/index.html",
  },
  {
    id: "caseforge",
    title: "CASEFORGE",
    tagline: "Crack 24 themed weapon crates, forge Contraband gear, socket 32 Runes, and raid the Shadow Dungeon.",
    category: "Simulator & RPG",
    icon: "★",
    thumbnail: "assets/covers/caseforge.svg?v=4",
    accent: "#fbbf24",
    featured: true,
    controls: "Mouse: Open Cases, Trade-Up & Forge  •  WASD + Left-Click: Move & Fire in Shadow Dungeon / Shooting Range",
    description:
      "Deep crate-opening & loot progression simulator with 24 cases, 12 rarities + hidden Secrets, Forge crafting, 32 Runes, 4 Skill Trees, Shooting Range, and a playable top-down Dungeon.",
    tags: ["24 Cases", "Shadow Dungeon", "32 Runes", "4 Skill Trees"],
    path: "games/caseforge/index.html",
  },
  {
    id: "chaos",
    title: "CHAOS",
    tagline: "Survive an unhinged 3D physics arena of meteor storms, tornadoes, TNT chain reactions, and chasers.",
    category: "3D Arcade",
    icon: "🌪️",
    thumbnail: "assets/covers/chaos.svg?v=4",
    accent: "#e879f9",
    featured: true,
    controls: "Click Screen: Lock Cursor  •  WASD: Sprint  •  Mouse: Look  •  Space: Jump  •  Esc: Release Mouse / Pause",
    description:
      "First-person 3D WebGL survival sandbox packed with falling meteors, wireframe tornadoes, explosive barrels, googly-eyed chasers, and procedural synth explosions.",
    tags: ["3D WebGL", "First-Person", "Physics Arena", "Random Events"],
    path: "games/chaos/index.html",
  },
  {
    id: "hash-and-trade",
    title: "HASH & TRADE",
    tagline: "Engineer a cooled 2D GPU mining farm while trading live candlestick swings and market news.",
    category: "Strategy & Tycoon",
    icon: "📈",
    thumbnail: "assets/covers/hash-and-trade.svg?v=4",
    accent: "#34d399",
    featured: true,
    controls: "Click Grid Tiles: Build GPUs, Rigs & Coolers  •  Exchange Panel: Buy / Sell Coins  •  Top Bar: 1x / 2x Speed",
    description:
      "Dual-screen crypto mining & stock exchange tycoon — balance heat and hash power across a 2D hardware grid while trading live candlestick charts and market regimes.",
    tags: ["2D Mining Grid", "Candlestick Charts", "Market Wire", "Tycoon"],
    path: "games/hash-and-trade/index.html",
  },
];
