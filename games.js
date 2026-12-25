// Single source of truth for all games in Game Vault!
// To add a new HTML game made by Antigravity:
//   1. Put the game's HTML/assets into: games/<slug>/index.html
//   2. Optional: add a 16:9 cover image at assets/covers/<slug>.svg
//   3. Add one entry object to window.ARCADE_GAMES below.

window.ARCADE_GAMES = [
  {
    id: "jjk-sandbox",
    title: "Jujutsu Kaisen 3D Sandbox",
    tagline: "Unleash Hollow Purple, Malevolent Shrine, Black Flash & Ten Shadows across a fully destructible 3D voxel town.",
    category: "3D Sandbox Fighter",
    icon: "🟣",
    thumbnail: "assets/covers/jjk-sandbox.svg?v=6",
    accent: "#a855f7",
    featured: true,
    controls: "WASD + Shift: Move & Sprint  •  1–5 / E / LMB: Cursed Techniques  •  RMB / Scroll: Cycle LMB  •  F1–F4 / Tab / Q (or 6–9): Switch Sorcerer  •  Space: Jump / Float  •  R: Rebuild Town",
    description:
      "First-person 3D cursed-energy sandbox with 4 playable sorcerers (Gojo, Sukuna, Yuji & Megumi), 24 techniques & Domain Expansions, Special Grade rivals (Jogō, Mahito, Hanami & Toji), crater-carvable terrain, and collapsible multi-tier houses.",
    tags: ["4 Sorcerers", "Domain Expansions", "Destructible Town", "3D WebGL2"],
    path: "games/jjk-sandbox/index.html",
  },
  {
    id: "sundew-valley",
    title: "Sundew Valley",
    tagline: "Till soil, grow Giant Pumpkins & Starfruit, raise pasture animals, fish the crystal pond, and automate your cozy 2D homestead.",
    category: "2D Farming RPG",
    icon: "🌻",
    thumbnail: "assets/covers/sundew-valley.svg?v=6",
    accent: "#4ade80",
    featured: true,
    controls: "WASD / Arrows (or Click): Move & Farm  •  1–9 / Scroll: Tools & Seeds  •  B: Market & Ranch  •  C: Craft Sprinklers & Kegs  •  E: Sleep",
    description:
      "Cozy 2D top-down farming & homestead RPG featuring 6 crops (multi-harvest berries, corn & 2x2 Giant Pumpkins), Chickens & Cows, pond fishing minigame, Auto-Sprinklers, Preserves Kegs, and dynamic rainy days.",
    tags: ["Top-Down 2D", "6 Crops", "Chickens & Cows", "Pond Fishing"],
    path: "games/sundew-valley/index.html",
  },
  {
    id: "chaos",
    title: "CHAOS: OVERLOAD",
    tagline: "Wield the Pulse Cannon, Grav-Magnet & TNT Launcher against King Chaser bosses, Black Holes, Orbital Lasers, and 25 wild physics events!",
    category: "3D FPS Arcade",
    icon: "🌪️",
    thumbnail: "assets/covers/chaos.svg?v=6",
    accent: "#e879f9",
    featured: true,
    controls: "WASD + Space: Move & Jump  •  Left-Click: Fire (1 Pulse / 2 Magnet / 3 TNT)  •  Shift / Right-Click: Air-Dash  •  C (Midair): Meteor Slam  •  E: Instant Event",
    description:
      "Overloaded 3D first-person physics arena featuring 3 weapons, Air-Dash & Meteor Ground-Slam, crowned King Chaser bosses, Arena Jump Pads, Golden Star combos, Black Holes, and 25 chaotic events.",
    tags: ["3 Weapons", "King Boss", "25 Events", "3D Physics"],
    path: "games/chaos/index.html",
  },
  {
    id: "chrono-drift",
    title: "Chrono Drift: Overdrive",
    tagline: "Graze enemy fire to bend time, fuse 12 Mythic Weapon Evolutions, and survive escalating Siege Bosses.",
    category: "Action Roguelite",
    icon: "⚡",
    thumbnail: "assets/covers/chrono-drift.svg?v=6",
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
    thumbnail: "assets/covers/caseforge.svg?v=6",
    accent: "#fbbf24",
    featured: true,
    controls: "Mouse: Open Cases, Trade-Up & Forge  •  WASD + Left-Click: Move & Fire in Shadow Dungeon / Shooting Range",
    description:
      "Deep crate-opening & loot progression simulator with 24 cases, 12 rarities + hidden Secrets, Forge crafting, 32 Runes, 4 Skill Trees, Shooting Range, and a playable top-down Dungeon.",
    tags: ["24 Cases", "Shadow Dungeon", "32 Runes", "4 Skill Trees"],
    path: "games/caseforge/index.html",
  },
];
