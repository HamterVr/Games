(function () {
  window.CrateGame = window.CrateGame || {};

  // Rarity colors: Gray, Green, Blue, Purple, Gold (+ hidden Secret)
  const RARITIES = {
    common: {
      id: "common",
      name: "Common",
      shortName: "Common",
      color: "#9ca3af",
      glow: "rgba(156, 163, 175, 0.34)",
      bg: "linear-gradient(180deg, rgba(156,163,175,0.06) 0%, rgba(107,114,128,0.22) 100%)",
      order: 1,
      hidden: false,
    },
    uncommon: {
      id: "uncommon",
      name: "Uncommon",
      shortName: "Uncommon",
      color: "#22c55e",
      glow: "rgba(34, 197, 94, 0.42)",
      bg: "linear-gradient(180deg, rgba(34,197,94,0.07) 0%, rgba(22,163,74,0.24) 100%)",
      order: 2,
      hidden: false,
    },
    rare: {
      id: "rare",
      name: "Rare",
      shortName: "Rare",
      color: "#3b82f6",
      glow: "rgba(59, 130, 246, 0.48)",
      bg: "linear-gradient(180deg, rgba(59,130,246,0.08) 0%, rgba(37,99,235,0.28) 100%)",
      order: 3,
      hidden: false,
    },
    epic: {
      id: "epic",
      name: "Epic",
      shortName: "Epic",
      color: "#a855f7",
      glow: "rgba(168, 85, 247, 0.54)",
      bg: "linear-gradient(180deg, rgba(168,85,247,0.09) 0%, rgba(147,51,234,0.32) 100%)",
      order: 4,
      hidden: false,
    },
    legendary: {
      id: "legendary",
      name: "Legendary ★",
      shortName: "Gold ★",
      color: "#ffd700",
      glow: "rgba(255, 215, 0, 0.65)",
      bg: "linear-gradient(180deg, rgba(255,215,0,0.12) 0%, rgba(245,158,11,0.38) 100%)",
      order: 5,
      hidden: false,
    },
    mythic: {
      id: "mythic",
      name: "Mythic ✦",
      shortName: "Mythic ✦",
      color: "#ff5722",
      glow: "rgba(255, 87, 34, 0.72)",
      bg: "linear-gradient(180deg, rgba(255,87,34,0.16) 0%, rgba(190,18,60,0.42) 100%)",
      order: 6,
      hidden: false,
    },
    celestial: {
      id: "celestial",
      name: "Celestial ✧",
      shortName: "Celestial ✧",
      color: "#00e5ff",
      glow: "rgba(0, 229, 255, 0.78)",
      bg: "linear-gradient(135deg, rgba(0,229,255,0.22) 0%, rgba(30,58,138,0.46) 55%, rgba(224,242,254,0.28) 100%)",
      order: 7,
      hidden: false,
    },
    primordial: {
      id: "primordial",
      name: "Primordial ❖",
      shortName: "Primordial ❖",
      color: "#00ffa3",
      glow: "rgba(0, 255, 163, 0.80)",
      bg: "linear-gradient(135deg, rgba(0,255,163,0.24) 0%, rgba(6,78,59,0.52) 55%, rgba(209,250,229,0.26) 100%)",
      order: 8,
      hidden: false,
    },
    transcendent: {
      id: "transcendent",
      name: "Transcendent ✺",
      shortName: "Transcend ✺",
      color: "#ff3df0",
      glow: "rgba(255, 61, 240, 0.86)",
      bg: "linear-gradient(135deg, rgba(255,61,240,0.26) 0%, rgba(76,29,149,0.58) 50%, rgba(253,224,71,0.28) 100%)",
      order: 9,
      hidden: false,
    },
    omnipotent: {
      id: "omnipotent",
      name: "Omnipotent ❂",
      shortName: "Omnipotent ❂",
      color: "#fbbf24",
      glow: "rgba(251, 191, 36, 0.90)",
      bg: "linear-gradient(135deg, rgba(251,191,36,0.32) 0%, rgba(180,83,9,0.58) 50%, rgba(254,249,195,0.38) 100%)",
      order: 10,
      hidden: false,
    },
    eternal: {
      id: "eternal",
      name: "Eternal ♾",
      shortName: "Eternal ♾",
      color: "#60a5fa",
      glow: "rgba(96, 165, 250, 0.92)",
      bg: "linear-gradient(135deg, rgba(96,165,250,0.32) 0%, rgba(49,46,129,0.68) 50%, rgba(196,181,253,0.40) 100%)",
      order: 11,
      hidden: false,
    },
    astral: {
      id: "astral",
      name: "Absolute ✴",
      shortName: "Absolute ✴",
      color: "#f8fafc",
      glow: "rgba(248, 250, 252, 0.96)",
      bg: "linear-gradient(135deg, rgba(248,250,252,0.36) 0%, rgba(56,189,248,0.46) 35%, rgba(255,61,240,0.44) 70%, rgba(253,224,71,0.38) 100%)",
      order: 12,
      hidden: false,
    },
    secret: {
      id: "secret",
      name: "SECRET",
      shortName: "SECRET",
      color: "#ff2e97",
      glow: "rgba(255, 46, 151, 0.72)",
      bg: "linear-gradient(135deg, rgba(255,46,151,0.22) 0%, rgba(15,23,42,0.92) 50%, rgba(34,211,238,0.24) 100%)",
      order: 13,
      hidden: true,
    },
  };

  const RARITY_ORDER = ["common", "uncommon", "rare", "epic", "legendary", "mythic", "celestial", "primordial", "transcendent", "omnipotent", "eternal", "astral"];

  const SECRET_DROP_CHANCE = 0.0015; // 1 in ~667 spins
  const SECRET_REEL_TEASER_CHANCE = 0.008;

  // Special Weapon Finishes / Mutations
  const FINISHES = [
    { id: "standard", name: "Standard", badge: "", chance: 0.89, mult: 1.0, color: "" },
    { id: "gold", name: "Gold", badge: "GOLD", chance: 0.05, mult: 1.9, color: "#ffd700" },
    { id: "foil", name: "Crimson Foil", badge: "FOIL", chance: 0.026, mult: 2.5, color: "#f43f5e" },
    { id: "holo", name: "Holo", badge: "HOLO", chance: 0.016, mult: 3.4, color: "#22d3ee" },
    { id: "diamond", name: "Diamond", badge: "DIAMOND", chance: 0.01, mult: 5.0, color: "#bae6fd" },
    { id: "rainbow", name: "Rainbow", badge: "RAINBOW", chance: 0.0055, mult: 7.2, color: "#ff71ce" },
    { id: "cosmic", name: "Void Cosmic", badge: "COSMIC", chance: 0.0025, mult: 10.5, color: "#c084fc" },
  ];

  // Weapon Durability (1%–100%): higher durability steadily makes the price go a little higher!
  // Multiplier = 1 + (durability / 100) * 0.25  (so 1% = +0.3%, 50% = +12.5%, 100% = +25.0%)
  function pickDurability(durabilityLuckLevel = 0) {
    const minDur = Math.min(80, 1 + durabilityLuckLevel * 15);
    const durability = Math.floor(Math.random() * (100 - minDur + 1)) + minDur;
    const mult = getDurabilityMult(durability);
    return {
      durability,
      mult,
      label: getDurabilityLabel(durability),
      color: getDurabilityColor(durability),
    };
  }

  function getDurabilityMult(durability) {
    const d = Math.max(1, Math.min(100, Number(durability) || 1));
    return Number((1 + (d / 100) * 0.25).toFixed(4));
  }

  function getDurabilityLabel(d) {
    if (d >= 95) return "Pristine";
    if (d >= 80) return "Reinforced";
    if (d >= 60) return "Solid";
    if (d >= 35) return "Sturdy";
    return "Worn";
  }

  function getDurabilityColor(d) {
    if (d >= 95) return "#38bdf8";
    if (d >= 80) return "#22c55e";
    if (d >= 60) return "#a3e635";
    if (d >= 35) return "#facc15";
    return "#f97316";
  }

  const SECTIONS = [
    { id: "common", name: "Common", subtitle: "Gray & Green only", color: "#9ca3af", icon: "●" },
    { id: "uncommon", name: "Uncommon", subtitle: "Gray, Green & Blue", color: "#22c55e", icon: "◆" },
    { id: "rare", name: "Rare", subtitle: "Green, Blue & Purple", color: "#3b82f6", icon: "▲" },
    { id: "epic", name: "Epic", subtitle: "Blue, Purple & Gold", color: "#a855f7", icon: "⬟" },
    { id: "legendary", name: "Legendary ★", subtitle: "Purple, Gold & Mythic", color: "#ffd700", icon: "★" },
    { id: "mythic", name: "Mythic ✦", subtitle: "Gold, Mythic & Celestial", color: "#ff5722", icon: "✦" },
    { id: "celestial", name: "Celestial ✧", subtitle: "Mythic, Celestial & Primordial", color: "#00e5ff", icon: "✧" },
    { id: "primordial", name: "Primordial ❖", subtitle: "Celestial, Primordial & Transcend", color: "#00ffa3", icon: "❖" },
    { id: "transcendent", name: "Transcendent ✺", subtitle: "Ultimate Endgame Relics", color: "#ff3df0", icon: "✺" },
  ];

  const WEAR_TIERS = [
    { id: "FN", name: "Factory New", min: 0.0, max: 0.07, mult: 1.55, chance: 0.08 },
    { id: "MW", name: "Minimal Wear", min: 0.07, max: 0.15, mult: 1.25, chance: 0.18 },
    { id: "FT", name: "Field-Tested", min: 0.15, max: 0.38, mult: 1.0, chance: 0.42 },
    { id: "WW", name: "Well-Worn", min: 0.38, max: 0.45, mult: 0.85, chance: 0.16 },
    { id: "BS", name: "Battle-Scarred", min: 0.45, max: 1.0, mult: 0.72, chance: 0.16 },
  ];

  const STATTRAK_CHANCE = 0.10;
  const STATTRAK_MULT = 1.55;

  // Weapon type firing profiles for the Shooting Range
  // Assault Rifles & SMGs shoot MUCH faster than pistols while paying strong DPS!
  const WEAPON_PROFILES = {
    pistol: { label: "Sidearm", shotInterval: 1.05, dpsMult: 1.0, burstColor: "#facc15", isMelee: false },
    dualies: { label: "Dual Pistols", shotInterval: 0.42, dpsMult: 1.14, burstColor: "#fde047", isMelee: false },
    revolver: { label: "Revolver", shotInterval: 1.28, dpsMult: 1.18, burstColor: "#fb923c", isMelee: false },
    smg: { label: "SMG", shotInterval: 0.16, dpsMult: 1.15, burstColor: "#38bdf8", isMelee: false },
    rifle: { label: "Assault Rifle", shotInterval: 0.22, dpsMult: 1.28, burstColor: "#fb923c", isMelee: false },
    lmg: { label: "Heavy LMG", shotInterval: 0.13, dpsMult: 1.32, burstColor: "#ef4444", isMelee: false },
    shotgun: { label: "Shotgun", shotInterval: 0.92, dpsMult: 1.12, burstColor: "#f87171", isMelee: false },
    sniper: { label: "Sniper", shotInterval: 1.50, dpsMult: 1.25, burstColor: "#e879f9", isMelee: false },
    crossbow: { label: "Crossbow", shotInterval: 1.15, dpsMult: 1.34, burstColor: "#22d3ee", isMelee: false },
    karambit: { label: "Karambit", shotInterval: 0.42, dpsMult: 1.35, burstColor: "#ffd700", isMelee: true },
    butterfly: { label: "Butterfly", shotInterval: 0.36, dpsMult: 1.38, burstColor: "#ffd700", isMelee: true },
    bayonet: { label: "Bayonet", shotInterval: 0.45, dpsMult: 1.35, burstColor: "#ffd700", isMelee: true },
    gloves: { label: "Striker", shotInterval: 0.34, dpsMult: 1.38, burstColor: "#22d3ee", isMelee: true },
    katana: { label: "Katana", shotInterval: 0.32, dpsMult: 1.44, burstColor: "#ff5722", isMelee: true },
    scythe: { label: "Scythe", shotInterval: 0.48, dpsMult: 1.52, burstColor: "#00e5ff", isMelee: true },
  };

  function isMeleeWeapon(type) {
    const p = WEAPON_PROFILES[type];
    return Boolean(p && p.isMelee);
  }

  // HARDCORE ECONOMY: Paid crates are significantly tighter (~75–86% RTP),
  // making the FREE Dungeon + smart Upgrades + Skill Tree essential to progress!
  const HARDCORE_PAYOUT_SCALE = 0.68;

  // Base passive income = 1.5% of weapon's effective sell value per second * weapon dpsMult
  const RANGE_BASE_RATE = 0.015;

  function getWeaponProfile(type) {
    return WEAPON_PROFILES[type] || WEAPON_PROFILES.pistol;
  }

  function makeCosts(base, factor, count) {
    const out = [];
    for (let i = 0; i < count; i++) {
      const val = base * Math.pow(factor, i);
      out.push(val < 100 ? Math.round(val) : Number(val.toPrecision(3)));
    }
    return out;
  }

  // Upgrades (32 total across 5 categories with deep multi-level scaling!)
  // Every upgrade purchase stacks a global Synergy Discount so future upgrades get cheaper!
  const UPGRADES = [
    // --- CRATE & OPENING ---
    {
      id: "openSpeed",
      category: "Crates",
      name: "Spin Speed",
      icon: "⚡",
      desc: "Shortens reel spin duration so you can open cases blazingly fast.",
      maxLevel: 8,
      costs: makeCosts(6, 3.6, 8),
      formatValue: (lvl) => {
        const durations = ["5.4s", "4.3s", "3.3s", "2.4s", "1.6s", "1.0s", "0.75s", "0.55s", "0.4s"];
        return durations[lvl] || durations[durations.length - 1];
      },
      durationMs: [5400, 4300, 3300, 2400, 1600, 1000, 750, 550, 400],
    },
    {
      id: "multiOpen5",
      category: "Crates",
      name: "Unlock 5× Multi-Open",
      icon: "📦",
      desc: "Spin 5 crates simultaneously in a stacked view.",
      maxLevel: 1,
      costs: [45],
      formatValue: (lvl) => (lvl >= 1 ? "Unlocked" : "Locked"),
    },
    {
      id: "multiOpen10",
      category: "Crates",
      name: "Unlock 10× Multi-Open",
      icon: "🔥",
      desc: "Spin 10 crates at once in a dual-column high-speed grid.",
      maxLevel: 1,
      costs: [320],
      requires: { id: "multiOpen5", level: 1 },
      formatValue: (lvl) => (lvl >= 1 ? "Unlocked" : "Locked"),
    },
    {
      id: "doubleDrop",
      category: "Crates",
      name: "Double Drop Chance",
      icon: "✨",
      desc: "Chance for any opened crate to drop a free bonus copy of the weapon!",
      maxLevel: 15,
      costs: makeCosts(18, 3.2, 15),
      formatValue: (lvl) => `${lvl * 3}% chance`,
    },
    {
      id: "tripleDrop",
      category: "Crates",
      name: "Triple Drop Surge",
      icon: "🌟",
      desc: "Chance to drop a THIRD bonus copy whenever a crate opens!",
      maxLevel: 10,
      costs: makeCosts(420, 4.2, 10),
      formatValue: (lvl) => `${lvl * 2}% chance`,
    },
    {
      id: "crateDiscount",
      category: "Crates",
      name: "Case Negotiator",
      icon: "🎫",
      desc: "Lowers the price of ALL paid cases by 2% per level (stacks with Skills & Runes!).",
      maxLevel: 15,
      costs: makeCosts(85, 3.9, 15),
      formatValue: (lvl) => `-${lvl * 2}% case price`,
    },
    {
      id: "secretHunter",
      category: "Crates",
      name: "Anomaly Scanner",
      icon: "⚠",
      desc: "Boosts hidden SECRET weapon discovery rate by +18% per level!",
      maxLevel: 12,
      costs: makeCosts(1200, 4.5, 12),
      formatValue: (lvl) => `+${lvl * 18}% Secret`,
    },
    {
      id: "autoRollSpeed",
      category: "Crates",
      name: "Auto-Roll Turbo",
      icon: "🤖",
      desc: "Trims the delay between Free Auto-Roll spins by 10% per level.",
      maxLevel: 10,
      costs: makeCosts(60, 3.8, 10),
      formatValue: (lvl) => `${Math.max(120, Math.round(700 * Math.pow(0.9, lvl)))}ms gap`,
    },

    // --- ECONOMY & LOOT ---
    {
      id: "sellBonus",
      category: "Economy",
      name: "Market Broker",
      icon: "💰",
      desc: "Boosts sell payouts by +10% per level on every item (also raises Range income!).",
      maxLevel: 25,
      costs: makeCosts(8, 3.4, 25),
      formatValue: (lvl) => `+${lvl * 10}%`,
    },
    {
      id: "globalCash",
      category: "Economy",
      name: "Imperial Treasury",
      icon: "👑",
      desc: "Compounding +15% multiplier to ALL cash earned from every source!",
      maxLevel: 20,
      costs: makeCosts(500, 4.6, 20),
      formatValue: (lvl) => `×${Math.pow(1.15, lvl).toFixed(2)}`,
    },
    {
      id: "valueFloor",
      category: "Economy",
      name: "Appraisal Engine",
      icon: "📈",
      desc: "Raises the base value of every newly unboxed weapon by +8% per level.",
      maxLevel: 15,
      costs: makeCosts(140, 3.9, 15),
      formatValue: (lvl) => `+${lvl * 8}% base`,
    },
    {
      id: "durabilityLuck",
      category: "Economy",
      name: "Durability Polisher",
      icon: "🛠️",
      desc: "Raises the minimum rolled Durability on every drop for consistently higher prices.",
      maxLevel: 10,
      costs: makeCosts(12, 3.5, 10),
      formatValue: (lvl) => `Min ${Math.min(96, 1 + lvl * 10)}%`,
    },
    {
      id: "wearLuck",
      category: "Economy",
      name: "Wear Calibrator",
      icon: "🧼",
      desc: "Shifts exterior wear rolls toward Minimal Wear & Factory New.",
      maxLevel: 10,
      costs: makeCosts(14, 3.5, 10),
      formatValue: (lvl) => `+${lvl * 5}% FN/MW`,
    },
    {
      id: "finishLuck",
      category: "Economy",
      name: "Finish Luck",
      icon: "💎",
      desc: "Increases chance to roll Gold, Foil, Holo, Diamond, Rainbow & Cosmic finishes.",
      maxLevel: 15,
      costs: makeCosts(20, 3.7, 15),
      formatValue: (lvl) => `${(11 + lvl * 4).toFixed(1)}% special`,
    },
    {
      id: "cosmicMagnet",
      category: "Economy",
      name: "Prismatic Amplifier",
      icon: "🌈",
      desc: "Boosts value of Holo, Diamond, Rainbow & Cosmic finishes by +12% per level.",
      maxLevel: 12,
      costs: makeCosts(380, 4.3, 12),
      formatValue: (lvl) => `+${lvl * 12}% special`,
    },
    {
      id: "statTrakLuck",
      category: "Economy",
      name: "StatTrak™ Tuner",
      icon: "🔢",
      desc: "Raises StatTrak™ roll chance by +3% per level for extra multipliers.",
      maxLevel: 12,
      costs: makeCosts(15, 3.7, 12),
      formatValue: (lvl) => `${10 + lvl * 3}% chance`,
    },
    {
      id: "discountBoost",
      category: "Economy",
      name: "Synergy Mastery",
      icon: "🏷️",
      desc: "Amplifies the Synergy Discount on all other upgrades after every purchase!",
      maxLevel: 10,
      costs: makeCosts(35, 4.1, 10),
      formatValue: (lvl) => `${3 + lvl * 1.5}%/buy`,
    },
    {
      id: "tradeUpLuck",
      category: "Economy",
      name: "Contract Mastery",
      icon: "⚒️",
      desc: "+8% bonus finish & durability chance per level on Trade-Up Contracts.",
      maxLevel: 10,
      costs: makeCosts(45, 4.0, 10),
      formatValue: (lvl) => `+${lvl * 8}% bonus`,
    },
    {
      id: "achBonus",
      category: "Economy",
      name: "Bounty Hunter",
      icon: "🏆",
      desc: "Increases all unclaimed Achievement cash rewards by +25% per level!",
      maxLevel: 10,
      costs: makeCosts(50, 4.4, 10),
      formatValue: (lvl) => `+${lvl * 25}% rewards`,
    },
    {
      id: "sellStreak",
      category: "Economy",
      name: "Market Momentum",
      icon: "💹",
      desc: "Adds a permanent +4% compounding sell bonus per level across all sales.",
      maxLevel: 15,
      costs: makeCosts(260, 4.5, 15),
      formatValue: (lvl) => `×${Math.pow(1.04, lvl).toFixed(2)} sell`,
    },

    // --- SHOOTING RANGE (Expensive mid/late-game passive investment!) ---
    {
      id: "rangeSlots",
      category: "Range",
      name: "Operator Slots",
      icon: "🧍",
      desc: "Hire shooters for your paid Range (starts at 0 — unlock lanes 1 through 6!).",
      maxLevel: 6,
      costs: [500, 3500, 25000, 180000, 1500000, 12000000],
      formatValue: (lvl) => `${lvl} / 6 Slots`,
    },
    {
      id: "rangeFireRate",
      category: "Range",
      name: "Rapid Fire Drills",
      icon: "🔫",
      desc: "Makes every shooter on the Range fire +14% faster per level!",
      maxLevel: 15,
      costs: makeCosts(250, 3.8, 15),
      formatValue: (lvl) => `+${lvl * 14}% speed`,
    },
    {
      id: "rangeIncome",
      category: "Range",
      name: "Target Bounty",
      icon: "🎯",
      desc: "Targets pay +22% more passive cash per shot at every level.",
      maxLevel: 20,
      costs: makeCosts(320, 3.9, 20),
      formatValue: (lvl) => `+${lvl * 22}% cash`,
    },
    {
      id: "rangeCrit",
      category: "Range",
      name: "Headshot Crits",
      icon: "💥",
      desc: "+6% chance per level for a golden critical payout on target hits.",
      maxLevel: 12,
      costs: makeCosts(600, 4.1, 12),
      formatValue: (lvl) => `${Math.min(95, lvl * 6)}% crit`,
    },
    {
      id: "rangeCritDmg",
      category: "Range",
      name: "Hollow Core Tips",
      icon: "☄️",
      desc: "Raises Range & Dungeon critical hit multiplier by +0.35× per level!",
      maxLevel: 12,
      costs: makeCosts(1400, 4.4, 12),
      formatValue: (lvl) => `+${(lvl * 0.35).toFixed(2)}× crit`,
    },

    // --- DUNGEON ---
    {
      id: "dungeonDmg",
      category: "Dungeon",
      name: "Caliber Bore",
      icon: "⚔️",
      desc: "Increases your weapon DPS inside the Dungeon by +18% per level!",
      maxLevel: 20,
      costs: makeCosts(120, 3.6, 20),
      formatValue: (lvl) => `+${lvl * 18}% DPS`,
    },
    {
      id: "dungeonLoot",
      category: "Dungeon",
      name: "Treasure Sense",
      icon: "🗝️",
      desc: "Monsters and Bosses drop +24% more cash per level!",
      maxLevel: 20,
      costs: makeCosts(160, 3.7, 20),
      formatValue: (lvl) => `+${lvl * 24}% drops`,
    },
    {
      id: "dungeonCrit",
      category: "Dungeon",
      name: "Weakpoint Sight",
      icon: "🎯",
      desc: "Boosts critical strike chance inside the Dungeon by +4% per level.",
      maxLevel: 12,
      costs: makeCosts(400, 4.2, 12),
      formatValue: (lvl) => `+${lvl * 4}% crit`,
    },
    {
      id: "dungeonSpeed",
      category: "Dungeon",
      name: "Trigger Tuning",
      icon: "⏩",
      desc: "Boosts Dungeon fire & slash speed by +9% per level!",
      maxLevel: 12,
      costs: makeCosts(300, 4.0, 12),
      formatValue: (lvl) => `+${lvl * 9}% ROF`,
    },

    // --- FORGE & RUNES ---
    {
      id: "forgeDiscount",
      category: "Forge",
      name: "Master Anvil",
      icon: "🔨",
      desc: "Reduces Forge roll & modifier engraving costs by 4% per level!",
      maxLevel: 12,
      costs: makeCosts(250, 4.1, 12),
      formatValue: (lvl) => `-${lvl * 4}% cost`,
    },
    {
      id: "forgeLuck",
      category: "Forge",
      name: "Molten Flux",
      icon: "🔥",
      desc: "Shifts Random Forge rolls toward Tier 3 & Tier 4 modifiers (+15% weight/lvl)!",
      maxLevel: 12,
      costs: makeCosts(900, 4.5, 12),
      formatValue: (lvl) => `+${lvl * 15}% high tier`,
    },
    {
      id: "runeDiscount",
      category: "Forge",
      name: "Arcane Conduit",
      icon: "🔮",
      desc: "Makes all Rune Altar rolls 4% cheaper per level!",
      maxLevel: 12,
      costs: makeCosts(400, 4.2, 12),
      formatValue: (lvl) => `-${lvl * 4}% cost`,
    },
    {
      id: "runePower",
      category: "Forge",
      name: "Rune Resonance",
      icon: "✦",
      desc: "Amplifies the bonus effect of every Rune you own by +5% per level!",
      maxLevel: 12,
      costs: makeCosts(2500, 4.9, 12),
      formatValue: (lvl) => `+${lvl * 5}% power`,
    },
  ];

  // Bigger money gaps between crates ($0 FREE → $4 → $12 → $35 → $95 → $240 → $650 → $1,650 → $4,200 → $11,000 → $28,000 → $72,000 → $190,000 → $500,000 → $1,250,000)
  // Weapons pay generously so players climb smoothly and get exciting payouts!
  const CRATES = [
    // ========================
    // SECTION 1: COMMON
    // ========================
    {
      id: "c_sidearm",
      section: "common",
      name: "Sidearm Supply",
      series: "Common #01",
      tag: "ALWAYS FREE (1×)",
      price: 0.5, // Used for 3× ($1.50), 5× ($2.50), 10× ($5.00). 1× is ALWAYS FREE!
      accent: "#9ca3af",
      alwaysFreeSingle: true,
      description: "ALWAYS FREE when opening 1× at a time! 3× stays $1.50. Build your bankroll fast.",
      odds: { common: 0.78, uncommon: 0.22 },
      items: [
        { id: "cs_p250_grid", weapon: "P250", skin: "Gridline", type: "pistol", rarity: "common", basePrice: 0.35, pattern: "stripes", palette: ["#1e293b", "#94a3b8", "#0f172a"] },
        { id: "cs_glock_hex", weapon: "Glock-18", skin: "Hexframe", type: "pistol", rarity: "common", basePrice: 0.42, pattern: "geo", palette: ["#18181b", "#64748b", "#cbd5e1"] },
        { id: "cs_p2000_dune", weapon: "P2000", skin: "Dune Strike", type: "pistol", rarity: "common", basePrice: 0.34, pattern: "camo", palette: ["#292524", "#78716c", "#d6b27e"] },
        { id: "cs_fiveseven_iron", weapon: "Five-SeveN", skin: "Cobalt Lock", type: "pistol", rarity: "common", basePrice: 0.45, pattern: "circuit", palette: ["#0f172a", "#475569", "#cbd5e1"] },
        { id: "cs_tec9_ash", weapon: "Tec-9", skin: "Ashen Plate", type: "pistol", rarity: "common", basePrice: 0.38, pattern: "camo", palette: ["#171717", "#52525b", "#a1a1aa"] },
        { id: "cs_usp_ion", weapon: "USP-S", skin: "Moss Vector", type: "pistol", rarity: "uncommon", basePrice: 1.25, pattern: "fade", palette: ["#052e16", "#22c55e", "#86efac"] },
        { id: "cs_cz_venom", weapon: "CZ75-Auto", skin: "Viper Wire", type: "pistol", rarity: "uncommon", basePrice: 1.18, pattern: "circuit", palette: ["#062216", "#16a34a", "#bbf7d0"] },
        { id: "cs_dual_ash", weapon: "Dual Berettas", skin: "Iron Twins", type: "dualies", rarity: "common", basePrice: 0.44, pattern: "stripes", palette: ["#18181b", "#52525b", "#cbd5e1"] },
        { id: "sec_c1", weapon: "Desert Eagle", skin: "Prototype Zero", type: "pistol", rarity: "secret", basePrice: 65.0, pattern: "doppler", palette: ["#090514", "#ff2e97", "#22d3ee"] },
      ],
    },
    {
      id: "c_scout",
      section: "common",
      name: "Scout Locker",
      series: "Common #02",
      tag: "COMMON",
      price: 4.5,
      accent: "#cbd5e1",
      description: "High-value SMGs and shotguns with sleek green Uncommon upgrades.",
      odds: { common: 0.74, uncommon: 0.26 },
      items: [
        { id: "sc_mp9_volt", weapon: "MP9", skin: "Static Slate", type: "smg", rarity: "common", basePrice: 2.0, pattern: "geo", palette: ["#0f172a", "#64748b", "#cbd5e1"] },
        { id: "sc_mac10_arc", weapon: "MAC-10", skin: "Steel Wire", type: "smg", rarity: "common", basePrice: 1.85, pattern: "stripes", palette: ["#111827", "#4b5563", "#9ca3af"] },
        { id: "sc_nova_slate", weapon: "Nova", skin: "Alloy Drift", type: "shotgun", rarity: "common", basePrice: 1.75, pattern: "camo", palette: ["#1f2937", "#64748b", "#94a3b8"] },
        { id: "sc_ump_tarmac", weapon: "UMP-45", skin: "Tarmac", type: "smg", rarity: "common", basePrice: 2.1, pattern: "stripes", palette: ["#1c1917", "#52525b", "#d4d4d8"] },
        { id: "sc_mag7_grit", weapon: "MAG-7", skin: "Concrete", type: "shotgun", rarity: "common", basePrice: 1.8, pattern: "geo", palette: ["#18181b", "#3f3f46", "#a1a1aa"] },
        { id: "sc_mp7_prism", weapon: "MP7", skin: "Emerald Mesh", type: "smg", rarity: "uncommon", basePrice: 5.4, pattern: "circuit", palette: ["#052e16", "#22c55e", "#4ade80"] },
        { id: "sc_mac10_tiger", weapon: "MAC-10", skin: "Jungle Bite", type: "smg", rarity: "uncommon", basePrice: 5.8, pattern: "tiger", palette: ["#052e16", "#16a34a", "#a3e635"] },
        { id: "sc_rev_slate", weapon: "R8 Revolver", skin: "Brushed Iron", type: "revolver", rarity: "common", basePrice: 2.25, pattern: "geo", palette: ["#1c1917", "#57534e", "#d6d3d1"] },
        { id: "sc_lmg_moss", weapon: "Negev", skin: "Forest Belt", type: "lmg", rarity: "uncommon", basePrice: 6.2, pattern: "camo", palette: ["#052e16", "#22c55e", "#86efac"] },
        { id: "sec_c2", weapon: "MP9", skin: "Ghost Signal", type: "smg", rarity: "secret", basePrice: 240.0, pattern: "circuit", palette: ["#060212", "#22d3ee", "#ff2e97"] },
      ],
    },
    {
      id: "c_street",
      section: "common",
      name: "Street Cache",
      series: "Common #03",
      tag: "COMMON",
      price: 13.5,
      accent: "#94a3b8",
      description: "Big-payout rifles & snipers — fast bridge into the Uncommon section.",
      odds: { common: 0.70, uncommon: 0.30 },
      items: [
        { id: "st_famas_byte", weapon: "FAMAS", skin: "Graphite", type: "rifle", rarity: "common", basePrice: 5.4, pattern: "circuit", palette: ["#0f172a", "#475569", "#94a3b8"] },
        { id: "st_galil_slate", weapon: "Galil AR", skin: "Nightfall", type: "rifle", rarity: "common", basePrice: 5.8, pattern: "camo", palette: ["#09090b", "#334155", "#94a3b8"] },
        { id: "st_ssg_frost", weapon: "SSG 08", skin: "Zinc Vector", type: "sniper", rarity: "common", basePrice: 6.1, pattern: "gradient", palette: ["#1e293b", "#64748b", "#e2e8f0"] },
        { id: "st_xm_ridge", weapon: "XM1014", skin: "Shale Ridge", type: "shotgun", rarity: "common", basePrice: 5.1, pattern: "camo", palette: ["#1f2937", "#4b5563", "#9ca3af"] },
        { id: "st_aug_mist", weapon: "AUG", skin: "Fogline", type: "rifle", rarity: "common", basePrice: 5.9, pattern: "stripes", palette: ["#18181b", "#52525b", "#e4e4e7"] },
        { id: "st_galil_wave", weapon: "Galil AR", skin: "Venom Wave", type: "rifle", rarity: "uncommon", basePrice: 15.8, pattern: "stripes", palette: ["#052e16", "#22c55e", "#bef264"] },
        { id: "st_deagle_neon", weapon: "Desert Eagle", skin: "Acid Circuit", type: "pistol", rarity: "uncommon", basePrice: 17.0, pattern: "circuit", palette: ["#071c10", "#10b981", "#a7f3d0"] },
        { id: "sc_p90_jade", weapon: "P90", skin: "Jade Coil", type: "smg", rarity: "uncommon", basePrice: 15.2, pattern: "geo", palette: ["#052e16", "#16a34a", "#4ade80"] },
        { id: "sec_c3", weapon: "AK-47", skin: "Street Phantom", type: "rifle", rarity: "secret", basePrice: 720.0, pattern: "fade", palette: ["#0a0a0f", "#ff2e97", "#22d3ee"] },
      ],
    },
    {
      id: "c_foundry",
      section: "common",
      name: "Iron Foundry",
      series: "Common #04",
      tag: "COMMON",
      price: 22.0,
      accent: "#e2e8f0",
      description: "Heavy industrial Common crate loaded with high-fire-rate rifles & SMGs.",
      odds: { common: 0.65, uncommon: 0.35 },
      items: [
        { id: "cf_mp7_slag", weapon: "MP7", skin: "Slag Alloy", type: "smg", rarity: "common", basePrice: 8.6, pattern: "geo", palette: ["#18181b", "#52525b", "#a1a1aa"] },
        { id: "cf_sg_rivet", weapon: "SG 553", skin: "Rivet Line", type: "rifle", rarity: "common", basePrice: 9.2, pattern: "stripes", palette: ["#111827", "#4b5563", "#cbd5e1"] },
        { id: "cf_p90_ash", weapon: "P90", skin: "Furnace Ash", type: "smg", rarity: "common", basePrice: 8.8, pattern: "camo", palette: ["#1c1917", "#57534e", "#a8a29e"] },
        { id: "cf_nova_iron", weapon: "Nova", skin: "Cast Iron", type: "shotgun", rarity: "common", basePrice: 8.2, pattern: "gradient", palette: ["#09090b", "#3f3f46", "#94a3b8"] },
        { id: "cf_ak_moss", weapon: "AK-47", skin: "Foundry Moss", type: "rifle", rarity: "uncommon", basePrice: 24.5, pattern: "circuit", palette: ["#052e16", "#22c55e", "#86efac"] },
        { id: "cf_m4_pine", weapon: "M4A4", skin: "Pine Alloy", type: "rifle", rarity: "uncommon", basePrice: 25.8, pattern: "tiger", palette: ["#052e16", "#16a34a", "#bbf7d0"] },
        { id: "sec_c4", weapon: "AWP", skin: "Iron Ghost", type: "sniper", rarity: "secret", basePrice: 1200.0, pattern: "doppler", palette: ["#09090b", "#e2e8f0", "#ff2e97"] },
      ],
    },

    // ========================
    // SECTION 2: UNCOMMON
    // ========================
    {
      id: "u_vanguard",
      section: "uncommon",
      name: "Vanguard Box",
      series: "Uncommon #01",
      tag: "UNCOMMON",
      price: 40.0,
      accent: "#22c55e",
      description: "First taste of Rare blue drops with generous Uncommon rifles & pistols.",
      odds: { common: 0.24, uncommon: 0.58, rare: 0.18 },
      items: [
        { id: "uv_sg_slate", weapon: "SG 553", skin: "Vanguard", type: "rifle", rarity: "common", basePrice: 12.5, pattern: "gradient", palette: ["#171717", "#475569", "#94a3b8"] },
        { id: "uv_p250_basalt", weapon: "P250", skin: "Basalt", type: "pistol", rarity: "common", basePrice: 11.8, pattern: "geo", palette: ["#09090b", "#3f3f46", "#71717a"] },
        { id: "uv_glock_amber", weapon: "Glock-18", skin: "Pine Strike", type: "pistol", rarity: "uncommon", basePrice: 23.0, pattern: "stripes", palette: ["#052e16", "#22c55e", "#bbf7d0"] },
        { id: "uv_p90_prism", weapon: "P90", skin: "Toxic Core", type: "smg", rarity: "uncommon", basePrice: 21.5, pattern: "geo", palette: ["#062216", "#16a34a", "#84cc16"] },
        { id: "uv_famas_roy", weapon: "FAMAS", skin: "Verdant Alloy", type: "rifle", rarity: "uncommon", basePrice: 24.0, pattern: "geo", palette: ["#052e16", "#10b981", "#d9f99d"] },
        { id: "uv_usp_moss", weapon: "USP-S", skin: "Biohazard", type: "pistol", rarity: "uncommon", basePrice: 25.0, pattern: "circuit", palette: ["#052e16", "#4ade80", "#facc15"] },
        { id: "uv_m4a4_tokyo", weapon: "M4A4", skin: "Cobalt Drift", type: "rifle", rarity: "rare", basePrice: 52.0, pattern: "circuit", palette: ["#0b132b", "#2563eb", "#38bdf8"] },
        { id: "uv_ssg_azure", weapon: "SSG 08", skin: "Azure Line", type: "sniper", rarity: "rare", basePrice: 49.0, pattern: "stripes", palette: ["#0b1026", "#3b82f6", "#93c5fd"] },
        { id: "sec_u1", weapon: "M4A1-S", skin: "Emerald Glitch", type: "rifle", rarity: "secret", basePrice: 2100.0, pattern: "doppler", palette: ["#022c22", "#34d399", "#ff2e97"] },
      ],
    },
    {
      id: "u_prism",
      section: "uncommon",
      name: "Prism Vault",
      series: "Uncommon #02",
      tag: "UNCOMMON",
      price: 110.0,
      accent: "#10b981",
      description: "Slimmer Common risk with high-paying Rare blue rifles & snipers.",
      odds: { common: 0.18, uncommon: 0.60, rare: 0.22 },
      items: [
        { id: "up_mp9_dark", weapon: "MP9", skin: "Dark Iron", type: "smg", rarity: "common", basePrice: 31.0, pattern: "gradient", palette: ["#0a0a0f", "#475569", "#9ca3af"] },
        { id: "up_nova_ash", weapon: "Nova", skin: "Carbon Ash", type: "shotgun", rarity: "common", basePrice: 29.0, pattern: "camo", palette: ["#18181b", "#52525b", "#a1a1aa"] },
        { id: "up_usp_noir", weapon: "USP-S", skin: "Forest Ops", type: "pistol", rarity: "uncommon", basePrice: 62.0, pattern: "circuit", palette: ["#052e16", "#22c55e", "#e2e8f0"] },
        { id: "up_p90_neb", weapon: "P90", skin: "Mint Dust", type: "smg", rarity: "uncommon", basePrice: 58.0, pattern: "fade", palette: ["#064e3b", "#10b981", "#6ee7b7"] },
        { id: "up_m4a1_rift", weapon: "M4A1-S", skin: "Boreal Rift", type: "rifle", rarity: "uncommon", basePrice: 66.0, pattern: "fade", palette: ["#052e16", "#16a34a", "#2dd4bf"] },
        { id: "up_ssg_viper", weapon: "SSG 08", skin: "Skyline", type: "sniper", rarity: "rare", basePrice: 135.0, pattern: "fade", palette: ["#0f172a", "#3b82f6", "#38bdf8"] },
        { id: "up_ak_chroma", weapon: "AK-47", skin: "Cryobreak", type: "rifle", rarity: "rare", basePrice: 148.0, pattern: "stripes", palette: ["#090d16", "#2563eb", "#22d3ee"] },
        { id: "sec_u2", weapon: "USP-S", skin: "Prism Anomaly", type: "pistol", rarity: "secret", basePrice: 5600.0, pattern: "fade", palette: ["#22d3ee", "#ff2e97", "#fde047"] },
      ],
    },
    {
      id: "u_circuit",
      section: "uncommon",
      name: "Circuit Relay",
      series: "Uncommon #03",
      tag: "UNCOMMON",
      price: 275.0,
      accent: "#4ade80",
      description: "Top Uncommon crate packed with lucrative green & blue tactical finishes.",
      odds: { common: 0.14, uncommon: 0.60, rare: 0.26 },
      items: [
        { id: "uc_glock_orb", weapon: "Glock-18", skin: "Stealth Alloy", type: "pistol", rarity: "common", basePrice: 74.0, pattern: "circuit", palette: ["#0f172a", "#475569", "#cbd5e1"] },
        { id: "uc_usp_astral", weapon: "USP-S", skin: "Jade Veil", type: "pistol", rarity: "uncommon", basePrice: 145.0, pattern: "doppler", palette: ["#052e16", "#10b981", "#6ee7b7"] },
        { id: "uc_famas_dusk", weapon: "FAMAS", skin: "Clover Edge", type: "rifle", rarity: "uncommon", basePrice: 138.0, pattern: "stripes", palette: ["#052e16", "#22c55e", "#34d399"] },
        { id: "uc_deagle_umbral", weapon: "Desert Eagle", skin: "Lime Core", type: "pistol", rarity: "uncommon", basePrice: 156.0, pattern: "crimson", palette: ["#0b1a10", "#16a34a", "#a3e635"] },
        { id: "uc_aug_pulse", weapon: "AUG", skin: "Pulse Grid", type: "rifle", rarity: "uncommon", basePrice: 149.0, pattern: "geo", palette: ["#052e16", "#4ade80", "#059669"] },
        { id: "uc_deagle_brass", weapon: "Desert Eagle", skin: "Sapphire Fang", type: "pistol", rarity: "rare", basePrice: 325.0, pattern: "tiger", palette: ["#0f172a", "#3b82f6", "#bae6fd"] },
        { id: "uc_awp_hyper", weapon: "AWP", skin: "Vortex Beam", type: "sniper", rarity: "rare", basePrice: 355.0, pattern: "doppler", palette: ["#0b1026", "#2563eb", "#38bdf8"] },
        { id: "sec_u3", weapon: "AWP", skin: "Zero-Day", type: "sniper", rarity: "secret", basePrice: 14000.0, pattern: "doppler", palette: ["#050214", "#22d3ee", "#ff2e97"] },
      ],
    },
    {
      id: "u_overgrowth",
      section: "uncommon",
      name: "Overgrowth Pod",
      series: "Uncommon #04",
      tag: "UNCOMMON",
      price: 440.0,
      accent: "#34d399",
      description: "Botanical tactical crate with nearly 1-in-3 odds of hitting Rare blue.",
      odds: { common: 0.10, uncommon: 0.58, rare: 0.32 },
      items: [
        { id: "uo_p250_slate", weapon: "P250", skin: "Stone Bark", type: "pistol", rarity: "common", basePrice: 120.0, pattern: "camo", palette: ["#1c1917", "#44403c", "#a8a29e"] },
        { id: "uo_galil_vine", weapon: "Galil AR", skin: "Creeping Vine", type: "rifle", rarity: "uncommon", basePrice: 230.0, pattern: "stripes", palette: ["#052e16", "#16a34a", "#a3e635"] },
        { id: "uo_mp9_spore", weapon: "MP9", skin: "Neon Spore", type: "smg", rarity: "uncommon", basePrice: 215.0, pattern: "doppler", palette: ["#064e3b", "#34d399", "#bef264"] },
        { id: "uo_m4a1_moss", weapon: "M4A1-S", skin: "Jungle Silk", type: "rifle", rarity: "uncommon", basePrice: 245.0, pattern: "fade", palette: ["#022c22", "#10b981", "#6ee7b7"] },
        { id: "uo_ak_cobalt", weapon: "AK-47", skin: "River Cobalt", type: "rifle", rarity: "rare", basePrice: 515.0, pattern: "doppler", palette: ["#082f49", "#2563eb", "#38bdf8"] },
        { id: "uo_m4a4_surf", weapon: "M4A4", skin: "Deep Reef", type: "rifle", rarity: "rare", basePrice: 500.0, pattern: "circuit", palette: ["#0b132b", "#0ea5e9", "#7dd3fc"] },
        { id: "sec_u4", weapon: "M4A1-S", skin: "Bioluminescent", type: "rifle", rarity: "secret", basePrice: 23500.0, pattern: "doppler", palette: ["#022c22", "#34d399", "#22d3ee"] },
      ],
    },

    // ========================
    // SECTION 3: RARE
    // ========================
    {
      id: "r_pulse",
      section: "rare",
      name: "Cyber Pulse Case",
      series: "Rare #01",
      tag: "RARE",
      price: 750.0,
      accent: "#3b82f6",
      description: "Zero Commons! Big-money blue pool with a shot at purple Epics.",
      odds: { uncommon: 0.24, rare: 0.58, epic: 0.18 },
      items: [
        { id: "rp_p90_comet", weapon: "P90", skin: "Viper Trail", type: "smg", rarity: "uncommon", basePrice: 225.0, pattern: "fade", palette: ["#052e16", "#22c55e", "#4ade80"] },
        { id: "rp_galil_pulse", weapon: "Galil AR", skin: "Mantis Arc", type: "rifle", rarity: "uncommon", basePrice: 240.0, pattern: "circuit", palette: ["#052e16", "#10b981", "#a3e635"] },
        { id: "rp_m4a4_lunar", weapon: "M4A4", skin: "Ocean Bloom", type: "rifle", rarity: "rare", basePrice: 430.0, pattern: "doppler", palette: ["#082f49", "#0284c7", "#7dd3fc"] },
        { id: "rp_m4a1_aegis", weapon: "M4A1-S", skin: "Aegis Cobalt", type: "rifle", rarity: "rare", basePrice: 465.0, pattern: "geo", palette: ["#0f172a", "#3b82f6", "#38bdf8"] },
        { id: "rp_ak_amethyst", weapon: "AK-47", skin: "Frost Reign", type: "rifle", rarity: "rare", basePrice: 485.0, pattern: "geo", palette: ["#0b132b", "#2563eb", "#93c5fd"] },
        { id: "rp_deagle_wave", weapon: "Desert Eagle", skin: "Tidal Shift", type: "pistol", rarity: "rare", basePrice: 420.0, pattern: "stripes", palette: ["#0b1026", "#0ea5e9", "#bae6fd"] },
        { id: "rp_ak_over", weapon: "AK-47", skin: "Void Overdrive", type: "rifle", rarity: "epic", basePrice: 980.0, pattern: "crimson", palette: ["#120724", "#a855f7", "#e879f9"] },
        { id: "rp_awp_dusk", weapon: "AWP", skin: "Ultraviolet", type: "sniper", rarity: "epic", basePrice: 1050.0, pattern: "doppler", palette: ["#1e1b4b", "#9333ea", "#c084fc"] },
        { id: "sec_r1", weapon: "AK-47", skin: "Blue Hypernova", type: "rifle", rarity: "secret", basePrice: 38000.0, pattern: "doppler", palette: ["#03071e", "#38bdf8", "#ff2e97"] },
      ],
    },
    {
      id: "r_nightshift",
      section: "rare",
      name: "Nightshift Case",
      series: "Rare #02",
      tag: "RARE",
      price: 1900.0,
      accent: "#0ea5e9",
      description: "Clean sapphire finishes featuring massive purple Epics.",
      odds: { uncommon: 0.18, rare: 0.60, epic: 0.22 },
      items: [
        { id: "rn_usp_hex", weapon: "USP-S", skin: "Moss Coil", type: "pistol", rarity: "uncommon", basePrice: 540.0, pattern: "circuit", palette: ["#052e16", "#22c55e", "#86efac"] },
        { id: "rn_m4a1_void", weapon: "M4A1-S", skin: "Arctic Blue", type: "rifle", rarity: "rare", basePrice: 1050.0, pattern: "stripes", palette: ["#0f172a", "#f8fafc", "#3b82f6"] },
        { id: "rn_awp_neb", weapon: "AWP", skin: "Deep Horizon", type: "sniper", rarity: "rare", basePrice: 1120.0, pattern: "fade", palette: ["#082f49", "#2563eb", "#38bdf8"] },
        { id: "rn_deagle_rosa", weapon: "Desert Eagle", skin: "Cobalt Fang", type: "pistol", rarity: "rare", basePrice: 990.0, pattern: "doppler", palette: ["#0b1026", "#3b82f6", "#60a5fa"] },
        { id: "rn_famas_ice", weapon: "FAMAS", skin: "Cryo Edge", type: "rifle", rarity: "rare", basePrice: 960.0, pattern: "circuit", palette: ["#0f172a", "#0284c7", "#7dd3fc"] },
        { id: "rn_ak_gold", weapon: "AK-47", skin: "Amethyst Gold", type: "rifle", rarity: "epic", basePrice: 2350.0, pattern: "tiger", palette: ["#1c0c2e", "#a855f7", "#fde047"] },
        { id: "rn_awp_red", weapon: "AWP", skin: "Nightshade", type: "sniper", rarity: "epic", basePrice: 2550.0, pattern: "crimson", palette: ["#120520", "#9333ea", "#f8fafc"] },
        { id: "sec_r2", weapon: "★ Karambit", skin: "Ghost Blue", type: "karambit", rarity: "secret", basePrice: 96000.0, pattern: "fade", palette: ["#03071e", "#22d3ee", "#f8fafc"] },
      ],
    },
    {
      id: "r_crimson",
      section: "rare",
      name: "Sapphire Alloy Case",
      series: "Rare #03",
      tag: "RARE",
      price: 4800.0,
      accent: "#2563eb",
      description: "Peak Rare case where over 1 in 4 opens drops a purple Epic.",
      odds: { uncommon: 0.14, rare: 0.60, epic: 0.26 },
      items: [
        { id: "rc_deagle_velvet", weapon: "Desert Eagle", skin: "Emerald Alloy", type: "pistol", rarity: "uncommon", basePrice: 1320.0, pattern: "crimson", palette: ["#052e16", "#10b981", "#4ade80"] },
        { id: "rc_m4a4_flare", weapon: "M4A4", skin: "Glacier Rose", type: "rifle", rarity: "rare", basePrice: 2550.0, pattern: "fade", palette: ["#082f49", "#3b82f6", "#38bdf8"] },
        { id: "rc_ak_quartz", weapon: "AK-47", skin: "Azure Quartz", type: "rifle", rarity: "rare", basePrice: 2780.0, pattern: "geo", palette: ["#0b132b", "#0ea5e9", "#93c5fd"] },
        { id: "rc_ssg_ember", weapon: "SSG 08", skin: "Storm Line", type: "sniper", rarity: "rare", basePrice: 2450.0, pattern: "stripes", palette: ["#0f172a", "#2563eb", "#7dd3fc"] },
        { id: "rc_p90_surf", weapon: "P90", skin: "Hyperwave", type: "smg", rarity: "rare", basePrice: 2380.0, pattern: "doppler", palette: ["#082f49", "#0284c7", "#22d3ee"] },
        { id: "rc_awp_plasma", weapon: "AWP", skin: "Plasma Orchid", type: "sniper", rarity: "epic", basePrice: 5750.0, pattern: "doppler", palette: ["#1e0a36", "#a855f7", "#e879f9"] },
        { id: "rc_ak_serpent", weapon: "AK-47", skin: "Royal Serpent", type: "rifle", rarity: "epic", basePrice: 6150.0, pattern: "doppler", palette: ["#18082e", "#9333ea", "#fbbf24"] },
        { id: "sec_r3", weapon: "M4A4", skin: "Quantum Rift", type: "rifle", rarity: "secret", basePrice: 245000.0, pattern: "doppler", palette: ["#140424", "#ff2e97", "#22d3ee"] },
      ],
    },
    {
      id: "r_glacier",
      section: "rare",
      name: "Glacier Vault",
      series: "Rare #04",
      tag: "RARE",
      price: 7500.0,
      accent: "#38bdf8",
      description: "Sub-zero high-tier Rare vault packed with crisp Epics.",
      odds: { uncommon: 0.10, rare: 0.58, epic: 0.32 },
      items: [
        { id: "rg_usp_pine", weapon: "USP-S", skin: "Tundra Moss", type: "pistol", rarity: "uncommon", basePrice: 2050.0, pattern: "camo", palette: ["#052e16", "#22c55e", "#cbd5e1"] },
        { id: "rg_ak_frost", weapon: "AK-47", skin: "Permafrost", type: "rifle", rarity: "rare", basePrice: 4150.0, pattern: "fade", palette: ["#082f49", "#38bdf8", "#e0f2fe"] },
        { id: "rg_m4a1_ice", weapon: "M4A1-S", skin: "Polar Glass", type: "rifle", rarity: "rare", basePrice: 4000.0, pattern: "geo", palette: ["#0c4a6e", "#0ea5e9", "#bae6fd"] },
        { id: "rg_awp_ice", weapon: "AWP", skin: "Icefang", type: "sniper", rarity: "rare", basePrice: 4350.0, pattern: "tiger", palette: ["#0b132b", "#3b82f6", "#e0f2fe"] },
        { id: "rg_m4a4_aur", weapon: "M4A4", skin: "Aurora Pulse", type: "rifle", rarity: "epic", basePrice: 8700.0, pattern: "doppler", palette: ["#1e1b4b", "#a855f7", "#38bdf8"] },
        { id: "rg_ak_neb", weapon: "AK-47", skin: "Cryo Nebula", type: "rifle", rarity: "epic", basePrice: 9100.0, pattern: "circuit", palette: ["#140424", "#c084fc", "#22d3ee"] },
        { id: "sec_r4", weapon: "★ Butterfly Knife", skin: "Sub-Zero Zero", type: "butterfly", rarity: "secret", basePrice: 390000.0, pattern: "fade", palette: ["#e0f2fe", "#38bdf8", "#ff2e97"] },
      ],
    },

    // ========================
    // SECTION 4: EPIC
    // ========================
    {
      id: "e_apex",
      section: "epic",
      name: "Apex Violet Case",
      series: "Epic #01",
      tag: "EPIC",
      price: 12500.0,
      accent: "#a855f7",
      description: "First section that unlocks Legendary ★ knives & gloves inside the reel!",
      odds: { rare: 0.24, epic: 0.60, legendary: 0.16 },
      items: [
        { id: "ea_m4a1_carbon", weapon: "M4A1-S", skin: "Carbon Pulse", type: "rifle", rarity: "rare", basePrice: 3800.0, pattern: "geo", palette: ["#0b0e14", "#3b82f6", "#60a5fa"] },
        { id: "ea_ssg_crimson", weapon: "SSG 08", skin: "Cobalt Lens", type: "sniper", rarity: "rare", basePrice: 3550.0, pattern: "crimson", palette: ["#0b132b", "#2563eb", "#38bdf8"] },
        { id: "ea_ak_inferno", weapon: "AK-47", skin: "Neon Void", type: "rifle", rarity: "epic", basePrice: 7600.0, pattern: "tiger", palette: ["#1a0630", "#a855f7", "#e879f9"] },
        { id: "ea_m4a4_blood", weapon: "M4A4", skin: "Dusk Oath", type: "rifle", rarity: "epic", basePrice: 7300.0, pattern: "crimson", palette: ["#150626", "#9333ea", "#c084fc"] },
        { id: "ea_awp_ember", weapon: "AWP", skin: "Singularity", type: "sniper", rarity: "epic", basePrice: 8050.0, pattern: "doppler", palette: ["#140529", "#7e22ce", "#e879f9"] },
        { id: "ea_deagle_hex", weapon: "Desert Eagle", skin: "Nebula Core", type: "pistol", rarity: "epic", basePrice: 7000.0, pattern: "circuit", palette: ["#120521", "#a855f7", "#38bdf8"] },
        { id: "ea_k_kara_fade", weapon: "★ Karambit", skin: "Hyper Fade", type: "karambit", rarity: "legendary", basePrice: 18500.0, pattern: "fade", palette: ["#a855f7", "#ec4899", "#facc15"] },
        { id: "sec_e1", weapon: "★ Butterfly Knife", skin: "Event Horizon", type: "butterfly", rarity: "secret", basePrice: 640000.0, pattern: "doppler", palette: ["#090218", "#ff2e97", "#22d3ee"] },
      ],
    },
    {
      id: "e_solar",
      section: "epic",
      name: "Solar Forge Case",
      series: "Epic #02",
      tag: "EPIC",
      price: 32000.0,
      accent: "#9333ea",
      description: "Amethyst & plasma Epics guarding two elite Legendary ★ blades.",
      odds: { rare: 0.18, epic: 0.62, legendary: 0.20 },
      items: [
        { id: "es_deagle_molten", weapon: "Desert Eagle", skin: "Storm Veil", type: "pistol", rarity: "rare", basePrice: 9200.0, pattern: "fade", palette: ["#0b132b", "#3b82f6", "#7dd3fc"] },
        { id: "es_awp_eclipse", weapon: "AWP", skin: "Void Eclipse", type: "sniper", rarity: "epic", basePrice: 18800.0, pattern: "crimson", palette: ["#140526", "#a855f7", "#f0abfc"] },
        { id: "es_ak_crown", weapon: "AK-47", skin: "Violet Crown", type: "rifle", rarity: "epic", basePrice: 18200.0, pattern: "circuit", palette: ["#16062c", "#9333ea", "#fbbf24"] },
        { id: "es_m4a1_nova", weapon: "M4A1-S", skin: "Astral Core", type: "rifle", rarity: "epic", basePrice: 17500.0, pattern: "stripes", palette: ["#130526", "#c084fc", "#f472b6"] },
        { id: "es_m4a4_rift", weapon: "M4A4", skin: "Warp Drive", type: "rifle", rarity: "epic", basePrice: 17900.0, pattern: "geo", palette: ["#0e051d", "#7c3aed", "#e879f9"] },
        { id: "es_k_m9_tiger", weapon: "★ M9 Bayonet", skin: "Tiger Tooth", type: "bayonet", rarity: "legendary", basePrice: 43000.0, pattern: "tiger", palette: ["#451a03", "#f59e0b", "#fde047"] },
        { id: "es_k_bfly_cyber", weapon: "★ Butterfly Knife", skin: "Cyber Marble", type: "butterfly", rarity: "legendary", basePrice: 45500.0, pattern: "fade", palette: ["#ef4444", "#f59e0b", "#3b82f6"] },
        { id: "sec_e2", weapon: "AWP", skin: "Godslayer Zero", type: "sniper", rarity: "secret", basePrice: 1650000.0, pattern: "fade", palette: ["#0a0214", "#fde047", "#ff2e97"] },
      ],
    },
    {
      id: "e_eclipse",
      section: "epic",
      name: "Eclipse Relic Case",
      series: "Epic #03",
      tag: "EPIC",
      price: 82000.0,
      accent: "#c084fc",
      description: "High-stakes Epic relics with a 1-in-4 shot at Legendary ★ gold.",
      odds: { rare: 0.12, epic: 0.64, legendary: 0.24 },
      items: [
        { id: "el_m4a4_dusk", weapon: "M4A4", skin: "Tidal Relic", type: "rifle", rarity: "rare", basePrice: 22500.0, pattern: "doppler", palette: ["#082f49", "#2563eb", "#38bdf8"] },
        { id: "el_ak_bloodline", weapon: "AK-47", skin: "Phantom Orchid", type: "rifle", rarity: "epic", basePrice: 45500.0, pattern: "crimson", palette: ["#150526", "#a855f7", "#f5d0fe"] },
        { id: "el_awp_void", weapon: "AWP", skin: "Void Sovereign", type: "sniper", rarity: "epic", basePrice: 47500.0, pattern: "doppler", palette: ["#12021e", "#9333ea", "#ec4899"] },
        { id: "el_deagle_dynasty", weapon: "Desert Eagle", skin: "Imperial Plum", type: "pistol", rarity: "epic", basePrice: 43500.0, pattern: "geo", palette: ["#1a0324", "#a855f7", "#fde047"] },
        { id: "el_m4a1_shadow", weapon: "M4A1-S", skin: "Night Monarch", type: "rifle", rarity: "epic", basePrice: 44800.0, pattern: "circuit", palette: ["#0c0318", "#7e22ce", "#e879f9"] },
        { id: "el_k_kara_cweb", weapon: "★ Karambit", skin: "Crimson Web", type: "karambit", rarity: "legendary", basePrice: 105000.0, pattern: "crimson", palette: ["#1c0505", "#dc2626", "#f87171"] },
        { id: "el_g_omega", weapon: "★ Sport Gloves", skin: "Apex Omega", type: "gloves", rarity: "legendary", basePrice: 99000.0, pattern: "stripes", palette: ["#18181b", "#f59e0b", "#3f3f46"] },
        { id: "sec_e3", weapon: "★ M9 Bayonet", skin: "Astral Prism", type: "bayonet", rarity: "secret", basePrice: 4200000.0, pattern: "fade", palette: ["#ff2e97", "#22d3ee", "#fde047"] },
      ],
    },
    {
      id: "e_nebula",
      section: "epic",
      name: "Nebula Citadel",
      series: "Epic #04",
      tag: "EPIC",
      price: 135000.0,
      accent: "#d946ef",
      description: "Deep-space Epic vault with 30% chance to pull Legendary ★ gear.",
      odds: { rare: 0.08, epic: 0.62, legendary: 0.30 },
      items: [
        { id: "en_ssg_comet", weapon: "SSG 08", skin: "Starlight Blue", type: "sniper", rarity: "rare", basePrice: 38000.0, pattern: "fade", palette: ["#0b1026", "#3b82f6", "#38bdf8"] },
        { id: "en_ak_pulsar", weapon: "AK-47", skin: "Pulsar Crown", type: "rifle", rarity: "epic", basePrice: 76000.0, pattern: "doppler", palette: ["#1e0530", "#d946ef", "#fde047"] },
        { id: "en_m4a1_neb", weapon: "M4A1-S", skin: "Cosmic Veil", type: "rifle", rarity: "epic", basePrice: 74000.0, pattern: "circuit", palette: ["#0f0424", "#a855f7", "#38bdf8"] },
        { id: "en_awp_rift", weapon: "AWP", skin: "Starforge", type: "sniper", rarity: "epic", basePrice: 79000.0, pattern: "stripes", palette: ["#16042a", "#c084fc", "#f472b6"] },
        { id: "en_k_bfly_sap", weapon: "★ Butterfly Knife", skin: "Starlight Fade", type: "butterfly", rarity: "legendary", basePrice: 158000.0, pattern: "fade", palette: ["#a855f7", "#22d3ee", "#fde047"] },
        { id: "en_g_pandora", weapon: "★ Sport Gloves", skin: "Nebula Box", type: "gloves", rarity: "legendary", basePrice: 148000.0, pattern: "doppler", palette: ["#1e0538", "#9333ea", "#ec4899"] },
        { id: "sec_e4", weapon: "★ Karambit", skin: "Celestial Void", type: "karambit", rarity: "secret", basePrice: 6800000.0, pattern: "doppler", palette: ["#060012", "#f0abfc", "#22d3ee"] },
      ],
    },

    // ========================
    // SECTION 5: LEGENDARY ★
    // ========================
    {
      id: "l_blades",
      section: "legendary",
      name: "Vault of Blades",
      series: "Legendary #01",
      tag: "GOLD ★",
      price: 215000.0,
      accent: "#ffd700",
      description: "Pure prestige: 74% chance to unbox a massive Legendary ★ knife.",
      odds: { epic: 0.26, legendary: 0.74 },
      items: [
        { id: "lb_ak_imperial", weapon: "AK-47", skin: "Royal Relic", type: "rifle", rarity: "epic", basePrice: 72000.0, pattern: "tiger", palette: ["#16062c", "#a855f7", "#fef08a"] },
        { id: "lb_awp_monarch", weapon: "AWP", skin: "Monarch Violet", type: "sniper", rarity: "epic", basePrice: 75000.0, pattern: "crimson", palette: ["#140324", "#9333ea", "#fbbf24"] },
        { id: "lb_m4a4_crown", weapon: "M4A4", skin: "Starlight", type: "rifle", rarity: "epic", basePrice: 70000.0, pattern: "doppler", palette: ["#110424", "#c084fc", "#f0abfc"] },
        { id: "lb_k_kara_sap", weapon: "★ Karambit", skin: "Sapphire Phase", type: "karambit", rarity: "legendary", basePrice: 158000.0, pattern: "doppler", palette: ["#0b1026", "#2563eb", "#38bdf8"] },
        { id: "lb_k_m9_lore", weapon: "★ M9 Bayonet", skin: "Ancient Lore", type: "bayonet", rarity: "legendary", basePrice: 168000.0, pattern: "circuit", palette: ["#1c1917", "#eab308", "#22c55e"] },
        { id: "lb_k_bfly_gamma", weapon: "★ Butterfly Knife", skin: "Gamma Emerald", type: "butterfly", rarity: "legendary", basePrice: 176000.0, pattern: "doppler", palette: ["#052e16", "#10b981", "#a7f3d0"] },
        { id: "sec_l1", weapon: "★ Karambit", skin: "Void Rainbow", type: "karambit", rarity: "secret", basePrice: 11000000.0, pattern: "fade", palette: ["#ff2e97", "#22d3ee", "#fde047"] },
      ],
    },
    {
      id: "l_crown",
      section: "legendary",
      name: "Crown Armory",
      series: "Legendary #02",
      tag: "GOLD ★",
      price: 575000.0,
      accent: "#f59e0b",
      description: "Half-million-dollar collector knives & gloves with wild payouts.",
      odds: { epic: 0.22, legendary: 0.78 },
      items: [
        { id: "lc_awp_throne", weapon: "AWP", skin: "Thronebreaker", type: "sniper", rarity: "epic", basePrice: 185000.0, pattern: "fade", palette: ["#1f052c", "#a855f7", "#facc15"] },
        { id: "lc_m4a1_gild", weapon: "M4A1-S", skin: "Gilded Void", type: "rifle", rarity: "epic", basePrice: 176000.0, pattern: "circuit", palette: ["#0f041c", "#9333ea", "#fbbf24"] },
        { id: "lc_g_vice", weapon: "★ Sport Gloves", skin: "Eclipse Vice", type: "gloves", rarity: "legendary", basePrice: 405000.0, pattern: "fade", palette: ["#ec4899", "#06b6d4", "#18181b"] },
        { id: "lc_k_kara_bp", weapon: "★ Karambit", skin: "Black Pearl", type: "karambit", rarity: "legendary", basePrice: 435000.0, pattern: "doppler", palette: ["#05020d", "#7e22ce", "#06b6d4"] },
        { id: "lc_k_bfly_ruby", weapon: "★ Butterfly Knife", skin: "Ruby Doppler", type: "butterfly", rarity: "legendary", basePrice: 465000.0, pattern: "doppler", palette: ["#3b020c", "#dc2626", "#fb7185"] },
        { id: "lc_k_m9_gold", weapon: "★ M9 Bayonet", skin: "Gilded Tiger", type: "bayonet", rarity: "legendary", basePrice: 440000.0, pattern: "tiger", palette: ["#451a03", "#eab308", "#fef08a"] },
        { id: "sec_l2", weapon: "★ Sport Gloves", skin: "Diamond Sovereign", type: "gloves", rarity: "secret", basePrice: 28000000.0, pattern: "doppler", palette: ["#bae6fd", "#ff2e97", "#fde047"] },
      ],
    },
    {
      id: "l_sovereign",
      section: "legendary",
      name: "Sovereign Endgame",
      series: "Legendary #03",
      tag: "GRAIL ★",
      price: 1450000.0,
      accent: "#fde047",
      description: "The ultimate million-dollar vault — 84% Legendary ★ multi-million grails.",
      odds: { epic: 0.16, legendary: 0.84 },
      items: [
        { id: "ls_ak_dynasty", weapon: "AK-47", skin: "Immortal Orchid", type: "rifle", rarity: "epic", basePrice: 430000.0, pattern: "doppler", palette: ["#1a0228", "#a855f7", "#fde047"] },
        { id: "ls_awp_mythos", weapon: "AWP", skin: "Dragon Mythos", type: "sniper", rarity: "epic", basePrice: 455000.0, pattern: "tiger", palette: ["#1c0529", "#9333ea", "#fde047"] },
        { id: "ls_k_m9_sap", weapon: "★ M9 Bayonet", skin: "Star Sapphire", type: "bayonet", rarity: "legendary", basePrice: 990000.0, pattern: "doppler", palette: ["#03071e", "#1d4ed8", "#38bdf8"] },
        { id: "ls_k_kara_em", weapon: "★ Karambit", skin: "Emerald Sovereign", type: "karambit", rarity: "legendary", basePrice: 1050000.0, pattern: "doppler", palette: ["#022c22", "#10b981", "#6ee7b7"] },
        { id: "ls_k_bfly_gold", weapon: "★ Butterfly Knife", skin: "Aurelia Gold", type: "butterfly", rarity: "legendary", basePrice: 1120000.0, pattern: "fade", palette: ["#78350f", "#f59e0b", "#fef08a"] },
        { id: "ls_g_crown", weapon: "★ Sport Gloves", skin: "Sovereign Pearl", type: "gloves", rarity: "legendary", basePrice: 950000.0, pattern: "doppler", palette: ["#0f172a", "#38bdf8", "#fbbf24"] },
        { id: "sec_l3", weapon: "★ Butterfly Knife", skin: "COSMIC OMEGA", type: "butterfly", rarity: "secret", basePrice: 75000000.0, pattern: "doppler", palette: ["#090118", "#ff2e97", "#22d3ee"] },
      ],
    },
    {
      id: "l_infinity",
      section: "legendary",
      name: "Infinity Dynasty",
      series: "Legendary #04",
      tag: "MYTHIC ★",
      price: 3500000.0,
      accent: "#facc15",
      description: "Beyond endgame: 90% pure Legendary ★ icons worth millions each.",
      odds: { epic: 0.10, legendary: 0.90 },
      items: [
        { id: "li_awp_eternal", weapon: "AWP", skin: "Eternal Emperor", type: "sniper", rarity: "epic", basePrice: 1050000.0, pattern: "circuit", palette: ["#1c0529", "#a855f7", "#fde047"] },
        { id: "li_k_kara_inf", weapon: "★ Karambit", skin: "Infinity Gold", type: "karambit", rarity: "legendary", basePrice: 2550000.0, pattern: "fade", palette: ["#fef08a", "#f59e0b", "#78350f"] },
        { id: "li_k_bfly_dia", weapon: "★ Butterfly Knife", skin: "Diamond Crown", type: "butterfly", rarity: "legendary", basePrice: 2750000.0, pattern: "doppler", palette: ["#ffffff", "#bae6fd", "#38bdf8"] },
        { id: "li_k_m9_ruby", weapon: "★ M9 Bayonet", skin: "Crimson Dynasty", type: "bayonet", rarity: "legendary", basePrice: 2600000.0, pattern: "crimson", palette: ["#1c0505", "#dc2626", "#fde047"] },
        { id: "li_g_emperor", weapon: "★ Sport Gloves", skin: "Golden Sovereign", type: "gloves", rarity: "legendary", basePrice: 2450000.0, pattern: "tiger", palette: ["#451a03", "#eab308", "#fef08a"] },
        { id: "li_k_katana_gold", weapon: "★ Katana", skin: "Shogun Flame", type: "katana", rarity: "mythic", basePrice: 5200000.0, pattern: "crimson", palette: ["#2a0400", "#ff5722", "#fde047"] },
        { id: "sec_l4", weapon: "★ Karambit", skin: "THE ARCHITECT", type: "karambit", rarity: "secret", basePrice: 200000000.0, pattern: "fade", palette: ["#ff2e97", "#fde047", "#22d3ee"] },
      ],
    },

    // ========================
    // SECTION 6: MYTHIC ✦
    // ========================
    {
      id: "m_crimson_gate",
      section: "mythic",
      name: "Crimson Gate",
      series: "Mythic #01",
      tag: "MYTHIC ✦",
      price: 11500000.0,
      accent: "#ff5722",
      description: "Blazing Mythic ✦ arsenal featuring Heavy LMGs, Crossbows & Katanas.",
      odds: { legendary: 0.42, mythic: 0.50, celestial: 0.08 },
      items: [
        { id: "mg_lmg_magma", weapon: "M249", skin: "Magma Core", type: "lmg", rarity: "legendary", basePrice: 5400000.0, pattern: "tiger", palette: ["#1c0804", "#f59e0b", "#fef08a"] },
        { id: "mg_rev_sun", weapon: "R8 Revolver", skin: "Solar Brass", type: "revolver", rarity: "legendary", basePrice: 5200000.0, pattern: "fade", palette: ["#78350f", "#f59e0b", "#fde047"] },
        { id: "mg_kat_ember", weapon: "★ Katana", skin: "Ember Edge", type: "katana", rarity: "mythic", basePrice: 9800000.0, pattern: "crimson", palette: ["#220400", "#ff5722", "#fbbf24"] },
        { id: "mg_xbow_hell", weapon: "Crossbow", skin: "Hellbolt", type: "crossbow", rarity: "mythic", basePrice: 9400000.0, pattern: "circuit", palette: ["#1c0505", "#ff5722", "#f43f5e"] },
        { id: "mg_ak_phoenix", weapon: "AK-47", skin: "Phoenix Wrath", type: "rifle", rarity: "mythic", basePrice: 9100000.0, pattern: "doppler", palette: ["#2a0602", "#ef4444", "#fb923c"] },
        { id: "mg_scythe_cel", weapon: "★ Scythe", skin: "Astral Cryo", type: "scythe", rarity: "celestial", basePrice: 18500000.0, pattern: "fade", palette: ["#00e5ff", "#38bdf8", "#ffffff"] },
        { id: "sec_m1", weapon: "★ Katana", skin: "BLADE OF DAWN", type: "katana", rarity: "secret", basePrice: 480000000.0, pattern: "fade", palette: ["#ff5722", "#fde047", "#ff2e97"] },
      ],
    },
    {
      id: "m_shogun",
      section: "mythic",
      name: "Shogun Armory",
      series: "Mythic #02",
      tag: "MYTHIC ✦",
      price: 29500000.0,
      accent: "#f97316",
      description: "Master-forged Katanas, Dualies & Mythic rifles guarding Celestial blades.",
      odds: { legendary: 0.30, mythic: 0.56, celestial: 0.14 },
      items: [
        { id: "ms_dual_gold", weapon: "Dual Berettas", skin: "Gilded Fury", type: "dualies", rarity: "legendary", basePrice: 12800000.0, pattern: "tiger", palette: ["#451a03", "#eab308", "#fef08a"] },
        { id: "ms_k_bfly_sun", weapon: "★ Butterfly Knife", skin: "Sunburst", type: "butterfly", rarity: "legendary", basePrice: 13500000.0, pattern: "fade", palette: ["#f59e0b", "#ef4444", "#fde047"] },
        { id: "ms_kat_oni", weapon: "★ Katana", skin: "Oni Crimson", type: "katana", rarity: "mythic", basePrice: 23500000.0, pattern: "crimson", palette: ["#1a0303", "#ff5722", "#fecaca"] },
        { id: "ms_lmg_vulcan", weapon: "Negev", skin: "Vulkan Rain", type: "lmg", rarity: "mythic", basePrice: 22200000.0, pattern: "circuit", palette: ["#1c0502", "#fb923c", "#ef4444"] },
        { id: "ms_awp_ember", weapon: "AWP", skin: "Caldera King", type: "sniper", rarity: "mythic", basePrice: 24000000.0, pattern: "doppler", palette: ["#220400", "#ff5722", "#facc15"] },
        { id: "ms_xbow_star", weapon: "Crossbow", skin: "Starlight Lance", type: "crossbow", rarity: "celestial", basePrice: 44000000.0, pattern: "doppler", palette: ["#082f49", "#00e5ff", "#e0f2fe"] },
        { id: "sec_m2", weapon: "★ Scythe", skin: "SOUL REAPER", type: "scythe", rarity: "secret", basePrice: 1150000000.0, pattern: "doppler", palette: ["#090112", "#ff5722", "#ff2e97"] },
      ],
    },
    {
      id: "m_inferno",
      section: "mythic",
      name: "Inferno Citadel",
      series: "Mythic #03",
      tag: "MYTHIC ✦",
      price: 72000000.0,
      accent: "#ef4444",
      description: "Volcanic high-roller crate with a 1-in-5 shot at Celestial ✧ power.",
      odds: { legendary: 0.22, mythic: 0.58, celestial: 0.20 },
      items: [
        { id: "mi_k_kara_gold", weapon: "★ Karambit", skin: "Molten Gold", type: "karambit", rarity: "legendary", basePrice: 31000000.0, pattern: "fade", palette: ["#78350f", "#f59e0b", "#fef08a"] },
        { id: "mi_scythe_ash", weapon: "★ Scythe", skin: "Ashen Harvest", type: "scythe", rarity: "mythic", basePrice: 56000000.0, pattern: "crimson", palette: ["#1c0505", "#ff5722", "#fb923c"] },
        { id: "mi_m4_pyre", weapon: "M4A1-S", skin: "Pyre Sovereign", type: "rifle", rarity: "mythic", basePrice: 52500000.0, pattern: "tiger", palette: ["#200400", "#ef4444", "#fde047"] },
        { id: "mi_rev_hell", weapon: "R8 Revolver", skin: "Brimstone", type: "revolver", rarity: "mythic", basePrice: 51000000.0, pattern: "geo", palette: ["#1c0402", "#ff5722", "#f43f5e"] },
        { id: "mi_kat_cel", weapon: "★ Katana", skin: "Horizon Glass", type: "katana", rarity: "celestial", basePrice: 105000000.0, pattern: "fade", palette: ["#00e5ff", "#a855f7", "#ffffff"] },
        { id: "mi_lmg_nova", weapon: "M249", skin: "Supernova", type: "lmg", rarity: "celestial", basePrice: 102000000.0, pattern: "doppler", palette: ["#0c4a6e", "#00e5ff", "#bae6fd"] },
        { id: "sec_m3", weapon: "Crossbow", skin: "STARPIERCER", type: "crossbow", rarity: "secret", basePrice: 2800000000.0, pattern: "fade", palette: ["#00e5ff", "#ff2e97", "#fde047"] },
      ],
    },
    {
      id: "m_overlord",
      section: "mythic",
      name: "Overlord Vault",
      series: "Mythic #04",
      tag: "MYTHIC ✦",
      price: 185000000.0,
      accent: "#e11d48",
      description: "Peak Mythic vault — nearly 1 in 3 drops shines Celestial ✧ cyan.",
      odds: { legendary: 0.14, mythic: 0.58, celestial: 0.28 },
      items: [
        { id: "mo_g_solar", weapon: "★ Sport Gloves", skin: "Solar Crest", type: "gloves", rarity: "legendary", basePrice: 74000000.0, pattern: "fade", palette: ["#f59e0b", "#ef4444", "#fde047"] },
        { id: "mo_kat_blood", weapon: "★ Katana", skin: "Crimson Zenith", type: "katana", rarity: "mythic", basePrice: 128000000.0, pattern: "crimson", palette: ["#240208", "#e11d48", "#fb923c"] },
        { id: "mo_scythe_mag", weapon: "★ Scythe", skin: "Hellfire Arc", type: "scythe", rarity: "mythic", basePrice: 132000000.0, pattern: "doppler", palette: ["#1f0206", "#ff5722", "#fde047"] },
        { id: "mo_xbow_ember", weapon: "Crossbow", skin: "Phoenix Bolt", type: "crossbow", rarity: "mythic", basePrice: 122000000.0, pattern: "circuit", palette: ["#1a0304", "#f97316", "#f43f5e"] },
        { id: "mo_awp_cel", weapon: "AWP", skin: "Astral Beam", type: "sniper", rarity: "celestial", basePrice: 235000000.0, pattern: "doppler", palette: ["#031926", "#00e5ff", "#e0f2fe"] },
        { id: "mo_k_kara_cel", weapon: "★ Karambit", skin: "Aether Diamond", type: "karambit", rarity: "celestial", basePrice: 245000000.0, pattern: "fade", palette: ["#00e5ff", "#38bdf8", "#ffffff"] },
        { id: "sec_m4", weapon: "★ Butterfly Knife", skin: "PHOENIX OMEGA", type: "butterfly", rarity: "secret", basePrice: 6800000000.0, pattern: "doppler", palette: ["#ff5722", "#00e5ff", "#ff2e97"] },
      ],
    },

    // ========================
    // SECTION 7: CELESTIAL ✧
    // ========================
    {
      id: "ce_astral",
      section: "celestial",
      name: "Astral Spire",
      series: "Celestial #01",
      tag: "CELESTIAL ✧",
      price: 420000000.0,
      accent: "#00e5ff",
      description: "God-tier cyan energy: over half of all drops are pure Celestial ✧!",
      odds: { mythic: 0.44, celestial: 0.56 },
      items: [
        { id: "ca_kat_flame", weapon: "★ Katana", skin: "Starfire", type: "katana", rarity: "mythic", basePrice: 215000000.0, pattern: "fade", palette: ["#240200", "#ff5722", "#fde047"] },
        { id: "ca_lmg_mag", weapon: "M249", skin: "Titan Forge", type: "lmg", rarity: "mythic", basePrice: 205000000.0, pattern: "circuit", palette: ["#1c0503", "#f97316", "#ef4444"] },
        { id: "ca_xbow_aeth", weapon: "Crossbow", skin: "Aether Shard", type: "crossbow", rarity: "celestial", basePrice: 365000000.0, pattern: "doppler", palette: ["#022436", "#00e5ff", "#e0f2fe"] },
        { id: "ca_scythe_ice", weapon: "★ Scythe", skin: "Glacial Halo", type: "scythe", rarity: "celestial", basePrice: 385000000.0, pattern: "fade", palette: ["#00e5ff", "#7dd3fc", "#ffffff"] },
        { id: "ca_ak_nova", weapon: "AK-47", skin: "Starborn", type: "rifle", rarity: "celestial", basePrice: 355000000.0, pattern: "circuit", palette: ["#082f49", "#00e5ff", "#bae6fd"] },
        { id: "ca_kat_sky", weapon: "★ Katana", skin: "Skybreaker", type: "katana", rarity: "celestial", basePrice: 395000000.0, pattern: "geo", palette: ["#031926", "#22d3ee", "#f8fafc"] },
        { id: "sec_ce1", weapon: "★ Scythe", skin: "CHRONOS ZERO", type: "scythe", rarity: "secret", basePrice: 18000000000.0, pattern: "doppler", palette: ["#00e5ff", "#ffffff", "#ff2e97"] },
      ],
    },
    {
      id: "ce_zenith",
      section: "celestial",
      name: "Zenith Halo",
      series: "Celestial #02",
      tag: "CELESTIAL ✧",
      price: 1000000000.0,
      accent: "#38bdf8",
      description: "Billion-dollar Celestial relics forged above the clouds.",
      odds: { mythic: 0.30, celestial: 0.70 },
      items: [
        { id: "cz_scythe_pyre", weapon: "★ Scythe", skin: "Blood Eclipse", type: "scythe", rarity: "mythic", basePrice: 495000000.0, pattern: "crimson", palette: ["#1f0206", "#ff5722", "#fda4af"] },
        { id: "cz_dual_cel", weapon: "Dual Berettas", skin: "Twin Seraphs", type: "dualies", rarity: "celestial", basePrice: 830000000.0, pattern: "fade", palette: ["#00e5ff", "#bae6fd", "#ffffff"] },
        { id: "cz_rev_halo", weapon: "R8 Revolver", skin: "Halo Judgment", type: "revolver", rarity: "celestial", basePrice: 850000000.0, pattern: "geo", palette: ["#082f49", "#22d3ee", "#e0f2fe"] },
        { id: "cz_lmg_ion", weapon: "Negev", skin: "Ion Tempest", type: "lmg", rarity: "celestial", basePrice: 880000000.0, pattern: "circuit", palette: ["#022436", "#00e5ff", "#38bdf8"] },
        { id: "cz_kat_seraph", weapon: "★ Katana", skin: "Seraph Wing", type: "katana", rarity: "celestial", basePrice: 920000000.0, pattern: "fade", palette: ["#e0f2fe", "#00e5ff", "#a855f7"] },
        { id: "sec_ce2", weapon: "★ Katana", skin: "INFINITY EDGE", type: "katana", rarity: "secret", basePrice: 45000000000.0, pattern: "fade", palette: ["#ffffff", "#00e5ff", "#fde047"] },
      ],
    },
    {
      id: "ce_singularity",
      section: "celestial",
      name: "Singularity Core",
      series: "Celestial #03",
      tag: "CELESTIAL ✧",
      price: 2650000000.0,
      accent: "#22d3ee",
      description: "Multi-billion singularity crate with 82% Celestial ✧ perfection.",
      odds: { mythic: 0.18, celestial: 0.82 },
      items: [
        { id: "csg_kat_void", weapon: "★ Katana", skin: "Mythic Flare", type: "katana", rarity: "mythic", basePrice: 1200000000.0, pattern: "doppler", palette: ["#220400", "#ff5722", "#fde047"] },
        { id: "csg_awp_uni", weapon: "AWP", skin: "Event Zenith", type: "sniper", rarity: "celestial", basePrice: 2050000000.0, pattern: "doppler", palette: ["#021828", "#00e5ff", "#c084fc"] },
        { id: "csg_xbow_god", weapon: "Crossbow", skin: "Quasar Bow", type: "crossbow", rarity: "celestial", basePrice: 2150000000.0, pattern: "fade", palette: ["#00e5ff", "#22d3ee", "#ffffff"] },
        { id: "csg_k_bfly_cel", weapon: "★ Butterfly Knife", skin: "Prism Angel", type: "butterfly", rarity: "celestial", basePrice: 2250000000.0, pattern: "fade", palette: ["#bae6fd", "#00e5ff", "#f0abfc"] },
        { id: "csg_scythe_god", weapon: "★ Scythe", skin: "Nebula Reaper", type: "scythe", rarity: "celestial", basePrice: 2350000000.0, pattern: "doppler", palette: ["#03071e", "#00e5ff", "#ffffff"] },
        { id: "sec_ce3", weapon: "AWP", skin: "GENESIS PROTOCOL", type: "sniper", rarity: "secret", basePrice: 120000000000.0, pattern: "doppler", palette: ["#ff2e97", "#00e5ff", "#ffffff"] },
      ],
    },
    {
      id: "ce_eternity",
      section: "celestial",
      name: "Eternity Throne",
      series: "Celestial #04",
      tag: "ENDGAME ✧",
      price: 6800000000.0,
      accent: "#e0f2fe",
      description: "The pinnacle of Caseforge — 92% pure Celestial ✧ masterpieces.",
      odds: { mythic: 0.08, celestial: 0.92 },
      items: [
        { id: "cet_scythe_em", weapon: "★ Scythe", skin: "Apex Inferno", type: "scythe", rarity: "mythic", basePrice: 3100000000.0, pattern: "crimson", palette: ["#240206", "#ff5722", "#fde047"] },
        { id: "cet_kat_et", weapon: "★ Katana", skin: "Eternal Diamond", type: "katana", rarity: "celestial", basePrice: 5300000000.0, pattern: "fade", palette: ["#ffffff", "#00e5ff", "#38bdf8"] },
        { id: "cet_scythe_et", weapon: "★ Scythe", skin: "Celestial Crown", type: "scythe", rarity: "celestial", basePrice: 5600000000.0, pattern: "doppler", palette: ["#022436", "#00e5ff", "#fde047"] },
        { id: "cet_lmg_et", weapon: "M249", skin: "Godstream", type: "lmg", rarity: "celestial", basePrice: 5200000000.0, pattern: "circuit", palette: ["#031926", "#22d3ee", "#e0f2fe"] },
        { id: "cet_g_et", weapon: "★ Sport Gloves", skin: "Throne Weave", type: "gloves", rarity: "celestial", basePrice: 5100000000.0, pattern: "tiger", palette: ["#022436", "#00e5ff", "#ffffff"] },
        { id: "sec_ce4", weapon: "★ Katana", skin: "OMNIPOTENCE", type: "katana", rarity: "secret", basePrice: 350000000000.0, pattern: "fade", palette: ["#ffffff", "#ff2e97", "#00e5ff"] },
      ],
    },

    // ========================
    // SECTION 8: PRIMORDIAL ❖
    // ========================
    {
      id: "p_origin",
      section: "primordial",
      name: "Genesis Matrix",
      series: "Primordial #01",
      tag: "PRIMORDIAL ❖",
      price: 18000000000.0,
      accent: "#00ffa3",
      description: "Ancient emerald energy unlocking Primordial ❖ weapons & blades.",
      odds: { celestial: 0.44, primordial: 0.50, transcendent: 0.06 },
      items: [
        { id: "po_awp_cel", weapon: "AWP", skin: "Astral Prism", type: "sniper", rarity: "celestial", basePrice: 12000000000.0, pattern: "fade", palette: ["#082f49", "#00e5ff", "#ffffff"] },
        { id: "po_kat_gen", weapon: "★ Katana", skin: "Emerald Genesis", type: "katana", rarity: "primordial", basePrice: 22000000000.0, pattern: "doppler", palette: ["#022c22", "#00ffa3", "#ecfdf5"] },
        { id: "po_lmg_bio", weapon: "M249", skin: "Prime Matrix", type: "lmg", rarity: "primordial", basePrice: 20500000000.0, pattern: "circuit", palette: ["#064e3b", "#00ffa3", "#34d399"] },
        { id: "po_xbow_root", weapon: "Crossbow", skin: "Origin Bolt", type: "crossbow", rarity: "primordial", basePrice: 21500000000.0, pattern: "stripes", palette: ["#022c22", "#10b981", "#a7f3d0"] },
        { id: "po_scythe_tr", weapon: "★ Scythe", skin: "Neon Mirage", type: "scythe", rarity: "transcendent", basePrice: 46000000000.0, pattern: "fade", palette: ["#ff3df0", "#fde047", "#00e5ff"] },
        { id: "sec_p1", weapon: "★ Scythe", skin: "WORLD TREE", type: "scythe", rarity: "secret", basePrice: 900000000000.0, pattern: "doppler", palette: ["#00ffa3", "#ff3df0", "#ffffff"] },
      ],
    },
    {
      id: "p_core",
      section: "primordial",
      name: "Emerald Core",
      series: "Primordial #02",
      tag: "PRIMORDIAL ❖",
      price: 48000000000.0,
      accent: "#10b981",
      description: "Pure ancient alloy packed with rapid-fire Primordial ❖ power.",
      odds: { celestial: 0.30, primordial: 0.56, transcendent: 0.14 },
      items: [
        { id: "pc_kara_cel", weapon: "★ Karambit", skin: "Sky Shards", type: "karambit", rarity: "celestial", basePrice: 30000000000.0, pattern: "geo", palette: ["#031926", "#00e5ff", "#bae6fd"] },
        { id: "pc_ak_prime", weapon: "AK-47", skin: "First Dawn", type: "rifle", rarity: "primordial", basePrice: 54000000000.0, pattern: "fade", palette: ["#022c22", "#00ffa3", "#fde047"] },
        { id: "pc_dual_jad", weapon: "Dual Berettas", skin: "Jade Fangs", type: "dualies", rarity: "primordial", basePrice: 51000000000.0, pattern: "tiger", palette: ["#064e3b", "#00ffa3", "#a7f3d0"] },
        { id: "pc_rev_ver", weapon: "R8 Revolver", skin: "Verdant Law", type: "revolver", rarity: "primordial", basePrice: 53000000000.0, pattern: "circuit", palette: ["#022c22", "#34d399", "#00ffa3"] },
        { id: "pc_kat_tr", weapon: "★ Katana", skin: "Starlight Nova", type: "katana", rarity: "transcendent", basePrice: 112000000000.0, pattern: "doppler", palette: ["#4c1d95", "#ff3df0", "#fde047"] },
        { id: "sec_p2", weapon: "Crossbow", skin: "LIFEWEAVER", type: "crossbow", rarity: "secret", basePrice: 2400000000000.0, pattern: "fade", palette: ["#00ffa3", "#ffffff", "#fde047"] },
      ],
    },
    {
      id: "p_vault",
      section: "primordial",
      name: "Verdant Vault",
      series: "Primordial #03",
      tag: "PRIMORDIAL ❖",
      price: 130000000000.0,
      accent: "#34d399",
      description: "Hundred-billion-dollar vault with 22% Transcendent ✺ chance.",
      odds: { celestial: 0.20, primordial: 0.58, transcendent: 0.22 },
      items: [
        { id: "pv_scythe_cel", weapon: "★ Scythe", skin: "Cyan Eclipse", type: "scythe", rarity: "celestial", basePrice: 78000000000.0, pattern: "doppler", palette: ["#022436", "#00e5ff", "#e0f2fe"] },
        { id: "pv_kat_anc", weapon: "★ Katana", skin: "Ancient Pulse", type: "katana", rarity: "primordial", basePrice: 145000000000.0, pattern: "crimson", palette: ["#022c22", "#00ffa3", "#6ee7b7"] },
        { id: "pv_awp_root", weapon: "AWP", skin: "Primal Beam", type: "sniper", rarity: "primordial", basePrice: 150000000000.0, pattern: "doppler", palette: ["#064e3b", "#00ffa3", "#ffffff"] },
        { id: "pv_lmg_gaia", weapon: "Negev", skin: "Gaia Storm", type: "lmg", rarity: "primordial", basePrice: 138000000000.0, pattern: "geo", palette: ["#022c22", "#10b981", "#00ffa3"] },
        { id: "pv_bfly_tr", weapon: "★ Butterfly Knife", skin: "Prism God", type: "butterfly", rarity: "transcendent", basePrice: 285000000000.0, pattern: "fade", palette: ["#ff3df0", "#00e5ff", "#fde047"] },
        { id: "sec_p3", weapon: "★ Katana", skin: "GAIA SUPREME", type: "katana", rarity: "secret", basePrice: 6500000000000.0, pattern: "doppler", palette: ["#00ffa3", "#00e5ff", "#ffffff"] },
      ],
    },
    {
      id: "p_sanctum",
      section: "primordial",
      name: "Sanctum of Roots",
      series: "Primordial #04",
      tag: "PRIMORDIAL ❖",
      price: 350000000000.0,
      accent: "#6ee7b7",
      description: "Peak Primordial sanctum — 1-in-3 drops shine Transcendent ✺!",
      odds: { celestial: 0.12, primordial: 0.56, transcendent: 0.32 },
      items: [
        { id: "ps_gloves_cel", weapon: "★ Sport Gloves", skin: "Aether Grip", type: "gloves", rarity: "celestial", basePrice: 210000000000.0, pattern: "fade", palette: ["#00e5ff", "#38bdf8", "#ffffff"] },
        { id: "ps_scythe_pr", weapon: "★ Scythe", skin: "Verdant Crown", type: "scythe", rarity: "primordial", basePrice: 380000000000.0, pattern: "fade", palette: ["#022c22", "#00ffa3", "#fde047"] },
        { id: "ps_m4_pr", weapon: "M4A1-S", skin: "Elder Spirit", type: "rifle", rarity: "primordial", basePrice: 360000000000.0, pattern: "circuit", palette: ["#064e3b", "#34d399", "#00ffa3"] },
        { id: "ps_xbow_tr", weapon: "Crossbow", skin: "Infinity Arc", type: "crossbow", rarity: "transcendent", basePrice: 720000000000.0, pattern: "doppler", palette: ["#4c1d95", "#ff3df0", "#00e5ff"] },
        { id: "ps_kara_tr", weapon: "★ Karambit", skin: "Soul Prism", type: "karambit", rarity: "transcendent", basePrice: 760000000000.0, pattern: "fade", palette: ["#ff3df0", "#fde047", "#ffffff"] },
        { id: "sec_p4", weapon: "★ Butterfly Knife", skin: "EDEN ZERO", type: "butterfly", rarity: "secret", basePrice: 18000000000000.0, pattern: "fade", palette: ["#00ffa3", "#ff3df0", "#fde047"] },
      ],
    },

    // ========================
    // SECTION 9: TRANSCENDENT ✺
    // ========================
    {
      id: "t_prism",
      section: "transcendent",
      name: "Prismatic Rift",
      series: "Transcendent #01",
      tag: "TRANSCEND ✺",
      price: 950000000000.0,
      accent: "#ff3df0",
      description: "Near-trillion-dollar rift overflowing with iridescent Transcendent ✺ loot!",
      odds: { primordial: 0.42, transcendent: 0.58 },
      items: [
        { id: "tp_kat_pr", weapon: "★ Katana", skin: "Emerald Echo", type: "katana", rarity: "primordial", basePrice: 680000000000.0, pattern: "doppler", palette: ["#022c22", "#00ffa3", "#a7f3d0"] },
        { id: "tp_ak_tr", weapon: "AK-47", skin: "Reality Tear", type: "rifle", rarity: "transcendent", basePrice: 1180000000000.0, pattern: "fade", palette: ["#ff3df0", "#a855f7", "#fde047"] },
        { id: "tp_awp_tr", weapon: "AWP", skin: "Dimension Zero", type: "sniper", rarity: "transcendent", basePrice: 1250000000000.0, pattern: "doppler", palette: ["#4c1d95", "#ff3df0", "#00e5ff"] },
        { id: "tp_kat_tr", weapon: "★ Katana", skin: "Hyper Edge", type: "katana", rarity: "transcendent", basePrice: 1320000000000.0, pattern: "circuit", palette: ["#2e1065", "#ff3df0", "#ffffff"] },
        { id: "tp_scythe_tr", weapon: "★ Scythe", skin: "Cosmic Halo", type: "scythe", rarity: "transcendent", basePrice: 1380000000000.0, pattern: "fade", palette: ["#ff3df0", "#00e5ff", "#fde047"] },
        { id: "sec_t1", weapon: "AWP", skin: "MULTIVERSE", type: "sniper", rarity: "secret", basePrice: 50000000000000.0, pattern: "doppler", palette: ["#ff3df0", "#00ffa3", "#ffffff"] },
      ],
    },
    {
      id: "t_horizon",
      section: "transcendent",
      name: "Omega Horizon",
      series: "Transcendent #02",
      tag: "TRANSCEND ✺",
      price: 2600000000000.0,
      accent: "#e879f9",
      description: "Multi-trillion relic chest — 72% pure Transcendent ✺ masterpieces!",
      odds: { primordial: 0.28, transcendent: 0.72 },
      items: [
        { id: "th_lmg_pr", weapon: "M249", skin: "Jade Rain", type: "lmg", rarity: "primordial", basePrice: 1850000000000.0, pattern: "circuit", palette: ["#022c22", "#00ffa3", "#6ee7b7"] },
        { id: "th_dual_tr", weapon: "Dual Berettas", skin: "Twin Stars", type: "dualies", rarity: "transcendent", basePrice: 2950000000000.0, pattern: "fade", palette: ["#ff3df0", "#fde047", "#ffffff"] },
        { id: "th_xbow_tr", weapon: "Crossbow", skin: "Time Piercer", type: "crossbow", rarity: "transcendent", basePrice: 3100000000000.0, pattern: "doppler", palette: ["#3b0764", "#ff3df0", "#00e5ff"] },
        { id: "th_kara_tr", weapon: "★ Karambit", skin: "Horizon Gold", type: "karambit", rarity: "transcendent", basePrice: 3250000000000.0, pattern: "tiger", palette: ["#ff3df0", "#f59e0b", "#fef08a"] },
        { id: "th_bfly_tr", weapon: "★ Butterfly Knife", skin: "Aura Monarch", type: "butterfly", rarity: "transcendent", basePrice: 3400000000000.0, pattern: "fade", palette: ["#f0abfc", "#ff3df0", "#00e5ff"] },
        { id: "sec_t2", weapon: "★ Scythe", skin: "PARADOX GOD", type: "scythe", rarity: "secret", basePrice: 140000000000000.0, pattern: "fade", palette: ["#ff3df0", "#fde047", "#00e5ff"] },
      ],
    },
    {
      id: "t_apex",
      section: "transcendent",
      name: "Apex Eternity",
      series: "Transcendent #03",
      tag: "APEX ✺",
      price: 7000000000000.0,
      accent: "#f0abfc",
      description: "Beyond comprehension — 84% Transcendent ✺ relics worth trillions.",
      odds: { primordial: 0.16, transcendent: 0.84 },
      items: [
        { id: "ta_scythe_pr", weapon: "★ Scythe", skin: "Evergreen", type: "scythe", rarity: "primordial", basePrice: 4800000000000.0, pattern: "doppler", palette: ["#022c22", "#00ffa3", "#ecfdf5"] },
        { id: "ta_kat_tr", weapon: "★ Katana", skin: "Godblade", type: "katana", rarity: "transcendent", basePrice: 7800000000000.0, pattern: "fade", palette: ["#ff3df0", "#fde047", "#ffffff"] },
        { id: "ta_lmg_tr", weapon: "Negev", skin: "Nova Torrent", type: "lmg", rarity: "transcendent", basePrice: 7500000000000.0, pattern: "circuit", palette: ["#4c1d95", "#ff3df0", "#00e5ff"] },
        { id: "ta_rev_tr", weapon: "R8 Revolver", skin: "Crown Decree", type: "revolver", rarity: "transcendent", basePrice: 7400000000000.0, pattern: "geo", palette: ["#ff3df0", "#facc15", "#e879f9"] },
        { id: "ta_gloves_tr", weapon: "★ Sport Gloves", skin: "Astral Hands", type: "gloves", rarity: "transcendent", basePrice: 7200000000000.0, pattern: "doppler", palette: ["#ff3df0", "#00e5ff", "#ffffff"] },
        { id: "sec_t3", weapon: "★ Karambit", skin: "ABSOLUTE ZERO", type: "karambit", rarity: "secret", basePrice: 380000000000000.0, pattern: "doppler", palette: ["#ffffff", "#ff3df0", "#00e5ff"] },
      ],
    },
    {
      id: "t_godhead",
      section: "transcendent",
      name: "Creator's Throne",
      series: "Transcendent #04",
      tag: "FINAL ✺",
      price: 20000000000000.0,
      accent: "#fde047",
      description: "The final vault in Caseforge — 94% pure Transcendent ✺ gods!",
      odds: { primordial: 0.06, transcendent: 0.94 },
      items: [
        { id: "tg_kat_pr", weapon: "★ Katana", skin: "First Light", type: "katana", rarity: "primordial", basePrice: 13500000000000.0, pattern: "fade", palette: ["#00ffa3", "#fde047", "#ffffff"] },
        { id: "tg_scythe_tr", weapon: "★ Scythe", skin: "Creation's End", type: "scythe", rarity: "transcendent", basePrice: 22500000000000.0, pattern: "doppler", palette: ["#ff3df0", "#fde047", "#00e5ff"] },
        { id: "tg_kat_tr", weapon: "★ Katana", skin: "Zenith Supreme", type: "katana", rarity: "transcendent", basePrice: 23500000000000.0, pattern: "fade", palette: ["#ffffff", "#ff3df0", "#fde047"] },
        { id: "tg_awp_tr", weapon: "AWP", skin: "Final Word", type: "sniper", rarity: "transcendent", basePrice: 21500000000000.0, pattern: "circuit", palette: ["#3b0764", "#ff3df0", "#facc15"] },
        { id: "tg_bfly_tr", weapon: "★ Butterfly Knife", skin: "Divine Wing", type: "butterfly", rarity: "transcendent", basePrice: 22000000000000.0, pattern: "fade", palette: ["#00e5ff", "#ff3df0", "#fde047"] },
        { id: "sec_t4", weapon: "★ Katana", skin: "THE CREATOR", type: "katana", rarity: "secret", basePrice: 1000000000000000.0, pattern: "fade", palette: ["#ffffff", "#ff3df0", "#fde047"] },
      ],
    },
  ];

  function getCrateOddsEntries(crate) {
    return Object.entries(crate.odds)
      .filter(([key, prob]) => prob > 0 && !RARITIES[key].hidden)
      .sort(([a], [b]) => RARITIES[b].order - RARITIES[a].order);
  }

  function getVisibleItems(crate) {
    return crate.items.filter((i) => !RARITIES[i.rarity].hidden);
  }

  function pickRarityForCrate(crate) {
    const r = Math.random();
    let acc = 0;
    const entries = Object.entries(crate.odds);
    for (const [key, prob] of entries) {
      acc += prob;
      if (r <= acc) return key;
    }
    return entries[0][0];
  }

  function pickWear(wearLuckLevel = 0) {
    const bonus = Math.min(0.25, wearLuckLevel * 0.05);
    const chances = WEAR_TIERS.map((t) => t.chance);
    // Shift probability away from BS/WW into FN/MW
    const takeBS = Math.min(chances[4] - 0.02, bonus * 0.6);
    const takeWW = Math.min(chances[3] - 0.02, bonus * 0.4);
    chances[4] -= takeBS;
    chances[3] -= takeWW;
    chances[0] += (takeBS + takeWW) * 0.42;
    chances[1] += (takeBS + takeWW) * 0.58;

    const r = Math.random();
    let acc = 0;
    for (let i = 0; i < WEAR_TIERS.length; i++) {
      acc += chances[i];
      if (r <= acc) {
        const tier = WEAR_TIERS[i];
        const span = tier.max - tier.min;
        const floatVal = tier.min + Math.random() * span;
        return { ...tier, float: Number(floatVal.toFixed(6)) };
      }
    }
    const fallback = WEAR_TIERS[2];
    return { ...fallback, float: Number((fallback.min + Math.random() * (fallback.max - fallback.min)).toFixed(6)) };
  }

  function pickFinish(finishLuckLevel = 0) {
    const specialBase = 0.11; // sum of non-standard finish chances
    const bonusChance = Math.min(0.32, finishLuckLevel * 0.04);
    const scale = (specialBase + bonusChance) / specialBase;

    const r = Math.random();
    let acc = 0;
    for (let i = 1; i < FINISHES.length; i++) {
      acc += FINISHES[i].chance * scale;
      if (r <= acc) return FINISHES[i];
    }
    return FINISHES[0];
  }

  function getFinishById(id) {
    return FINISHES.find((f) => f.id === id) || FINISHES[0];
  }

  function calculateValue(basePrice, wear, isStatTrak, finishObj, durabilityMult = 1) {
    const lowFloatBonus = wear.float < 0.01 ? 1.25 : wear.float < 0.03 ? 1.1 : 1.0;
    const finishMult = finishObj ? finishObj.mult : 1.0;
    const raw = basePrice * HARDCORE_PAYOUT_SCALE * wear.mult * lowFloatBonus * (isStatTrak ? STATTRAK_MULT : 1) * finishMult * durabilityMult;
    return Math.max(0.05, Number(raw.toFixed(2)));
  }

  function getItemChanceInCrate(crate, item) {
    if (item.rarity === "secret") return SECRET_DROP_CHANCE;
    const rarityProb = crate.odds[item.rarity] || 0;
    const count = crate.items.filter((i) => i.rarity === item.rarity).length || 1;
    return rarityProb / count;
  }

  function rollItem(crate, options = {}) {
    const secretPool = crate.items.filter((it) => it.rarity === "secret");
    const secretChance = SECRET_DROP_CHANCE * (options.secretMult || 1);
    const isSecretRoll = !options.disableSecret && secretPool.length > 0 && Math.random() < secretChance;

    let chosen;
    if (isSecretRoll) {
      chosen = secretPool[Math.floor(Math.random() * secretPool.length)];
    } else {
      const rarityId = pickRarityForCrate(crate);
      const pool = crate.items.filter((it) => it.rarity === rarityId);
      chosen = pool[Math.floor(Math.random() * pool.length)] || getVisibleItems(crate)[0];
    }

    const wear = pickWear(options.wearLuckLevel || 0);
    const dur = pickDurability(options.durabilityLuckLevel || 0);
    const statTrakChance = STATTRAK_CHANCE + (options.statTrakLuckLevel || 0) * 0.03 + (options.bonusStatTrakChance || 0);
    const isStatTrak = Math.random() < statTrakChance;
    const finish = isSecretRoll ? FINISHES[0] : pickFinish((options.finishLuckLevel || 0) + (options.bonusFinishLuck || 0));
    const patternSeed = Math.floor(Math.random() * 1000);
    let value = calculateValue(chosen.basePrice, wear, isStatTrak, finish, dur.mult);
    if (options.valueMult) value = Number((value * options.valueMult).toFixed(2));
    if (options.prismaticMult && ["holo", "diamond", "rainbow", "cosmic"].includes(finish.id)) {
      value = Number((value * options.prismaticMult).toFixed(2));
    }

    const uid = "itm_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);

    return {
      uid,
      itemId: chosen.id,
      crateId: crate.id,
      crateName: crate.name,
      weapon: chosen.weapon,
      skin: chosen.skin,
      type: chosen.type,
      rarity: chosen.rarity,
      pattern: chosen.pattern,
      palette: chosen.palette,
      wearId: wear.id,
      wearName: wear.name,
      float: wear.float,
      durability: dur.durability,
      durabilityMult: dur.mult,
      durabilityLabel: dur.label,
      durabilityColor: dur.color,
      patternSeed,
      statTrak: isStatTrak,
      finishId: finish.id,
      finishName: finish.name,
      finishBadge: finish.badge,
      finishColor: finish.color,
      value,
      locked: false,
      obtainedAt: Date.now(),
    };
  }

  function pickDisplayTile(crate) {
    if (Math.random() < SECRET_REEL_TEASER_CHANCE) {
      return {
        isSecretMystery: true,
        rarity: "secret",
        weapon: "??? SECRET ???",
        skin: "Classified Anomaly",
        type: "secret_mystery",
        palette: ["#1e1b4b", "#ff2e97", "#22d3ee"],
      };
    }

    const rarityId = pickRarityForCrate(crate);
    if (rarityId === "legendary") {
      return {
        isMysterySpecial: true,
        rarity: "legendary",
        weapon: "★ Legendary Item ★",
        skin: "Mystery Drop",
        type: "mystery",
        palette: ["#78350f", "#ffd700", "#fef08a"],
      };
    }
    const pool = crate.items.filter((it) => it.rarity === rarityId);
    const chosen = pool[Math.floor(Math.random() * pool.length)] || getVisibleItems(crate)[0];
    return {
      isMysterySpecial: false,
      rarity: chosen.rarity,
      weapon: chosen.weapon,
      skin: chosen.skin,
      type: chosen.type,
      pattern: chosen.pattern,
      palette: chosen.palette,
      itemId: chosen.id,
    };
  }

  // 4 Full Switchable Skill Trees (62 cash-powered nodes!)
  // Preserves all legacy node IDs (core, l1..l6, w1..w6, r1..r6) for save compatibility.
  const SKILL_TREES_META = [
    { id: "luck", name: "Fortune Tree", icon: "🍀", color: "#38bdf8", subtitle: "Luck, Finishes, Secrets & Multi-Drops" },
    { id: "wealth", name: "Empire Tree", icon: "💰", color: "#facc15", subtitle: "Sell Payouts, Discounts & Global Cash" },
    { id: "combat", name: "Warfare Tree", icon: "⚔️", color: "#f87171", subtitle: "Shooting Range, Dungeon DPS & Crits" },
    { id: "alchemy", name: "Alchemy Tree", icon: "⚒️", color: "#c084fc", subtitle: "Forge Odds, Runes, Trade-Ups & Automation" },
  ];

  const SKILL_TREE = [
    // Shared Origin (auto-unlocked in every tree)
    { id: "core", tree: "all", branch: "core", name: "Core Origin", icon: "◈", cost: 0, requires: [], x: 450, y: 52, desc: "Starting root — unlocks all 4 specialized Skill Trees!" },

    // ===== TREE 1: FORTUNE TREE (15 nodes) =====
    { id: "l1", tree: "luck", branch: "luck", name: "Lucky Coin", icon: "🍀", cost: 15, requires: ["core"], x: 450, y: 125, desc: "+4% Finish Luck bonus on every crate roll." },
    { id: "l2", tree: "luck", branch: "luck", name: "Gloss Finish", icon: "✨", cost: 120, requires: ["l1"], x: 260, y: 195, desc: "+6% special Finish chance & shinier odds." },
    { id: "l7", tree: "luck", branch: "luck", name: "Double Echo", icon: "📦", cost: 280, requires: ["l1"], x: 640, y: 195, desc: "+4% extra Double Drop chance on every spin!" },
    { id: "l3", tree: "luck", branch: "luck", name: "Prismatic Eye", icon: "💎", cost: 1200, requires: ["l2"], x: 165, y: 275, desc: "+20% value on Holo, Diamond, Rainbow & Cosmic skins." },
    { id: "l8", tree: "luck", branch: "luck", name: "Mint Inspector", icon: "🧼", cost: 2200, requires: ["l2"], x: 355, y: 275, desc: "+2 extra Wear Calibrator levels (more Factory New!)." },
    { id: "l9", tree: "luck", branch: "luck", name: "Mirror Polish", icon: "🛠️", cost: 3400, requires: ["l7"], x: 545, y: 275, desc: "+2 extra Durability Polisher levels on every drop." },
    { id: "l10", tree: "luck", branch: "luck", name: "Twin Fate", icon: "🎲", cost: 8500, requires: ["l7"], x: 735, y: 275, desc: "+6% Double Drop & +3% Triple Drop chance!" },
    { id: "l4", tree: "luck", branch: "luck", name: "StatTrak™ Surge", icon: "🔢", cost: 15000, requires: ["l3"], x: 165, y: 360, desc: "+8% StatTrak™ chance on every pull." },
    { id: "l11", tree: "luck", branch: "luck", name: "Rainbow Prism", icon: "🌈", cost: 55000, requires: ["l8", "l9"], x: 450, y: 360, desc: "+35% value on Holo, Diamond, Rainbow & Cosmic finishes." },
    { id: "l5", tree: "luck", branch: "luck", name: "Secret Whisper", icon: "⚠", cost: 250000, requires: ["l4"], x: 260, y: 430, desc: "DOUBLES hidden Secret weapon discovery rate (2×)!" },
    { id: "l12", tree: "luck", branch: "luck", name: "Triple Cascade", icon: "🌟", cost: 850000, requires: ["l10"], x: 690, y: 430, desc: "+6% Triple Drop chance on every crate open!" },
    { id: "l6", tree: "luck", branch: "luck", name: "Celestial Blessing", icon: "✧", cost: 10000000, requires: ["l5", "l11"], x: 350, y: 500, desc: "+10% Finish Luck & +25% bonus value on all pulls." },
    { id: "l13", tree: "luck", branch: "luck", name: "Void Radar", icon: "👁️", cost: 85000000, requires: ["l5"], x: 145, y: 500, desc: "DOUBLES Secret rate again (4× stacked with Whisper)!" },
    { id: "l14", tree: "luck", branch: "luck", name: "Crown of Luck", icon: "❂", cost: 5000000000, requires: ["l11", "l12"], x: 610, y: 500, desc: "+40% value on ALL newly unboxed weapons!" },
    { id: "l15", tree: "luck", branch: "luck", name: "Absolute Destiny", icon: "✴", cost: 1500000000000, requires: ["l6", "l14"], x: 450, y: 540, desc: "×2.00 value on ALL pulls + 2× Secret chance!" },

    // ===== TREE 2: EMPIRE TREE (15 nodes) =====
    { id: "w1", tree: "wealth", branch: "wealth", name: "Hustler", icon: "💵", cost: 10, requires: ["core"], x: 450, y: 125, desc: "+10% sell payout on every weapon." },
    { id: "w2", tree: "wealth", branch: "wealth", name: "Bulk Buyer", icon: "🏷️", cost: 90, requires: ["w1"], x: 260, y: 195, desc: "-8% lower crate prices across ALL cases!" },
    { id: "w3", tree: "wealth", branch: "wealth", name: "Appraisal Pro", icon: "🛠️", cost: 950, requires: ["w1"], x: 640, y: 195, desc: "+15% extra Durability multiplier value." },
    { id: "w7", tree: "wealth", branch: "wealth", name: "Black Market", icon: "🕵️", cost: 1800, requires: ["w2"], x: 165, y: 275, desc: "+15% sell payout on every weapon." },
    { id: "w8", tree: "wealth", branch: "wealth", name: "Synergy Bank", icon: "📊", cost: 4200, requires: ["w2"], x: 355, y: 275, desc: "+5% stronger Synergy Upgrade Discount cap!" },
    { id: "w9", tree: "wealth", branch: "wealth", name: "Trophy Broker", icon: "🏆", cost: 5600, requires: ["w3"], x: 545, y: 275, desc: "+50% cash from all Achievements!" },
    { id: "w4", tree: "wealth", branch: "wealth", name: "Tycoon Margin", icon: "💰", cost: 12000, requires: ["w8", "w9"], x: 450, y: 360, desc: "+20% sell payout on every weapon." },
    { id: "w10", tree: "wealth", branch: "wealth", name: "Diamond Vault", icon: "🏦", cost: 35000, requires: ["w3"], x: 735, y: 275, desc: "+25% Durability bonus value on high-durability guns." },
    { id: "w5", tree: "wealth", branch: "wealth", name: "Whale Discount", icon: "📉", cost: 200000, requires: ["w7", "w4"], x: 250, y: 430, desc: "-12% lower crate prices across ALL cases!" },
    { id: "w11", tree: "wealth", branch: "wealth", name: "Cartel Tax", icon: "⚖️", cost: 650000, requires: ["w4", "w10"], x: 650, y: 430, desc: "+35% sell payout on every weapon." },
    { id: "w6", tree: "wealth", branch: "wealth", name: "Infinite Ledger", icon: "👑", cost: 8000000, requires: ["w5"], x: 300, y: 500, desc: "+35% global cash multiplier (sells + Range + Ach)." },
    { id: "w12", tree: "wealth", branch: "wealth", name: "Syndicate Rebate", icon: "🧾", cost: 55000000, requires: ["w5"], x: 135, y: 500, desc: "-10% EXTRA case discount across every collection!" },
    { id: "w13", tree: "wealth", branch: "wealth", name: "Golden Monopoly", icon: "🏛️", cost: 450000000, requires: ["w11"], x: 620, y: 500, desc: "×1.50 global cash multiplier on ALL earnings!" },
    { id: "w14", tree: "wealth", branch: "wealth", name: "Cosmic Reserve", icon: "♾", cost: 12000000000, requires: ["w6", "w13"], x: 450, y: 540, desc: "×2.00 global cash multiplier — pushes into Qa/Qn/Dc!" },

    // ===== TREE 3: WARFARE TREE (16 nodes) =====
    { id: "r1", tree: "combat", branch: "combat", name: "Quick Hands", icon: "⚡", cost: 20, requires: ["core"], x: 450, y: 125, desc: "+15% Shooting Range & Dungeon attack speed." },
    { id: "r2", tree: "combat", branch: "combat", name: "Sharp Blades", icon: "🗡️", cost: 150, requires: ["r1"], x: 245, y: 195, desc: "+45% Melee/Knife DPS on Range & Dungeon!" },
    { id: "r3", tree: "combat", branch: "combat", name: "Hollow Points", icon: "🔫", cost: 1500, requires: ["r1"], x: 655, y: 195, desc: "+30% Rifle, LMG, SMG & Crossbow DPS." },
    { id: "r7", tree: "combat", branch: "combat", name: "Blood Rush", icon: "🩸", cost: 2400, requires: ["r2"], x: 150, y: 275, desc: "+25% Dungeon weapon DPS & +20% monster cash!" },
    { id: "r8", tree: "combat", branch: "combat", name: "Bounty Blades", icon: "💸", cost: 6800, requires: ["r2"], x: 350, y: 275, desc: "+35% Range passive cash when using knives!" },
    { id: "r9", tree: "combat", branch: "combat", name: "Armor Piercer", icon: "🛡️", cost: 9200, requires: ["r3"], x: 550, y: 275, desc: "+35% damage vs Dungeon Bosses & Elites!" },
    { id: "r4", tree: "combat", branch: "combat", name: "Eagle Eye", icon: "🎯", cost: 18000, requires: ["r8", "r9"], x: 450, y: 360, desc: "+10% Crit chance & +0.5× Crit damage!" },
    { id: "r10", tree: "combat", branch: "combat", name: "Heavy Shells", icon: "💥", cost: 28000, requires: ["r3"], x: 750, y: 275, desc: "+40% Shotgun, Sniper & Revolver DPS!" },
    { id: "r11", tree: "combat", branch: "combat", name: "Boss Slayer", icon: "🐉", cost: 120000, requires: ["r7", "r4"], x: 250, y: 430, desc: "+60% Dungeon cash drops on every kill!" },
    { id: "r5", tree: "combat", branch: "combat", name: "Overclocked Squad", icon: "🔥", cost: 300000, requires: ["r4", "r10"], x: 650, y: 430, desc: "+30% Range speed & +25% Range cash payout." },
    { id: "r12", tree: "combat", branch: "combat", name: "Warlord Aura", icon: "⚔️", cost: 2400000, requires: ["r11"], x: 145, y: 500, desc: "+85% ALL Dungeon weapon DPS!" },
    { id: "r6", tree: "combat", branch: "combat", name: "Apex Armory", icon: "✦", cost: 12000000, requires: ["r5"], x: 620, y: 500, desc: "+60% ALL Shooting Range & Dungeon DPS!" },
    { id: "r13", tree: "combat", branch: "combat", name: "Deadeye Protocol", icon: "☄️", cost: 90000000, requires: ["r11", "r5"], x: 350, y: 500, desc: "+15% Crit chance & +1.0× Crit multiplier!" },
    { id: "r14", tree: "combat", branch: "combat", name: "Godslayer Core", icon: "✴", cost: 8000000000, requires: ["r12", "r6", "r13"], x: 450, y: 540, desc: "×2.00 Dungeon & Range DPS + ×1.75 Dungeon Cash!" },

    // ===== TREE 4: ALCHEMY TREE (14 nodes — Forge, Runes, Trade-Ups & Speed) =====
    { id: "a1", tree: "alchemy", branch: "alchemy", name: "Hot Anvil", icon: "⚒️", cost: 30, requires: ["core"], x: 450, y: 125, desc: "-10% Forge rolling & engraving cost." },
    { id: "a2", tree: "alchemy", branch: "alchemy", name: "Spark Flux", icon: "🔥", cost: 240, requires: ["a1"], x: 255, y: 195, desc: "+25% higher Tier 3/4 modifier roll weight!" },
    { id: "a3", tree: "alchemy", branch: "alchemy", name: "Rune Scribe", icon: "🔮", cost: 360, requires: ["a1"], x: 645, y: 195, desc: "-10% cheaper Rune Altar rolls!" },
    { id: "a4", tree: "alchemy", branch: "alchemy", name: "Steel Temper", icon: "🛡️", cost: 2800, requires: ["a2"], x: 165, y: 275, desc: "+15% extra Forge modifier bonus value!" },
    { id: "a5", tree: "alchemy", branch: "alchemy", name: "Alchemist Seal", icon: "⚗️", cost: 5200, requires: ["a2"], x: 355, y: 275, desc: "+15% extra value on Trade-Up Contract outputs." },
    { id: "a6", tree: "alchemy", branch: "alchemy", name: "Mana Prism", icon: "💎", cost: 7400, requires: ["a3"], x: 545, y: 275, desc: "+10% stronger effect on ALL owned Runes!" },
    { id: "a7", tree: "alchemy", branch: "alchemy", name: "Clockwork Reel", icon: "⏱️", cost: 11000, requires: ["a3"], x: 735, y: 275, desc: "20% faster Auto-Roll spin interval!" },
    { id: "a8", tree: "alchemy", branch: "alchemy", name: "Dragon Bellows", icon: "🐉", cost: 65000, requires: ["a4", "a5"], x: 300, y: 360, desc: "-15% Forge cost & +40% Tier 3/4 roll weight!" },
    { id: "a9", tree: "alchemy", branch: "alchemy", name: "Eldritch Echo", icon: "✧", cost: 140000, requires: ["a6", "a7"], x: 600, y: 360, desc: "-15% Rune Altar cost & +15% Rune power!" },
    { id: "a10", tree: "alchemy", branch: "alchemy", name: "Grand Smith", icon: "👑", cost: 1800000, requires: ["a8"], x: 255, y: 450, desc: "+35% Forge modifier bonus multiplier!" },
    { id: "a11", tree: "alchemy", branch: "alchemy", name: "Arcane Tide", icon: "🌊", cost: 4500000, requires: ["a9"], x: 645, y: 450, desc: "+25% stronger multiplier on ALL Runes!" },
    { id: "a12", tree: "alchemy", branch: "alchemy", name: "Philosopher Core", icon: "❂", cost: 250000000, requires: ["a10", "a11"], x: 450, y: 500, desc: "×1.40 Trade-Up output + ×1.30 global cash!" },
    { id: "a13", tree: "alchemy", branch: "alchemy", name: "Eternal Catalyst", icon: "✴", cost: 25000000000, requires: ["a12"], x: 450, y: 545, desc: "MASSIVE +50% Rune Power & +50% Forge Mod bonus!" },
  ];

  // Dungeon Monsters (free-to-enter monster clearing arena!)
  const DUNGEON_MONSTERS = [
    { id: "slime", name: "Cave Slime", icon: "🟢", color: "#22c55e", hpMult: 0.9, rewardMult: 0.9, dmgMult: 0.85 },
    { id: "goblin", name: "Scrap Goblin", icon: "👺", color: "#84cc16", hpMult: 1.0, rewardMult: 1.0, dmgMult: 1.0 },
    { id: "skeleton", name: "Bone Raider", icon: "💀", color: "#cbd5e1", hpMult: 1.12, rewardMult: 1.15, dmgMult: 1.1 },
    { id: "orc", name: "Iron Orc", icon: "👹", color: "#f97316", hpMult: 1.35, rewardMult: 1.3, dmgMult: 1.25 },
    { id: "wraith", name: "Void Wraith", icon: "👻", color: "#a855f7", hpMult: 1.25, rewardMult: 1.4, dmgMult: 1.35 },
    { id: "golem", name: "Magma Golem", icon: "🪨", color: "#ef4444", hpMult: 1.65, rewardMult: 1.65, dmgMult: 1.45 },
  ];

  const DUNGEON_BOSSES = [
    { id: "warden", name: "Iron Warden", icon: "🛡️", color: "#f59e0b", pattern: "cross" },
    { id: "hydra", name: "Shadow Hydra", icon: "🐉", color: "#a855f7", pattern: "fan" },
    { id: "lich", name: "Crimson Lich", icon: "👑", color: "#ef4444", pattern: "orb" },
    { id: "titan", name: "Astral Titan", icon: "✧", color: "#00e5ff", pattern: "ring" },
  ];

  // Seed benchmark rivals for local leaderboard (friends can add each other via Share Codes!)
  const DEFAULT_LEADERBOARD = [
    { id: "bot_1", username: "VortexKing", color: "#00e5ff", deepestFloor: 28, maxBalance: 14500000, isBot: true },
    { id: "bot_2", username: "NovaBlade", color: "#ffd700", deepestFloor: 19, maxBalance: 1250000, isBot: true },
    { id: "bot_3", username: "CryptRunner", color: "#a855f7", deepestFloor: 14, maxBalance: 185000, isBot: true },
    { id: "bot_4", username: "RustyPistol", color: "#22c55e", deepestFloor: 8, maxBalance: 12400, isBot: true },
    { id: "bot_5", username: "CaseRookie", color: "#9ca3af", deepestFloor: 3, maxBalance: 420, isBot: true },
  ];

  function spawnDungeonEnemy(floor, waveIdx, isBoss) {
    // HARDCORE Dungeon scaling — rewards smarter movement, cover, pickups & stronger guns!
    const floorScale = Math.pow(1.54, floor - 1);
    const baseHp = 38 * floorScale;
    const baseReward = 2.15 * Math.pow(1.52, floor - 1);
    const baseDmg = 9 * Math.pow(1.24, floor - 1);

    if (isBoss) {
      const boss = DUNGEON_BOSSES[Math.floor((floor / 5 - 1) % DUNGEON_BOSSES.length)];
      return {
        name: `BOSS: ${boss.name}`,
        bossId: boss.id,
        bossPattern: boss.pattern,
        icon: boss.icon,
        color: boss.color,
        isBoss: true,
        maxHp: Math.round(baseHp * 4.4),
        hp: Math.round(baseHp * 4.4),
        reward: Number((baseReward * 5.8).toFixed(2)),
        dmg: Math.round(baseDmg * 1.6),
      };
    }

    const poolMax = Math.min(DUNGEON_MONSTERS.length, 2 + Math.floor(floor / 2));
    const m = DUNGEON_MONSTERS[Math.floor(Math.random() * poolMax)];
    return {
      name: m.name,
      icon: m.icon,
      color: m.color,
      isBoss: false,
      maxHp: Math.round(baseHp * m.hpMult),
      hp: Math.round(baseHp * m.hpMult),
      reward: Number((baseReward * m.rewardMult).toFixed(2)),
      dmg: Math.round(baseDmg * m.dmgMult),
    };
  }

  // 24 Boosted Single-Slot Forge Modifiers (1 stronger modifier per weapon!)
  const FORGE_MAX_MODS = 1;
  const FORGE_MODIFIERS = [
    // Tier 1 (Gray / Green)
    { id: "polished", name: "Polished", tier: 1, color: "#9ca3af", bonus: 0.25, weight: 14 },
    { id: "balanced", name: "Balanced", tier: 1, color: "#9ca3af", bonus: 0.35, weight: 13 },
    { id: "oiled", name: "Oiled", tier: 1, color: "#22c55e", bonus: 0.45, weight: 12 },
    { id: "tuned", name: "Tuned", tier: 1, color: "#22c55e", bonus: 0.55, weight: 11 },
    { id: "reinforced", name: "Reinforced", tier: 1, color: "#22c55e", bonus: 0.65, weight: 10 },
    { id: "sharp", name: "Sharp", tier: 1, color: "#4ade80", bonus: 0.78, weight: 10 },
    // Tier 2 (Blue)
    { id: "masterwork", name: "Masterwork", tier: 2, color: "#3b82f6", bonus: 0.95, weight: 8 },
    { id: "carbonized", name: "Carbonized", tier: 2, color: "#3b82f6", bonus: 1.15, weight: 8 },
    { id: "suppressed", name: "Suppressed", tier: 2, color: "#38bdf8", bonus: 1.35, weight: 7 },
    { id: "overclocked", name: "Overclocked", tier: 2, color: "#38bdf8", bonus: 1.60, weight: 7 },
    { id: "cryo", name: "Cryo-Cooled", tier: 2, color: "#0ea5e9", bonus: 1.85, weight: 6 },
    { id: "tungsten", name: "Tungsten", tier: 2, color: "#60a5fa", bonus: 2.15, weight: 6 },
    // Tier 3 (Purple / Orange)
    { id: "vampiric", name: "Vampiric", tier: 3, color: "#a855f7", bonus: 2.55, weight: 5 },
    { id: "plasma", name: "Plasma-Infused", tier: 3, color: "#a855f7", bonus: 3.00, weight: 4.5 },
    { id: "shadow", name: "Shadow-Forged", tier: 3, color: "#c084fc", bonus: 3.50, weight: 4 },
    { id: "volcanic", name: "Volcanic", tier: 3, color: "#ff5722", bonus: 4.10, weight: 3.5 },
    { id: "quantum", name: "Quantum", tier: 3, color: "#f97316", bonus: 4.80, weight: 3 },
    { id: "dragoncore", name: "Dragon-Core", tier: 3, color: "#ef4444", bonus: 5.60, weight: 2.5 },
    // Tier 4 (Gold / Cyan / Magenta)
    { id: "astral", name: "Astral", tier: 4, color: "#ffd700", bonus: 6.50, weight: 1.8 },
    { id: "prismatic", name: "Prismatic", tier: 4, color: "#facc15", bonus: 7.50, weight: 1.4 },
    { id: "eternal", name: "Eternal", tier: 4, color: "#00e5ff", bonus: 8.80, weight: 1.1 },
    { id: "primordial_m", name: "Primordial", tier: 4, color: "#00ffa3", bonus: 10.20, weight: 0.8 },
    { id: "transcend_m", name: "Transcendent", tier: 4, color: "#ff3df0", bonus: 12.00, weight: 0.55 },
    { id: "omnipotent", name: "Omnipotent", tier: 4, color: "#fde047", bonus: 15.00, weight: 0.35 },
  ];

  function pickRandomModifier(excludeIds = [], luckMult = 1.0) {
    const pool = FORGE_MODIFIERS.filter((m) => !excludeIds.includes(m.id));
    if (!pool.length) return null;
    const weighted = pool.map((m) => ({
      m,
      w: m.weight * (m.tier >= 3 ? luckMult : 1.0) * (m.tier === 4 ? 1 + (luckMult - 1) * 0.6 : 1.0),
    }));
    const total = weighted.reduce((s, e) => s + e.w, 0);
    let r = Math.random() * total;
    for (const e of weighted) {
      r -= e.w;
      if (r <= 0) return e.m;
    }
    return pool[pool.length - 1];
  }

  function getModifierById(id) {
    return FORGE_MODIFIERS.find((m) => m.id === id) || null;
  }

  function getModifiersMult(item) {
    // 1 single active modifier per weapon (pick best if legacy save had multiple)
    const mods = Array.isArray(item.modifiers) ? item.modifiers : [];
    let best = 0;
    for (const id of mods) {
      const m = getModifierById(id);
      if (m && m.bonus > best) best = m.bonus;
    }
    return 1 + best;
  }

  // 4 Exclusive Rune Altars — each altar rolls ONLY its own 8 unique runes (32 total)!
  // Balanced ADDITIVE stacking: each stat in `mults` is a decimal bonus per copy (e.g. 0.008 = +0.8% per copy).
  const RUNE_ALTARS = [
    { id: "basic", name: "Stone Altar", cost: 30, color: "#9ca3af", desc: "8 exclusive starter runes — Cash, Range, Dungeon Loot & early utility.", weights: { common: 60, uncommon: 40 } },
    { id: "mystic", name: "Mystic Altar", cost: 1200, color: "#3b82f6", desc: "8 exclusive Mystic runes — Double Drop, Crit DMG, Luck & Trade-Ups.", weights: { uncommon: 38, rare: 62 } },
    { id: "ascended", name: "Ascended Altar", cost: 65000, color: "#a855f7", desc: "8 exclusive Ascended runes — Forge Power, Crypt Loot, Secret & Melee.", weights: { rare: 25, epic: 75 } },
    { id: "cosmic", name: "Cosmic Altar", cost: 5000000, color: "#00e5ff", desc: "8 exclusive Cosmic runes — Triple Drop, Titan Crit DMG & Astral Forge!", weights: { legendary: 52, mythic: 48 } },
  ];

  // Each bonus in `mults` is additive per copy (slightly buffed, strictly bounded — NO exponential explosion!)
  const RUNES = [
    // ===== STONE ALTAR (8 exclusive starter runes) =====
    { id: "r_copper", altar: "basic", name: "Copper Coin", icon: "🪙", rarity: "common", color: "#9ca3af", max: 25, mults: { cash: 0.003, sell: 0.003 } },
    { id: "r_iron", altar: "basic", name: "Iron Edge", icon: "⚔️", rarity: "common", color: "#9ca3af", max: 25, mults: { dmg: 0.0045, speed: 0.0025 } },
    { id: "r_spark", altar: "basic", name: "Spark Stone", icon: "⚡", rarity: "common", color: "#9ca3af", max: 25, mults: { speed: 0.003, cash: 0.0025 } },
    { id: "r_tin", altar: "basic", name: "Tin Scope", icon: "🎯", rarity: "common", color: "#9ca3af", max: 25, mults: { crit: 0.0025, critDmg: 0.004, range: 0.003 } },
    { id: "r_anvil_s", altar: "basic", name: "Rusty Anvil", icon: "🔨", rarity: "common", color: "#9ca3af", max: 25, mults: { forge: 0.004, forgeLuck: 0.0035, sell: 0.002 } },
    { id: "r_pebble", altar: "basic", name: "Lucky Pebble", icon: "🪨", rarity: "uncommon", color: "#22c55e", max: 20, mults: { sell: 0.0035, dur: 0.003, double: 0.0006 } },
    { id: "r_moss", altar: "basic", name: "Moss Ledger", icon: "💵", rarity: "uncommon", color: "#22c55e", max: 20, mults: { cash: 0.0035, sell: 0.004, dur: 0.003, ach: 0.005 } },
    { id: "r_badge", altar: "basic", name: "Field Badge", icon: "🛡️", rarity: "uncommon", color: "#22c55e", max: 20, mults: { dloot: 0.005, dmg: 0.0035, range: 0.004 } },

    // ===== MYSTIC ALTAR (8 exclusive mid-tier runes) =====
    { id: "r_clover", altar: "mystic", name: "Clover Sigil", icon: "🍀", rarity: "uncommon", color: "#22c55e", max: 20, mults: { cash: 0.0045, luck: 0.0045, ach: 0.006 } },
    { id: "r_viper", altar: "mystic", name: "Viper Fang", icon: "🐍", rarity: "uncommon", color: "#22c55e", max: 20, mults: { dmg: 0.006, crit: 0.003, melee: 0.0075 } },
    { id: "r_dice", altar: "mystic", name: "Twin Dice", icon: "🎲", rarity: "uncommon", color: "#22c55e", max: 20, mults: { double: 0.0012, luck: 0.004, cash: 0.003 } },
    { id: "r_wind", altar: "mystic", name: "Gale Glyph", icon: "🌪️", rarity: "rare", color: "#3b82f6", max: 18, mults: { speed: 0.0045, dmg: 0.0045, cash: 0.003, range: 0.005 } },
    { id: "r_sapphire", altar: "mystic", name: "Sapphire Eye", icon: "🔷", rarity: "rare", color: "#3b82f6", max: 18, mults: { luck: 0.006, st: 0.0045, cash: 0.0045, tradeup: 0.004 } },
    { id: "r_frost", altar: "mystic", name: "Frost Core", icon: "❄️", rarity: "rare", color: "#3b82f6", max: 18, mults: { dmg: 0.0075, crit: 0.0045, speed: 0.0035, critDmg: 0.006 } },
    { id: "r_ruby", altar: "mystic", name: "Ruby Fang", icon: "♦️", rarity: "rare", color: "#3b82f6", max: 18, mults: { critDmg: 0.008, dloot: 0.006, melee: 0.006 } },
    { id: "r_stamp", altar: "mystic", name: "Merchant Stamp", icon: "📜", rarity: "rare", color: "#3b82f6", max: 18, mults: { sell: 0.006, tradeup: 0.006, ach: 0.008, disc: 0.0015 } },

    // ===== ASCENDED ALTAR (8 exclusive high-tier runes) =====
    { id: "r_tide", altar: "ascended", name: "Tidal Vault", icon: "🌊", rarity: "rare", color: "#3b82f6", max: 15, mults: { cash: 0.0075, sell: 0.0075, disc: 0.0025, range: 0.006 } },
    { id: "r_crypt", altar: "ascended", name: "Crypt Key", icon: "🗝️", rarity: "rare", color: "#3b82f6", max: 15, mults: { dloot: 0.012, dmg: 0.007, critDmg: 0.008, cash: 0.005 } },
    { id: "r_void", altar: "ascended", name: "Void Shard", icon: "🟣", rarity: "epic", color: "#a855f7", max: 15, mults: { cash: 0.009, dmg: 0.009, luck: 0.006, double: 0.0015 } },
    { id: "r_phantom", altar: "ascended", name: "Phantom Blade", icon: "🗡️", rarity: "epic", color: "#a855f7", max: 15, mults: { melee: 0.013, dmg: 0.009, crit: 0.006, speed: 0.0045 } },
    { id: "r_oracle", altar: "ascended", name: "Oracle Prism", icon: "🔮", rarity: "epic", color: "#a855f7", max: 15, mults: { sell: 0.010, st: 0.0075, secret: 0.009, cash: 0.0075 } },
    { id: "r_obsidian", altar: "ascended", name: "Obsidian Seal", icon: "🛡️", rarity: "epic", color: "#a855f7", max: 15, mults: { dur: 0.009, sell: 0.0085, disc: 0.0035, dmg: 0.0075 } },
    { id: "r_molten", altar: "ascended", name: "Molten Sigil", icon: "🔥", rarity: "epic", color: "#a855f7", max: 15, mults: { forge: 0.012, forgeLuck: 0.010, critDmg: 0.010, dmg: 0.006 } },
    { id: "r_alchemy", altar: "ascended", name: "Alchemist Seal", icon: "⚗️", rarity: "epic", color: "#a855f7", max: 15, mults: { tradeup: 0.012, ach: 0.014, double: 0.0015, cash: 0.006 } },

    // ===== COSMIC ALTAR (8 exclusive endgame runes) =====
    { id: "r_midas", altar: "cosmic", name: "Midas Crown", icon: "👑", rarity: "legendary", color: "#ffd700", max: 10, mults: { cash: 0.018, sell: 0.017, disc: 0.005, dur: 0.009, ach: 0.020 } },
    { id: "r_solar", altar: "cosmic", name: "Solar Heart", icon: "☀️", rarity: "legendary", color: "#ffd700", max: 10, mults: { dmg: 0.018, speed: 0.009, crit: 0.009, cash: 0.015, range: 0.018 } },
    { id: "r_titan", altar: "cosmic", name: "Titan Relic", icon: "💥", rarity: "legendary", color: "#ffd700", max: 10, mults: { critDmg: 0.025, dloot: 0.025, melee: 0.020, dmg: 0.014 } },
    { id: "r_astral_f", altar: "cosmic", name: "Astral Forge", icon: "⚒️", rarity: "legendary", color: "#ffd700", max: 10, mults: { forge: 0.024, forgeLuck: 0.020, tradeup: 0.020, sell: 0.014 } },
    { id: "r_aether", altar: "cosmic", name: "Aether Core", icon: "✧", rarity: "mythic", color: "#00e5ff", max: 8, mults: { cash: 0.026, sell: 0.022, dmg: 0.021, luck: 0.015, secret: 0.018 } },
    { id: "r_chrono", altar: "cosmic", name: "Chrono Shard", icon: "♾", rarity: "mythic", color: "#60a5fa", max: 8, mults: { speed: 0.018, crit: 0.013, cash: 0.021, st: 0.015, dur: 0.013, range: 0.020 } },
    { id: "r_triad", altar: "cosmic", name: "Triad Prism", icon: "🌟", rarity: "mythic", color: "#c084fc", max: 8, mults: { double: 0.0035, triple: 0.0025, luck: 0.014, secret: 0.016, cash: 0.018 } },
    { id: "r_omega", altar: "cosmic", name: "Omega Singularity", icon: "✺", rarity: "mythic", color: "#ff3df0", max: 8, mults: { cash: 0.032, dmg: 0.026, speed: 0.015, sell: 0.025, crit: 0.012, critDmg: 0.022, st: 0.014 } },
  ];

  const RUNE_STAT_LABELS = {
    cash: "Cash",
    sell: "Sell",
    dmg: "DMG",
    speed: "Speed",
    crit: "Crit",
    critDmg: "Crit DMG",
    melee: "Melee",
    dloot: "Dungeon Loot",
    range: "Range Cash",
    luck: "Finish Luck",
    st: "StatTrak",
    dur: "Durability",
    secret: "Secret",
    double: "Double Drop",
    triple: "Triple Drop",
    forge: "Forge Power",
    forgeLuck: "Forge Luck",
    tradeup: "Trade-Up",
    ach: "Bounty",
    disc: "Crate Off",
  };

  function rollRune(altarId = "basic") {
    const altar = RUNE_ALTARS.find((a) => a.id === altarId) || RUNE_ALTARS[0];
    const altarRunes = RUNES.filter((rn) => rn.altar === altar.id);
    const entries = Object.entries(altar.weights);
    const total = entries.reduce((s, [, w]) => s + w, 0);
    let r = Math.random() * total;
    let rarity = entries[0][0];
    for (const [key, w] of entries) {
      r -= w;
      if (r <= 0) { rarity = key; break; }
    }
    const pool = altarRunes.filter((rn) => rn.rarity === rarity);
    const finalPool = pool.length ? pool : altarRunes;
    return finalPool[Math.floor(Math.random() * finalPool.length)] || RUNES[0];
  }

  function getRuneCost(rune, owned) {
    // Legacy helper kept safe
    return Math.round(30 * Math.pow(1.2, owned || 0));
  }

  // Achievements / Milestones (22 total!)
  const ACHIEVEMENTS = [
    { id: "open_1", name: "First Unbox", icon: "📦", desc: "Open your first crate.", reward: 5, target: 1, metric: (s) => s.stats.totalOpened },
    { id: "open_25", name: "Case Enthusiast", icon: "🎁", desc: "Open 25 crates.", reward: 40, target: 25, metric: (s) => s.stats.totalOpened },
    { id: "open_100", name: "Unbox Machine", icon: "⚙️", desc: "Open 100 crates.", reward: 350, target: 100, metric: (s) => s.stats.totalOpened },
    { id: "open_500", name: "Crate Addict", icon: "🔥", desc: "Open 500 crates.", reward: 5000, target: 500, metric: (s) => s.stats.totalOpened },
    { id: "pull_rare", name: "Blue Streak", icon: "🔷", desc: "Pull a Rare (Blue) weapon.", reward: 25, target: 1, metric: (s) => s.stats.rarityCounts.rare || 0 },
    { id: "pull_epic", name: "Violet Power", icon: "🟣", desc: "Pull an Epic (Purple) weapon.", reward: 250, target: 1, metric: (s) => s.stats.rarityCounts.epic || 0 },
    { id: "pull_legendary", name: "Golden Touch", icon: "★", desc: "Unbox a Legendary ★ knife or glove.", reward: 2500, target: 1, metric: (s) => s.stats.rarityCounts.legendary || 0 },
    { id: "pull_mythic", name: "Mythic Forged", icon: "✦", desc: "Unbox a Mythic ✦ weapon.", reward: 1200000, target: 1, metric: (s) => s.stats.rarityCounts.mythic || 0 },
    { id: "pull_celestial", name: "Ascended", icon: "✧", desc: "Unbox a Celestial ✧ masterpiece.", reward: 50000000, target: 1, metric: (s) => s.stats.rarityCounts.celestial || 0 },
    { id: "pull_primordial", name: "World Forger", icon: "❖", desc: "Unbox a Primordial ❖ relic.", reward: 2000000000, target: 1, metric: (s) => s.stats.rarityCounts.primordial || 0 },
    { id: "pull_transcendent", name: "Godhood", icon: "✺", desc: "Unbox a Transcendent ✺ masterpiece.", reward: 100000000000, target: 1, metric: (s) => s.stats.rarityCounts.transcendent || 0 },
    { id: "pull_omnipotent", name: "Sovereign Sun", icon: "❂", desc: "Unbox an Omnipotent ❂ weapon.", reward: 5000000000000, target: 1, metric: (s) => s.stats.rarityCounts.omnipotent || 0 },
    { id: "pull_eternal", name: "Time Weaver", icon: "♾", desc: "Unbox an Eternal ♾ relic.", reward: 250000000000000, target: 1, metric: (s) => s.stats.rarityCounts.eternal || 0 },
    { id: "pull_astral", name: "The Absolute", icon: "✴", desc: "Unbox an Absolute ✴ creation.", reward: 15000000000000000, target: 1, metric: (s) => s.stats.rarityCounts.astral || 0 },
    { id: "pull_secret", name: "??? Anomaly", icon: "⚠", desc: "Discover a hidden Secret weapon.", reward: 15000, target: 1, metric: (s) => s.stats.secretFound || 0 },
    { id: "upgrades_50", name: "Upgrade Mogul", icon: "🚀", desc: "Purchase 50 total upgrade levels.", reward: 250000, target: 50, metric: (s) => Object.values(s.upgrades || {}).reduce((a, b) => a + (Number(b) || 0), 0) },
    { id: "skills_25", name: "Grand Scholar", icon: "📜", desc: "Unlock 25 Skill Tree nodes across all trees.", reward: 5000000, target: 25, metric: (s) => Math.max(0, (s.skills || []).filter((id) => id !== "core").length) },
    { id: "range_100", name: "Target Practice", icon: "🎯", desc: "Fire 100 shots on the Shooting Range.", reward: 30, target: 100, metric: (s) => s.stats.rangeShots || 0 },
    { id: "range_1000", name: "Lead Rain", icon: "🔫", desc: "Fire 1,000 shots on the Shooting Range.", reward: 450, target: 1000, metric: (s) => s.stats.rangeShots || 0 },
    { id: "range_earned_1k", name: "Passive Empire", icon: "💵", desc: "Earn $1,000 from the Shooting Range.", reward: 600, target: 1000, metric: (s) => Math.floor(s.stats.rangeEarned || 0) },
    { id: "tradeup_1", name: "Blacksmith", icon: "⚒️", desc: "Complete your first Trade-Up Contract.", reward: 50, target: 1, metric: (s) => s.stats.tradeUps || 0 },
    { id: "tradeup_10", name: "Master Forger", icon: "🔨", desc: "Complete 10 Trade-Up Contracts.", reward: 850, target: 10, metric: (s) => s.stats.tradeUps || 0 },
    { id: "upgrades_10", name: "Tech Investor", icon: "⚡", desc: "Purchase 10 total upgrade levels.", reward: 200, target: 10, metric: (s) => Object.values(s.upgrades || {}).reduce((a, b) => a + (Number(b) || 0), 0) },
    { id: "skills_3", name: "Skill Apprentice", icon: "🌳", desc: "Unlock 3 Skill Tree nodes.", reward: 150, target: 3, metric: (s) => Math.max(0, (s.skills || []).filter((id) => id !== "core").length) },
    { id: "skills_10", name: "Skill Master", icon: "🌿", desc: "Unlock 10 Skill Tree nodes.", reward: 25000, target: 10, metric: (s) => Math.max(0, (s.skills || []).filter((id) => id !== "core").length) },
    { id: "autosell_25", name: "Automated Broker", icon: "🤖", desc: "Auto-sell 25 items from unboxing.", reward: 120, target: 25, metric: (s) => s.stats.autoSoldCount || 0 },
    { id: "rich_1m", name: "Millionaire", icon: "💎", desc: "Hold $1,000,000 balance at once.", reward: 100000, target: 1000000, metric: (s) => Math.floor(s.balance || 0) },
  ];

  // Build a Trade-Up Contract output weapon of the next rarity tier up
  function craftTradeUp(inputItems, tradeUpLuckLevel = 0, valueBonusMult = 1.0) {
    const nextTierMap = {
      common: "uncommon",
      uncommon: "rare",
      rare: "epic",
      epic: "legendary",
      legendary: "mythic",
      mythic: "celestial",
      celestial: "primordial",
      primordial: "transcendent",
      transcendent: "omnipotent",
      omnipotent: "eternal",
      eternal: "astral",
    };
    const inputRarity = inputItems[0].rarity;
    const outputRarity = nextTierMap[inputRarity];
    if (!outputRarity) return null;

    // Collect every visible item of the target rarity across all themed crates
    const candidates = [];
    for (const crate of THEMED_CRATES) {
      for (const it of crate.items) {
        if (it.rarity === outputRarity) {
          candidates.push({ item: it, crateName: crate.name, crateId: crate.id });
        }
      }
    }
    if (!candidates.length) return null;

    // Average input value determines the closest matching price bracket in next tier!
    const avgInputVal = inputItems.reduce((s, i) => s + i.value, 0) / inputItems.length;
    const targetValue = avgInputVal * 11.2; // 10 inputs forged -> ~1.12x combined average value!

    // Pick candidate closest to targetValue with slight randomness from top 4 matches
    candidates.sort((a, b) => Math.abs(a.item.basePrice - targetValue) - Math.abs(b.item.basePrice - targetValue));
    const slice = candidates.slice(0, Math.min(4, candidates.length));
    const chosenEntry = slice[Math.floor(Math.random() * slice.length)];
    const chosen = chosenEntry.item;

    const wear = pickWear(tradeUpLuckLevel);
    const durBoost = tradeUpLuckLevel * 10;
    const baseDur = pickDurability(Math.min(5, Math.floor(durBoost / 15)));
    const finish = pickFinish(tradeUpLuckLevel * 2);
    const isStatTrak = inputItems.filter((i) => i.statTrak).length >= 5 || Math.random() < STATTRAK_CHANCE;
    const patternSeed = Math.floor(Math.random() * 1000);
    const rawVal = calculateValue(chosen.basePrice, wear, isStatTrak, finish, baseDur.mult);
    // Guarantee the forged weapon stays rewarding relative to inputs
    const value = Number((Math.max(avgInputVal * 8.5, rawVal) * valueBonusMult).toFixed(2));

    return {
      uid: "itm_tu_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8),
      itemId: chosen.id,
      crateId: chosenEntry.crateId,
      crateName: `Trade-Up Contract`,
      weapon: chosen.weapon,
      skin: chosen.skin,
      type: chosen.type,
      rarity: chosen.rarity,
      pattern: chosen.pattern,
      palette: chosen.palette,
      wearId: wear.id,
      wearName: wear.name,
      float: wear.float,
      durability: baseDur.durability,
      durabilityMult: baseDur.mult,
      durabilityLabel: baseDur.label,
      durabilityColor: baseDur.color,
      patternSeed,
      statTrak: isStatTrak,
      finishId: finish.id,
      finishName: finish.name,
      finishBadge: finish.badge,
      finishColor: finish.color,
      value,
      locked: false,
      obtainedAt: Date.now(),
      isTradeUp: true,
    };
  }

  // =====================================
  // THEMED CS-STYLE CASE COLLECTIONS
  // Every case spans MOST rarities (4–7 tiers!) instead of being locked to 1 rarity!
  // =====================================
  const WEAPON_POOL_BY_RARITY = {};
  for (const rKey of [...RARITY_ORDER, "secret"]) {
    WEAPON_POOL_BY_RARITY[rKey] = [];
  }
  const _seenWeaponIds = new Set();
  for (const oldCrate of CRATES) {
    for (const it of oldCrate.items) {
      if (!_seenWeaponIds.has(it.id)) {
        _seenWeaponIds.add(it.id);
        (WEAPON_POOL_BY_RARITY[it.rarity] = WEAPON_POOL_BY_RARITY[it.rarity] || []).push(it);
      }
    }
  }

  // Brand-new expanded arsenal: fresh weapons across ALL rarities + Omnipotent ❂, Eternal ♾, Absolute ✴ & Secrets!
  const EXTRA_WEAPONS = [
    // Common
    { id: "xw_c_bizon", weapon: "PP-Bizon", skin: "Dust Runner", type: "smg", rarity: "common", pattern: "camo", palette: ["#292524", "#78716c", "#d6d3d1"] },
    { id: "xw_c_famas", weapon: "FAMAS", skin: "Concrete Grid", type: "rifle", rarity: "common", pattern: "geo", palette: ["#1f2937", "#6b7280", "#e5e7eb"] },
    { id: "xw_c_sawed", weapon: "Sawed-Off", skin: "Rust Belt", type: "shotgun", rarity: "common", pattern: "stripes", palette: ["#27272a", "#52525b", "#a1a1aa"] },
    // Uncommon
    { id: "xw_u_galil", weapon: "Galil AR", skin: "Mossbreaker", type: "rifle", rarity: "uncommon", pattern: "camo", palette: ["#052e16", "#22c55e", "#bbf7d0"] },
    { id: "xw_u_scout", weapon: "SSG 08", skin: "Pine Viper", type: "sniper", rarity: "uncommon", pattern: "tiger", palette: ["#064e3b", "#16a34a", "#a3e635"] },
    { id: "xw_u_mp5", weapon: "MP5-SD", skin: "Acid Circuit", type: "smg", rarity: "uncommon", pattern: "circuit", palette: ["#052e16", "#4ade80", "#d9f99d"] },
    // Rare
    { id: "xw_r_m4a1", weapon: "M4A1-S", skin: "Cobalt Pulse", type: "rifle", rarity: "rare", pattern: "circuit", palette: ["#0f172a", "#2563eb", "#7dd3fc"] },
    { id: "xw_r_p90", weapon: "P90", skin: "Tidal Rush", type: "smg", rarity: "rare", pattern: "fade", palette: ["#0c4a6e", "#3b82f6", "#bae6fd"] },
    { id: "xw_r_deagle", weapon: "Desert Eagle", skin: "Ocean Steel", type: "pistol", rarity: "rare", pattern: "geo", palette: ["#1e3a8a", "#38bdf8", "#e0f2fe"] },
    // Epic
    { id: "xw_e_ak", weapon: "AK-47", skin: "Amethyst Fang", type: "rifle", rarity: "epic", pattern: "doppler", palette: ["#2e1065", "#a855f7", "#f0abfc"] },
    { id: "xw_e_xbow", weapon: "Crossbow", skin: "Phantom String", type: "crossbow", rarity: "epic", pattern: "circuit", palette: ["#1e1b4b", "#8b5cf6", "#c4b5fd"] },
    { id: "xw_e_awp", weapon: "AWP", skin: "Violet Eclipse", type: "sniper", rarity: "epic", pattern: "fade", palette: ["#3b0764", "#c084fc", "#f5d0fe"] },
    // Legendary
    { id: "xw_l_kat", weapon: "★ Katana", skin: "Imperial Sun", type: "katana", rarity: "legendary", pattern: "fade", palette: ["#78350f", "#f59e0b", "#fef08a"] },
    { id: "xw_l_m249", weapon: "M249", skin: "Midas Belt", type: "lmg", rarity: "legendary", pattern: "tiger", palette: ["#451a03", "#eab308", "#fde047"] },
    { id: "xw_l_bfly", weapon: "★ Butterfly Knife", skin: "Gilded Lotus", type: "butterfly", rarity: "legendary", pattern: "doppler", palette: ["#713f12", "#facc15", "#fef9c3"] },
    // Mythic
    { id: "xw_m_scy", weapon: "★ Scythe", skin: "Brimstone Maw", type: "scythe", rarity: "mythic", pattern: "crimson", palette: ["#450a0a", "#ef4444", "#fb923c"] },
    { id: "xw_m_negev", weapon: "Negev", skin: "Infernal Hail", type: "lmg", rarity: "mythic", pattern: "tiger", palette: ["#7c2d12", "#f97316", "#fde047"] },
    { id: "xw_m_kara", weapon: "★ Karambit", skin: "Magma Talon", type: "karambit", rarity: "mythic", pattern: "fade", palette: ["#450a0a", "#ff5722", "#fed7aa"] },
    // Celestial
    { id: "xw_cel_awp", weapon: "AWP", skin: "Starlight Lance", type: "sniper", rarity: "celestial", pattern: "circuit", palette: ["#082f49", "#00e5ff", "#e0f2fe"] },
    { id: "xw_cel_xbow", weapon: "Crossbow", skin: "Comet Arc", type: "crossbow", rarity: "celestial", pattern: "doppler", palette: ["#0c4a6e", "#38bdf8", "#f0f9ff"] },
    { id: "xw_cel_glv", weapon: "★ Sport Gloves", skin: "Aurora Grip", type: "gloves", rarity: "celestial", pattern: "fade", palette: ["#083344", "#22d3ee", "#a5f3fc"] },
    // Primordial
    { id: "xw_pr_kat", weapon: "★ Katana", skin: "Gaia's Edge", type: "katana", rarity: "primordial", pattern: "circuit", palette: ["#022c22", "#00ffa3", "#d1fae5"] },
    { id: "xw_pr_bayo", weapon: "★ Bayonet", skin: "World Root", type: "bayonet", rarity: "primordial", pattern: "geo", palette: ["#064e3b", "#10b981", "#a7f3d0"] },
    { id: "xw_pr_rev", weapon: "R8 Revolver", skin: "Elder Pulse", type: "revolver", rarity: "primordial", pattern: "doppler", palette: ["#065f46", "#34d399", "#ecfdf5"] },
    // Transcendent
    { id: "xw_tr_kat", weapon: "★ Katana", skin: "Prism Sovereign", type: "katana", rarity: "transcendent", pattern: "doppler", palette: ["#4a044e", "#ff3df0", "#fde047"] },
    { id: "xw_tr_dual", weapon: "Dual Berettas", skin: "Nebula Echoes", type: "dualies", rarity: "transcendent", pattern: "fade", palette: ["#3b0764", "#e879f9", "#fef08a"] },
    { id: "xw_tr_ak", weapon: "AK-47", skin: "Supernova", type: "rifle", rarity: "transcendent", pattern: "circuit", palette: ["#581c87", "#f0abfc", "#38bdf8"] },

    // NEW RARITY: OMNIPOTENT ❂ (10 weapons!)
    { id: "om_kat_sun", weapon: "★ Katana", skin: "Helios Sovereign", type: "katana", rarity: "omnipotent", pattern: "fade", palette: ["#451a03", "#fbbf24", "#fef9c3"] },
    { id: "om_scy_sol", weapon: "★ Scythe", skin: "Solar Reaper", type: "scythe", rarity: "omnipotent", pattern: "crimson", palette: ["#78350f", "#f59e0b", "#ffffff"] },
    { id: "om_awp_zen", weapon: "AWP", skin: "Golden Judgement", type: "sniper", rarity: "omnipotent", pattern: "circuit", palette: ["#713f12", "#facc15", "#fef08a"] },
    { id: "om_ak_throne", weapon: "AK-47", skin: "Sunfire Throne", type: "rifle", rarity: "omnipotent", pattern: "tiger", palette: ["#451a03", "#fb923c", "#fef08a"] },
    { id: "om_bfly_halo", weapon: "★ Butterfly Knife", skin: "Seraph Wing", type: "butterfly", rarity: "omnipotent", pattern: "doppler", palette: ["#78350f", "#fde047", "#ffffff"] },
    { id: "om_lmg_nova", weapon: "Negev", skin: "Starstorm", type: "lmg", rarity: "omnipotent", pattern: "geo", palette: ["#451a03", "#f59e0b", "#fde68a"] },
    { id: "om_kara_div", weapon: "★ Karambit", skin: "Suncrest", type: "karambit", rarity: "omnipotent", pattern: "fade", palette: ["#713f12", "#fbbf24", "#fffbeb"] },
    { id: "om_xbow_ray", weapon: "Crossbow", skin: "Dawn Breaker", type: "crossbow", rarity: "omnipotent", pattern: "stripes", palette: ["#78350f", "#facc15", "#fef9c3"] },
    { id: "om_rev_law", weapon: "R8 Revolver", skin: "Supreme Decree", type: "revolver", rarity: "omnipotent", pattern: "circuit", palette: ["#451a03", "#eab308", "#ffffff"] },
    { id: "om_glv_king", weapon: "★ Sport Gloves", skin: "Astral Crown", type: "gloves", rarity: "omnipotent", pattern: "doppler", palette: ["#713f12", "#fbbf24", "#fef3c7"] },

    // NEW RARITY: ETERNAL ♾ (10 weapons!)
    { id: "et_kat_time", weapon: "★ Katana", skin: "Chrono Edge", type: "katana", rarity: "eternal", pattern: "circuit", palette: ["#1e1b4b", "#60a5fa", "#e0e7ff"] },
    { id: "et_scy_inf", weapon: "★ Scythe", skin: "Infinity Harvester", type: "scythe", rarity: "eternal", pattern: "doppler", palette: ["#172554", "#818cf8", "#c4b5fd"] },
    { id: "et_awp_eons", weapon: "AWP", skin: "Aeon Piercer", type: "sniper", rarity: "eternal", pattern: "fade", palette: ["#1e3a8a", "#38bdf8", "#ddd6fe"] },
    { id: "et_ak_rift", weapon: "AK-47", skin: "Timeless Rift", type: "rifle", rarity: "eternal", pattern: "geo", palette: ["#0f172a", "#60a5fa", "#a78bfa"] },
    { id: "et_bfly_loop", weapon: "★ Butterfly Knife", skin: "Mobius Blade", type: "butterfly", rarity: "eternal", pattern: "circuit", palette: ["#1e1b4b", "#93c5fd", "#ffffff"] },
    { id: "et_dual_tw", weapon: "Dual Berettas", skin: "Past & Future", type: "dualies", rarity: "eternal", pattern: "fade", palette: ["#172554", "#60a5fa", "#f472b6"] },
    { id: "et_lmg_flux", weapon: "M249", skin: "Epoch Torrent", type: "lmg", rarity: "eternal", pattern: "stripes", palette: ["#1e3a8a", "#818cf8", "#bae6fd"] },
    { id: "et_kara_eye", weapon: "★ Karambit", skin: "Eternity Claw", type: "karambit", rarity: "eternal", pattern: "doppler", palette: ["#0f172a", "#3b82f6", "#e9d5ff"] },
    { id: "et_xbow_arc", weapon: "Crossbow", skin: "Wormhole Bow", type: "crossbow", rarity: "eternal", pattern: "circuit", palette: ["#1e1b4b", "#38bdf8", "#c4b5fd"] },
    { id: "et_glv_void", weapon: "★ Sport Gloves", skin: "Stasis Weave", type: "gloves", rarity: "eternal", pattern: "fade", palette: ["#1e3a8a", "#93c5fd", "#f5f3ff"] },

    // NEW RARITY: ABSOLUTE ✴ (10 weapons!)
    { id: "ab_kat_gen", weapon: "★ Katana", skin: "Genesis Zero", type: "katana", rarity: "astral", pattern: "doppler", palette: ["#0f172a", "#f8fafc", "#38bdf8"] },
    { id: "ab_scy_end", weapon: "★ Scythe", skin: "Singularity's End", type: "scythe", rarity: "astral", pattern: "fade", palette: ["#1e1b4b", "#f8fafc", "#ff3df0"] },
    { id: "ab_awp_one", weapon: "AWP", skin: "First Axiom", type: "sniper", rarity: "astral", pattern: "circuit", palette: ["#020617", "#ffffff", "#fde047"] },
    { id: "ab_bfly_org", weapon: "★ Butterfly Knife", skin: "Origin Shard", type: "butterfly", rarity: "astral", pattern: "doppler", palette: ["#0f172a", "#e0f2fe", "#f0abfc"] },
    { id: "ab_kara_apex", weapon: "★ Karambit", skin: "Crown of All", type: "karambit", rarity: "astral", pattern: "fade", palette: ["#09090b", "#ffffff", "#00ffa3"] },
    { id: "ab_ak_god", weapon: "AK-47", skin: "Architect's Will", type: "rifle", rarity: "astral", pattern: "geo", palette: ["#111827", "#f8fafc", "#fbbf24"] },
    { id: "ab_lmg_inf", weapon: "Negev", skin: "Creation Wave", type: "lmg", rarity: "astral", pattern: "circuit", palette: ["#0f172a", "#ffffff", "#22d3ee"] },
    { id: "ab_rev_fin", weapon: "R8 Revolver", skin: "Omega Verdict", type: "revolver", rarity: "astral", pattern: "fade", palette: ["#18181b", "#f8fafc", "#ff3df0"] },
    { id: "ab_xbow_ray", weapon: "Crossbow", skin: "Starlight Thread", type: "crossbow", rarity: "astral", pattern: "doppler", palette: ["#0f172a", "#f8fafc", "#60a5fa"] },
    { id: "ab_glv_abs", weapon: "★ Sport Gloves", skin: "Creator's Hands", type: "gloves", rarity: "astral", pattern: "fade", palette: ["#09090b", "#f8fafc", "#fde047"] },

    // 8 NEW UNIQUE HIDDEN SECRETS
    { id: "sec_x1", weapon: "★ Katana", skin: "Dev's Prototype", type: "katana", rarity: "secret", pattern: "doppler", palette: ["#05020d", "#ff2e97", "#22d3ee"] },
    { id: "sec_x2", weapon: "★ Scythe", skin: "Null Harvester", type: "scythe", rarity: "secret", pattern: "circuit", palette: ["#05020d", "#00ffa3", "#ff3df0"] },
    { id: "sec_x3", weapon: "AWP", skin: "404 Not Found", type: "sniper", rarity: "secret", pattern: "geo", palette: ["#020617", "#ff2e97", "#fde047"] },
    { id: "sec_x4", weapon: "★ Karambit", skin: "Quantum Leak", type: "karambit", rarity: "secret", pattern: "fade", palette: ["#090514", "#22d3ee", "#ffffff"] },
    { id: "sec_x5", weapon: "AK-47", skin: "Black Box", type: "rifle", rarity: "secret", pattern: "stripes", palette: ["#000000", "#ff2e97", "#a855f7"] },
    { id: "sec_x6", weapon: "★ Butterfly Knife", skin: "Paradox Edge", type: "butterfly", rarity: "secret", pattern: "doppler", palette: ["#020617", "#fbbf24", "#ff2e97"] },
    { id: "sec_x7", weapon: "Crossbow", skin: "Silent Redacted", type: "crossbow", rarity: "secret", pattern: "circuit", palette: ["#05020d", "#00e5ff", "#ff3df0"] },
    { id: "sec_x8", weapon: "★ Sport Gloves", skin: "Glitch Sovereign", type: "gloves", rarity: "secret", pattern: "fade", palette: ["#05020d", "#ff2e97", "#00ffa3"] },
  ];
  for (const w of EXTRA_WEAPONS) {
    if (!_seenWeaponIds.has(w.id)) {
      _seenWeaponIds.add(w.id);
      (WEAPON_POOL_BY_RARITY[w.rarity] = WEAPON_POOL_BY_RARITY[w.rarity] || []).push(w);
    }
  }

  // Deterministic pseudo-random pick so every case always has the same crisp iconic pool
  function pickCurated(rarity, count, seed, targetBasePrice) {
    const src = WEAPON_POOL_BY_RARITY[rarity] || [];
    if (!src.length) return [];
    const chosen = [];
    for (let i = 0; i < count && i < src.length; i++) {
      const idx = (seed * 7 + i * 5) % src.length;
      const base = src[idx];
      chosen.push({
        ...base,
        id: `${base.id}_s${seed}_${i}`,
        basePrice: Number(Math.max(0.18, targetBasePrice * (0.9 + (i % 3) * 0.12)).toFixed(2)),
      });
    }
    return chosen;
  }

  const THEMED_SECTIONS = [
    { id: "starter", name: "Starter", subtitle: "Free Alleyway & early cases", color: "#9ca3af", icon: "📦" },
    { id: "tactical", name: "Tactical", subtitle: "Mid-tier up to Celestial ✧", color: "#3b82f6", icon: "🎯" },
    { id: "elite", name: "Elite", subtitle: "High-roller up to Transcend ✺", color: "#a855f7", icon: "💎" },
    { id: "mythos", name: "Mythos", subtitle: "God-tier up to Omnipotent ❂", color: "#ff3df0", icon: "✺" },
    { id: "ascended", name: "Ascended", subtitle: "Billion-tier up to Eternal ♾", color: "#fbbf24", icon: "❂" },
    { id: "apex", name: "Apex", subtitle: "Endgame vaults & Absolute ✴", color: "#f8fafc", icon: "✴" },
  ];

  const THEMED_CASE_SPECS = [
    // STARTER (4 cases)
    { id: "c_sidearm", section: "starter", name: "Alleyway Case", series: "Operation #01", tag: "ALWAYS FREE (1×)", price: 0.5, accent: "#9ca3af", alwaysFreeSingle: true, description: "Always FREE at 1× (3× = $1.50). Rolls Common through Legendary ★!", odds: { common: 0.62, uncommon: 0.25, rare: 0.10, epic: 0.025, legendary: 0.005 }, mults: { common: 0.72, uncommon: 1.45, rare: 3.4, epic: 9.0, legendary: 28, secret: 95 } },
    { id: "t_dune_mirage", section: "starter", name: "Dune Mirage Case", series: "Operation #02", tag: "DESERT", price: 4.5, accent: "#eab308", description: "Sun-baked tactical skins spanning Common all the way to Legendary ★!", odds: { common: 0.56, uncommon: 0.26, rare: 0.12, epic: 0.045, legendary: 0.015 }, mults: { common: 0.58, uncommon: 1.25, rare: 2.8, epic: 7.5, legendary: 22, secret: 80 } },
    { id: "t_scrapyard", section: "starter", name: "Scrapyard Case", series: "Operation #03", tag: "INDUSTRIAL", price: 15, accent: "#94a3b8", description: "Heavy steel SMGs, shotguns & rifles with a shot at Mythic ✦!", odds: { common: 0.48, uncommon: 0.28, rare: 0.15, epic: 0.065, legendary: 0.02, mythic: 0.005 }, mults: { common: 0.52, uncommon: 1.15, rare: 2.5, epic: 6.5, legendary: 18, mythic: 48, secret: 85 } },
    { id: "t_neon_district", section: "starter", name: "Neon District Case", series: "Operation #04", tag: "CYBER", price: 48, accent: "#38bdf8", description: "Electric alley finishes with solid Rare, Epic & Legendary ★ odds.", odds: { common: 0.36, uncommon: 0.30, rare: 0.20, epic: 0.095, legendary: 0.035, mythic: 0.01 }, mults: { common: 0.48, uncommon: 1.0, rare: 2.1, epic: 5.2, legendary: 14, mythic: 38, secret: 90 } },

    // TACTICAL (4 cases)
    { id: "t_vanguard_ops", section: "tactical", name: "Vanguard Ops Case", series: "Operation #05", tag: "TACTICAL", price: 150, accent: "#22c55e", description: "Field-issued rifles & snipers — Common through Mythic ✦ inside!", odds: { common: 0.24, uncommon: 0.30, rare: 0.24, epic: 0.14, legendary: 0.06, mythic: 0.02 }, mults: { common: 0.45, uncommon: 0.9, rare: 1.85, epic: 4.2, legendary: 11, mythic: 28, secret: 95 } },
    { id: "t_frostbite", section: "tactical", name: "Frostbite Case", series: "Operation #06", tag: "GLACIAL", price: 480, accent: "#7dd3fc", description: "Ice-cold cobalt & diamond skins with Celestial ✧ jackpot potential!", odds: { uncommon: 0.28, rare: 0.32, epic: 0.23, legendary: 0.12, mythic: 0.04, celestial: 0.01 }, mults: { uncommon: 0.65, rare: 1.25, epic: 2.8, legendary: 7.2, mythic: 19, celestial: 52, secret: 100 } },
    { id: "t_hazard_zone", section: "tactical", name: "Hazard Zone Case", series: "Operation #07", tag: "TOXIC", price: 1500, accent: "#84cc16", description: "Bio-hazard arsenals packed with Epics, Legendaries & Mythic ✦ blades.", odds: { uncommon: 0.18, rare: 0.30, epic: 0.28, legendary: 0.16, mythic: 0.06, celestial: 0.02 }, mults: { uncommon: 0.6, rare: 1.1, epic: 2.3, legendary: 5.5, mythic: 14, celestial: 38, secret: 105 } },
    { id: "t_shadow_synd", section: "tactical", name: "Shadow Syndicate", series: "Operation #08", tag: "STEALTH", price: 4800, accent: "#a855f7", description: "Midnight blades & suppressed rifles spanning Rare to Celestial ✧.", odds: { rare: 0.34, epic: 0.32, legendary: 0.21, mythic: 0.095, celestial: 0.035 }, mults: { rare: 0.72, epic: 1.5, legendary: 3.6, mythic: 9.2, celestial: 25, secret: 110 } },

    // ELITE (4 cases)
    { id: "t_gilded_vault", section: "elite", name: "Gilded Vault Case", series: "Operation #09", tag: "GOLD", price: 16000, accent: "#ffd700", description: "High-roller gold vault — rolls Rare all the way up to Primordial ❖!", odds: { rare: 0.22, epic: 0.32, legendary: 0.26, mythic: 0.14, celestial: 0.05, primordial: 0.01 }, mults: { rare: 0.65, epic: 1.25, legendary: 2.9, mythic: 7.0, celestial: 18, primordial: 46, secret: 120 } },
    { id: "t_volcanic_core", section: "elite", name: "Volcanic Core Case", series: "Operation #10", tag: "INFERNO", price: 55000, accent: "#ff5722", description: "Molten magma weapons forged with high Mythic & Celestial drop rates.", odds: { epic: 0.34, legendary: 0.32, mythic: 0.22, celestial: 0.09, primordial: 0.03 }, mults: { epic: 0.78, legendary: 1.75, mythic: 4.1, celestial: 10.5, primordial: 26, secret: 125 } },
    { id: "t_cyber_horizon", section: "elite", name: "Cyber Horizon Case", series: "Operation #11", tag: "PLASMA", price: 200000, accent: "#00e5ff", description: "Futuristic Katanas, Crossbows & Scythes up to Transcendent ✺!", odds: { epic: 0.24, legendary: 0.30, mythic: 0.26, celestial: 0.14, primordial: 0.05, transcendent: 0.01 }, mults: { epic: 0.72, legendary: 1.5, mythic: 3.4, celestial: 8.2, primordial: 20, transcendent: 56, secret: 135 } },
    { id: "t_royal_treasury", section: "elite", name: "Royal Treasury", series: "Operation #12", tag: "CROWN", price: 750000, accent: "#facc15", description: "Crown-tier collection spanning Legendary ★ through Transcendent ✺.", odds: { legendary: 0.38, mythic: 0.30, celestial: 0.20, primordial: 0.09, transcendent: 0.03 }, mults: { legendary: 0.85, mythic: 1.9, celestial: 4.4, primordial: 11, transcendent: 30, secret: 140 } },

    // MYTHOS (4 cases)
    { id: "t_astral_rift", section: "mythos", name: "Astral Rift Case", series: "Operation #13", tag: "COSMIC", price: 3200000, accent: "#38bdf8", description: "Interstellar rift overflowing with Mythic, Celestial & Primordial power.", odds: { legendary: 0.24, mythic: 0.32, celestial: 0.25, primordial: 0.14, transcendent: 0.05 }, mults: { legendary: 0.75, mythic: 1.65, celestial: 3.6, primordial: 8.6, transcendent: 22, secret: 150 } },
    { id: "t_emerald_sanctum", section: "mythos", name: "Emerald Sanctum", series: "Operation #14", tag: "ANCIENT", price: 18000000, accent: "#00ffa3", description: "Ancient emerald sanctuary with Omnipotent ❂ jackpot potential!", odds: { mythic: 0.30, celestial: 0.29, primordial: 0.24, transcendent: 0.14, omnipotent: 0.03 }, mults: { mythic: 0.88, celestial: 1.95, primordial: 4.6, transcendent: 12, omnipotent: 34, secret: 165 } },
    { id: "t_omega_singularity", section: "mythos", name: "Omega Singularity", series: "Operation #15", tag: "SINGULARITY", price: 120000000, accent: "#ff3df0", description: "Reality-bending case packed with Transcendent ✺ & Omnipotent ❂ relics!", odds: { celestial: 0.28, primordial: 0.34, transcendent: 0.28, omnipotent: 0.10 }, mults: { celestial: 0.92, primordial: 2.1, transcendent: 5.5, omnipotent: 16, secret: 185 } },
    { id: "t_architects_vault", section: "mythos", name: "Architect's Vault", series: "Operation #16", tag: "GOD-TIER ❂", price: 1000000000, accent: "#fde047", description: "Billion-dollar vault with Primordial, Transcendent & Omnipotent ❂ drops!", odds: { primordial: 0.28, transcendent: 0.44, omnipotent: 0.24, eternal: 0.04 }, mults: { primordial: 0.95, transcendent: 2.2, omnipotent: 6.0, eternal: 18, secret: 220 } },

    // ASCENDED (4 NEW cases — Billion to Trillion!)
    { id: "t_solar_citadel", section: "ascended", name: "Solar Citadel Case", series: "Operation #17", tag: "SOLAR ❂", price: 8000000000, accent: "#fbbf24", description: "Sun-forged citadel spanning Transcendent ✺ through Eternal ♾!", odds: { transcendent: 0.48, omnipotent: 0.36, eternal: 0.14, astral: 0.02 }, mults: { transcendent: 0.85, omnipotent: 2.1, eternal: 6.2, astral: 24, secret: 250 } },
    { id: "t_chrono_vault", section: "ascended", name: "Chrono Vault Case", series: "Operation #18", tag: "TEMPORAL ♾", price: 65000000000, accent: "#60a5fa", description: "Stolen across millennia — strong Omnipotent ❂ & Eternal ♾ odds!", odds: { transcendent: 0.32, omnipotent: 0.40, eternal: 0.23, astral: 0.05 }, mults: { transcendent: 0.82, omnipotent: 1.95, eternal: 5.5, astral: 20, secret: 280 } },
    { id: "t_hyperion_core", section: "ascended", name: "Hyperion Core", series: "Operation #19", tag: "HYPERION", price: 500000000000, accent: "#818cf8", description: "Half-trillion reactor packed with Eternal ♾ & Absolute ✴ prototypes!", odds: { omnipotent: 0.44, eternal: 0.40, astral: 0.16 }, mults: { omnipotent: 0.9, eternal: 2.5, astral: 9.0, secret: 310 } },
    { id: "t_sovereign_sanctum", section: "ascended", name: "Sovereign Sanctum", series: "Operation #20", tag: "SOVEREIGN", price: 4000000000000, accent: "#c4b5fd", description: "Multi-trillion sanctum overflowing with Eternal ♾ & Absolute ✴ relics!", odds: { omnipotent: 0.28, eternal: 0.46, astral: 0.26 }, mults: { omnipotent: 0.88, eternal: 2.2, astral: 7.4, secret: 340 } },

    // APEX (4 NEW endgame cases — Trillion to Quadrillion!)
    { id: "t_infinity_archive", section: "apex", name: "Infinity Archive", series: "Operation #21", tag: "INFINITY", price: 35000000000000, accent: "#93c5fd", description: "Boundless archive housing Eternal ♾ & radiant Absolute ✴ weapons.", odds: { omnipotent: 0.16, eternal: 0.48, astral: 0.36 }, mults: { omnipotent: 0.9, eternal: 2.1, astral: 6.4, secret: 380 } },
    { id: "t_celestial_forge", section: "apex", name: "Celestial Forge Case", series: "Operation #22", tag: "FORGED ✴", price: 300000000000000, accent: "#38bdf8", description: "Star-anvil forge where nearly half of all pulls are Absolute ✴!", odds: { eternal: 0.50, astral: 0.50 }, mults: { eternal: 1.05, astral: 3.8, secret: 420 } },
    { id: "t_zero_point_vault", section: "apex", name: "Zero Point Vault", series: "Operation #23", tag: "ZERO POINT", price: 2500000000000000, accent: "#e879f9", description: "Quadrillion-dollar rift — 68% Absolute ✴ weapons forged from light!", odds: { eternal: 0.32, astral: 0.68 }, mults: { eternal: 1.05, astral: 3.2, secret: 480 } },
    { id: "t_genesis_crown", section: "apex", name: "Genesis Crown Case", series: "Operation #24", tag: "FINAL ✴", price: 25000000000000000, accent: "#f8fafc", description: "The pinnacle of Caseforge — 85% Absolute ✴ gods worth Quadrillions!", odds: { eternal: 0.15, astral: 0.85 }, mults: { eternal: 1.05, astral: 2.8, secret: 600 } },
  ];

  const THEMED_CRATES = THEMED_CASE_SPECS.map((spec, sIdx) => {
    const items = [];
    for (const rKey of Object.keys(spec.odds)) {
      const cnt = rKey === "common" || rKey === "uncommon" ? 3 : 2;
      items.push(...pickCurated(rKey, cnt, sIdx + 1, spec.price * (spec.mults[rKey] || 1)));
    }
    // 1 unique hidden Secret weapon per case!
    items.push(...pickCurated("secret", 1, sIdx + 1, spec.price * (spec.mults.secret || 100)));
    return {
      id: spec.id,
      section: spec.section,
      name: spec.name,
      series: spec.series,
      tag: spec.tag,
      price: spec.price,
      accent: spec.accent,
      alwaysFreeSingle: Boolean(spec.alwaysFreeSingle),
      description: spec.description,
      odds: spec.odds,
      items,
    };
  });

  window.CrateGame.DATA = {
    RARITIES,
    RARITY_ORDER,
    SECRET_DROP_CHANCE,
    HARDCORE_PAYOUT_SCALE,
    FINISHES,
    SECTIONS: THEMED_SECTIONS,
    WEAR_TIERS,
    STATTRAK_CHANCE,
    STATTRAK_MULT,
    WEAPON_PROFILES,
    RANGE_BASE_RATE,
    UPGRADES,
    FORGE_MAX_MODS,
    FORGE_MODIFIERS,
    RUNE_ALTARS,
    RUNE_STAT_LABELS,
    RUNES,
    SKILL_TREES_META,
    SKILL_TREE,
    ACHIEVEMENTS,
    DUNGEON_MONSTERS,
    DUNGEON_BOSSES,
    DEFAULT_LEADERBOARD,
    CRATES: THEMED_CRATES,
    pickRandomModifier,
    getModifierById,
    getModifiersMult,
    rollRune,
    getRuneCost,
    spawnDungeonEnemy,
    isMeleeWeapon,
    getWeaponProfile,
    getCrateOddsEntries,
    getVisibleItems,
    getItemChanceInCrate,
    getFinishById,
    getDurabilityMult,
    getDurabilityLabel,
    getDurabilityColor,
    pickRarityForCrate,
    pickWear,
    pickDurability,
    pickFinish,
    calculateValue,
    rollItem,
    craftTradeUp,
    pickDisplayTile,
  };
})();
