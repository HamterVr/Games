(function () {
  const { DATA, ART, sound } = window.CrateGame;
  const STORAGE_KEY = "caseforge_state_v8";
  const PREV_KEYS = ["caseforge_state_v7", "caseforge_state_v6", "caseforge_state_v5"];
  const STARTER_CRATE_ID = "c_sidearm";
  const MAX_RANGE_SLOTS = 6;

  const CARD_WIDTH = 156;
  const CARD_GAP = 8;
  const CARD_STRIDE = CARD_WIDTH + CARD_GAP;
  const REEL_LENGTH = 56;
  const WIN_INDEX = 44;

  const DEFAULT_UPGRADES = () => ({
    openSpeed: 0,
    multiOpen5: 0,
    multiOpen10: 0,
    doubleDrop: 0,
    tripleDrop: 0,
    crateDiscount: 0,
    secretHunter: 0,
    autoRollSpeed: 0,
    sellBonus: 0,
    globalCash: 0,
    valueFloor: 0,
    durabilityLuck: 0,
    wearLuck: 0,
    finishLuck: 0,
    cosmicMagnet: 0,
    statTrakLuck: 0,
    discountBoost: 0,
    tradeUpLuck: 0,
    achBonus: 0,
    sellStreak: 0,
    rangeSlots: 0,
    rangeFireRate: 0,
    rangeIncome: 0,
    rangeCrit: 0,
    rangeCritDmg: 0,
    dungeonDmg: 0,
    dungeonLoot: 0,
    dungeonCrit: 0,
    dungeonSpeed: 0,
    forgeDiscount: 0,
    forgeLuck: 0,
    runeDiscount: 0,
    runePower: 0,
  });

  const DEFAULT_AUTO_SELL = () => ({
    common: false,
    uncommon: false,
    rare: false,
    epic: false,
    legendary: false,
    keepFinish: true,
    keepStatTrak: true,
  });

  const DEFAULT_STATE = () => ({
    account: null, // Created ONCE on first visit — never prompted again!
    friends: [], // Friend score codes imported on the Ranks tab
    peakBalance: 0.0,
    balance: 0.0,
    selectedSection: "starter",
    selectedCrateId: STARTER_CRATE_ID,
    openQty: 1,
    fastSpin: false,
    soundEnabled: true,
    rangeSoundEnabled: false,
    autoSell: DEFAULT_AUTO_SELL(),
    skills: ["core"],
    runes: {},
    runeAutoBuy: {},
    runeAutoBuyAll: false,
    upgrades: DEFAULT_UPGRADES(),
    rangeEquipped: [null, null, null, null, null, null],
    dungeon: {
      floor: 1,
      deepestFloor: 1,
      weaponUid: null,
      partyIds: [],
    },
    claimedAchievements: [],
    inventory: [],
    recentDrops: [],
    stats: {
      totalOpened: 0,
      totalSpent: 0,
      totalEarned: 0,
      rangeEarned: 0,
      rangeShots: 0,
      dungeonKills: 0,
      dungeonEarned: 0,
      tradeUps: 0,
      autoSoldCount: 0,
      secretFound: 0,
      bestItem: null,
      rarityCounts: {
        common: 0,
        uncommon: 0,
        rare: 0,
        epic: 0,
        legendary: 0,
        mythic: 0,
        celestial: 0,
        primordial: 0,
        transcendent: 0,
        omnipotent: 0,
        eternal: 0,
        astral: 0,
      },
    },
  });

  let state = loadState();
  let isSpinning = false;
  let lastPull = [];
  let activeInspectUid = null;
  let activePickerSlot = null;
  let pickerMode = "range"; // "range" | "dungeon"
  let activeSkillTreeId = "luck";
  let activeSkillId = "l1";
  let activeForgeUid = null;
  let selectedRuneAltarId = "basic";
  let lastRunePulls = [];
  let activeLbMode = "floor"; // "floor" | "money"
  let activeTab = "open";
  let selectedTradeUpUids = [];
  let toastTimer = null;

  let tdDungeon = null;
  let selectedAvatarColor = "#38bdf8";

  // Live range lane timers (seconds until next shot)
  const laneTimers = new Array(MAX_RANGE_SLOTS).fill(0);
  let lastRangeSaveAt = Date.now();
  let lastRangeTickAt = performance.now();
  let rangeShotAudioCooldown = 0;

  const $ = (id) => document.getElementById(id);

  const MONEY_SUFFIXES = [
    { val: 1e63, sym: "Vg" },
    { val: 1e60, sym: "Nod" },
    { val: 1e57, sym: "Ocd" },
    { val: 1e54, sym: "Spd" },
    { val: 1e51, sym: "Sxd" },
    { val: 1e48, sym: "Qnd" },
    { val: 1e45, sym: "Qad" },
    { val: 1e42, sym: "Td" },
    { val: 1e39, sym: "Dd" },
    { val: 1e36, sym: "Ud" },
    { val: 1e33, sym: "Dc" },
    { val: 1e30, sym: "No" },
    { val: 1e27, sym: "Oc" },
    { val: 1e24, sym: "Sp" },
    { val: 1e21, sym: "Sx" },
    { val: 1e18, sym: "Qn" },
    { val: 1e15, sym: "Qa" },
    { val: 1e12, sym: "T" },
    { val: 1e9, sym: "B" },
  ];

  function fmtMoney(val) {
    const n = Number(val || 0);
    const abs = Math.abs(n);
    if (!Number.isFinite(n)) return n < 0 ? "-$∞" : "$∞";
    if (abs >= 1e66) return (n < 0 ? "-$" : "$") + abs.toExponential(2);
    for (const s of MONEY_SUFFIXES) {
      if (abs >= s.val) return "$" + (n / s.val).toFixed(2) + s.sym;
    }
    if (abs >= 1e7) return "$" + (n / 1e6).toFixed(2) + "M";
    return "$" + n.toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function showToast(msg) {
    const el = $("toastMsg");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 2600);
  }

  function loadState() {
    try {
      let raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        for (const k of PREV_KEYS) {
          raw = localStorage.getItem(k);
          if (raw) break;
        }
      }
      if (!raw) return DEFAULT_STATE();
      const parsed = JSON.parse(raw);
      const base = DEFAULT_STATE();
      const validCrate = DATA.CRATES.some((c) => c.id === parsed.selectedCrateId);
      const validSection = DATA.SECTIONS.some((s) => s.id === parsed.selectedSection);
      const equipped = Array.isArray(parsed.rangeEquipped)
        ? parsed.rangeEquipped.slice(0, MAX_RANGE_SLOTS)
        : [];
      while (equipped.length < MAX_RANGE_SLOTS) equipped.push(null);
      const skills = Array.isArray(parsed.skills) ? Array.from(new Set(["core", ...parsed.skills])) : ["core"];
      const inventory = Array.isArray(parsed.inventory)
        ? parsed.inventory.map((it) => {
            if (!it || !Array.isArray(it.modifiers) || it.modifiers.length <= 1) return it;
            let bestMod = null;
            for (const id of it.modifiers) {
              const m = DATA.getModifierById(id);
              if (m && (!bestMod || m.bonus > bestMod.bonus)) bestMod = m;
            }
            return { ...it, modifiers: bestMod ? [bestMod.id] : [] };
          })
        : [];
      return {
        ...base,
        ...parsed,
        inventory,
        selectedCrateId: validCrate ? parsed.selectedCrateId : base.selectedCrateId,
        selectedSection: validSection ? parsed.selectedSection : base.selectedSection,
        autoSell: { ...DEFAULT_AUTO_SELL(), ...(parsed.autoSell || {}) },
        skills,
        runes: parsed.runes && typeof parsed.runes === "object" ? parsed.runes : {},
        runeAutoBuy: parsed.runeAutoBuy && typeof parsed.runeAutoBuy === "object" ? parsed.runeAutoBuy : {},
        runeAutoBuyAll: Boolean(parsed.runeAutoBuyAll),
        friends: Array.isArray(parsed.friends) ? parsed.friends : [],
        dungeon: { floor: 1, deepestFloor: 1, weaponUid: null, partyIds: [], ...(parsed.dungeon || {}) },
        rangeEquipped: equipped,
        claimedAchievements: Array.isArray(parsed.claimedAchievements) ? parsed.claimedAchievements : [],
        upgrades: { ...DEFAULT_UPGRADES(), ...(parsed.upgrades || {}) },
        stats: {
          ...base.stats,
          ...(parsed.stats || {}),
          rarityCounts: {
            ...base.stats.rarityCounts,
            ...((parsed.stats && parsed.stats.rarityCounts) || {}),
          },
        },
      };
    } catch {
      return DEFAULT_STATE();
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage errors
    }
  }

  function getActiveCrate() {
    return DATA.CRATES.find((c) => c.id === state.selectedCrateId) || DATA.CRATES[0];
  }

  function hasSkill(id) {
    return (state.skills || []).includes(id);
  }

  function getRunePowerMult() {
    let p = 1 + (state.upgrades.runePower || 0) * 0.05;
    if (hasSkill("a6")) p += 0.10;
    if (hasSkill("a9")) p += 0.15;
    if (hasSkill("a11")) p += 0.25;
    if (hasSkill("a13")) p += 0.50;
    return p;
  }

  function getForgeCostMult() {
    let disc = (state.upgrades.forgeDiscount || 0) * 0.04;
    if (hasSkill("a1")) disc += 0.10;
    if (hasSkill("a8")) disc += 0.15;
    return Math.max(0.25, 1 - disc);
  }

  function getForgeLuckMult() {
    let luck = 1 + (state.upgrades.forgeLuck || 0) * 0.15;
    if (hasSkill("a2")) luck += 0.25;
    if (hasSkill("a8")) luck += 0.40;
    return luck * getRuneMult("forgeLuck");
  }

  function getForgeModBonusMult() {
    let m = 1.0;
    if (hasSkill("a4")) m += 0.15;
    if (hasSkill("a10")) m += 0.35;
    if (hasSkill("a13")) m += 0.50;
    return m * getRuneMult("forge");
  }

  function getRuneCostMult() {
    let disc = (state.upgrades.runeDiscount || 0) * 0.04;
    if (hasSkill("a3")) disc += 0.10;
    if (hasSkill("a9")) disc += 0.15;
    return Math.max(0.25, 1 - disc);
  }

  function getTradeUpValueMult() {
    let m = 1.0;
    if (hasSkill("a5")) m *= 1.15;
    if (hasSkill("a12")) m *= 1.40;
    return m * getRuneMult("tradeup");
  }

  function getAutoRollDelayMs() {
    let ms = 380 * Math.pow(0.9, state.upgrades.autoRollSpeed || 0);
    if (hasSkill("a7")) ms *= 0.8;
    return Math.max(85, Math.round(ms));
  }

  // Balanced Additive Multi-Stat Rune Multiplier!
  // Every rune adds a modest % per copy (scaled by Rune Power) so multipliers never explode.
  function getRuneMult(statKey) {
    const pwr = getRunePowerMult();
    let bonus = 0;
    for (const rune of DATA.RUNES) {
      if (rune.mults && rune.mults[statKey]) {
        const owned = Math.min(rune.max, Number((state.runes && state.runes[rune.id]) || 0));
        if (owned > 0) {
          bonus += rune.mults[statKey] * owned * pwr;
        }
      }
    }
    return 1 + bonus;
  }

  function getGlobalCashMult() {
    let m = Math.pow(1.15, state.upgrades.globalCash || 0);
    if (hasSkill("w6")) m *= 1.35;
    if (hasSkill("w13")) m *= 1.50;
    if (hasSkill("w14")) m *= 2.0;
    if (hasSkill("a12")) m *= 1.30;
    return m * getRuneMult("cash");
  }

  function getCrateDiscountMult() {
    let disc = (state.upgrades.crateDiscount || 0) * 0.02;
    if (hasSkill("w2")) disc += 0.08;
    if (hasSkill("w5")) disc += 0.12;
    if (hasSkill("w12")) disc += 0.10;
    const runeDisc = 1 - 1 / getRuneMult("disc"); // converts mult cleanly into discount %
    disc += runeDisc;
    return Math.max(0.25, 1 - disc);
  }

  function getSellMultiplier() {
    let mult = (1 + (state.upgrades.sellBonus || 0) * 0.10) * Math.pow(1.04, state.upgrades.sellStreak || 0);
    if (hasSkill("w1")) mult *= 1.10;
    if (hasSkill("w4")) mult *= 1.20;
    if (hasSkill("w6")) mult *= 1.35;
    if (hasSkill("w7")) mult *= 1.15;
    if (hasSkill("w11")) mult *= 1.35;
    if (hasSkill("w13")) mult *= 1.50;
    if (hasSkill("w14")) mult *= 2.0;
    if (hasSkill("a12")) mult *= 1.30;
    mult *= getRuneMult("sell");
    return mult;
  }

  function getSellPrice(item) {
    const durBonus = (hasSkill("w3") ? 0.15 : 0) + (hasSkill("w10") ? 0.25 : 0);
    const durExtra = (1 + ((item.durability || 50) / 100) * durBonus) * getRuneMult("dur");
    const rawModMult = DATA.getModifiersMult(item);
    const modMult = 1 + (rawModMult - 1) * getForgeModBonusMult();
    return Number((item.value * getSellMultiplier() * durExtra * modMult).toFixed(2));
  }

  function modBadgesHTML(item) {
    const mods = Array.isArray(item.modifiers) ? item.modifiers : [];
    return mods.map((id) => {
      const m = DATA.getModifierById(id);
      if (!m) return "";
      return `<span class="mod-badge" style="--mod-c:${m.color};">${escapeHtml(m.name)}</span>`;
    }).join("");
  }

  // Synergy Discount: every upgrade purchased makes all other upgrades cheaper!
  function getTotalUpgradesBought() {
    return Object.values(state.upgrades).reduce((sum, lvl) => sum + (Number(lvl) || 0), 0);
  }

  function getSynergyDiscount() {
    const perBuy = 0.03 + (state.upgrades.discountBoost || 0) * 0.015;
    const raw = getTotalUpgradesBought() * perBuy;
    const cap = hasSkill("w8") ? 0.72 : 0.65;
    return Math.min(cap, raw);
  }

  function getDiscountedUpgradeCost(rawCost) {
    const disc = getSynergyDiscount();
    return Math.max(1, Math.round(rawCost * (1 - disc)));
  }

  function getUnlockedRangeSlots() {
    // Hardcore economy: Range starts at 0 slots! Unlock lane 1 ($500) through 6 ($12M).
    return Math.min(MAX_RANGE_SLOTS, state.upgrades.rangeSlots || 0);
  }

  function getItemByUid(uid) {
    if (!uid) return null;
    return state.inventory.find((i) => i.uid === uid) || null;
  }

  function isItemEquipped(uid) {
    return state.rangeEquipped.includes(uid);
  }

  // Compute live Range firing metrics for any weapon item
  function getItemRangeStats(item) {
    const profile = DATA.getWeaponProfile(item.type);
    let fireRateMult = (1 + (state.upgrades.rangeFireRate || 0) * 0.14) * getRuneMult("speed");
    if (hasSkill("r1")) fireRateMult *= 1.15;
    if (hasSkill("r5")) fireRateMult *= 1.30;

    let incomeMult = (1 + (state.upgrades.rangeIncome || 0) * 0.22) * getRuneMult("dmg");
    if (profile.isMelee) incomeMult *= getRuneMult("melee");
    if (hasSkill("r2") && profile.isMelee) incomeMult *= 1.45;
    if (hasSkill("r8") && profile.isMelee) incomeMult *= 1.35;
    if (hasSkill("r3") && ["rifle", "lmg", "smg", "crossbow"].includes(item.type)) incomeMult *= 1.30;
    if (hasSkill("r10") && ["shotgun", "sniper", "revolver"].includes(item.type)) incomeMult *= 1.40;
    if (hasSkill("r5")) incomeMult *= 1.25;
    if (hasSkill("r6")) incomeMult *= 1.60;
    if (hasSkill("r14")) incomeMult *= 2.0;
    incomeMult *= getRuneMult("range") * getGlobalCashMult();

    const critChance = Math.min(0.95, ((state.upgrades.rangeCrit || 0) * 0.06 + (hasSkill("r4") ? 0.10 : 0) + (hasSkill("r13") ? 0.15 : 0) + 0.04) * getRuneMult("crit") - 0.04);
    const critMult = (2.5 + (state.upgrades.rangeCritDmg || 0) * 0.35 + (hasSkill("r4") ? 0.5 : 0) + (hasSkill("r13") ? 1.0 : 0)) * getRuneMult("critDmg");
    const critAvgMult = 1 + critChance * (critMult - 1);

    const sellVal = getSellPrice(item);
    const interval = Math.max(0.07, profile.shotInterval / fireRateMult);
    const shotsPerSec = 1 / interval;
    const baseDps = sellVal * DATA.RANGE_BASE_RATE * profile.dpsMult * incomeMult;
    const perShot = Math.max(0.01, baseDps * interval);
    const effectiveDps = perShot * shotsPerSec * critAvgMult;

    return {
      profile,
      interval,
      shotsPerSec,
      perShot,
      effectiveDps,
      critChance,
      critMult,
    };
  }

  function getTotalRangeDps() {
    const slots = getUnlockedRangeSlots();
    let total = 0;
    for (let i = 0; i < slots; i++) {
      const item = getItemByUid(state.rangeEquipped[i]);
      if (item) total += getItemRangeStats(item).effectiveDps;
    }
    return total;
  }

  function getBaseSpinDuration() {
    const upg = DATA.UPGRADES.find((u) => u.id === "openSpeed");
    const lvl = Math.min(upg.maxLevel, state.upgrades.openSpeed || 0);
    const ms = upg.durationMs[lvl] || 5400;
    return state.fastSpin ? Math.max(650, Math.round(ms * 0.45)) : ms;
  }

  function isQtyUnlocked(qty) {
    if (qty === 1 || qty === 3) return true;
    if (qty === 5) return (state.upgrades.multiOpen5 || 0) >= 1;
    if (qty === 10) return (state.upgrades.multiOpen10 || 0) >= 1;
    return false;
  }

  // First crate (Sidearm Supply) is ALWAYS FREE at 1x — even with money!
  // 3x stays $1.50, 5x = $2.50, 10x = $5.00. Skill tree discounts apply to paid opens.
  function getEffectiveCost(crate, qty) {
    if (crate.alwaysFreeSingle && qty === 1) return 0;
    const base = crate.price * qty;
    if (crate.alwaysFreeSingle) return Number(base.toFixed(2));
    return Number((base * getCrateDiscountMult()).toFixed(2));
  }

  function setAmbientGlow(color) {
    const glow = $("ambientGlow");
    if (!glow) return;
    glow.style.background = `radial-gradient(circle, ${hexToRgba(color, 0.22)} 0%, ${hexToRgba(color, 0)} 70%)`;
  }

  function hexToRgba(hex, alpha) {
    const clean = (hex || "#38bdf8").replace("#", "");
    const num = parseInt(clean.length === 3 ? clean.replace(/(.)/g, "$1$1") : clean, 16);
    const r = (num >> 16) & 255;
    const g = (num >> 8) & 255;
    const b = num & 255;
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  function jumpToStarterCrate() {
    if (isSpinning) return;
    state.selectedSection = "starter";
    state.selectedCrateId = STARTER_CRATE_ID;
    state.openQty = 1;
    switchTab("open");
    saveState();
    renderAll();
  }

  function finishBadgeHTML(item) {
    if (!item.finishId || item.finishId === "standard" || !item.finishBadge) return "";
    return `<span class="badge-finish finish-${escapeHtml(item.finishId)}">${escapeHtml(item.finishBadge)}</span>`;
  }

  function finishBorderClass(item) {
    if (!item.finishId || item.finishId === "standard") return "";
    if (["rainbow", "diamond", "cosmic", "gold"].includes(item.finishId)) {
      return `finish-border-${item.finishId}`;
    }
    return "";
  }

  // Particle / Confetti celebration engine
  const particles = [];
  let particleRaf = null;

  function resizeCanvas() {
    const c = $("particleCanvas");
    c.width = window.innerWidth;
    c.height = window.innerHeight;
  }

  function burstParticles(color, count = 90, multiColor = false) {
    resizeCanvas();
    const cx = window.innerWidth / 2;
    const cy = window.innerHeight * 0.36;
    const colors = multiColor
      ? ["#ff2e97", "#22d3ee", "#fde047", "#a855f7", "#ffffff"]
      : [color, "#ffffff", "#fde047", color];

    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 3 + Math.random() * 10;
      particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 3.5,
        size: 4 + Math.random() * 5.5,
        color: colors[i % colors.length],
        life: 1,
        decay: 0.009 + Math.random() * 0.014,
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 0.24,
      });
    }

    if (!particleRaf) {
      particleRaf = requestAnimationFrame(stepParticles);
    }
  }

  function stepParticles() {
    const c = $("particleCanvas");
    const ctx = c.getContext("2d");
    ctx.clearRect(0, 0, c.width, c.height);

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.22;
      p.vx *= 0.985;
      p.rot += p.vrot;
      p.life -= p.decay;

      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }

      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
      ctx.restore();
    }

    if (particles.length > 0) {
      particleRaf = requestAnimationFrame(stepParticles);
    } else {
      particleRaf = null;
      ctx.clearRect(0, 0, c.width, c.height);
    }
  }

  function getClaimableAchCount() {
    const claimed = new Set(state.claimedAchievements || []);
    return DATA.ACHIEVEMENTS.filter((a) => !claimed.has(a.id) && a.metric(state) >= a.target).length;
  }

  function getAchReward(ach) {
    const mult = (1 + (state.upgrades.achBonus || 0) * 0.25) * (hasSkill("w9") ? 1.5 : 1.0) * getRuneMult("ach") * getGlobalCashMult();
    return Math.round(ach.reward * mult);
  }

  function renderAutoSellBar() {
    const bar = $("autoSellBar");
    if (!bar) return;
    bar.querySelectorAll("[data-autosell]").forEach((cb) => {
      cb.checked = Boolean(state.autoSell && state.autoSell[cb.dataset.autosell]);
    });
    const kf = $("autoSellKeepFinish");
    const ks = $("autoSellKeepST");
    if (kf) kf.checked = state.autoSell.keepFinish !== false;
    if (ks) ks.checked = state.autoSell.keepStatTrak !== false;
  }

  const mp = window.CrateGame.mp;
  let goalDismissed = false;
  let cloudLbOnline = false;
  let squadPulls = [];
  let autoRollEnabled = false;
  let autoRollTimer = null;

  const GUIDED_GOALS = [
    { label: "Open your FREE 1× Alleyway Case to get your first gun!", tab: "open", done: (s) => s.stats.totalOpened >= 1 },
    { label: "Enter the FREE Dungeon & clear Floor B1 (WASD + Click)!", tab: "dungeon", done: (s) => (s.dungeon.deepestFloor || 1) >= 2 },
    { label: "Buy your first Upgrade (Spin Speed or Market Broker)!", tab: "upgrades", done: (s) => getTotalUpgradesBought() >= 1 },
    { label: "Unlock your first Skill Tree perk (Lucky Coin, Hustler, or Quick Hands)!", tab: "skills", done: (s) => (s.skills || []).length >= 2 },
    { label: "Forge your first Trade-Up Contract (10 guns → 1 higher tier)!", tab: "tradeup", done: (s) => (s.stats.tradeUps || 0) >= 1 },
    { label: "Defeat the B5 Boss (Iron Warden) in the Dungeon!", tab: "dungeon", done: (s) => (s.dungeon.deepestFloor || 1) >= 6 },
    { label: "Unlock Range Lane 1 ($500) to earn passive cash!", tab: "range", done: (s) => (s.upgrades.rangeSlots || 0) >= 1 },
    { label: "Check Ranks — sync cloud leaderboard or add a friend!", tab: "ranks", done: (s) => (s.friends || []).length >= 1 || cloudLbOnline },
    { label: "Clear Floor B10 Boss (Shadow Hydra) in the Dungeon!", tab: "dungeon", done: (s) => (s.dungeon.deepestFloor || 1) >= 11 },
    { label: "Master Endgame: Push to B20+ & Mythos cases!", tab: "open", done: (s) => (s.dungeon.deepestFloor || 1) >= 20 },
  ];

  function hasAffordableSkill() {
    const unlocked = new Set(state.skills || ["core"]);
    return DATA.SKILL_TREE.some(
      (n) => !unlocked.has(n.id) && n.requires.every((r) => unlocked.has(r)) && state.balance >= n.cost
    );
  }

  function hasTradeUpReady() {
    const tiers = ["common", "uncommon", "rare", "epic", "legendary", "mythic", "celestial", "primordial", "transcendent", "omnipotent", "eternal"];
    return tiers.some(
      (t) => state.inventory.filter((i) => i.rarity === t && !i.locked && !isItemEquipped(i.uid)).length >= 10
    );
  }

  function renderGoalBar() {
    const strip = $("goalStrip");
    if (!strip) return;
    if (goalDismissed) {
      strip.classList.add("hidden");
      return;
    }
    strip.classList.remove("hidden");
    const doneCount = GUIDED_GOALS.filter((g) => g.done(state)).length;
    const currentIdx = GUIDED_GOALS.findIndex((g) => !g.done(state));
    const goal = currentIdx >= 0 ? GUIDED_GOALS[currentIdx] : GUIDED_GOALS[GUIDED_GOALS.length - 1];
    $("goalStepBadge").textContent = currentIdx >= 0 ? `GOAL ${currentIdx + 1}/${GUIDED_GOALS.length}` : "ALL GOALS ★";
    $("goalText").textContent = goal.label;
    $("goalProgressFill").style.width = `${Math.round((doneCount / GUIDED_GOALS.length) * 100)}%`;
    $("btnGoalGo").onclick = () => {
      sound.playButton();
      switchTab(goal.tab);
    };
  }

  // Header & Ticker
  function renderHeader() {
    if (state.balance > (state.peakBalance || 0)) {
      state.peakBalance = Number(state.balance.toFixed(2));
    }
    const pName = (state.account && state.account.username) || "Player";
    const pColor = (state.account && state.account.color) || "#38bdf8";
    const pNameEl = $("playerNameTop");
    const pDotEl = $("playerDot");
    const sAccEl = $("statsAccountName");
    if (pNameEl) pNameEl.textContent = pName;
    if (pDotEl) {
      pDotEl.style.background = pColor;
      pDotEl.style.boxShadow = `0 0 8px ${hexToRgba(pColor, 0.7)}`;
    }
    if (sAccEl) sAccEl.textContent = pName;

    const dotTU = $("dotTradeUp");
    const dotSk = $("dotSkills");
    const dotSrv = $("dotServerStatus");
    if (dotTU) dotTU.classList.toggle("hidden", !hasTradeUpReady());
    if (dotSk) dotSk.classList.toggle("hidden", !hasAffordableSkill());
    if (dotSrv) dotSrv.classList.toggle("online", Boolean(mp && mp.connected));

    renderGoalBar();

    $("balanceValue").textContent = fmtMoney(state.balance);
    $("balanceRate").textContent = `+${fmtMoney(getTotalRangeDps())}/s`;
    $("invCountBadge").textContent = String(state.inventory.length);
    const achReady = getClaimableAchCount();
    const achBadge = $("achClaimBadge");
    if (achBadge) {
      achBadge.textContent = String(achReady);
      achBadge.classList.toggle("hidden", achReady === 0);
    }
    $("soundIcon").textContent = state.soundEnabled ? "🔊" : "🔇";
    $("fastSpinToggle").checked = Boolean(state.fastSpin);
    const rSfx = $("rangeSoundToggle");
    if (rSfx) rSfx.checked = Boolean(state.rangeSoundEnabled);

    const freeBtn = $("btnClaimFreeTop");
    freeBtn.classList.remove("hidden");
    freeBtn.textContent = "FREE 1× CRATE";

    const b5 = $("segBtn5");
    const b10 = $("segBtn10");
    if (b5) {
      const unlocked5 = isQtyUnlocked(5);
      b5.textContent = unlocked5 ? "5×" : "5× 🔒";
      b5.classList.toggle("locked", !unlocked5);
    }
    if (b10) {
      const unlocked10 = isQtyUnlocked(10);
      b10.textContent = unlocked10 ? "10×" : "10× 🔒";
      b10.classList.toggle("locked", !unlocked10);
    }

    if (!isQtyUnlocked(state.openQty)) state.openQty = 1;
    document.querySelectorAll(".seg-btn").forEach((btn) => {
      btn.classList.toggle("active", Number(btn.dataset.qty) === state.openQty);
    });

    const ub = $("upgradesBalance");
    if (ub) ub.textContent = fmtMoney(state.balance);
    const rr = $("rangeTotalRate");
    if (rr) rr.textContent = `${fmtMoney(getTotalRangeDps())}/s`;
    const re = $("rangeTotalEarned");
    if (re) re.textContent = fmtMoney(state.stats.rangeEarned || 0);
  }

  function renderTicker() {
    const track = $("recentDropsTrack");
    if (!state.recentDrops.length) {
      track.innerHTML = `<span class="ticker-empty">Open your free 1× starter crate to start your drop feed…</span>`;
      return;
    }

    track.innerHTML = state.recentDrops
      .slice(0, 20)
      .map((item) => {
        const rarity = DATA.RARITIES[item.rarity] || DATA.RARITIES.common;
        return `
          <div class="ticker-chip" style="--rarity-color:${rarity.color}" data-uid="${escapeHtml(item.uid)}" title="Inspect ${escapeHtml(item.weapon)} | ${escapeHtml(item.skin)}">
            ${item.statTrak ? `<span class="st-dot">ST™</span>` : ""}
            ${finishBadgeHTML(item)}
            <span>${escapeHtml(item.weapon)} | ${escapeHtml(item.skin)}</span>
            <span class="tk-price">${fmtMoney(getSellPrice(item))}</span>
          </div>
        `;
      })
      .join("");

    track.querySelectorAll(".ticker-chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        const found = getItemByUid(chip.dataset.uid) ||
          state.recentDrops.find((i) => i.uid === chip.dataset.uid);
        if (found) openInspectModal(found);
      });
    });
  }

  // Sections & Crate Selector
  function renderSectionTabs() {
    const container = $("sectionTabs");

    container.innerHTML = DATA.SECTIONS.map((sec) => {
      const isActive = sec.id === state.selectedSection;
      const cratesInSec = DATA.CRATES.filter((c) => c.section === sec.id);
      const canAffordAny = cratesInSec.some(
        (c) => c.alwaysFreeSingle || state.balance >= c.price
      );
      return `
        <button class="section-tab ${isActive ? "active" : ""}" data-section-id="${sec.id}"
          role="tab" aria-selected="${isActive}" style="--sec-color:${sec.color};">
          <div class="section-tab-head">
            <span class="section-tab-name">
              <span class="sec-dot">${sec.icon}</span>
              ${escapeHtml(sec.name)}
            </span>
            ${canAffordAny ? `<span class="sec-ready-dot" title="Affordable crate available"></span>` : ""}
          </div>
          <span class="section-tab-sub">${escapeHtml(sec.subtitle)}</span>
        </button>
      `;
    }).join("");

    container.querySelectorAll(".section-tab").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (isSpinning) return;
        sound.playButton();
        const secId = btn.dataset.sectionId;
        state.selectedSection = secId;
        const cratesInSec = DATA.CRATES.filter((c) => c.section === secId);
        if (!cratesInSec.some((c) => c.id === state.selectedCrateId) && cratesInSec.length) {
          state.selectedCrateId = cratesInSec[0].id;
        }
        saveState();
        renderAll();
      });
    });
  }

  function renderCrates() {
    const container = $("crateSelector");
    const cratesInSec = DATA.CRATES.filter((c) => c.section === state.selectedSection);

    container.innerHTML = cratesInSec.map((crate) => {
      const isActive = crate.id === state.selectedCrateId;
      const isFreeDisplay = Boolean(crate.alwaysFreeSingle) && state.openQty === 1;
      const affordable = Boolean(crate.alwaysFreeSingle) || state.balance >= crate.price;
      const visibleCount = DATA.getVisibleItems(crate).length;
      return `
        <button class="crate-card ${isActive ? "active" : ""} ${affordable ? "" : "unaffordable"}"
          data-crate-id="${crate.id}"
          style="--crate-accent:${crate.accent}; --crate-accent-soft:${hexToRgba(crate.accent, 0.2)};">
          <div class="crate-card-art">${ART.renderCrateIconSVG(crate.accent)}</div>
          <div class="crate-card-info">
            <div class="crate-card-meta">
              <span class="crate-card-series">${escapeHtml(crate.series)} · ${visibleCount} items</span>
            </div>
            <div class="crate-card-name">${escapeHtml(crate.name)}</div>
          </div>
          <div class="crate-card-price ${isFreeDisplay ? "is-free" : ""}">
            ${isFreeDisplay ? "FREE" : fmtMoney(crate.price)}
          </div>
        </button>
      `;
    }).join("");

    container.querySelectorAll(".crate-card").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (isSpinning) return;
        sound.playButton();
        state.selectedCrateId = btn.dataset.crateId;
        saveState();
        renderAll();
      });
    });
  }

  function renderStageMeta() {
    const crate = getActiveCrate();
    const tag = $("activeCrateTag");
    tag.textContent = crate.tag;
    tag.style.color = crate.accent;
    tag.style.background = hexToRgba(crate.accent, 0.16);
    $("activeCrateTitle").textContent = crate.name;

    const oddsChips = DATA.getCrateOddsEntries(crate)
      .map(([rarityId, prob]) => {
        const r = DATA.RARITIES[rarityId];
        return `<span class="odds-chip" style="--chip-color:${r.color};">${escapeHtml(r.shortName)} ${(prob * 100).toFixed(0)}%</span>`;
      })
      .join("");
    $("activeCrateDesc").innerHTML = `${escapeHtml(crate.description)}<div class="crate-odds-strip">${oddsChips}</div>`;

    const isFreeNow = Boolean(crate.alwaysFreeSingle) && state.openQty === 1;
    const totalCost = getEffectiveCost(crate, state.openQty);

    $("totalCostValue").textContent = totalCost === 0 ? "FREE" : fmtMoney(totalCost);
    $("totalCostValue").style.color = totalCost === 0 ? "#fde047" : "var(--gold)";

    const btn = $("btnOpenCrate");
    const label = $("openBtnLabel");
    const notice = $("stageNotice");
    const coopOpenBtn = $("btnCoopOpenCrate");
    if (coopOpenBtn) {
      coopOpenBtn.classList.toggle("hidden", !(mp && mp.roomCode));
    }

    btn.classList.toggle("is-free", isFreeNow && !isSpinning);

    if (isFreeNow) {
      label.textContent = "OPEN FREE 1× CRATE";
    } else if (state.openQty > 1) {
      label.textContent = `UNLOCK ${state.openQty} CASES`;
    } else {
      label.textContent = "UNLOCK CASE";
    }

    if (isSpinning) {
      btn.disabled = true;
      notice.textContent = "Rolling…";
      notice.style.color = "#facc15";
    } else if (crate.alwaysFreeSingle && state.openQty > 1) {
      notice.innerHTML = `<button class="inline-free-link" id="inlineSwitch1x">1× is ALWAYS FREE — Switch to 1× →</button>`;
      const sw = $("inlineSwitch1x");
      if (sw) sw.addEventListener("click", () => {
        state.openQty = 1;
        saveState();
        renderHeader();
        renderCrates();
        renderStageMeta();
        renderIdleReels();
      });
      btn.disabled = false;
    } else if (state.balance < totalCost) {
      btn.disabled = false;
      notice.innerHTML = `<button class="inline-free-link" id="inlineJumpFree">Open Free 1× Sidearm Supply →</button>`;
      const jumpBtn = $("inlineJumpFree");
      if (jumpBtn) jumpBtn.addEventListener("click", jumpToStarterCrate);
    } else {
      btn.disabled = false;
      if (isFreeNow) {
        notice.textContent = "Always FREE at 1× (even with cash!)";
        notice.style.color = "#fde047";
      } else {
        notice.textContent = "";
      }
    }

    setAmbientGlow(crate.accent);
  }

  function applyReelClasses(wrapper, qty) {
    wrapper.classList.toggle("multi", qty > 1 && qty < 5);
    wrapper.classList.toggle("multi-5", qty === 5);
    wrapper.classList.toggle("multi-10", qty === 10);
  }

  function renderReelItemHTML(item, isWinner = false) {
    const rarity = DATA.RARITIES[item.rarity] || DATA.RARITIES.common;
    const isMystery = Boolean(item.isMysterySpecial);
    const isSecretTile = Boolean(item.isSecretMystery) || item.rarity === "secret";
    const finClass = finishBorderClass(item);
    return `
      <div class="reel-item ${isMystery ? "is-mystery" : ""} ${isSecretTile ? "is-secret" : ""} ${finClass} ${isWinner ? "is-winner" : ""}"
        style="--rarity-color:${rarity.color}; --rarity-glow:${rarity.glow}; --item-bg:${rarity.bg};">
        <div class="reel-item-art">
          ${ART.renderWeaponSVG(item, { width: 136, height: 68 })}
        </div>
        <div class="reel-item-meta">
          <span class="reel-weapon">${escapeHtml(item.weapon)}</span>
          <span class="reel-skin">${escapeHtml(item.skin)}</span>
        </div>
      </div>
    `;
  }

  function renderIdleReels() {
    const crate = getActiveCrate();
    const qty = state.openQty;
    const wrapper = $("reelsWrapper");
    applyReelClasses(wrapper, qty);

    let html = "";
    for (let r = 0; r < qty; r++) {
      let cards = "";
      for (let i = 0; i < 20; i++) {
        cards += renderReelItemHTML(DATA.pickDisplayTile(crate));
      }
      html += `
        <div class="reel-viewport" data-reel="${r}">
          <div class="reel-marker"></div>
          <div class="reel-track" id="reelTrack_${r}">${cards}</div>
        </div>
      `;
    }
    wrapper.innerHTML = html;

    for (let r = 0; r < qty; r++) {
      const vp = wrapper.querySelector(`[data-reel="${r}"]`);
      const track = $(`reelTrack_${r}`);
      if (vp && track) {
        const vpW = vp.clientWidth || 500;
        const x = -(6 * CARD_STRIDE + CARD_WIDTH / 2 - vpW / 2);
        track.style.transform = `translate3d(${x}px, 0, 0)`;
      }
    }
  }

  function renderCaseContents() {
    const crate = getActiveCrate();
    const sorted = [...DATA.getVisibleItems(crate)].sort((a, b) => {
      const ra = DATA.RARITIES[a.rarity].order;
      const rb = DATA.RARITIES[b.rarity].order;
      return rb - ra || b.basePrice - a.basePrice;
    });

    const sec = DATA.SECTIONS.find((s) => s.id === crate.section);
    $("caseContentsMeta").textContent = `${sorted.length} items · ${sec ? sec.name : ""} section`;
    $("caseContentsGrid").innerHTML = sorted
      .map((item) => {
        const rarity = DATA.RARITIES[item.rarity];
        const chancePct = DATA.getItemChanceInCrate(crate, item) * 100;
        const prof = DATA.getWeaponProfile(item.type);
        return `
          <div class="skin-card" style="--rarity-color:${rarity.color}; --rarity-glow:${rarity.glow}; --item-bg:${rarity.bg};">
            <div class="skin-card-top">
              <span class="skin-rarity-label">${escapeHtml(rarity.shortName)}</span>
              <span class="badge-wear">${chancePct.toFixed(1)}%</span>
            </div>
            <div class="skin-art">${ART.renderWeaponSVG(item)}</div>
            <div class="skin-info">
              <div class="skin-weapon">${escapeHtml(item.weapon)}</div>
              <div class="skin-name">${escapeHtml(item.skin)}</div>
            </div>
            <div class="skin-footer">
              <span class="skin-price">~${fmtMoney(item.basePrice)}</span>
              <span class="badge-wear">${(1 / prof.shotInterval).toFixed(1)}/s</span>
            </div>
          </div>
        `;
      })
      .join("");
  }

  // Spinner Physics & Animation
  function easeOutQuint(t) {
    return 1 - Math.pow(1 - t, 5);
  }

  function startOpenCrates() {
    if (isSpinning) return;
    const crate = getActiveCrate();
    const qty = state.openQty;
    const totalCost = getEffectiveCost(crate, qty);

    if (state.balance < totalCost) {
      sound.playButton();
      const notice = $("stageNotice");
      notice.innerHTML = `<button class="inline-free-link" id="inlineJumpFree2">Open Free 1× Sidearm Supply →</button>`;
      const j = $("inlineJumpFree2");
      if (j) j.addEventListener("click", jumpToStarterCrate);
      return;
    }

    isSpinning = true;

    state.balance = Number((state.balance - totalCost).toFixed(2));
    state.stats.totalSpent = Number((state.stats.totalSpent + totalCost).toFixed(2));
    saveState();
    renderHeader();
    renderStageMeta();
    sound.playOpenLatch();

    const wrapper = $("reelsWrapper");
    applyReelClasses(wrapper, qty);

    const winners = [];
    const reelConfigs = [];
    let html = "";

    const doubleChance = (state.upgrades.doubleDrop || 0) * 0.03 + (hasSkill("l7") ? 0.04 : 0) + (hasSkill("l10") ? 0.06 : 0) + (getRuneMult("double") - 1);
    const tripleChance = (state.upgrades.tripleDrop || 0) * 0.02 + (hasSkill("l10") ? 0.03 : 0) + (hasSkill("l12") ? 0.06 : 0) + (getRuneMult("triple") - 1);
    const secretSkillMult = (hasSkill("l5") ? 2.0 : 1.0) * (hasSkill("l13") ? 2.0 : 1.0) * (hasSkill("l15") ? 2.0 : 1.0);
    const secretUpgMult = 1 + (state.upgrades.secretHunter || 0) * 0.18;
    const pullValMult = (1 + (state.upgrades.valueFloor || 0) * 0.08) * (hasSkill("l6") ? 1.25 : 1.0) * (hasSkill("l14") ? 1.4 : 1.0) * (hasSkill("l15") ? 2.0 : 1.0);
    const prismMult = (1 + (state.upgrades.cosmicMagnet || 0) * 0.12) * (hasSkill("l3") ? 1.2 : 1.0) * (hasSkill("l11") ? 1.35 : 1.0);

    for (let r = 0; r < qty; r++) {
      const winner = DATA.rollItem(crate, {
        finishLuckLevel: state.upgrades.finishLuck || 0,
        bonusFinishLuck: (hasSkill("l1") ? 1 : 0) + (hasSkill("l2") ? 1.5 : 0) + (hasSkill("l6") ? 2.5 : 0) + (getRuneMult("luck") - 1) * 4,
        statTrakLuckLevel: state.upgrades.statTrakLuck || 0,
        bonusStatTrakChance: (hasSkill("l4") ? 0.08 : 0) + (getRuneMult("st") - 1) * 0.15,
        durabilityLuckLevel: (state.upgrades.durabilityLuck || 0) + (hasSkill("l9") ? 2 : 0),
        wearLuckLevel: (state.upgrades.wearLuck || 0) + (hasSkill("l8") ? 2 : 0),
        secretMult: secretSkillMult * secretUpgMult * getRuneMult("secret"),
        prismaticMult: prismMult,
        valueMult: pullValMult,
      });
      winners.push(winner);

      // Bonus Double & Triple Drop upgrades!
      if (doubleChance > 0 && Math.random() < doubleChance) {
        winners.push({
          ...winner,
          uid: "itm_dup_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 7),
          isBonusDrop: true,
        });
      }
      if (tripleChance > 0 && Math.random() < tripleChance) {
        winners.push({
          ...winner,
          uid: "itm_tri_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 7),
          isBonusDrop: true,
        });
      }

      let cardsHtml = "";
      for (let i = 0; i < REEL_LENGTH; i++) {
        if (i === WIN_INDEX) {
          if (winner.rarity === "secret") {
            cardsHtml += renderReelItemHTML({
              isSecretMystery: true,
              rarity: "secret",
              weapon: "??? SECRET ???",
              skin: "Anomaly Detected",
              type: "secret_mystery",
            });
          } else if (winner.rarity === "legendary") {
            cardsHtml += renderReelItemHTML({
              isMysterySpecial: true,
              rarity: "legendary",
              weapon: "★ Legendary Item ★",
              skin: "???",
              type: "mystery",
            });
          } else {
            cardsHtml += renderReelItemHTML(winner);
          }
        } else {
          cardsHtml += renderReelItemHTML(DATA.pickDisplayTile(crate));
        }
      }

      html += `
        <div class="reel-viewport" data-reel="${r}">
          <div class="reel-marker"></div>
          <div class="reel-track" id="reelTrack_${r}">${cardsHtml}</div>
        </div>
      `;
    }

    wrapper.innerHTML = html;

    const baseDuration = getBaseSpinDuration();
    const staggerStep = qty >= 10 ? 45 : qty >= 5 ? 90 : state.fastSpin ? 140 : 320;

    for (let r = 0; r < qty; r++) {
      const vp = wrapper.querySelector(`[data-reel="${r}"]`);
      const track = $(`reelTrack_${r}`);
      const vpW = vp.clientWidth || 500;
      const startX = vpW / 2 - (2 * CARD_STRIDE + CARD_WIDTH / 2);
      const jitter = (Math.random() - 0.5) * (CARD_WIDTH - 24);
      const targetX = vpW / 2 - (WIN_INDEX * CARD_STRIDE + CARD_WIDTH / 2 + jitter);

      reelConfigs.push({
        index: r,
        track,
        vpW,
        startX,
        targetX,
        duration: baseDuration + r * staggerStep,
        lastCardPassed: -1,
        done: false,
        winner: winners.filter((w) => !w.isBonusDrop)[r],
      });
      track.style.transform = `translate3d(${startX}px, 0, 0)`;
    }

    const startTime = performance.now();

    function frame(now) {
      let allDone = true;
      let playedTickThisFrame = false;

      for (const cfg of reelConfigs) {
        if (cfg.done) continue;
        const elapsed = now - startTime;
        const t = Math.min(1, elapsed / cfg.duration);
        const eased = easeOutQuint(t);
        const currentX = cfg.startX + (cfg.targetX - cfg.startX) * eased;
        cfg.track.style.transform = `translate3d(${currentX}px, 0, 0)`;

        const centerWorld = cfg.vpW / 2 - currentX;
        const cardIdx = Math.floor(centerWorld / CARD_STRIDE);
        if (cardIdx !== cfg.lastCardPassed) {
          if (cfg.lastCardPassed !== -1 && !playedTickThisFrame && cfg.index === 0) {
            sound.playTick(1 - t);
            playedTickThisFrame = true;
          }
          cfg.lastCardPassed = cardIdx;
        }

        if (t >= 1) {
          cfg.done = true;
          const winningEl = cfg.track.children[WIN_INDEX];
          if (winningEl && cfg.winner) {
            if (cfg.winner.rarity === "legendary" || cfg.winner.rarity === "secret") {
              winningEl.outerHTML = renderReelItemHTML(cfg.winner, true);
            } else {
              winningEl.classList.add("is-winner");
            }
          }
        } else {
          allDone = false;
        }
      }

      if (!allDone) {
        requestAnimationFrame(frame);
      } else {
        finishSpin(winners);
      }
    }

    requestAnimationFrame(frame);
  }

  function shouldAutoSell(item) {
    if (!state.autoSell) return false;
    if (["mythic", "celestial", "primordial", "transcendent", "omnipotent", "eternal", "astral", "secret"].includes(item.rarity)) return false;
    if (!state.autoSell[item.rarity]) return false;
    if (state.autoSell.keepFinish && item.finishId && item.finishId !== "standard") return false;
    if (state.autoSell.keepStatTrak && item.statTrak) return false;
    return true;
  }

  function finishSpin(winners) {
    isSpinning = false;
    lastPull = winners;

    let highestRarity = DATA.RARITIES.common;
    let pulledSpecialFinish = false;
    let autoSoldTotal = 0;
    let autoSoldCount = 0;

    for (const item of winners) {
      state.recentDrops.unshift(item);
      if (!item.isBonusDrop) {
        state.stats.totalOpened += 1;
      }
      if (item.rarity === "secret") {
        state.stats.secretFound = (state.stats.secretFound || 0) + 1;
      } else {
        state.stats.rarityCounts[item.rarity] = (state.stats.rarityCounts[item.rarity] || 0) + 1;
      }

      if (["diamond", "rainbow", "cosmic"].includes(item.finishId)) {
        pulledSpecialFinish = true;
      }

      if (!state.stats.bestItem || item.value > state.stats.bestItem.value) {
        state.stats.bestItem = { ...item };
      }

      const rObj = DATA.RARITIES[item.rarity];
      if (rObj && rObj.order > highestRarity.order) {
        highestRarity = rObj;
      }

      if (shouldAutoSell(item)) {
        const pay = getSellPrice(item);
        item.autoSold = true;
        item.autoSoldAmount = pay;
        autoSoldTotal += pay;
        autoSoldCount += 1;
      } else {
        state.inventory.unshift(item);
      }
    }

    if (autoSoldCount > 0) {
      autoSoldTotal = Number(autoSoldTotal.toFixed(2));
      state.balance = Number((state.balance + autoSoldTotal).toFixed(2));
      state.stats.totalEarned = Number((state.stats.totalEarned + autoSoldTotal).toFixed(2));
      state.stats.autoSoldCount = (state.stats.autoSoldCount || 0) + autoSoldCount;
      sound.playSell();
      showToast(`Auto-sold ${autoSoldCount} item(s) for +${fmtMoney(autoSoldTotal)}!`);
    }

    if (state.recentDrops.length > 30) {
      state.recentDrops = state.recentDrops.slice(0, 30);
    }

    // Share live pull results with everyone in our Co-Op Lobby!
    if (mp && mp.roomCode && mp.connected) {
      mp.send({
        type: "coop_case_result",
        items: winners.map((it) => ({
          weapon: it.weapon,
          skin: it.skin,
          rarity: it.rarity,
          finishBadge: it.finishBadge || "",
          finishId: it.finishId || "standard",
          statTrak: Boolean(it.statTrak),
          value: getSellPrice(it),
        })),
      });
    }

    saveState();
    renderHeader();
    renderSectionTabs();
    renderCrates();
    renderStageMeta();
    renderTicker();
    if (activeTab === "dungeon") renderDungeon();
    if (activeTab === "ranks") renderLeaderboard();
    if (activeTab === "range") renderRange();
    if (activeTab === "tradeup") renderTradeUp();
    if (activeTab === "forge") renderForge();
    if (activeTab === "runes") renderRunes();
    if (activeTab === "skills") renderSkillTree();
    if (activeTab === "upgrades") renderUpgrades();
    if (activeTab === "inventory") renderInventory();
    if (activeTab === "stats") renderStats();

    sound.playReveal(highestRarity.id);
    setAmbientGlow(highestRarity.color);

    if (["secret", "astral", "eternal", "omnipotent", "transcendent", "primordial", "celestial"].includes(highestRarity.id)) {
      burstParticles(highestRarity.color, 260, true);
    } else if (highestRarity.id === "mythic") {
      burstParticles("#ff5722", 200, true);
    } else if (highestRarity.id === "legendary" || pulledSpecialFinish) {
      burstParticles("#ffd700", 170, pulledSpecialFinish);
    } else if (highestRarity.id === "epic") {
      burstParticles("#a855f7", 120);
    } else if (highestRarity.id === "rare") {
      burstParticles("#3b82f6", 70);
    }

    if (autoRollEnabled && activeTab === "open") {
      // Keep rolling automatically without blocking modal (items stay safely in inventory!)
      if (["legendary", "mythic", "celestial", "primordial", "transcendent", "omnipotent", "eternal", "astral", "secret"].includes(highestRarity.id)) {
        const bestPull = [...winners].sort((a, b) => b.value - a.value)[0];
        showToast(`🔥 Auto-Roll kept ${bestPull.weapon} | ${bestPull.skin} (${fmtMoney(getSellPrice(bestPull))})!`);
      }
      const nextCrate = getActiveCrate();
      const nextCost = getEffectiveCost(nextCrate, state.openQty);
      if (state.balance >= nextCost) {
        clearTimeout(autoRollTimer);
        autoRollTimer = setTimeout(() => {
          if (autoRollEnabled && activeTab === "open" && !isSpinning) {
            startOpenCrates();
          }
        }, getAutoRollDelayMs());
      } else {
        autoRollEnabled = false;
        const t = $("autoRollToggle");
        if (t) {
          t.checked = false;
          t.closest(".autoroll-chip")?.classList.remove("active");
        }
        showToast("Auto-Roll paused — not enough balance for this crate!");
      }
      return;
    }

    setTimeout(() => {
      openRevealModal(winners, highestRarity);
    }, 320);
  }

  // Reveal Modal
  function openRevealModal(items, highestRarity) {
    const bonusCount = items.filter((i) => i.isBonusDrop).length;
    const header = $("revealHeader");
    header.textContent = highestRarity.id === "secret"
      ? "⚠ IMPOSSIBLE SECRET UNBOXED ⚠"
      : highestRarity.id === "legendary"
        ? `★ LEGENDARY ITEM UNBOXED ★${bonusCount ? ` (+${bonusCount} BONUS)` : ""}`
        : items.length > 1
          ? `UNBOXED ${items.length} ITEMS${bonusCount ? ` (${bonusCount} BONUS DROP!)` : ""}`
          : `YOU UNBOXED — ${highestRarity.name.toUpperCase()}`;
    header.style.color = highestRarity.color;

    const grid = $("revealItemsGrid");
    grid.innerHTML = items
      .map((item) => {
        const rarity = DATA.RARITIES[item.rarity] || DATA.RARITIES.common;
        const isSecret = item.rarity === "secret";
        return `
          <div class="reveal-item-box ${isSecret ? "is-secret-card" : ""} ${finishBorderClass(item)}"
            style="--rarity-color:${rarity.color}; --rarity-glow:${rarity.glow}; --item-bg:${rarity.bg};">
            <div style="display:flex; gap:5px; align-items:center; flex-wrap:wrap; justify-content:center;">
              ${item.autoSold ? `<span class="badge-autosold">AUTO-SOLD</span>` : ""}
              ${item.isBonusDrop ? `<span class="badge-finish finish-gold">BONUS 2×</span>` : ""}
              ${isSecret ? `<span class="badge-finish finish-rainbow">SECRET</span>` : ""}
              ${finishBadgeHTML(item)}
              ${item.statTrak ? `<span class="badge-st">StatTrak™</span>` : ""}
              <span class="badge-wear">${escapeHtml(item.wearId)}</span>
            </div>
            <div class="skin-art">${ART.renderWeaponSVG(item, { width: 220, height: 108 })}</div>
            <div class="reveal-item-weapon">${escapeHtml(item.weapon)}</div>
            <div class="reveal-item-skin">${escapeHtml(item.skin)}</div>
            <div class="badge-wear">Float: ${item.float.toFixed(4)} · <span style="color:${item.durabilityColor || "#22c55e"};">DUR ${item.durability || 50}%</span></div>
            <div class="reveal-item-price">${item.autoSold ? `+${fmtMoney(item.autoSoldAmount)}` : fmtMoney(getSellPrice(item))}</div>
          </div>
        `;
      })
      .join("");

    const remaining = items.filter((i) => !i.autoSold);
    const totalVal = remaining.reduce((s, i) => s + getSellPrice(i), 0);
    const sellBtn = $("btnRevealSellAll");
    sellBtn.textContent = remaining.length > 0 ? `Sell Kept (${fmtMoney(totalVal)})` : "All Auto-Sold";
    sellBtn.disabled = remaining.length === 0;

    const crate = getActiveCrate();
    const againBtn = $("btnRevealOpenAgain");
    againBtn.disabled = state.balance < getEffectiveCost(crate, state.openQty);

    $("revealModal").classList.add("open");
    $("revealModal").setAttribute("aria-hidden", "false");
  }

  function closeRevealModal() {
    $("revealModal").classList.remove("open");
    $("revealModal").setAttribute("aria-hidden", "true");
    setAmbientGlow(getActiveCrate().accent);
  }

  function sellItemsByUids(uids) {
    const uidSet = new Set(uids);
    let gained = 0;
    let soldCount = 0;

    state.inventory = state.inventory.filter((item) => {
      if (uidSet.has(item.uid) && !item.locked) {
        gained += getSellPrice(item);
        soldCount += 1;
        // Unequip gracefully if sold from the Range
        for (let i = 0; i < state.rangeEquipped.length; i++) {
          if (state.rangeEquipped[i] === item.uid) state.rangeEquipped[i] = null;
        }
        return false;
      }
      return true;
    });

    if (soldCount > 0) {
      gained = Number(gained.toFixed(2));
      state.balance = Number((state.balance + gained).toFixed(2));
      state.stats.totalEarned = Number((state.stats.totalEarned + gained).toFixed(2));
      sound.playSell();
      saveState();
      renderHeader();
      renderSectionTabs();
      renderCrates();
      renderStageMeta();
      if (activeTab === "dungeon") renderDungeon();
    if (activeTab === "ranks") renderLeaderboard();
    if (activeTab === "range") renderRange();
      if (activeTab === "upgrades") renderUpgrades();
      renderInventory();
      if (activeTab === "stats") renderStats();
    }
    return { gained, soldCount };
  }

  // =====================================
  // SHOOTING RANGE (Passive Income Squad)
  // =====================================
  function renderRange() {
    const slotsUnlocked = getUnlockedRangeSlots();
    const container = $("rangeLanes");
    if (!container) return;

    $("rangeTotalRate").textContent = `${fmtMoney(getTotalRangeDps())}/s`;
    $("rangeTotalEarned").textContent = fmtMoney(state.stats.rangeEarned || 0);

    let html = "";
    for (let i = 0; i < MAX_RANGE_SLOTS; i++) {
      const unlocked = i < slotsUnlocked;
      const item = unlocked ? getItemByUid(state.rangeEquipped[i]) : null;

      if (!unlocked) {
        html += `
          <div class="range-lane locked">
            <div class="lane-header">
              <div class="lane-title-wrap">
                <span class="lane-badge">LANE ${i + 1}</span>
                <span class="lane-weapon-name" style="color:var(--text-muted);">Operator Locked</span>
              </div>
              <span class="badge-wear">🔒</span>
            </div>
            <div class="lane-stage">
              <div class="lane-floor"></div>
              <div class="lane-empty-msg">Unlock <strong>Operator Slots</strong> in Upgrades (Lane 1 starts at $500) to earn passive cash!</div>
            </div>
            <div class="lane-footer">
              <span class="lane-pill">Paid Range (0–6 Slots)</span>
              <button class="secondary-btn" data-go-upgrades="1">Go to Upgrades</button>
            </div>
          </div>
        `;
        continue;
      }

      if (!item) {
        html += `
          <div class="range-lane" data-lane="${i}">
            <div class="lane-header">
              <div class="lane-title-wrap">
                <span class="lane-badge">LANE ${i + 1}</span>
                <span class="lane-weapon-name" style="color:var(--text-dim);">No Weapon Equipped</span>
              </div>
              <span class="lane-metrics">$0.00/s</span>
            </div>
            <div class="lane-stage">
              <div class="lane-floor"></div>
              <div class="operator-wrap">
                <div class="operator-figure"><div class="op-head"></div><div class="op-body"></div></div>
              </div>
              <div class="lane-empty-msg">Equip a gun from your inventory to start shooting targets!</div>
              <div class="target-wrap"><div class="target-board"></div><div class="target-stand"></div></div>
            </div>
            <div class="lane-footer">
              <span class="lane-pill">Idle</span>
              <div class="lane-btns">
                <button class="accent-btn" data-equip-lane="${i}">Equip Weapon</button>
              </div>
            </div>
          </div>
        `;
        continue;
      }

      const rs = getItemRangeStats(item);
      const rarity = DATA.RARITIES[item.rarity] || DATA.RARITIES.common;
      const isMelee = Boolean(rs.profile.isMelee);
      html += `
        <div class="range-lane" id="rangeLane_${i}" data-lane="${i}" style="border-color:${hexToRgba(rarity.color, 0.5)};">
          <div class="lane-header">
            <div class="lane-title-wrap">
              <span class="lane-badge">LANE ${i + 1}</span>
              ${finishBadgeHTML(item)}
              <span class="lane-weapon-name" style="color:${rarity.color};">${escapeHtml(item.weapon)} | ${escapeHtml(item.skin)}</span>
            </div>
            <span class="lane-metrics">+${fmtMoney(rs.effectiveDps)}/s</span>
          </div>
          <div class="lane-stage ${isMelee ? "is-melee" : ""}" id="laneStage_${i}">
            <div class="lane-floor"></div>
            <div class="operator-wrap" id="opWrap_${i}">
              <div class="operator-figure"><div class="op-head"></div><div class="op-body"></div></div>
              <div class="operator-gun">
                ${ART.renderWeaponSVG(item, { width: 112, height: 56 })}
                ${!isMelee ? `<div class="muzzle-flash" id="muzzle_${i}" style="--flash-color:${rs.profile.burstColor};"></div>` : ""}
              </div>
            </div>
            ${isMelee
              ? `<div class="slash-arc" id="slash_${i}" style="--slash-color:${rs.profile.burstColor};"></div>`
              : `<div class="tracer-beam" id="tracer_${i}" style="--tracer-color:${rs.profile.burstColor};"></div>`}
            <div class="target-wrap" id="target_${i}">
              <div class="target-board"></div>
              <div class="target-stand"></div>
            </div>
          </div>
          <div class="lane-footer">
            <div class="lane-stat-pills">
              <span class="lane-pill">${escapeHtml(rs.profile.label)}${isMelee ? " (Close)" : ""}</span>
              <span class="lane-pill">${rs.shotsPerSec.toFixed(1)} ${isMelee ? "hits/s" : "shots/s"}</span>
              <span class="lane-pill good">${fmtMoney(rs.perShot)}/hit</span>
            </div>
            <div class="lane-btns">
              <button class="secondary-btn" data-equip-lane="${i}" style="padding:6px 10px; font-size:12px;">Swap</button>
              <button class="danger-btn" data-unequip-lane="${i}" style="padding:6px 10px; font-size:12px;">Remove</button>
            </div>
          </div>
        </div>
      `;
    }

    container.innerHTML = html;

    container.querySelectorAll("[data-equip-lane]").forEach((btn) => {
      btn.addEventListener("click", () => {
        sound.playButton();
        openPickerModal(Number(btn.dataset.equipLane));
      });
    });
    container.querySelectorAll("[data-unequip-lane]").forEach((btn) => {
      btn.addEventListener("click", () => {
        sound.playButton();
        const idx = Number(btn.dataset.unequipLane);
        state.rangeEquipped[idx] = null;
        saveState();
        renderHeader();
        renderRange();
      });
    });
    container.querySelectorAll("[data-go-upgrades]").forEach((btn) => {
      btn.addEventListener("click", () => {
        sound.playButton();
        switchTab("upgrades");
      });
    });
  }

  function triggerLaneShotFX(laneIdx, payout, isCrit, weaponType) {
    if (activeTab !== "range") return;
    const stage = $(`laneStage_${laneIdx}`);
    const op = $(`opWrap_${laneIdx}`);
    const muzzle = $(`muzzle_${laneIdx}`);
    const tracer = $(`tracer_${laneIdx}`);
    const target = $(`target_${laneIdx}`);
    if (!stage) return;

    if (op) {
      op.classList.remove("recoil");
      void op.offsetWidth;
      op.classList.add("recoil");
      setTimeout(() => op.classList.remove("recoil"), 65);
    }
    if (muzzle) {
      muzzle.classList.remove("fire");
      void muzzle.offsetWidth;
      muzzle.classList.add("fire");
    }
    if (tracer) {
      tracer.classList.remove("fire");
      void tracer.offsetWidth;
      tracer.classList.add("fire");
    }
    const slash = $(`slash_${laneIdx}`);
    if (slash) {
      slash.classList.remove("fire");
      void slash.offsetWidth;
      slash.classList.add("fire");
    }
    if (target) {
      target.classList.remove("hit", "crit");
      void target.offsetWidth;
      target.classList.add("hit");
      if (isCrit) target.classList.add("crit");
      setTimeout(() => target.classList.remove("hit", "crit"), 110);
    }

    // Floating cash popup (cap popups so fast SMGs stay super silky)
    if (stage.querySelectorAll(".float-dmg").length < 5) {
      const pop = document.createElement("div");
      pop.className = "float-dmg" + (isCrit ? " crit" : "");
      pop.textContent = (isCrit ? "CRIT " : "") + "+" + fmtMoney(payout);
      pop.style.right = (14 + Math.random() * 24).toFixed(0) + "px";
      pop.style.top = (16 + Math.random() * 22).toFixed(0) + "px";
      stage.appendChild(pop);
      setTimeout(() => pop.remove(), 730);
    }

    if (state.rangeSoundEnabled && state.soundEnabled && performance.now() > rangeShotAudioCooldown) {
      sound.playRangeShot(weaponType, isCrit);
      rangeShotAudioCooldown = performance.now() + 70;
    }
  }

  function stepRangeLoop() {
    const now = performance.now();
    const dt = Math.min(0.25, Math.max(0, (now - lastRangeTickAt) / 1000));
    lastRangeTickAt = now;

    const slots = getUnlockedRangeSlots();
    let earnedThisTick = 0;
    let shotsThisTick = 0;

    for (let i = 0; i < slots; i++) {
      const item = getItemByUid(state.rangeEquipped[i]);
      if (!item) {
        laneTimers[i] = 0;
        continue;
      }

      const rs = getItemRangeStats(item);
      laneTimers[i] -= dt;
      if (laneTimers[i] <= 0) {
        // Carry remainder smoothly so high-ROF rifles/SMGs stay exact
        let shots = 0;
        while (laneTimers[i] <= 0 && shots < 3) {
          shots++;
          laneTimers[i] += rs.interval;
        }
        if (laneTimers[i] < 0) laneTimers[i] = rs.interval;

        const isCrit = rs.critChance > 0 && Math.random() < rs.critChance;
        const payout = Number((rs.perShot * shots * (isCrit ? (rs.critMult || 2.5) : 1)).toFixed(4));
        earnedThisTick += payout;
        shotsThisTick += shots;
        triggerLaneShotFX(i, payout, isCrit, item.type);
      }
    }

    if (earnedThisTick > 0) {
      state.balance = Number((state.balance + earnedThisTick).toFixed(4));
      state.stats.rangeEarned = Number(((state.stats.rangeEarned || 0) + earnedThisTick).toFixed(4));
      state.stats.rangeShots = (state.stats.rangeShots || 0) + shotsThisTick;
      $("balanceValue").textContent = fmtMoney(state.balance);
      const re = $("rangeTotalEarned");
      if (re && activeTab === "range") re.textContent = fmtMoney(state.stats.rangeEarned);
      const ub = $("upgradesBalance");
      if (ub && activeTab === "upgrades") ub.textContent = fmtMoney(state.balance);

      if (Date.now() - lastRangeSaveAt > 3000) {
        saveState();
        renderHeader();
        lastRangeSaveAt = Date.now();
      }
    }
  }

  function autoEquipBest() {
    const slots = getUnlockedRangeSlots();
    if (slots <= 0) {
      showToast("Unlock Lane 1 in Upgrades ($500) first! Try the FREE Dungeon tab to earn cash.");
      return;
    }
    const sorted = [...state.inventory].sort(
      (a, b) => getItemRangeStats(b).effectiveDps - getItemRangeStats(a).effectiveDps
    );
    state.rangeEquipped = new Array(MAX_RANGE_SLOTS).fill(null);
    for (let i = 0; i < slots && i < sorted.length; i++) {
      state.rangeEquipped[i] = sorted[i].uid;
      laneTimers[i] = 0.05 * i;
    }
    sound.playUpgrade();
    saveState();
    renderHeader();
    renderRange();
  }

  function openPickerModal(laneIdx, mode = "range") {
    pickerMode = mode;
    activePickerSlot = laneIdx;
    $("pickerModalTitle").textContent = mode === "dungeon"
      ? "Equip Weapon for Dungeon Crawl"
      : `Equip Weapon — Lane ${laneIdx + 1}`;
    const grid = $("pickerGrid");

    const sorted = [...state.inventory].sort((a, b) =>
      mode === "dungeon"
        ? getDungeonWeaponStats(b).dps - getDungeonWeaponStats(a).dps
        : getItemRangeStats(b).effectiveDps - getItemRangeStats(a).effectiveDps
    );

    if (!sorted.length) {
      grid.innerHTML = `<div class="empty-state"><h3>No weapons in inventory</h3><p>Open a free 1× crate first to arm yourself!</p></div>`;
    } else {
      grid.innerHTML = sorted
        .map((item) => {
          const rarity = DATA.RARITIES[item.rarity] || DATA.RARITIES.common;
          const ds = mode === "dungeon" ? getDungeonWeaponStats(item) : null;
          const rs = mode === "range" ? getItemRangeStats(item) : null;
          const alreadyAt = mode === "range" ? state.rangeEquipped.indexOf(item.uid) : (state.dungeon.weaponUid === item.uid ? 0 : -1);
          return `
            <div class="skin-card clickable ${item.rarity === "secret" ? "is-secret-card" : ""} ${finishBorderClass(item)}"
              data-pick-uid="${escapeHtml(item.uid)}"
              style="--rarity-color:${rarity.color}; --rarity-glow:${rarity.glow}; --item-bg:${rarity.bg};">
              <div class="skin-card-top">
                <div style="display:flex; gap:4px; align-items:center; flex-wrap:wrap;">
                  ${finishBadgeHTML(item)}
                  ${alreadyAt >= 0 ? `<span class="badge-equipped">${mode === "dungeon" ? "EQUIPPED" : `LANE ${alreadyAt + 1}`}</span>` : ""}
                </div>
                <span class="badge-wear">${(ds ? ds.shotsPerSec : rs.shotsPerSec).toFixed(1)}/s</span>
              </div>
              <div class="skin-art">${ART.renderWeaponSVG(item)}</div>
              <div class="skin-info">
                <div class="skin-weapon">${escapeHtml(item.weapon)}</div>
                <div class="skin-name">${escapeHtml(item.skin)}</div>
              </div>
              <div class="skin-footer">
                <span class="skin-price">${mode === "dungeon" ? `${Math.round(ds.dps).toLocaleString()} DPS` : `+${fmtMoney(rs.effectiveDps)}/s`}</span>
                <span class="badge-wear">${mode === "dungeon" ? `${Math.round(ds.dmg).toLocaleString()}/hit` : `${fmtMoney(rs.perShot)}/hit`}</span>
              </div>
            </div>
          `;
        })
        .join("");

      grid.querySelectorAll("[data-pick-uid]").forEach((card) => {
        card.addEventListener("click", () => {
          const uid = card.dataset.pickUid;
          if (pickerMode === "dungeon") {
            state.dungeon.weaponUid = uid;
            sound.playButton();
            saveState();
            closePickerModal();
            renderDungeon();
          } else {
            for (let i = 0; i < state.rangeEquipped.length; i++) {
              if (state.rangeEquipped[i] === uid) state.rangeEquipped[i] = null;
            }
            state.rangeEquipped[activePickerSlot] = uid;
            laneTimers[activePickerSlot] = 0.1;
            sound.playButton();
            saveState();
            closePickerModal();
            renderHeader();
            renderRange();
          }
        });
      });
    }

    $("pickerModal").classList.add("open");
    $("pickerModal").setAttribute("aria-hidden", "false");
  }

  function closePickerModal() {
    $("pickerModal").classList.remove("open");
    $("pickerModal").setAttribute("aria-hidden", "true");
    activePickerSlot = null;
  }

  // Upgrades Rendering & Purchase (33 upgrades across 5 categories + Synergy Discount!)
  function renderUpgrades() {
    $("upgradesBalance").textContent = fmtMoney(state.balance);
    const discPct = Math.round(getSynergyDiscount() * 100);
    $("upgradeDiscountVal").textContent = `-${discPct}% OFF`;

    const categories = [
      { id: "Crates", icon: "📦", label: "Crate & Opening Upgrades" },
      { id: "Economy", icon: "💰", label: "Economy & Loot Upgrades" },
      { id: "Range", icon: "🎯", label: "Shooting Range Upgrades" },
      { id: "Dungeon", icon: "⚔️", label: "Dungeon Combat Upgrades" },
      { id: "Forge", icon: "⚒️", label: "Forge & Rune Upgrades" },
    ];

    const container = $("upgradesContainer");
    container.innerHTML = categories
      .map((cat) => {
        const list = DATA.UPGRADES.filter((u) => u.category === cat.id);
        const cardsHtml = list
          .map((upg) => {
            const level = state.upgrades[upg.id] || 0;
            const isMax = level >= upg.maxLevel;
            const rawCost = isMax ? 0 : upg.costs[level];
            const finalCost = isMax ? 0 : getDiscountedUpgradeCost(rawCost);
            const hasDiscount = !isMax && finalCost < rawCost;
            const reqUnmet = upg.requires && (state.upgrades[upg.requires.id] || 0) < upg.requires.level;
            const canBuy = !isMax && !reqUnmet && state.balance >= finalCost;

            const pct = Math.min(100, Math.round((level / upg.maxLevel) * 100));
            const progressHtml = upg.maxLevel <= 10
              ? `<div class="upgrade-pips">${Array.from({ length: upg.maxLevel }, (_, idx) => `<span class="upgrade-pip ${idx < level ? "filled" : ""}"></span>`).join("")}</div>`
              : `<div class="upgrade-progress"><div class="upgrade-progress-fill" style="width:${pct}%"></div></div>`;

            let btnHtml = "MAXED";
            if (reqUnmet) {
              btnHtml = "LOCKED (Need 5×)";
            } else if (!isMax) {
              btnHtml = hasDiscount
                ? `<span class="upgrade-price-strike">${fmtMoney(rawCost)}</span>${fmtMoney(finalCost)}`
                : `BUY ${fmtMoney(finalCost)}`;
            }

            return `
              <div class="upgrade-card ${isMax ? "maxed" : ""}">
                <div class="upgrade-head">
                  <div class="upgrade-icon">${upg.icon}</div>
                  <div>
                    <div class="upgrade-name">${escapeHtml(upg.name)}</div>
                    <div class="upgrade-level-text">Level ${level} / ${upg.maxLevel}</div>
                  </div>
                </div>
                <p class="upgrade-desc">${escapeHtml(upg.desc)}</p>
                ${progressHtml}
                <div class="upgrade-footer">
                  <span class="upgrade-stat">${escapeHtml(upg.formatValue(level))}</span>
                  <button class="upgrade-buy-btn" data-upg-id="${upg.id}" ${canBuy ? "" : "disabled"}>
                    ${btnHtml}
                  </button>
                </div>
              </div>
            `;
          })
          .join("");

        return `
          <div class="upgrade-category-block">
            <h3 class="upgrade-category-title"><span>${cat.icon}</span> ${escapeHtml(cat.label)} <span class="section-meta">${list.length} upgrades</span></h3>
            <div class="upgrades-grid">${cardsHtml}</div>
          </div>
        `;
      })
      .join("");

    container.querySelectorAll(".upgrade-buy-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        buyUpgrade(btn.dataset.upgId);
      });
    });
  }

  function buyUpgrade(upgId) {
    const upg = DATA.UPGRADES.find((u) => u.id === upgId);
    if (!upg) return;
    const level = state.upgrades[upg.id] || 0;
    if (level >= upg.maxLevel) return;
    if (upg.requires && (state.upgrades[upg.requires.id] || 0) < upg.requires.level) return;

    const cost = getDiscountedUpgradeCost(upg.costs[level]);
    if (state.balance < cost) return;

    state.balance = Number((state.balance - cost).toFixed(2));
    state.upgrades[upg.id] = level + 1;
    sound.playUpgrade();
    burstParticles("#22c55e", 45);
    saveState();
    renderAll();
  }

  // Inventory Rendering
  function renderInventory() {
    const search = ($("invSearch").value || "").trim().toLowerCase();
    const rarityFilter = $("invRarityFilter").value;
    const sortBy = $("invSort").value;

    let items = [...state.inventory];
    if (search) {
      items = items.filter(
        (i) =>
          i.weapon.toLowerCase().includes(search) ||
          i.skin.toLowerCase().includes(search) ||
          (i.finishName && i.finishName.toLowerCase().includes(search))
      );
    }
    if (rarityFilter !== "all") {
      items = items.filter((i) => i.rarity === rarityFilter);
    }

    items.sort((a, b) => {
      if (sortBy === "value_desc") return getSellPrice(b) - getSellPrice(a);
      if (sortBy === "value_asc") return getSellPrice(a) - getSellPrice(b);
      if (sortBy === "float_asc") return a.float - b.float;
      if (sortBy === "rarity_desc") {
        return DATA.RARITIES[b.rarity].order - DATA.RARITIES[a.rarity].order || getSellPrice(b) - getSellPrice(a);
      }
      return b.obtainedAt - a.obtainedAt;
    });

    const totalVal = state.inventory.reduce((sum, i) => sum + getSellPrice(i), 0);
    $("invTotalItems").textContent = String(state.inventory.length);
    $("invTotalValue").textContent = fmtMoney(totalVal);

    const grid = $("inventoryGrid");
    if (!items.length) {
      grid.innerHTML = `
        <div class="empty-state">
          <h3>${state.inventory.length ? "No matching items" : "Your inventory is empty"}</h3>
          <p>${state.inventory.length ? "Try clearing your search or rarity filter." : "Open a crate to start building your collection."}</p>
        </div>
      `;
      return;
    }

    grid.innerHTML = items
      .map((item) => {
        const rarity = DATA.RARITIES[item.rarity] || DATA.RARITIES.common;
        const isSecret = item.rarity === "secret";
        const eq = isItemEquipped(item.uid);
        return `
          <div class="skin-card clickable ${isSecret ? "is-secret-card" : ""} ${finishBorderClass(item)}" data-uid="${escapeHtml(item.uid)}"
            style="--rarity-color:${rarity.color}; --rarity-glow:${rarity.glow}; --item-bg:${rarity.bg};">
            <div class="skin-card-top">
              <div style="display:flex; gap:4px; align-items:center; flex-wrap:wrap;">
                ${isSecret ? `<span class="badge-finish finish-rainbow">SECRET</span>` : ""}
                ${finishBadgeHTML(item)}
                ${modBadgesHTML(item)}
                ${item.statTrak ? `<span class="badge-st">ST™</span>` : ""}
                ${eq ? `<span class="badge-equipped">RANGE</span>` : ""}
                <span class="badge-wear">${escapeHtml(item.wearId)}</span>
              </div>
              ${item.locked ? `<span class="badge-lock" title="Favorited / Locked">🔒</span>` : ""}
            </div>
            <div class="skin-art">${ART.renderWeaponSVG(item)}</div>
            <div class="skin-info">
              <div class="skin-weapon">${escapeHtml(item.weapon)}</div>
              <div class="skin-name">${escapeHtml(item.skin)}</div>
            </div>
            <div class="skin-footer">
              <span class="skin-price">${fmtMoney(getSellPrice(item))}</span>
              <span class="durability-mini" style="--dur-color:${item.durabilityColor || "#22c55e"};">DUR ${item.durability || 50}%</span>
            </div>
            <div class="skin-mini-bar">
              <div class="skin-mini-bar-fill" style="width:${item.durability || 50}%; background:${item.durabilityColor || "#22c55e"};"></div>
            </div>
          </div>
        `;
      })
      .join("");

    grid.querySelectorAll(".skin-card").forEach((card) => {
      card.addEventListener("click", () => {
        const found = getItemByUid(card.dataset.uid);
        if (found) openInspectModal(found);
      });
    });
  }

  // Inspect Modal
  function openInspectModal(item) {
    activeInspectUid = item.uid;
    const rarity = DATA.RARITIES[item.rarity] || DATA.RARITIES.common;
    const isSecret = item.rarity === "secret";
    const inInventory = Boolean(getItemByUid(item.uid));
    const sellPrice = getSellPrice(item);
    const bonusPct = (state.upgrades.sellBonus || 0) * 10;
    const durVal = item.durability || 50;
    const durColor = item.durabilityColor || DATA.getDurabilityColor(durVal);
    const durLabel = item.durabilityLabel || DATA.getDurabilityLabel(durVal);
    const durBonusPct = ((DATA.getDurabilityMult(durVal) - 1) * 100).toFixed(1);
    const rs = getItemRangeStats(item);

    $("inspectBody").innerHTML = `
      <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap; margin-bottom:4px;">
        ${isSecret ? `<span class="badge-finish finish-rainbow">SECRET</span>` : ""}
        ${finishBadgeHTML(item)}
        ${item.statTrak ? `<span class="badge-st">StatTrak™</span>` : ""}
        <span class="badge-wear" style="color:${rarity.color}; border:1px solid ${rarity.color};">${escapeHtml(rarity.name)}</span>
      </div>
      <h2 class="modal-title" style="margin-top:6px;">${escapeHtml(item.weapon)} | ${escapeHtml(item.skin)}</h2>
      <p class="muted-text">Unboxed from ${escapeHtml(item.crateName || "Unknown Case")}</p>

      <div class="inspect-stage ${isSecret ? "is-secret-card" : ""} ${finishBorderClass(item)}"
        style="--rarity-color:${rarity.color}; --rarity-glow:${rarity.glow}; --item-bg:${rarity.bg};">
        ${ART.renderWeaponSVG(item, { width: 340, height: 170 })}
      </div>

      <div class="float-meter">
        <div style="display:flex; justify-content:space-between; font-size:12px; margin-bottom:6px;">
          <span>Exterior: <strong>${escapeHtml(item.wearName)}</strong></span>
          <span style="font-family:var(--font-mono);">Float: <strong>${item.float.toFixed(6)}</strong></span>
        </div>
        <div class="float-bar">
          <div class="float-marker" style="left:${Math.min(100, Math.max(0, item.float * 100)).toFixed(2)}%;"></div>
        </div>
        <div class="float-labels">
          <span>0.00 FN</span>
          <span>0.07 MW</span>
          <span>0.15 FT</span>
          <span>0.38 WW</span>
          <span>1.00 BS</span>
        </div>
      </div>

      <div class="float-meter">
        <div style="display:flex; justify-content:space-between; font-size:12px; margin-bottom:6px;">
          <span>Durability: <strong style="color:${durColor};">${durVal}% (${escapeHtml(durLabel)})</strong></span>
          <span style="font-family:var(--font-mono); color:var(--green);">+${durBonusPct}% Value</span>
        </div>
        <div class="durability-bar-track">
          <div class="durability-bar-fill" style="width:${durVal}%; background:${durColor};"></div>
        </div>
      </div>

      <div class="inspect-details-grid">
        <div class="detail-tile">
          <div class="detail-k">SELL PAYOUT ${bonusPct > 0 ? `(+${bonusPct}%)` : ""}</div>
          <div class="detail-v accent-green">${fmtMoney(sellPrice)}</div>
        </div>
        <div class="detail-tile">
          <div class="detail-k">RANGE DPS (${rs.shotsPerSec.toFixed(1)}/s)</div>
          <div class="detail-v accent-gold">+${fmtMoney(rs.effectiveDps)}/s</div>
        </div>
      </div>

      ${inInventory ? `
        <div style="display:flex; gap:10px; justify-content:flex-end; flex-wrap:wrap;">
          <button class="secondary-btn" id="btnInspectLock">${item.locked ? "🔓 Unlock Item" : "🔒 Lock / Favorite"}</button>
          <button class="danger-btn" id="btnInspectSell" ${item.locked ? "disabled title='Unlock item before selling'" : ""}>
            Sell for ${fmtMoney(sellPrice)}
          </button>
        </div>
      ` : `<p class="muted-text" style="text-align:right;">This item has already been sold.</p>`}
    `;

    const lockBtn = $("btnInspectLock");
    if (lockBtn) {
      lockBtn.addEventListener("click", () => {
        const target = getItemByUid(activeInspectUid);
        if (!target) return;
        target.locked = !target.locked;
        sound.playButton();
        saveState();
        renderInventory();
        openInspectModal(target);
      });
    }

    const sellBtn = $("btnInspectSell");
    if (sellBtn) {
      sellBtn.addEventListener("click", () => {
        const target = getItemByUid(activeInspectUid);
        if (!target || target.locked) return;
        sellItemsByUids([target.uid]);
        closeInspectModal();
      });
    }

    $("inspectModal").classList.add("open");
    $("inspectModal").setAttribute("aria-hidden", "false");
  }

  function closeInspectModal() {
    $("inspectModal").classList.remove("open");
    $("inspectModal").setAttribute("aria-hidden", "true");
    activeInspectUid = null;
  }

  // =====================================
  // TRADE-UP CONTRACT (10 -> Next Rarity)
  // =====================================
  function renderTradeUp() {
    const tierSel = $("tradeUpTierSelect");
    if (!tierSel) return;
    const tier = tierSel.value;

    // Clean any invalid or equipped/locked selections
    selectedTradeUpUids = selectedTradeUpUids.filter((uid) => {
      const it = getItemByUid(uid);
      return it && it.rarity === tier && !it.locked && !isItemEquipped(uid);
    });

    const slotsEl = $("tradeUpSlots");
    let slotsHtml = "";
    let inputTotal = 0;

    for (let i = 0; i < 10; i++) {
      const uid = selectedTradeUpUids[i];
      const item = uid ? getItemByUid(uid) : null;
      if (item) {
        const r = DATA.RARITIES[item.rarity] || DATA.RARITIES.common;
        inputTotal += getSellPrice(item);
        slotsHtml += `
          <div class="tu-slot filled" data-tu-remove="${escapeHtml(item.uid)}" style="--rarity-color:${r.color}; --item-bg:${r.bg};" title="Click to remove">
            ${ART.renderWeaponSVG(item, { width: 90, height: 46 })}
            <span class="tu-slot-label">${escapeHtml(item.weapon)}</span>
          </div>
        `;
      } else {
        slotsHtml += `<div class="tu-slot"><span class="tu-slot-label">+${i + 1}</span></div>`;
      }
    }
    slotsEl.innerHTML = slotsHtml;

    slotsEl.querySelectorAll("[data-tu-remove]").forEach((el) => {
      el.addEventListener("click", () => {
        selectedTradeUpUids = selectedTradeUpUids.filter((id) => id !== el.dataset.tuRemove);
        sound.playButton();
        renderTradeUp();
      });
    });

    $("tradeUpCount").textContent = `${selectedTradeUpUids.length} / 10`;
    $("tradeUpInputVal").textContent = fmtMoney(inputTotal);
    $("btnCraftTradeUp").disabled = selectedTradeUpUids.length !== 10;

    const eligible = state.inventory
      .filter((i) => i.rarity === tier && !i.locked && !isItemEquipped(i.uid))
      .sort((a, b) => getSellPrice(a) - getSellPrice(b));

    $("tradeUpPoolMeta").textContent = `${eligible.length} eligible (locked & Range-equipped protected)`;

    const poolGrid = $("tradeUpPoolGrid");
    if (!eligible.length) {
      poolGrid.innerHTML = `
        <div class="empty-state">
          <h3>No eligible ${escapeHtml(DATA.RARITIES[tier].name)} weapons</h3>
          <p>Open more crates or unlock/unequip weapons to add them to this Trade-Up Contract.</p>
        </div>
      `;
      return;
    }

    const selSet = new Set(selectedTradeUpUids);
    poolGrid.innerHTML = eligible
      .map((item) => {
        const rarity = DATA.RARITIES[item.rarity] || DATA.RARITIES.common;
        const selected = selSet.has(item.uid);
        return `
          <div class="skin-card clickable ${selected ? "tu-selected" : ""} ${finishBorderClass(item)}"
            data-tu-toggle="${escapeHtml(item.uid)}"
            style="--rarity-color:${rarity.color}; --rarity-glow:${rarity.glow}; --item-bg:${rarity.bg};">
            <div class="skin-card-top">
              <div style="display:flex; gap:4px; align-items:center;">
                ${finishBadgeHTML(item)}
                ${item.statTrak ? `<span class="badge-st">ST™</span>` : ""}
                <span class="badge-wear">${escapeHtml(item.wearId)}</span>
              </div>
              <span class="badge-wear">${selected ? "✓ IN" : "+ ADD"}</span>
            </div>
            <div class="skin-art">${ART.renderWeaponSVG(item)}</div>
            <div class="skin-info">
              <div class="skin-weapon">${escapeHtml(item.weapon)}</div>
              <div class="skin-name">${escapeHtml(item.skin)}</div>
            </div>
            <div class="skin-footer">
              <span class="skin-price">${fmtMoney(getSellPrice(item))}</span>
              <span class="durability-mini" style="--dur-color:${item.durabilityColor || "#22c55e"};">DUR ${item.durability || 50}%</span>
            </div>
          </div>
        `;
      })
      .join("");

    poolGrid.querySelectorAll("[data-tu-toggle]").forEach((card) => {
      card.addEventListener("click", () => {
        const uid = card.dataset.tuToggle;
        if (selectedTradeUpUids.includes(uid)) {
          selectedTradeUpUids = selectedTradeUpUids.filter((id) => id !== uid);
        } else if (selectedTradeUpUids.length < 10) {
          selectedTradeUpUids.push(uid);
        } else {
          showToast("Contract already has 10 weapons!");
          return;
        }
        sound.playButton();
        renderTradeUp();
      });
    });
  }

  function autoFillTradeUp() {
    const tier = $("tradeUpTierSelect").value;
    const eligible = state.inventory
      .filter((i) => i.rarity === tier && !i.locked && !isItemEquipped(i.uid))
      .sort((a, b) => getSellPrice(a) - getSellPrice(b));

    if (eligible.length < 10) {
      showToast(`Need 10 eligible ${DATA.RARITIES[tier].name} guns (have ${eligible.length})`);
      selectedTradeUpUids = eligible.map((i) => i.uid);
    } else {
      selectedTradeUpUids = eligible.slice(0, 10).map((i) => i.uid);
    }
    sound.playButton();
    renderTradeUp();
  }

  function craftSelectedTradeUp() {
    if (selectedTradeUpUids.length !== 10) return;
    const inputs = selectedTradeUpUids.map(getItemByUid).filter(Boolean);
    if (inputs.length !== 10) return;

    const result = DATA.craftTradeUp(inputs, state.upgrades.tradeUpLuck || 0, getTradeUpValueMult());
    if (!result) return;

    // Remove the 10 consumed inputs
    const consumeSet = new Set(selectedTradeUpUids);
    state.inventory = state.inventory.filter((i) => !consumeSet.has(i.uid));
    selectedTradeUpUids = [];

    // Add forged item
    state.inventory.unshift(result);
    state.recentDrops.unshift(result);
    if (state.recentDrops.length > 30) state.recentDrops = state.recentDrops.slice(0, 30);

    state.stats.tradeUps = (state.stats.tradeUps || 0) + 1;
    state.stats.rarityCounts[result.rarity] = (state.stats.rarityCounts[result.rarity] || 0) + 1;
    if (!state.stats.bestItem || result.value > state.stats.bestItem.value) {
      state.stats.bestItem = { ...result };
    }

    lastPull = [result];
    saveState();
    renderAll();

    const rObj = DATA.RARITIES[result.rarity] || DATA.RARITIES.uncommon;
    sound.playReveal(rObj.id);
    burstParticles(rObj.color, rObj.id === "legendary" ? 180 : 100, rObj.id === "legendary");
    openRevealModal([result], rObj);
  }

  // =====================================
  // FREE DUNGEON COMBAT ENGINE (Weapon Power Scales With Rarity/Finish/Value!)
  // =====================================
  const RARITY_DMG_MULT = {
    common: 1.0,
    uncommon: 1.4,
    rare: 2.0,
    epic: 2.9,
    legendary: 4.2,
    mythic: 6.2,
    celestial: 9.0,
    primordial: 13.0,
    transcendent: 18.5,
    omnipotent: 28.0,
    eternal: 44.0,
    astral: 70.0,
    secret: 100.0,
  };

  const FINISH_DMG_MULT = {
    standard: 1.0,
    gold: 1.25,
    foil: 1.4,
    holo: 1.65,
    diamond: 2.0,
    rainbow: 2.4,
    cosmic: 3.0,
  };

  function getDungeonWeapon() {
    let item = getItemByUid(state.dungeon.weaponUid);
    if (!item && state.inventory.length) {
      const best = [...state.inventory].sort((a, b) => getDungeonWeaponStats(b).dps - getDungeonWeaponStats(a).dps)[0];
      item = best;
      state.dungeon.weaponUid = best.uid;
    }
    return item;
  }

  function getDungeonWeaponStats(item) {
    if (!item) {
      return {
        profile: { label: "Fists", shotInterval: 0.75, burstColor: "#94a3b8", isMelee: true },
        interval: 0.75,
        shotsPerSec: 1.33,
        dmg: 4,
        dps: 5.3,
        critChance: 0.05,
        critMult: 2.0,
      };
    }

    const profile = DATA.getWeaponProfile(item.type);
    const rMult = RARITY_DMG_MULT[item.rarity] || 1.0;
    const fMult = FINISH_DMG_MULT[item.finishId] || 1.0;
    const stMult = item.statTrak ? 1.3 : 1.0;
    const durMult = DATA.getDurabilityMult(item.durability || 50);
    const valScale = Math.pow(Math.max(0.5, getSellPrice(item)), 0.44);

    let speedMult = (1 + (state.upgrades.dungeonSpeed || 0) * 0.09 + (hasSkill("r1") ? 0.15 : 0) + (hasSkill("r5") ? 0.30 : 0)) * getRuneMult("speed");
    let bonusMult = (1 + (state.upgrades.dungeonDmg || 0) * 0.18) * getRuneMult("dmg");
    if (profile.isMelee) bonusMult *= getRuneMult("melee");
    if (hasSkill("r2") && profile.isMelee) bonusMult *= 1.45;
    if (hasSkill("r3") && ["rifle", "lmg", "smg", "crossbow"].includes(item.type)) bonusMult *= 1.30;
    if (hasSkill("r7")) bonusMult *= 1.25;
    if (hasSkill("r10") && ["shotgun", "sniper", "revolver"].includes(item.type)) bonusMult *= 1.40;
    if (hasSkill("r12")) bonusMult *= 1.85;
    if (hasSkill("r6")) bonusMult *= 1.60;
    if (hasSkill("r14")) bonusMult *= 2.0;

    const interval = Math.max(0.05, profile.shotInterval / speedMult);
    const shotsPerSec = 1 / interval;
    const rawDps = 12 * valScale * rMult * fMult * stMult * durMult * profile.dpsMult * bonusMult;
    const dmg = Math.max(2, rawDps * interval);
    const critChance = Math.min(0.95, (0.08 + (state.upgrades.rangeCrit || 0) * 0.04 + (state.upgrades.dungeonCrit || 0) * 0.04 + (hasSkill("r4") ? 0.10 : 0) + (hasSkill("r13") ? 0.15 : 0)) * getRuneMult("crit"));
    const critMult = (2.5 + (state.upgrades.rangeCritDmg || 0) * 0.35 + (hasSkill("r4") ? 0.5 : 0) + (hasSkill("r13") ? 1.0 : 0)) * getRuneMult("critDmg");

    return {
      profile,
      interval,
      shotsPerSec,
      dmg,
      dps: dmg * shotsPerSec * (1 + critChance * (critMult - 1)),
      critChance,
      critMult,
    };
  }

  function ensureTopDownDungeon() {
    if (tdDungeon) return tdDungeon;
    const canvas = $("dungeonCanvas");
    if (!canvas || !window.CrateGame.TopDownDungeon) return null;
    tdDungeon = new window.CrateGame.TopDownDungeon(canvas, {
      getFloor: () => state.dungeon.floor || 1,
      getDeepestFloor: () => state.dungeon.deepestFloor || 1,
      getWeapon: () => getDungeonWeapon(),
      getWeaponStats: (item) => getDungeonWeaponStats(item),
      getPlayerColor: () => (state.account && state.account.color) || "#38bdf8",
      getPartyMembers: () => getSelectedPartyMembers(),
      isCoopHost: () => mp && mp.isHost(state.account && state.account.id),
      onShootSound: (wType, isCrit) => {
        if (state.soundEnabled && performance.now() > rangeShotAudioCooldown) {
          sound.playRangeShot(wType, isCrit);
          rangeShotAudioCooldown = performance.now() + 75;
        }
      },
      onEnemyKilled: (enemy) => {
        const dLootMult = (1 + (state.upgrades.dungeonLoot || 0) * 0.24) * (hasSkill("r7") ? 1.2 : 1.0) * (hasSkill("r11") ? 1.6 : 1.0) * (hasSkill("r14") ? 1.75 : 1.0) * (enemy.isBoss && hasSkill("r9") ? 1.35 : 1.0) * getRuneMult("dloot");
        const reward = Number((enemy.reward * dLootMult * getGlobalCashMult()).toFixed(2));
        state.balance = Number((state.balance + reward).toFixed(2));
        state.stats.dungeonEarned = Number(((state.stats.dungeonEarned || 0) + reward).toFixed(2));
        state.stats.dungeonKills = (state.stats.dungeonKills || 0) + 1;
        renderHeader();
        saveState();
        return reward;
      },
      onFloorCleared: (floor) => {
        const dLootMult = (1 + (state.upgrades.dungeonLoot || 0) * 0.24) * (hasSkill("r11") ? 1.6 : 1.0) * (hasSkill("r14") ? 1.75 : 1.0) * getRuneMult("dloot");
        const bonus = Number((12 * Math.pow(1.48, floor - 1) * dLootMult * getGlobalCashMult()).toFixed(2));
        state.balance = Number((state.balance + bonus).toFixed(2));
        state.stats.dungeonEarned = Number(((state.stats.dungeonEarned || 0) + bonus).toFixed(2));
        state.dungeon.floor = floor + 1;
        if (state.dungeon.floor > (state.dungeon.deepestFloor || 1)) {
          state.dungeon.deepestFloor = state.dungeon.floor;
        }
        sound.playUpgrade();
        burstParticles(floor % 5 === 0 ? "#ffd700" : "#22c55e", floor % 5 === 0 ? 120 : 45);
        showToast(`Floor B${floor} cleared! +${fmtMoney(bonus)} bonus`);
        renderHeader();
        saveState();
        syncCloudScore();
      },
      onPlayerDead: () => {
        const ov = $("dungeonStartOverlay");
        const title = $("dungeonOverlayTitle");
        const playBtn = $("btnDungeonOverlayPlay");
        if (ov) ov.classList.remove("hidden");
        if (title) title.textContent = `Knocked out on B${state.dungeon.floor || 1}!`;
        if (playBtn) playBtn.textContent = `RETRY B${state.dungeon.floor || 1}`;
        $("btnDungeonToggle").textContent = "START RUN";
        saveState();
      },
      onHudUpdate: (hud) => {
        const fEl = $("dungeonFloorVal");
        const bEl = $("dungeonBestVal");
        const wEl = $("dungeonWaveVal");
        const eEl = $("dungeonEnemiesLeft");
        const hpTxt = $("dungeonPlayerHpText");
        const hpBar = $("dungeonPlayerHpBar");
        const dBar = $("dungeonDashBar");
        const bioEl = $("dungeonBiomePill");
        const ocEl = $("dungeonOverchargePill");
        if (fEl) fEl.textContent = `B${hud.floor}`;
        if (bEl) bEl.textContent = `B${state.dungeon.deepestFloor || 1}`;
        if (wEl) wEl.textContent = hud.floor % 5 === 0 ? "BOSS!" : `${hud.enemiesLeft} Left`;
        if (eEl) eEl.textContent = `HOSTILES: ${hud.enemiesLeft}`;
        if (hpTxt) hpTxt.textContent = `HP ${hud.hp} / ${hud.maxHp}`;
        if (hpBar) hpBar.style.width = `${Math.max(0, Math.min(100, (hud.hp / hud.maxHp) * 100))}%`;
        if (dBar) dBar.style.width = `${(hud.dashPct * 100).toFixed(0)}%`;
        if (bioEl && hud.biome) bioEl.textContent = hud.biome;
        if (ocEl) ocEl.classList.toggle("hidden", !hud.overcharge);
      },
    });
    return tdDungeon;
  }

  function renderSquadPulls() {
    const wrap = $("squadPullsWrap");
    const grid = $("squadPullsGrid");
    if (!wrap || !grid) return;
    if (!squadPulls.length) {
      wrap.classList.add("hidden");
      return;
    }
    wrap.classList.remove("hidden");
    grid.innerHTML = squadPulls.slice(0, 12).map((p) => {
      const r = DATA.RARITIES[p.rarity] || DATA.RARITIES.common;
      return `
        <div class="squad-pull-card" style="--rarity-color:${r.color};">
          <div class="squad-pull-info">
            <div class="squad-pull-player">
              <span class="player-dot" style="background:${escapeHtml(p.color || "#38bdf8")}; width:7px; height:7px;"></span>
              <span>${escapeHtml(p.playerName)}</span>
            </div>
            <div class="squad-pull-item" style="color:${r.color};">${escapeHtml(p.weapon)} | ${escapeHtml(p.skin)}</div>
          </div>
          <div class="squad-pull-price">${fmtMoney(p.value)}</div>
        </div>
      `;
    }).join("");
  }

  function triggerCoopCaseOpenForLobby() {
    if (!mp || !mp.roomCode || !mp.connected) {
      showToast("Join or create a Live Co-Op Lobby first!");
      return;
    }
    const crate = getActiveCrate();
    const qty = state.openQty;
    mp.send({
      type: "coop_case_open",
      crateId: crate.id,
      crateName: crate.name,
      qty,
    });
  }

  function getAllPartyCandidates() {
    // AI bots removed — Co-Op is strictly real live players!
    return [];
  }

  function getSelectedPartyMembers() {
    return [];
  }

  function openPartyModal() {
    const list = $("partyList");
    if (!list) return;
    const candidates = getAllPartyCandidates();
    const selected = new Set(state.dungeon.partyIds || []);

    list.innerHTML = candidates.map((c) => {
      const isSel = selected.has(c.id);
      return `
        <div class="party-row ${isSel ? "selected" : ""}" data-party-id="${escapeHtml(c.id)}">
          <div class="lb-player-cell">
            <span class="player-dot" style="background:${escapeHtml(c.color || "#22c55e")};"></span>
            <div>
              <div>${escapeHtml(c.username)} <span class="badge-wear" style="margin-left:4px; ${c.isFriend ? "color:#4ade80;" : ""}">${c.isFriend ? "FRIEND" : "BOT"}</span></div>
              <div style="font-size:11px; color:var(--text-muted); font-family:var(--font-mono);">Best Floor: B${c.deepestFloor} · Peak: ${fmtMoney(c.maxBalance)}</div>
            </div>
          </div>
          <span class="badge-wear" style="${isSel ? "color:#4ade80; border-color:#22c55e;" : ""}">${isSel ? "✓ IN SQUAD" : "+ ADD"}</span>
        </div>
      `;
    }).join("");

    list.querySelectorAll("[data-party-id]").forEach((row) => {
      row.addEventListener("click", () => {
        const id = row.dataset.partyId;
        let ids = Array.isArray(state.dungeon.partyIds) ? [...state.dungeon.partyIds] : [];
        if (ids.includes(id)) {
          ids = ids.filter((x) => x !== id);
        } else if (ids.length < 2) {
          ids.push(id);
        } else {
          showToast("Squad is full (max 2 teammates)! Remove one first.");
          return;
        }
        state.dungeon.partyIds = ids;
        sound.playButton();
        saveState();
        openPartyModal();
        renderDungeon();
        if (tdDungeon) tdDungeon.loadFloor(state.dungeon.floor || 1);
      });
    });

    $("partyModal").classList.add("open");
    $("partyModal").setAttribute("aria-hidden", "false");
  }

  function closePartyModal() {
    $("partyModal").classList.remove("open");
    $("partyModal").setAttribute("aria-hidden", "true");
  }

  function renderDungeon() {
    const engine = ensureTopDownDungeon();
    const floor = state.dungeon.floor || 1;
    const weapon = getDungeonWeapon();
    const ws = getDungeonWeaponStats(weapon);

    $("dungeonFloorVal").textContent = `B${floor}`;
    $("dungeonBestVal").textContent = `B${state.dungeon.deepestFloor || 1}`;
    const pBtn = $("btnDungeonParty");
    if (pBtn) pBtn.textContent = `Squad (${getSelectedPartyMembers().length}/2)`;
    if (engine) {
      $("dungeonWaveVal").textContent = floor % 5 === 0 ? "BOSS!" : `${engine.enemies.length} Left`;
      $("dungeonEnemiesLeft").textContent = `HOSTILES: ${engine.enemies.length}`;
      $("btnDungeonToggle").textContent = engine.running ? "PAUSE" : "START RUN";
      const ov = $("dungeonStartOverlay");
      if (ov) ov.classList.toggle("hidden", engine.running);
      if (!engine.obstacles.length) engine.loadFloor(floor);
      else engine.render();
    }

    const wInfo = $("dungeonWeaponInfo");
    if (wInfo) {
      if (weapon) {
        const r = DATA.RARITIES[weapon.rarity] || DATA.RARITIES.common;
        wInfo.innerHTML = `
          <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
            ${finishBadgeHTML(weapon)}
            ${weapon.statTrak ? `<span class="badge-st">ST™</span>` : ""}
            <strong style="color:${r.color};">${escapeHtml(weapon.weapon)} | ${escapeHtml(weapon.skin)}</strong>
            <span class="badge-wear">${escapeHtml(r.name)}</span>
          </div>
        `;
      } else {
        wInfo.innerHTML = `<strong>Bare Fists</strong> <span class="muted-text">(Open a FREE 1× crate for a weapon!)</span>`;
      }
    }

    $("dungeonStatsPills").innerHTML = `
      <span class="lane-pill">${escapeHtml(ws.profile.label)}${ws.profile.isMelee ? " (Close Slash)" : ""}</span>
      <span class="lane-pill good">${Math.round(ws.dmg).toLocaleString()} DMG / hit</span>
      <span class="lane-pill">${ws.shotsPerSec.toFixed(1)} hits/s</span>
      <span class="lane-pill" style="color:var(--gold);">${Math.round(ws.dps).toLocaleString()} DPS</span>
    `;
  }

  function startDungeonRun() {
    const engine = ensureTopDownDungeon();
    if (!engine) return;
    if (engine.player.hp <= 0) engine.loadFloor(state.dungeon.floor || 1);
    const ov = $("dungeonStartOverlay");
    if (ov) ov.classList.add("hidden");
    engine.start();
    $("btnDungeonToggle").textContent = "PAUSE";
  }

  function toggleDungeonRun() {
    const engine = ensureTopDownDungeon();
    if (!engine) return;
    if (engine.running) {
      engine.pause();
      $("btnDungeonToggle").textContent = "RESUME";
      const ov = $("dungeonStartOverlay");
      const title = $("dungeonOverlayTitle");
      const playBtn = $("btnDungeonOverlayPlay");
      if (title) title.textContent = `Paused on B${state.dungeon.floor || 1}`;
      if (playBtn) playBtn.textContent = "RESUME";
      if (ov) ov.classList.remove("hidden");
    } else {
      startDungeonRun();
    }
  }

  // =====================================
  // LEADERBOARD & SHARE CODES
  // =====================================
  function getMyScoreEntry() {
    const acc = state.account || { id: "me", username: "Player", color: "#38bdf8" };
    return {
      id: acc.id,
      username: acc.username,
      color: acc.color,
      deepestFloor: state.dungeon.deepestFloor || 1,
      maxBalance: Math.max(state.peakBalance || 0, state.balance || 0),
      isMe: true,
    };
  }

  function renderLeaderboard() {
    const body = $("leaderboardBody");
    if (!body) return;
    $("lbTabFloor").classList.toggle("active", activeLbMode === "floor");
    $("lbTabMoney").classList.toggle("active", activeLbMode === "money");

    const cloudList = mp && Array.isArray(mp.cloudLeaderboard) ? mp.cloudLeaderboard : [];
    const me = getMyScoreEntry();
    const seenIds = new Set([me.id]);
    const rows = [me];

    for (const c of cloudList) {
      if (!seenIds.has(c.id)) { seenIds.add(c.id); rows.push({ ...c, isCloud: true }); }
    }
    for (const f of (state.friends || [])) {
      if (!seenIds.has(f.id)) { seenIds.add(f.id); rows.push({ ...f, isFriend: true }); }
    }
    for (const b of DATA.DEFAULT_LEADERBOARD) {
      if (!seenIds.has(b.id)) { seenIds.add(b.id); rows.push(b); }
    }

    rows.sort((a, b) =>
      activeLbMode === "floor"
        ? b.deepestFloor - a.deepestFloor || b.maxBalance - a.maxBalance
        : b.maxBalance - a.maxBalance || b.deepestFloor - a.deepestFloor
    );

    const pill = $("cloudStatusPill");
    if (pill) {
      pill.textContent = cloudLbOnline ? "Cloud Online ●" : "Offline / Local";
      pill.classList.toggle("online", cloudLbOnline);
    }

    body.innerHTML = rows.map((p, idx) => {
      const medal = idx === 0 ? "🥇" : idx === 1 ? "🥈" : idx === 2 ? "🥉" : `#${idx + 1}`;
      const typeLabel = p.isMe ? "YOU" : p.isCloud ? "GLOBAL" : p.isFriend ? "FRIEND" : "RIVAL";
      return `
        <tr class="${p.isMe ? "is-me" : ""}">
          <td class="lb-rank-medal">${medal}</td>
          <td>
            <div class="lb-player-cell">
              <span class="player-dot" style="background:${escapeHtml(p.color || "#38bdf8")};"></span>
              <span>${escapeHtml(p.username)}</span>
            </div>
          </td>
          <td style="font-family:var(--font-mono); color:var(--gold); font-weight:700;">B${p.deepestFloor}</td>
          <td style="font-family:var(--font-mono); color:var(--green); font-weight:700;">${fmtMoney(p.maxBalance)}</td>
          <td><span class="badge-wear" style="${p.isMe ? "color:#38bdf8;" : p.isFriend ? "color:#4ade80;" : ""}">${typeLabel}</span></td>
        </tr>
      `;
    }).join("");
  }

  function encodeScoreCode() {
    const me = getMyScoreEntry();
    const payload = JSON.stringify({
      id: me.id,
      u: me.username,
      c: me.color,
      f: me.deepestFloor,
      m: Math.round(me.maxBalance),
    });
    return "CF1-" + btoa(unescape(encodeURIComponent(payload)));
  }

  function importFriendCode(code) {
    try {
      const trimmed = (code || "").trim();
      if (!trimmed.startsWith("CF1-")) throw new Error("Invalid prefix");
      const json = decodeURIComponent(escape(atob(trimmed.slice(4))));
      const data = JSON.parse(json);
      if (!data.u || typeof data.f !== "number" || typeof data.m !== "number") throw new Error("Bad data");
      const entry = {
        id: data.id || "fr_" + data.u,
        username: String(data.u).slice(0, 18),
        color: String(data.c || "#22c55e"),
        deepestFloor: Math.max(1, Math.floor(data.f)),
        maxBalance: Math.max(0, Number(data.m)),
      };
      state.friends = (state.friends || []).filter((f) => f.id !== entry.id);
      state.friends.push(entry);
      saveState();
      renderLeaderboard();
      showToast(`Added friend ${entry.username} (B${entry.deepestFloor} · ${fmtMoney(entry.maxBalance)})!`);
    } catch {
      showToast("Invalid Score Code! Make sure it starts with CF1-");
    }
  }

  async function syncCloudScore() {
    if (!mp || !state.account) return;
    const ok = await mp.syncLeaderboard(getMyScoreEntry());
    cloudLbOnline = ok;
    if (activeTab === "ranks") renderLeaderboard();
  }

  function renderCoopModal() {
    if (!mp) return;
    const urlInput = $("coopServerUrl");
    if (urlInput && !urlInput.value) urlInput.value = mp.serverUrl;
    $("coopConnText").textContent = mp.connected
      ? `Connected (${mp.serverUrl})`
      : "Offline — open the host's exact https:// Invite Link in your browser";
    $("coopConnText").style.color = mp.connected ? "#4ade80" : "#f87171";

    const inRoom = Boolean(mp.roomCode);
    $("coopJoinControls").classList.toggle("hidden", inRoom);
    $("coopActiveLobby").classList.toggle("hidden", !inRoom);

    if (inRoom) {
      $("coopRoomCodeText").textContent = mp.roomCode;
      const list = $("coopMembersList");
      list.innerHTML = (mp.members || []).map((m) => `
        <div class="party-row selected">
          <div class="lb-player-cell">
            <span class="player-dot" style="background:${escapeHtml(m.color || "#38bdf8")};"></span>
            <span>${escapeHtml(m.username)} ${m.isHost ? `<span class="badge-wear" style="color:#fde047;">HOST</span>` : ""}</span>
          </div>
          <span class="badge-wear">${escapeHtml(m.weaponName || "Pistol")}</span>
        </div>
      `).join("");
      const isHost = mp.isHost(state.account && state.account.id);
      const startBtn = $("btnStartCoopRun");
      startBtn.disabled = !isHost;
      startBtn.textContent = isHost ? "🚀 LAUNCH CO-OP DUNGEON" : "Waiting for Host to Launch…";
    }
  }

  function openCoopModal() {
    renderCoopModal();
    $("coopModal").classList.add("open");
    $("coopModal").setAttribute("aria-hidden", "false");
  }

  function closeCoopModal() {
    $("coopModal").classList.remove("open");
    $("coopModal").setAttribute("aria-hidden", "true");
  }

  function fmtUptime(sec) {
    if (typeof sec !== "number" || sec < 0) return "--";
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    return h > 0 ? `${h}h ${m}m` : m > 0 ? `${m}m ${s}s` : `${s}s`;
  }

  function renderServerTab() {
    if (!mp) return;
    const ipInput = $("srvCustomIpInput");
    if (ipInput && document.activeElement !== ipInput && !ipInput.value) {
      ipInput.value = mp.serverUrl;
    }

    const stEl = $("srvStatusVal");
    const pingEl = $("srvPingVal");
    const onEl = $("srvOnlineVal");
    const epEl = $("srvActiveEndpoint");

    if (stEl) {
      stEl.textContent = mp.connected ? "Online ●" : "Offline";
      stEl.style.color = mp.connected ? "#4ade80" : "#f87171";
    }
    if (pingEl) pingEl.textContent = mp.pingMs ? `${mp.pingMs} ms` : "-- ms";
    if (onEl) onEl.textContent = String((mp.serverInfo && mp.serverInfo.online) || (mp.connected ? 1 : 0));
    if (epEl) epEl.textContent = mp.connected ? `Connected: ${mp.serverUrl}` : `Target: ${mp.serverUrl}`;

    if ($("srvDiagRooms")) $("srvDiagRooms").textContent = `Rooms: ${(mp.serverInfo && mp.serverInfo.rooms) || 0}`;
    if ($("srvDiagPlayers")) $("srvDiagPlayers").textContent = `Cloud LB: ${(mp.serverInfo && mp.serverInfo.players) || 0}`;
    if ($("srvDiagUptime")) $("srvDiagUptime").textContent = `Uptime: ${mp.serverInfo ? fmtUptime(mp.serverInfo.uptimeSec) : "--"}`;
    if ($("srvDiagLan")) $("srvDiagLan").textContent = `LAN: ${(mp.serverInfo && mp.serverInfo.lanUrl) || "--"}`;

    // Public Lobbies Browser
    const rList = $("srvPublicRoomsList");
    if (rList) {
      const rooms = mp.publicRooms || [];
      if (!mp.connected) {
        rList.innerHTML = `<p class="muted-text" style="padding:10px 0;">Connect to a server above to browse live Co-Op lobbies.</p>`;
      } else if (!rooms.length) {
        rList.innerHTML = `<p class="muted-text" style="padding:10px 0;">No open lobbies right now — click <strong>+ Create Lobby</strong> to start one!</p>`;
      } else {
        rList.innerHTML = rooms.map((r) => `
          <div class="party-row">
            <div class="lb-player-cell">
              <span class="player-dot" style="background:${escapeHtml(r.hostColor || "#38bdf8")};"></span>
              <div>
                <div><strong>${escapeHtml(r.hostName)}</strong> · <span style="font-family:var(--font-mono); color:var(--gold);">${escapeHtml(r.code)}</span></div>
                <div style="font-size:11px; color:var(--text-muted); font-family:var(--font-mono);">Floor B${r.floor} · ${r.players}/${r.maxPlayers} players</div>
              </div>
            </div>
            <button class="accent-btn" style="padding:5px 12px; font-size:12px;" data-quick-join="${escapeHtml(r.code)}">Join</button>
          </div>
        `).join("");

        rList.querySelectorAll("[data-quick-join]").forEach((btn) => {
          btn.addEventListener("click", async () => {
            if (!state.account) return showToast("Create your player profile first!");
            const w = getDungeonWeapon();
            const ok = await mp.joinRoom(btn.dataset.quickJoin, {
              id: state.account.id,
              username: state.account.username,
              color: state.account.color,
              weaponName: w ? `${w.weapon} | ${w.skin}` : "Fists",
              weaponType: w ? w.type : "pistol",
              weaponColor: w && DATA.RARITIES[w.rarity] ? DATA.RARITIES[w.rarity].color : "#9ca3af",
            });
            if (ok) openCoopModal();
          });
        });
      }
    }

    // Saved Servers Bookmarks
    const sList = $("srvSavedList");
    if (sList) {
      sList.innerHTML = (mp.savedServers || []).map((srv) => {
        const isCurrent = srv.url === mp.serverUrl && mp.connected;
        return `
          <div class="srv-saved-row ${isCurrent ? "active" : ""}">
            <div style="min-width:0; flex:1;">
              <div style="font-weight:700; font-size:13px;">${escapeHtml(srv.name)} ${isCurrent ? `<span class="badge-equipped">LIVE</span>` : ""}</div>
              <div style="font-family:var(--font-mono); font-size:11px; color:var(--text-muted); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${escapeHtml(srv.url)}</div>
            </div>
            <div style="display:flex; gap:6px;">
              <button class="secondary-btn" style="padding:5px 10px; font-size:12px;" data-srv-use="${escapeHtml(srv.url)}">Use</button>
              <button class="danger-btn" style="padding:5px 9px; font-size:12px;" data-srv-del="${escapeHtml(srv.url)}">✕</button>
            </div>
          </div>
        `;
      }).join("");

      sList.querySelectorAll("[data-srv-use]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          const url = mp.setServerUrl(btn.dataset.srvUse);
          if ($("srvCustomIpInput")) $("srvCustomIpInput").value = url;
          const ok = await mp.connect();
          showToast(ok ? `Connected to ${url}` : `Could not reach ${url}`);
          renderServerTab();
          if (ok) syncCloudScore();
        });
      });

      sList.querySelectorAll("[data-srv-del]").forEach((btn) => {
        btn.addEventListener("click", () => {
          mp.removeSavedServer(btn.dataset.srvDel);
          renderServerTab();
        });
      });
    }
  }

  function setupMultiplayerEvents() {
    if (!mp) return;
    mp.on("status", (st) => {
      cloudLbOnline = Boolean(st && st.connected);
      const dotSrv = $("dotServerStatus");
      if (dotSrv) dotSrv.classList.toggle("online", cloudLbOnline);
      renderCoopModal();
      if (activeTab === "server") renderServerTab();
      if (activeTab === "ranks") renderLeaderboard();
    });
    mp.on("ping", () => { if (activeTab === "server") renderServerTab(); });
    mp.on("info", () => { if (activeTab === "server") renderServerTab(); });
    mp.on("rooms", () => { if (activeTab === "server") renderServerTab(); });
    mp.on("lobby", (msg) => {
      if (msg && msg.notice) showToast(msg.notice);
      renderCoopModal();
      renderStageMeta();
    });
    mp.on("peer_shot", (shot) => {
      if (tdDungeon && tdDungeon.running) tdDungeon.spawnRemoteShot(shot);
    });
    mp.on("coop_started", (msg) => {
      closeCoopModal();
      switchTab("dungeon");
      const engine = ensureTopDownDungeon();
      if (engine) {
        if (msg.floor) state.dungeon.floor = msg.floor;
        if (Array.isArray(msg.obstacles) && msg.obstacles.length) engine.obstacles = msg.obstacles;
        if (Array.isArray(msg.enemies) && msg.enemies.length) engine.enemies = msg.enemies;
        engine.start();
      }
      showToast("Live Co-Op Dungeon started!");
    });
    mp.on("world_sync", (msg) => {
      if (tdDungeon && !mp.isHost(state.account && state.account.id)) {
        tdDungeon.applyWorldSync(msg);
      }
    });
    mp.on("coop_case_open", (msg) => {
      closeCoopModal();
      switchTab("open");
      const targetCrate = DATA.CRATES.find((c) => c.id === msg.crateId) || getActiveCrate();
      state.selectedSection = targetCrate.section;
      state.selectedCrateId = targetCrate.id;
      const reqQty = isQtyUnlocked(msg.qty) ? msg.qty : 1;
      state.openQty = reqQty;
      renderAll();

      const cost = getEffectiveCost(targetCrate, reqQty);
      if (state.balance >= cost) {
        showToast(`🤝 ${msg.fromName} triggered Co-Op Open: ${targetCrate.name}!`);
        if (!isSpinning) startOpenCrates();
      } else {
        // Spectator-friendly fallback: spin FREE 1x Alleyway Case so nobody is left out!
        showToast(`Can't afford ${targetCrate.name} (${fmtMoney(cost)}) — spinning FREE 1× with squad!`);
        state.selectedSection = "starter";
        state.selectedCrateId = STARTER_CRATE_ID;
        state.openQty = 1;
        renderAll();
        if (!isSpinning) startOpenCrates();
      }
    });
    mp.on("coop_case_result", (msg) => {
      const items = Array.isArray(msg.items) ? msg.items : [];
      for (const it of items) {
        squadPulls.unshift({
          playerName: msg.fromName || "Player",
          color: msg.color || "#38bdf8",
          ...it,
        });
        if (["legendary", "mythic", "celestial", "primordial", "transcendent", "omnipotent", "eternal", "astral", "secret"].includes(it.rarity)) {
          burstParticles(DATA.RARITIES[it.rarity].color, 130, true);
          showToast(`🔥 ${msg.fromName} unboxed ${it.weapon} | ${it.skin} (${fmtMoney(it.value)})!`);
        }
      }
      if (squadPulls.length > 24) squadPulls = squadPulls.slice(0, 24);
      renderSquadPulls();
    });
    mp.on("error", (err) => showToast(err));
    mp.on("cloud_lb", () => {
      cloudLbOnline = true;
      if (activeTab === "ranks") renderLeaderboard();
    });
  }

  function checkAuthGate(forceOpen = false) {
    const overlay = $("authOverlay");
    if (!overlay) return;
    if (forceOpen || !state.account) {
      overlay.classList.remove("hidden");
      const input = $("authUsername");
      if (input) {
        input.value = state.account ? state.account.username : "";
        setTimeout(() => input.focus(), 80);
      }
    } else {
      overlay.classList.add("hidden");
    }
  }

  // =====================================
  // THE FORGE (1 Boosted Modifier — Roll Upgrade-Only!)
  // =====================================
  function renderForge() {
    const balEl = $("forgeBalance");
    if (balEl) balEl.textContent = fmtMoney(state.balance);

    const invGrid = $("forgeInvGrid");
    const invMeta = $("forgeInvMeta");
    const anvil = $("forgeAnvilCard");
    const catalog = $("forgeModsCatalog");
    if (!invGrid || !anvil || !catalog) return;

    const sorted = [...state.inventory].sort((a, b) => getSellPrice(b) - getSellPrice(a));
    if (!getItemByUid(activeForgeUid) && sorted.length) {
      activeForgeUid = sorted[0].uid;
    }
    const target = getItemByUid(activeForgeUid);

    if (invMeta) invMeta.textContent = `${sorted.length} weapon(s)`;
    invGrid.innerHTML = sorted.length
      ? sorted.map((item) => {
          const r = DATA.RARITIES[item.rarity] || DATA.RARITIES.common;
          const mId = Array.isArray(item.modifiers) && item.modifiers[0];
          const modObj = mId ? DATA.getModifierById(mId) : null;
          return `
            <div class="skin-card clickable ${item.uid === activeForgeUid ? "tu-selected" : ""}" data-forge-uid="${escapeHtml(item.uid)}"
              style="--rarity-color:${r.color}; --item-bg:${r.bg};">
              <div class="skin-card-top">
                <span class="badge-wear" ${modObj ? `style="color:${modObj.color};"` : ""}>${modObj ? `+${Math.round(modObj.bonus * 100)}%` : `0/${DATA.FORGE_MAX_MODS} MOD`}</span>
                <span class="skin-price" style="font-size:10px;">${fmtMoney(getSellPrice(item))}</span>
              </div>
              <div class="skin-art" style="height:56px;">${ART.renderWeaponSVG(item, { width: 140, height: 62 })}</div>
              <div class="skin-weapon" style="font-size:11px;">${escapeHtml(item.weapon)}</div>
              <div class="skin-name" style="font-size:10px;">${escapeHtml(item.skin)}</div>
            </div>
          `;
        }).join("")
      : `<div class="empty-state"><h3>No weapons yet</h3><p>Open a free 1× crate first to start forging!</p></div>`;

    invGrid.querySelectorAll("[data-forge-uid]").forEach((card) => {
      card.addEventListener("click", () => {
        activeForgeUid = card.dataset.forgeUid;
        sound.playButton();
        renderForge();
      });
    });

    if (!target) {
      anvil.innerHTML = `<p class="muted-text">Select a weapon on the right to engrave a modifier.</p>`;
      catalog.innerHTML = "";
      return;
    }

    const mods = Array.isArray(target.modifiers) ? target.modifiers : [];
    const currentMod = mods.reduce((best, id) => {
      const m = DATA.getModifierById(id);
      return m && (!best || m.bonus > best.bonus) ? m : best;
    }, null);
    const hasBetterMod = DATA.FORGE_MODIFIERS.some((m) => !currentMod || m.bonus > currentMod.bonus);
    const fCostMult = getForgeCostMult();
    const randCost = Math.max(2, Number((getSellPrice(target) * 0.25 * fCostMult).toFixed(2)));
    const rerollCost = Math.max(1, Number((getSellPrice(target) * 0.15 * fCostMult).toFixed(2)));
    const r = DATA.RARITIES[target.rarity] || DATA.RARITIES.common;

    anvil.innerHTML = `
      <div class="section-head">
        <h2>Anvil — ${escapeHtml(target.weapon)} | ${escapeHtml(target.skin)}</h2>
        <span class="section-meta" style="color:${r.color};">${currentMod ? `1 / ${DATA.FORGE_MAX_MODS} Modifier (Upgrade-Only Roll)` : `0 / ${DATA.FORGE_MAX_MODS} Modifier`}</span>
      </div>
      <div class="inspect-stage" style="min-height:130px; --rarity-color:${r.color}; --item-bg:${r.bg};">
        ${ART.renderWeaponSVG(target, { width: 260, height: 120 })}
      </div>
      <div class="forge-mod-slots">
        ${currentMod
          ? `<span class="mod-badge" style="--mod-c:${currentMod.color}; font-size:12px; padding:5px 10px;">${escapeHtml(currentMod.name)} (+${Math.round(currentMod.bonus * 100)}%) <button type="button" data-rm-mod="0" style="background:none;border:none;color:inherit;cursor:pointer;margin-left:5px;">×</button></span>`
          : `<span class="muted-text">No modifier engraved yet — roll or choose one!</span>`}
      </div>
      <div class="inspect-details-grid">
        <div class="detail-tile">
          <div class="detail-k">CURRENT VALUE</div>
          <div class="detail-v accent-green">${fmtMoney(getSellPrice(target))}</div>
        </div>
        <div class="detail-tile">
          <div class="detail-k">MODIFIER BOOST</div>
          <div class="detail-v accent-gold">${((DATA.getModifiersMult(target) - 1) * 100).toFixed(0)}% Bonus</div>
        </div>
      </div>
      <div style="display:flex; gap:8px; flex-wrap:wrap;">
        <button class="open-btn compact" id="btnForgeRandom" ${!hasBetterMod || state.balance < randCost ? "disabled" : ""} style="flex:1;">
          ${!hasBetterMod ? "👑 Max Modifier!" : currentMod ? `🎲 Roll Upgrade (${fmtMoney(randCost)})` : `🎲 Random Forge (${fmtMoney(randCost)})`}
        </button>
        <button class="secondary-btn" id="btnForgeClear" ${!currentMod || state.balance < rerollCost ? "disabled" : ""}>
          Strip (${fmtMoney(rerollCost)})
        </button>
      </div>
    `;

    const randBtn = $("btnForgeRandom");
    if (randBtn) randBtn.addEventListener("click", () => {
      if (!hasBetterMod || state.balance < randCost) return;
      const picked = DATA.pickRandomModifier(currentMod ? [currentMod.id] : [], getForgeLuckMult());
      if (!picked) return;
      state.balance = Number((state.balance - randCost).toFixed(2));
      if (!currentMod || picked.bonus > currentMod.bonus) {
        target.modifiers = [picked.id];
        sound.playUpgrade();
        burstParticles(picked.color, 70);
        showToast(
          currentMod
            ? `⬆️ UPGRADED ${currentMod.name} (+${Math.round(currentMod.bonus * 100)}%) → ${picked.name} (+${Math.round(picked.bonus * 100)}%)!`
            : `Forged "${picked.name}" (+${Math.round(picked.bonus * 100)}%) onto ${target.weapon}!`
        );
      } else {
        sound.playButton();
        showToast(
          `Rolled ${picked.name} (+${Math.round(picked.bonus * 100)}%) — kept your better ${currentMod.name} (+${Math.round(currentMod.bonus * 100)}%)!`
        );
      }
      saveState();
      renderAll();
    });

    const clearBtn = $("btnForgeClear");
    if (clearBtn) clearBtn.addEventListener("click", () => {
      if (!currentMod || state.balance < rerollCost) return;
      state.balance = Number((state.balance - rerollCost).toFixed(2));
      target.modifiers = [];
      sound.playButton();
      saveState();
      renderAll();
    });

    anvil.querySelectorAll("[data-rm-mod]").forEach((btn) => {
      btn.addEventListener("click", () => {
        target.modifiers = [];
        sound.playButton();
        saveState();
        renderAll();
      });
    });

    // Specific Modifier Catalog (only strictly stronger modifiers can replace current)
    catalog.innerHTML = DATA.FORGE_MODIFIERS.map((m) => {
      const already = Boolean(currentMod && currentMod.id === m.id);
      const weaker = Boolean(currentMod && !already && m.bonus <= currentMod.bonus);
      const cost = Math.max(5, Math.round(getSellPrice(target) * (0.5 + m.bonus * 0.45) * fCostMult));
      const disabled = already || weaker || state.balance < cost;
      const statusLabel = already ? "ON GUN" : weaker ? "LOWER" : fmtMoney(cost);
      return `
        <button class="mod-tile" data-apply-mod="${m.id}" style="--mod-c:${m.color};" ${disabled ? "disabled" : ""}>
          <span class="mod-tile-name">${escapeHtml(m.name)}</span>
          <div class="mod-tile-meta">
            <span style="color:#4ade80;">+${Math.round(m.bonus * 100)}%</span>
            <span>${statusLabel}</span>
          </div>
        </button>
      `;
    }).join("");

    catalog.querySelectorAll("[data-apply-mod]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const m = DATA.getModifierById(btn.dataset.applyMod);
        if (!m || (currentMod && m.bonus <= currentMod.bonus)) return;
        const cost = Math.max(5, Math.round(getSellPrice(target) * (0.5 + m.bonus * 0.45) * fCostMult));
        if (state.balance < cost) return;
        state.balance = Number((state.balance - cost).toFixed(2));
        target.modifiers = [m.id];
        sound.playUpgrade();
        burstParticles(m.color, 80);
        showToast(
          currentMod
            ? `⬆️ Upgraded to "${m.name}" (+${Math.round(m.bonus * 100)}%)!`
            : `Engraved "${m.name}" (+${Math.round(m.bonus * 100)}%)!`
        );
        saveState();
        renderAll();
      });
    });
  }

  // =====================================
  // RUNE ROLLING ALTAR (Multi-Stat Compounding Runes + Auto-Roll!)
  // =====================================
  function getActiveRuneAltar() {
    return DATA.RUNE_ALTARS.find((a) => a.id === selectedRuneAltarId) || DATA.RUNE_ALTARS[0];
  }

  function getEffectiveRuneAltarCost(altar) {
    return Math.max(1, Math.round(altar.cost * getRuneCostMult()));
  }

  function rollRunes(count = 1, silent = false) {
    const altar = getActiveRuneAltar();
    const unitCost = getEffectiveRuneAltarCost(altar);
    const totalCost = unitCost * count;
    if (state.balance < totalCost) {
      if (!silent) showToast(`Need ${fmtMoney(totalCost)} to roll ${altar.name}!`);
      return false;
    }

    state.balance = Number((state.balance - totalCost).toFixed(2));
    state.runes = state.runes || {};
    const pulls = [];
    let refundTotal = 0;
    let highestOrder = 0;

    for (let i = 0; i < count; i++) {
      const rune = DATA.rollRune(altar.id);
      const prev = Math.min(rune.max, Number(state.runes[rune.id] || 0));
      let refunded = 0;
      if (prev >= rune.max) {
        refunded = Number((unitCost * 0.6).toFixed(2));
        refundTotal += refunded;
        state.balance = Number((state.balance + refunded).toFixed(2));
      } else {
        state.runes[rune.id] = prev + 1;
      }
      const rObj = DATA.RARITIES[rune.rarity] || DATA.RARITIES.common;
      if (rObj.order > highestOrder) highestOrder = rObj.order;
      pulls.push({ rune, prev, next: Math.min(rune.max, prev + 1), refunded });
    }

    lastRunePulls = pulls;

    if (!silent) {
      sound.playReveal(highestOrder >= 6 ? "mythic" : highestOrder >= 5 ? "legendary" : highestOrder >= 4 ? "epic" : "rare");
      if (highestOrder >= 5) burstParticles(highestOrder >= 6 ? "#00e5ff" : "#ffd700", 110, highestOrder >= 6);
      const best = pulls.sort((a, b) => (DATA.RARITIES[b.rune.rarity]?.order || 0) - (DATA.RARITIES[a.rune.rarity]?.order || 0))[0];
      showToast(
        refundTotal > 0
          ? `Rolled ${best.rune.name}! (+${fmtMoney(refundTotal)} maxed refund)`
          : `Rolled ${count}× rune! Best: ${best.rune.name}`
      );
    }

    saveState();
    renderHeader();
    if (activeTab === "runes") renderRunes();
    return true;
  }

  function stepRuneAutoBuy() {
    if (!state.runeAutoBuyAll) return;
    rollRunes(1, true);
  }

  function renderRunes() {
    const grid = $("runesGrid");
    const altarSel = $("runeAltarSelector");
    const multStrip = $("runeTotalMultsStrip");
    if (!grid || !altarSel) return;

    const autoAll = $("runesAutoBuyAll");
    if (autoAll) autoAll.checked = Boolean(state.runeAutoBuyAll);

    // Altar Selector
    altarSel.innerHTML = DATA.RUNE_ALTARS.map((a) => {
      const isActive = a.id === selectedRuneAltarId;
      const eCost = getEffectiveRuneAltarCost(a);
      const canAfford = state.balance >= eCost;
      return `
        <button class="crate-card ${isActive ? "active" : ""} ${canAfford ? "" : "unaffordable"}"
          data-altar-id="${a.id}" style="--crate-accent:${a.color}; --crate-accent-soft:${hexToRgba(a.color, 0.2)};">
          <div style="font-size:28px;">🔮</div>
          <div class="crate-card-info">
            <div class="crate-card-name">${escapeHtml(a.name)}</div>
            <div style="font-size:11px; color:var(--text-muted);">${escapeHtml(a.desc)}</div>
          </div>
          <div class="crate-card-price">${fmtMoney(eCost)}</div>
        </button>
      `;
    }).join("");

    altarSel.querySelectorAll("[data-altar-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        selectedRuneAltarId = btn.dataset.altarId;
        sound.playButton();
        renderRunes();
      });
    });

    const activeAltar = getActiveRuneAltar();
    const activeCost = getEffectiveRuneAltarCost(activeAltar);
    const b1 = $("btnRollRune1");
    const b5 = $("btnRollRune5");
    if (b1) {
      b1.textContent = `🎲 ROLL 1× (${fmtMoney(activeCost)})`;
      b1.disabled = state.balance < activeCost;
    }
    if (b5) {
      b5.textContent = `✨ ROLL 5× (${fmtMoney(activeCost * 5)})`;
      b5.disabled = state.balance < activeCost * 5;
    }

    // Active Total Multipliers Strip (shows all 20 rune buff stats dynamically!)
    if (multStrip) {
      const activeStats = Object.keys(DATA.RUNE_STAT_LABELS)
        .map((k) => ({ key: k, label: DATA.RUNE_STAT_LABELS[k], val: getRuneMult(k) }))
        .filter((s) => s.val > 1.001);
      multStrip.innerHTML = activeStats.length
        ? activeStats.map((s) => {
            const txt = s.key === "double" || s.key === "triple"
              ? `+${((s.val - 1) * 100).toFixed(1)}%`
              : `×${s.val.toFixed(2)}`;
            return `<span class="lane-pill good">${escapeHtml(s.label)} ${txt}</span>`;
          }).join("")
        : `<span class="lane-pill">Roll a rune to start stacking multipliers!</span>`;
    }

    // Last Rune Pulls strip
    const lastWrap = $("lastRunePullsWrap");
    const lastGrid = $("lastRunePullsGrid");
    if (lastWrap && lastGrid) {
      if (!lastRunePulls.length) {
        lastWrap.classList.add("hidden");
      } else {
        lastWrap.classList.remove("hidden");
        lastGrid.innerHTML = lastRunePulls.map((p) => `
          <div class="squad-pull-card" style="--rarity-color:${p.rune.color};">
            <span style="font-size:20px;">${p.rune.icon}</span>
            <div class="squad-pull-info">
              <div class="squad-pull-item" style="color:${p.rune.color};">${escapeHtml(p.rune.name)}</div>
              <div style="font-size:10px; color:var(--text-muted); font-family:var(--font-mono);">
                ${p.refunded > 0 ? `MAXED (+${fmtMoney(p.refunded)})` : `${p.prev} → ${p.next} / ${p.rune.max}`}
              </div>
            </div>
          </div>
        `).join("");
      }
    }

    // Totals (across all 20 unique runes)
    let totalOwned = 0;
    for (const r of DATA.RUNES) totalOwned += Math.min(r.max, Number((state.runes && state.runes[r.id]) || 0));
    $("runesTotalOwned").textContent = String(totalOwned);
    $("runesCashBonus").textContent = `×${getRuneMult("cash").toFixed(2)}`;

    const showAllCb = $("runesShowAll");
    const showAll = Boolean(showAllCb && showAllCb.checked);
    const displayedRunes = showAll
      ? DATA.RUNES
      : DATA.RUNES.filter((r) => r.altar === activeAltar.id);

    const poolHead = $("runePoolHeader");
    if (poolHead) {
      poolHead.textContent = showAll
        ? `All Altars (${DATA.RUNES.length} unique runes)`
        : `${activeAltar.name} — ${displayedRunes.length} Exclusive Runes`;
      poolHead.style.color = showAll ? "var(--text-dim)" : activeAltar.color;
    }

    if (showAllCb && !showAllCb._bound) {
      showAllCb._bound = true;
      showAllCb.addEventListener("change", () => {
        sound.playButton();
        renderRunes();
      });
    }

    const pwr = getRunePowerMult();
    grid.innerHTML = displayedRunes.map((rune) => {
      const owned = Math.min(rune.max, Number((state.runes && state.runes[rune.id]) || 0));
      const isMax = owned >= rune.max;
      const pct = (owned / rune.max) * 100;
      const chips = Object.entries(rune.mults).map(([k, perCopy]) => {
        const perPct = (perCopy * 100 * pwr).toFixed(2).replace(/\.00$/, "").replace(/(\.\d)0$/, "$1");
        const curPct = (perCopy * 100 * owned * pwr).toFixed(1).replace(/\.0$/, "");
        return `<span class="rune-mult-chip">${escapeHtml(DATA.RUNE_STAT_LABELS[k] || k)}: <strong>+${perPct}%</strong>${owned > 0 ? ` (+${curPct}%)` : ""}</span>`;
      }).join("");

      return `
        <div class="rune-card ${isMax ? "maxed" : ""}" style="--rune-c:${rune.color};">
          <div class="upgrade-head">
            <div class="upgrade-icon" style="color:${rune.color};">${rune.icon}</div>
            <div style="flex:1;">
              <div class="upgrade-name" style="color:${rune.color};">${escapeHtml(rune.name)}</div>
              <div class="upgrade-level-text">${escapeHtml((DATA.RARITIES[rune.rarity] || {}).shortName || rune.rarity)} · ${owned} / ${rune.max}</div>
            </div>
            ${isMax ? `<span class="badge-autosold">MAX</span>` : ""}
          </div>
          <div class="rune-mults-wrap">${chips}</div>
          <div class="dist-bar-track" style="height:6px;">
            <div class="dist-bar-fill" style="width:${pct}%; background:${rune.color};"></div>
          </div>
        </div>
      `;
    }).join("");
  }

  // Helper: buy every affordable reachable node (optionally scoped to one tree)
  function buyAllAffordableSkills(treeScope = null) {
    const unlockedSet = new Set(state.skills || ["core"]);
    let boughtCount = 0;
    let totalSpent = 0;

    while (true) {
      const affordable = DATA.SKILL_TREE.filter(
        (n) =>
          (!treeScope || n.tree === treeScope) &&
          !unlockedSet.has(n.id) &&
          n.requires.every((r) => unlockedSet.has(r)) &&
          state.balance >= n.cost
      ).sort((a, b) => a.cost - b.cost);

      if (!affordable.length) break;
      const pick = affordable[0];
      state.balance = Number((state.balance - pick.cost).toFixed(2));
      unlockedSet.add(pick.id);
      boughtCount++;
      totalSpent += pick.cost;
    }

    if (boughtCount === 0) {
      showToast("No affordable skill nodes available right now!");
      return;
    }

    state.skills = Array.from(unlockedSet);
    sound.playUpgrade();
    burstParticles("#facc15", 130, boughtCount >= 5);
    showToast(`Unlocked ${boughtCount} skill${boughtCount === 1 ? "" : "s"} for ${fmtMoney(totalSpent)}!`);
    saveState();
    renderAll();
  }

  function countAffordableSkills(treeScope = null) {
    const unlockedSet = new Set(state.skills || ["core"]);
    return DATA.SKILL_TREE.filter(
      (n) =>
        (!treeScope || n.tree === treeScope) &&
        !unlockedSet.has(n.id) &&
        n.requires.every((r) => unlockedSet.has(r)) &&
        state.balance >= n.cost
    ).length;
  }

  // =====================================
  // SKILL TREES (4 Switchable Branching Trees — 57 Nodes!)
  // =====================================
  function renderSkillTree() {
    const tabsEl = $("skillTreeTabs");
    const headerEl = $("skillTreeHeader");
    const linesEl = $("skillTreeLines");
    const nodesEl = $("skillTreeNodes");
    const detailEl = $("skillDetailPanel");
    if (!linesEl || !nodesEl || !detailEl) return;

    const unlockedSet = new Set(state.skills || ["core"]);
    const trees = DATA.SKILL_TREES_META || [];
    const activeTree = trees.find((t) => t.id === activeSkillTreeId) || trees[0];
    if (activeTree) activeSkillTreeId = activeTree.id;

    $("skillsUnlockedCount").textContent = `${unlockedSet.size} / ${DATA.SKILL_TREE.length}`;
    $("skillsBalance").textContent = fmtMoney(state.balance);

    // Wire & update Buy All buttons
    const buyTreeBtn = $("btnBuyAllTree");
    const buyAllBtn = $("btnBuyAllSkills");
    if (buyTreeBtn) {
      const c = countAffordableSkills(activeSkillTreeId);
      buyTreeBtn.textContent = c > 0 ? `⚡ Buy Tree (${c}+)` : "⚡ Buy Tree";
      buyTreeBtn.disabled = c === 0;
      buyTreeBtn.onclick = () => buyAllAffordableSkills(activeSkillTreeId);
    }
    if (buyAllBtn) {
      const c = countAffordableSkills(null);
      buyAllBtn.textContent = c > 0 ? `✨ Buy All Trees (${c}+)` : "✨ Buy All Trees";
      buyAllBtn.disabled = c === 0;
      buyAllBtn.onclick = () => buyAllAffordableSkills(null);
    }

    // 4-Tree Switcher Tabs
    if (tabsEl) {
      tabsEl.innerHTML = trees.map((t) => {
        const treeNodes = DATA.SKILL_TREE.filter((n) => n.tree === t.id);
        const done = treeNodes.filter((n) => unlockedSet.has(n.id)).length;
        return `
          <button class="skilltree-tab ${t.id === activeSkillTreeId ? "active" : ""}" data-tree-id="${t.id}" style="--tree-c:${t.color};" role="tab" aria-selected="${t.id === activeSkillTreeId}">
            <div class="skilltree-tab-head">
              <span>${t.icon} ${escapeHtml(t.name)}</span>
              <span class="skilltree-tab-count">${done}/${treeNodes.length}</span>
            </div>
            <span class="skilltree-tab-sub">${escapeHtml(t.subtitle)}</span>
          </button>
        `;
      }).join("");
      tabsEl.querySelectorAll("[data-tree-id]").forEach((btn) => {
        btn.addEventListener("click", () => {
          activeSkillTreeId = btn.dataset.treeId;
          const first = DATA.SKILL_TREE.find((n) => n.tree === activeSkillTreeId && !unlockedSet.has(n.id))
            || DATA.SKILL_TREE.find((n) => n.tree === activeSkillTreeId);
          if (first) activeSkillId = first.id;
          sound.playButton();
          renderSkillTree();
        });
      });
    }

    const visibleNodes = DATA.SKILL_TREE.filter((n) => n.tree === "all" || n.tree === activeSkillTreeId);
    const byId = Object.fromEntries(visibleNodes.map((n) => [n.id, n]));
    const treeColor = activeTree ? activeTree.color : "#38bdf8";

    if (headerEl && activeTree) {
      const done = visibleNodes.filter((n) => n.tree !== "all" && unlockedSet.has(n.id)).length;
      const total = visibleNodes.filter((n) => n.tree !== "all").length;
      headerEl.innerHTML = `
        <span style="color:${treeColor};">${activeTree.icon} ${escapeHtml(activeTree.name.toUpperCase())}</span>
        <span style="color:var(--text-muted); font-size:11px;">${escapeHtml(activeTree.subtitle)} — ${done}/${total} UNLOCKED</span>
      `;
    }

    // Draw connector lines for active tree
    let linesHtml = "";
    for (const node of visibleNodes) {
      for (const reqId of node.requires) {
        const parent = byId[reqId];
        if (!parent) continue;
        const bothDone = unlockedSet.has(node.id) && unlockedSet.has(reqId);
        const parentDone = unlockedSet.has(reqId);
        linesHtml += `<line x1="${parent.x}" y1="${parent.y}" x2="${node.x}" y2="${node.y}"
          stroke="${bothDone ? treeColor : parentDone ? "rgba(255,255,255,0.45)" : "rgba(255,255,255,0.12)"}"
          stroke-width="${bothDone ? 4 : 2.5}" stroke-linecap="round"/>`;
      }
    }
    linesEl.innerHTML = linesHtml;

    // Render nodes
    nodesEl.innerHTML = visibleNodes.map((node) => {
      const unlocked = unlockedSet.has(node.id);
      const prereqsMet = node.requires.every((r) => unlockedSet.has(r));
      const statusCls = unlocked ? "unlocked" : prereqsMet ? "available" : "locked";
      const selCls = activeSkillId === node.id ? "selected" : "";
      const leftPct = (node.x / 900) * 100;
      const topPct = (node.y / 580) * 100;
      return `
        <button class="skill-node branch-${node.branch} ${statusCls} ${selCls}"
          style="left:${leftPct.toFixed(2)}%; top:${topPct.toFixed(2)}%;"
          data-skill-id="${node.id}" title="${escapeHtml(node.name)}">
          <span class="skill-node-icon">${node.icon}</span>
          <span class="skill-node-price">${unlocked ? "✓" : fmtMoney(node.cost)}</span>
        </button>
      `;
    }).join("");

    nodesEl.querySelectorAll("[data-skill-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeSkillId = btn.dataset.skillId;
        sound.playButton();
        renderSkillTree();
      });
    });

    // Side detail panel
    const node = byId[activeSkillId] || visibleNodes.find((n) => n.tree === activeSkillTreeId) || visibleNodes[0];
    const unlocked = unlockedSet.has(node.id);
    const prereqsMet = node.requires.every((r) => unlockedSet.has(r));
    const canBuy = !unlocked && prereqsMet && state.balance >= node.cost;
    const reqNames = node.requires.map((id) => (byId[id] ? byId[id].name : id)).join(", ");

    detailEl.innerHTML = `
      <div style="display:flex; align-items:center; gap:12px;">
        <div class="upgrade-icon" style="font-size:24px;">${node.icon}</div>
        <div>
          <div style="font-size:10px; font-weight:800; letter-spacing:0.12em; color:${treeColor}; text-transform:uppercase;">${escapeHtml(activeTree ? activeTree.name : node.branch)}</div>
          <div class="upgrade-name" style="font-size:18px;">${escapeHtml(node.name)}</div>
        </div>
      </div>
      <p class="muted-text" style="font-size:14px; line-height:1.45;">${escapeHtml(node.desc)}</p>
      ${node.requires.length ? `<div class="detail-tile"><div class="detail-k">REQUIRES</div><div class="detail-v" style="font-size:12px;">${escapeHtml(reqNames)}</div></div>` : ""}
      <div class="detail-tile">
        <div class="detail-k">UNLOCK COST</div>
        <div class="detail-v ${unlocked ? "accent-green" : "accent-gold"}">${unlocked ? "UNLOCKED ✓" : fmtMoney(node.cost)}</div>
      </div>
      <button class="open-btn compact" id="btnBuySkill" ${canBuy ? "" : "disabled"} style="width:100%;">
        ${unlocked ? "ACTIVE" : !prereqsMet ? "LOCKED" : state.balance < node.cost ? "NEED MORE CASH" : `UNLOCK (${fmtMoney(node.cost)})`}
      </button>
    `;

    const buyBtn = $("btnBuySkill");
    if (buyBtn && canBuy) {
      buyBtn.addEventListener("click", () => {
        state.balance = Number((state.balance - node.cost).toFixed(2));
        state.skills = Array.from(new Set([...(state.skills || ["core"]), node.id]));
        sound.playUpgrade();
        burstParticles(treeColor, 90);
        showToast(`Skill unlocked: ${node.name}!`);
        saveState();
        renderAll();
      });
    }
  }

  // =====================================
  // ACHIEVEMENTS
  // =====================================
  function renderAchievements() {
    const grid = $("achGrid");
    if (!grid) return;
    const claimedSet = new Set(state.claimedAchievements || []);
    let unlockedCount = 0;

    grid.innerHTML = DATA.ACHIEVEMENTS.map((ach) => {
      const cur = Math.min(ach.target, ach.metric(state));
      const done = cur >= ach.target;
      const claimed = claimedSet.has(ach.id);
      if (done) unlockedCount++;
      const pct = Math.min(100, (cur / ach.target) * 100);
      const reward = getAchReward(ach);

      return `
        <div class="ach-card ${claimed ? "claimed" : done ? "ready" : ""}">
          <div class="ach-head">
            <div class="ach-icon">${ach.icon}</div>
            <div>
              <div class="ach-name">${escapeHtml(ach.name)}</div>
              <div class="ach-desc">${escapeHtml(ach.desc)}</div>
            </div>
          </div>
          <div class="dist-bar-track" style="height:6px;">
            <div class="dist-bar-fill" style="width:${pct}%; background:${claimed ? "#22c55e" : done ? "#f59e0b" : "#38bdf8"};"></div>
          </div>
          <div class="ach-footer">
            <span style="color:var(--text-muted);">${cur.toLocaleString()} / ${ach.target.toLocaleString()}</span>
            ${claimed
              ? `<span style="color:#4ade80;">✓ CLAIMED</span>`
              : done
                ? `<button class="upgrade-buy-btn" style="padding:4px 10px; font-size:11px;" data-claim-ach="${ach.id}">CLAIM ${fmtMoney(reward)}</button>`
                : `<span style="color:var(--gold);">${fmtMoney(reward)}</span>`}
          </div>
        </div>
      `;
    }).join("");

    const meta = $("achSummaryMeta");
    if (meta) meta.textContent = `${unlockedCount} / ${DATA.ACHIEVEMENTS.length} unlocked`;

    grid.querySelectorAll("[data-claim-ach]").forEach((btn) => {
      btn.addEventListener("click", () => {
        claimAchievement(btn.dataset.claimAch);
      });
    });
  }

  function claimAchievement(achId) {
    const ach = DATA.ACHIEVEMENTS.find((a) => a.id === achId);
    if (!ach) return;
    if ((state.claimedAchievements || []).includes(achId)) return;
    if (ach.metric(state) < ach.target) return;

    const reward = getAchReward(ach);
    state.claimedAchievements.push(achId);
    state.balance = Number((state.balance + reward).toFixed(2));
    sound.playUpgrade();
    burstParticles("#f59e0b", 75);
    showToast(`Achievement "${ach.name}" claimed: +${fmtMoney(reward)}!`);
    saveState();
    renderAll();
  }

  // Stats Panel
  function renderStats() {
    const invVal = state.inventory.reduce((s, i) => s + getSellPrice(i), 0);
    const totalValueReturned = state.stats.totalEarned + invVal;
    const netPL = totalValueReturned - state.stats.totalSpent;
    const roi = state.stats.totalSpent > 0 ? (netPL / state.stats.totalSpent) * 100 : 0;

    $("statsKpis").innerHTML = `
      <div class="kpi-card">
        <div class="kpi-label">CASES OPENED</div>
        <div class="kpi-val">${state.stats.totalOpened}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">TOTAL SPENT</div>
        <div class="kpi-val">${fmtMoney(state.stats.totalSpent)}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">RANGE EARNED</div>
        <div class="kpi-val accent-green">${fmtMoney(state.stats.rangeEarned || 0)}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">NET P/L (ROI)</div>
        <div class="kpi-val ${netPL >= 0 ? "accent-green" : "accent-red"}">
          ${netPL >= 0 ? "+" : ""}${fmtMoney(netPL)}
          <span style="font-size:13px; opacity:0.85;">(${roi >= 0 ? "+" : ""}${roi.toFixed(1)}%)</span>
        </div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">LEGENDARY / EPIC</div>
        <div class="kpi-val accent-gold">${state.stats.rarityCounts.legendary || 0} / ${state.stats.rarityCounts.epic || 0}</div>
      </div>
    `;

    const opened = state.stats.totalOpened;
    $("rarityDistList").innerHTML = [...DATA.RARITY_ORDER]
      .reverse()
      .map((key) => {
        const r = DATA.RARITIES[key];
        const count = state.stats.rarityCounts[key] || 0;
        const pct = opened > 0 ? (count / opened) * 100 : 0;
        return `
          <div class="dist-row">
            <div class="dist-row-head">
              <span style="color:${r.color}; font-weight:700;">${escapeHtml(r.name)}</span>
              <span style="font-family:var(--font-mono); color:var(--text-dim);">
                ${count} (${pct.toFixed(1)}%)
              </span>
            </div>
            <div class="dist-bar-track">
              <div class="dist-bar-fill" style="width:${Math.min(100, pct)}%; background:${r.color};"></div>
            </div>
          </div>
        `;
      })
      .join("");

    const best = state.stats.bestItem;
    const bestWrap = $("bestUnboxCard");
    if (!best) {
      bestWrap.innerHTML = `<p class="muted-text">No unboxes recorded yet.</p>`;
    } else {
      const r = DATA.RARITIES[best.rarity] || DATA.RARITIES.common;
      const isSecret = best.rarity === "secret";
      bestWrap.innerHTML = `
        <div class="reveal-item-box ${isSecret ? "is-secret-card" : ""} ${finishBorderClass(best)}"
          style="width:100%; --rarity-color:${r.color}; --rarity-glow:${r.glow}; --item-bg:${r.bg};">
          <div style="display:flex; gap:5px; flex-wrap:wrap; justify-content:center;">
            ${isSecret ? `<span class="badge-finish finish-rainbow">SECRET</span>` : ""}
            ${finishBadgeHTML(best)}
            ${best.statTrak ? `<span class="badge-st">StatTrak™</span>` : ""}
            <span class="badge-wear">${escapeHtml(best.wearName)}</span>
          </div>
          <div class="skin-art">${ART.renderWeaponSVG(best, { width: 240, height: 110 })}</div>
          <div class="reveal-item-weapon">${escapeHtml(best.weapon)}</div>
          <div class="reveal-item-skin">${escapeHtml(best.skin)}</div>
          <div class="reveal-item-price">${fmtMoney(getSellPrice(best))}</div>
        </div>
      `;
    }

    renderAchievements();
  }

  // Odds Modal (excludes hidden Secret weapons!)
  function openOddsModal() {
    const crate = getActiveCrate();
    $("oddsModalTitle").textContent = `${crate.name} — Drop Odds`;

    const rows = DATA.getCrateOddsEntries(crate)
      .map(([key, prob]) => {
        const r = DATA.RARITIES[key];
        return `
          <tr>
            <td><span class="odds-swatch" style="background:${r.color};"></span><strong>${escapeHtml(r.name)}</strong></td>
            <td style="font-family:var(--font-mono);">${(prob * 100).toFixed(1)}%</td>
            <td style="font-family:var(--font-mono); color:var(--text-muted);">1 in ${(1 / prob).toFixed(1)}</td>
          </tr>
        `;
      })
      .join("");

    const finishLuckLvl = state.upgrades.finishLuck || 0;
    const scale = (0.11 + Math.min(0.32, finishLuckLvl * 0.04)) / 0.11;
    const finishRows = DATA.FINISHES.filter((f) => f.id !== "standard")
      .map(
        (f) => `
          <tr>
            <td><span class="badge-finish finish-${f.id}">${escapeHtml(f.badge)}</span></td>
            <td style="font-family:var(--font-mono);">${(f.chance * scale * 100).toFixed(2)}%</td>
            <td style="font-family:var(--font-mono); color:var(--green);">${f.mult.toFixed(2)}×</td>
          </tr>
        `
      )
      .join("");

    const stChance = (DATA.STATTRAK_CHANCE + (state.upgrades.statTrakLuck || 0) * 0.03) * 100;
    const minDur = Math.min(80, 1 + (state.upgrades.durabilityLuck || 0) * 15);

    $("oddsTableBody").innerHTML = `
      <table class="odds-table" style="margin-bottom:18px;">
        <thead><tr><th>Rarity in This Crate</th><th>Chance</th><th>Approx.</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
      <p class="muted-text" style="margin-bottom:10px;">
        <strong>StatTrak™:</strong> ${stChance.toFixed(0)}% chance on every pull (${DATA.STATTRAK_MULT}× value multiplier)<br/>
        <strong>Durability:</strong> Rolls <strong>${minDur}%–100%</strong> on every weapon (+0.25% to +25.0% value).
      </p>
      <table class="odds-table">
        <thead><tr><th>Special Finish</th><th>Chance</th><th>Value Mult</th></tr></thead>
        <tbody>${finishRows}</tbody>
      </table>
    `;

    $("oddsModal").classList.add("open");
    $("oddsModal").setAttribute("aria-hidden", "false");
  }

  function closeOddsModal() {
    $("oddsModal").classList.remove("open");
    $("oddsModal").setAttribute("aria-hidden", "true");
  }

  function switchTab(tab) {
    if (tab !== "dungeon" && tdDungeon && tdDungeon.running) {
      tdDungeon.pause();
    }
    if (tab !== "open" && autoRollEnabled) {
      autoRollEnabled = false;
      clearTimeout(autoRollTimer);
      const t = $("autoRollToggle");
      if (t) {
        t.checked = false;
        t.closest(".autoroll-chip")?.classList.remove("active");
      }
    }
    activeTab = tab;
    document.querySelectorAll(".nav-pill").forEach((b) => {
      b.classList.toggle("active", b.dataset.tab === tab);
    });
    document.querySelectorAll(".tab-panel").forEach((p) => p.classList.remove("active"));
    if (tab === "open") $("panelOpen").classList.add("active");
    if (tab === "dungeon") {
      $("panelDungeon").classList.add("active");
      renderDungeon();
    }
    if (tab === "ranks") {
      $("panelRanks").classList.add("active");
      renderLeaderboard();
    }
    if (tab === "server") {
      $("panelServer").classList.add("active");
      if (mp && mp.connected) {
        mp.fetchInfo();
        mp.fetchRooms();
      }
      renderServerTab();
    }
    if (tab === "range") {
      $("panelRange").classList.add("active");
      renderRange();
    }
    if (tab === "tradeup") {
      $("panelTradeUp").classList.add("active");
      renderTradeUp();
    }
    if (tab === "forge") {
      $("panelForge").classList.add("active");
      renderForge();
    }
    if (tab === "runes") {
      $("panelRunes").classList.add("active");
      renderRunes();
    }
    if (tab === "skills") {
      $("panelSkills").classList.add("active");
      renderSkillTree();
    }
    if (tab === "upgrades") {
      $("panelUpgrades").classList.add("active");
      renderUpgrades();
    }
    if (tab === "inventory") {
      $("panelInventory").classList.add("active");
      renderInventory();
    }
    if (tab === "stats") {
      $("panelStats").classList.add("active");
      renderStats();
    }
  }

  function renderAll() {
    renderHeader();
    renderAutoSellBar();
    renderTicker();
    renderSectionTabs();
    renderCrates();
    renderStageMeta();
    if (!isSpinning) renderIdleReels();
    renderCaseContents();
    if (activeTab === "dungeon") renderDungeon();
    if (activeTab === "ranks") renderLeaderboard();
    if (activeTab === "range") renderRange();
    if (activeTab === "tradeup") renderTradeUp();
    if (activeTab === "forge") renderForge();
    if (activeTab === "runes") renderRunes();
    if (activeTab === "skills") renderSkillTree();
    if (activeTab === "upgrades") renderUpgrades();
    if (activeTab === "inventory") renderInventory();
    if (activeTab === "stats") renderStats();
  }

  function bindEvents() {
    document.querySelectorAll(".nav-pill").forEach((btn) => {
      btn.addEventListener("click", () => {
        sound.playButton();
        switchTab(btn.dataset.tab);
      });
    });

    document.querySelectorAll(".seg-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (isSpinning) return;
        const qty = Number(btn.dataset.qty);
        sound.playButton();
        if (!isQtyUnlocked(qty)) {
          switchTab("upgrades");
          return;
        }
        state.openQty = qty;
        saveState();
        renderHeader();
        renderCrates();
        renderStageMeta();
        renderIdleReels();
      });
    });

    $("fastSpinToggle").addEventListener("change", (e) => {
      state.fastSpin = e.target.checked;
      saveState();
    });

    const autoRollEl = $("autoRollToggle");
    if (autoRollEl) {
      autoRollEl.addEventListener("change", (e) => {
        autoRollEnabled = e.target.checked;
        autoRollEl.closest(".autoroll-chip")?.classList.toggle("active", autoRollEnabled);
        clearTimeout(autoRollTimer);
        if (autoRollEnabled) {
          showToast("Auto-Roll ON — pulls are kept in your inventory!");
          if (!isSpinning && activeTab === "open") startOpenCrates();
        } else {
          showToast("Auto-Roll stopped.");
        }
      });
    }

    const btnCopyTunnel = $("btnCopyTunnelCmd");
    if (btnCopyTunnel) btnCopyTunnel.addEventListener("click", () => {
      const cmd = "cloudflared tunnel --url http://localhost:3000";
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(cmd).then(() => showToast("Tunnel command copied!")).catch(() => prompt("Copy command:", cmd));
      } else {
        prompt("Copy command:", cmd);
      }
    });
    const btnCopyLan = $("btnCopyLanUrl");
    if (btnCopyLan) btnCopyLan.addEventListener("click", () => {
      const lan = (mp && mp.serverInfo && mp.serverInfo.lanUrl) || "http://localhost:3000";
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(lan).then(() => showToast(`Copied LAN URL: ${lan}`)).catch(() => prompt("Copy LAN URL:", lan));
      } else {
        prompt("Copy LAN URL:", lan);
      }
    });

    const rSfx = $("rangeSoundToggle");
    if (rSfx) {
      rSfx.addEventListener("change", (e) => {
        state.rangeSoundEnabled = e.target.checked;
        saveState();
      });
    }

    const autoBtn = $("btnAutoEquipBest");
    if (autoBtn) autoBtn.addEventListener("click", autoEquipBest);

    $("btnSound").addEventListener("click", () => {
      state.soundEnabled = !state.soundEnabled;
      sound.setEnabled(state.soundEnabled);
      if (state.soundEnabled) sound.playButton();
      saveState();
      renderHeader();
    });

    $("btnClaimFreeTop").addEventListener("click", () => {
      sound.playButton();
      jumpToStarterCrate();
    });

    const btnCoopOpen = $("btnCoopOpenCrate");
    if (btnCoopOpen) btnCoopOpen.addEventListener("click", triggerCoopCaseOpenForLobby);
    const btnCoopOpenLobby = $("btnCoopOpenFromLobby");
    if (btnCoopOpenLobby) btnCoopOpenLobby.addEventListener("click", () => {
      closeCoopModal();
      switchTab("open");
      triggerCoopCaseOpenForLobby();
    });
    const btnClearSquad = $("btnClearSquadPulls");
    if (btnClearSquad) btnClearSquad.addEventListener("click", () => {
      squadPulls = [];
      renderSquadPulls();
    });

    const btnOpen = $("btnOpenCrate");

    $("btnCloseReveal").addEventListener("click", closeRevealModal);
    $("btnRevealContinue").addEventListener("click", closeRevealModal);
    $("btnRevealOpenAgain").addEventListener("click", () => {
      closeRevealModal();
      startOpenCrates();
    });
    $("btnRevealSellAll").addEventListener("click", () => {
      const uids = lastPull.map((i) => i.uid);
      sellItemsByUids(uids);
      closeRevealModal();
    });

    $("btnCloseInspect").addEventListener("click", closeInspectModal);
    $("inspectModal").addEventListener("click", (e) => {
      if (e.target === $("inspectModal")) closeInspectModal();
    });

    $("btnClosePicker").addEventListener("click", closePickerModal);
    $("pickerModal").addEventListener("click", (e) => {
      if (e.target === $("pickerModal")) closePickerModal();
    });

    $("btnOdds").addEventListener("click", () => {
      sound.playButton();
      openOddsModal();
    });
    $("btnCloseOdds").addEventListener("click", closeOddsModal);
    $("oddsModal").addEventListener("click", (e) => {
      if (e.target === $("oddsModal")) closeOddsModal();
    });
    $("revealModal").addEventListener("click", (e) => {
      if (e.target === $("revealModal")) closeRevealModal();
    });

    $("invSearch").addEventListener("input", renderInventory);
    $("invRarityFilter").addEventListener("change", renderInventory);
    $("invSort").addEventListener("change", renderInventory);

    $("btnSellBlues").addEventListener("click", () => {
      const skippedRange = state.inventory.filter(
        (i) => i.rarity === "common" && !i.locked && isItemEquipped(i.uid)
      ).length;
      const uids = state.inventory
        .filter((i) => i.rarity === "common" && !i.locked && !isItemEquipped(i.uid))
        .map((i) => i.uid);
      if (uids.length) {
        const res = sellItemsByUids(uids);
        showToast(
          skippedRange > 0
            ? `Sold ${res.soldCount} commons for ${fmtMoney(res.gained)} (kept ${skippedRange} on Range)`
            : `Sold ${res.soldCount} commons for ${fmtMoney(res.gained)}`
        );
      } else if (skippedRange > 0) {
        showToast(`Kept ${skippedRange} common gun(s) equipped on Range!`);
      }
    });

    $("btnSellAll").addEventListener("click", () => {
      const skippedRange = state.inventory.filter((i) => !i.locked && isItemEquipped(i.uid)).length;
      const sellable = state.inventory.filter((i) => !i.locked && !isItemEquipped(i.uid));
      if (!sellable.length) {
        if (skippedRange > 0) showToast(`All ${skippedRange} unlocked gun(s) are protected on the Range!`);
        return;
      }
      const total = sellable.reduce((s, i) => s + getSellPrice(i), 0);
      const extraNote = skippedRange > 0 ? `\n(${skippedRange} Range-equipped gun(s) will be kept safe!)` : "";
      if (confirm(`Sell ${sellable.length} unlocked items for ${fmtMoney(total)}?${extraNote}`)) {
        const res = sellItemsByUids(sellable.map((i) => i.uid));
        showToast(
          skippedRange > 0
            ? `Sold ${res.soldCount} items for ${fmtMoney(res.gained)} (kept ${skippedRange} on Range)`
            : `Sold ${res.soldCount} items for ${fmtMoney(res.gained)}`
        );
      }
    });

    // One-time Account Sign-In form
    document.querySelectorAll(".av-swatch").forEach((sw) => {
      sw.addEventListener("click", () => {
        document.querySelectorAll(".av-swatch").forEach((s) => s.classList.remove("active"));
        sw.classList.add("active");
        selectedAvatarColor = sw.dataset.color;
      });
    });

    const authForm = $("authForm");
    if (authForm) {
      authForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const name = ($("authUsername").value || "").trim().slice(0, 18);
        if (!name) return;
        state.account = {
          id: (state.account && state.account.id) || "usr_" + Date.now().toString(36),
          username: name,
          color: selectedAvatarColor,
        };
        saveState();
        checkAuthGate(false);
        renderHeader();
        showToast(`Welcome, ${name}! Open your FREE 1× crate or enter the Dungeon!`);
      });
    }

    const swAcc = $("btnSwitchAccount");
    if (swAcc) swAcc.addEventListener("click", () => checkAuthGate(true));

    // Dungeon controls
    const dToggle = $("btnDungeonToggle");
    if (dToggle) dToggle.addEventListener("click", toggleDungeonRun);
    const dOverlayPlay = $("btnDungeonOverlayPlay");
    if (dOverlayPlay) dOverlayPlay.addEventListener("click", startDungeonRun);
    const dParty = $("btnDungeonParty");
    if (dParty) dParty.addEventListener("click", () => {
      sound.playButton();
      if (tdDungeon && tdDungeon.running) tdDungeon.pause();
      openPartyModal();
    });
    const dPartyClose = $("btnCloseParty");
    if (dPartyClose) dPartyClose.addEventListener("click", closePartyModal);
    const pModal = $("partyModal");
    if (pModal) pModal.addEventListener("click", (e) => {
      if (e.target === pModal) closePartyModal();
    });

    const dPick = $("btnDungeonPickWeapon");
    if (dPick) dPick.addEventListener("click", () => {
      sound.playButton();
      if (tdDungeon && tdDungeon.running) tdDungeon.pause();
      openPickerModal(0, "dungeon");
    });
    const dReset = $("btnDungeonFloorReset");
    if (dReset) dReset.addEventListener("click", () => {
      state.dungeon.floor = 1;
      const engine = ensureTopDownDungeon();
      if (engine) engine.loadFloor(1);
      saveState();
      renderDungeon();
    });

    // Leaderboard controls
    const lbFloor = $("lbTabFloor");
    const lbMoney = $("lbTabMoney");
    if (lbFloor) lbFloor.addEventListener("click", () => { activeLbMode = "floor"; renderLeaderboard(); });
    if (lbMoney) lbMoney.addEventListener("click", () => { activeLbMode = "money"; renderLeaderboard(); });
    const btnGuide = $("btnGuide");
    if (btnGuide) btnGuide.addEventListener("click", () => {
      sound.playButton();
      $("guideModal").classList.add("open");
      $("guideModal").setAttribute("aria-hidden", "false");
    });
    const btnCloseGuide = $("btnCloseGuide");
    if (btnCloseGuide) btnCloseGuide.addEventListener("click", () => {
      $("guideModal").classList.remove("open");
      $("guideModal").setAttribute("aria-hidden", "true");
    });
    const gDismiss = $("btnGoalDismiss");
    if (gDismiss) gDismiss.addEventListener("click", () => {
      goalDismissed = true;
      renderGoalBar();
    });

    // Live Co-Op & Cloud Leaderboard controls
    const btnCoop = $("btnOpenCoopLobby");
    if (btnCoop) btnCoop.addEventListener("click", () => {
      sound.playButton();
      openCoopModal();
      if (mp) mp.connect();
    });
    const btnCloseCoop = $("btnCloseCoop");
    if (btnCloseCoop) btnCloseCoop.addEventListener("click", closeCoopModal);
    const btnSaveUrl = $("btnCoopSaveUrl");
    if (btnSaveUrl) btnSaveUrl.addEventListener("click", async () => {
      if (!mp) return;
      mp.setServerUrl($("coopServerUrl").value);
      const ok = await mp.connect();
      showToast(ok ? "Connected to Live Server!" : "Can't reach host — paste the exact https:// Invite Link!");
      renderCoopModal();
      if (ok) syncCloudScore();
    });
    const btnCreate = $("btnCreateLobby");
    if (btnCreate) btnCreate.addEventListener("click", async () => {
      if (!mp || !state.account) return;
      const w = getDungeonWeapon();
      const ok = await mp.createRoom({
        id: state.account.id,
        username: state.account.username,
        color: state.account.color,
        floor: state.dungeon.floor || 1,
        weaponName: w ? `${w.weapon} | ${w.skin}` : "Fists",
        weaponType: w ? w.type : "pistol",
        weaponColor: w && DATA.RARITIES[w.rarity] ? DATA.RARITIES[w.rarity].color : "#9ca3af",
      });
      if (!ok) showToast("Not connected — paste the host's https:// Invite Link first!");
    });
    const btnJoin = $("btnJoinLobby");
    if (btnJoin) btnJoin.addEventListener("click", async () => {
      if (!mp || !state.account) return;
      const code = ($("joinRoomCodeInput").value || "").trim().toUpperCase();
      if (!code) return showToast("Enter a 4-letter Room Code!");
      const w = getDungeonWeapon();
      const ok = await mp.joinRoom(code, {
        id: state.account.id,
        username: state.account.username,
        color: state.account.color,
        weaponName: w ? `${w.weapon} | ${w.skin}` : "Fists",
        weaponType: w ? w.type : "pistol",
        weaponColor: w && DATA.RARITIES[w.rarity] ? DATA.RARITIES[w.rarity].color : "#9ca3af",
      });
      if (!ok) showToast("Not connected — paste the host's https:// Invite Link first!");
    });
    const btnLeave = $("btnLeaveLobby");
    if (btnLeave) btnLeave.addEventListener("click", () => { if (mp) mp.leaveRoom(); });
    const btnStartCoop = $("btnStartCoopRun");
    if (btnStartCoop) btnStartCoop.addEventListener("click", () => {
      if (!mp || !mp.isHost(state.account && state.account.id)) return;
      closeCoopModal();
      switchTab("dungeon");
      const engine = ensureTopDownDungeon();
      if (engine) {
        engine.loadFloor(state.dungeon.floor || 1);
        mp.send({
          type: "start_coop",
          floor: state.dungeon.floor || 1,
          obstacles: engine.obstacles,
          enemies: engine.enemies,
        });
        engine.start();
      }
    });

    if (btnOpen) btnOpen.addEventListener("click", startOpenCrates);
    // Server Hub tab controls
    const btnSrvConn = $("btnSrvConnect");
    if (btnSrvConn) btnSrvConn.addEventListener("click", async () => {
      if (!mp) return;
      const raw = $("srvCustomIpInput").value;
      const url = mp.setServerUrl(raw);
      if (!url) return showToast("Enter a valid IP or server URL!");
      $("srvCustomIpInput").value = url;
      const ok = await mp.connect();
      showToast(ok ? `Connected to ${url}!` : `Can't reach ${url} — check the exact https:// link (not a 192.168 LAN IP)!`);
      renderServerTab();
      if (ok) syncCloudScore();
    });
    const btnSrvDisc = $("btnSrvDisconnect");
    if (btnSrvDisc) btnSrvDisc.addEventListener("click", () => {
      if (!mp) return;
      mp.disconnect(false);
      showToast("Disconnected from server.");
      renderServerTab();
    });
    const btnSrvSave = $("btnSrvBookmark");
    if (btnSrvSave) btnSrvSave.addEventListener("click", () => {
      if (!mp) return;
      const raw = $("srvCustomIpInput").value;
      const lbl = $("srvCustomNameInput").value;
      const saved = mp.addSavedServer(lbl, raw);
      if (saved) {
        $("srvCustomNameInput").value = "";
        showToast(`Saved server "${saved.name}"!`);
        renderServerTab();
      }
    });
    const btnSrvInv = $("btnSrvCopyInvite");
    if (btnSrvInv) btnSrvInv.addEventListener("click", () => {
      if (!mp) return;
      const link = mp.getInviteLink(mp.roomCode);
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(link).then(() => showToast("Invite link copied! Send it to friends.")).catch(() => prompt("Copy Invite Link:", link));
      } else {
        prompt("Copy Invite Link:", link);
      }
    });
    const btnSrvRef = $("btnSrvRefreshRooms");
    if (btnSrvRef) btnSrvRef.addEventListener("click", async () => {
      if (!mp) return;
      await mp.fetchInfo();
      await mp.fetchRooms();
      renderServerTab();
    });
    const btnSrvCreate = $("btnSrvCreateLobby");
    if (btnSrvCreate) btnSrvCreate.addEventListener("click", async () => {
      if (!mp || !state.account) return;
      const w = getDungeonWeapon();
      const ok = await mp.createRoom({
        id: state.account.id,
        username: state.account.username,
        color: state.account.color,
        floor: state.dungeon.floor || 1,
        weaponName: w ? `${w.weapon} | ${w.skin}` : "Fists",
        weaponType: w ? w.type : "pistol",
        weaponColor: w && DATA.RARITIES[w.rarity] ? DATA.RARITIES[w.rarity].color : "#9ca3af",
      }, true);
      if (ok) {
        openCoopModal();
        mp.fetchRooms();
      } else {
        showToast("Server offline — connect first!");
      }
    });
    const btnSrvJoin = $("btnSrvJoinCode");
    if (btnSrvJoin) btnSrvJoin.addEventListener("click", async () => {
      if (!mp || !state.account) return;
      const code = ($("srvJoinCodeInput").value || "").trim().toUpperCase();
      if (!code) return showToast("Enter a 4-letter Room Code!");
      const w = getDungeonWeapon();
      const ok = await mp.joinRoom(code, {
        id: state.account.id,
        username: state.account.username,
        color: state.account.color,
        weaponName: w ? `${w.weapon} | ${w.skin}` : "Fists",
        weaponType: w ? w.type : "pistol",
        weaponColor: w && DATA.RARITIES[w.rarity] ? DATA.RARITIES[w.rarity].color : "#9ca3af",
      });
      if (ok) openCoopModal();
      else showToast("Server offline — connect first!");
    });

    const btnSyncCloud = $("btnRefreshCloudLb");
    if (btnSyncCloud) btnSyncCloud.addEventListener("click", async () => {
      await syncCloudScore();
      showToast(cloudLbOnline ? "Synced with Cloud Leaderboard!" : "Server offline — run node server.js for live sync");
    });

    const btnCopy = $("btnCopyScoreCode");
    if (btnCopy) btnCopy.addEventListener("click", () => {
      const code = encodeScoreCode();
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(code).then(() => showToast("Score Code copied! Send it to your friends.")).catch(() => prompt("Copy your Score Code:", code));
      } else {
        prompt("Copy your Score Code:", code);
      }
    });
    const btnImp = $("btnImportScoreCode");
    if (btnImp) btnImp.addEventListener("click", () => {
      const code = prompt("Paste your friend's Score Code (starts with CF1-):");
      if (code) importFriendCode(code);
    });

    // Auto-sell checkboxes
    document.querySelectorAll("[data-autosell]").forEach((cb) => {
      cb.addEventListener("change", (e) => {
        state.autoSell[cb.dataset.autosell] = e.target.checked;
        saveState();
      });
    });
    const kf = $("autoSellKeepFinish");
    if (kf) kf.addEventListener("change", (e) => {
      state.autoSell.keepFinish = e.target.checked;
      saveState();
    });
    const ks = $("autoSellKeepST");
    if (ks) ks.addEventListener("change", (e) => {
      state.autoSell.keepStatTrak = e.target.checked;
      saveState();
    });

    const runesAll = $("runesAutoBuyAll");
    if (runesAll) {
      runesAll.addEventListener("change", (e) => {
        state.runeAutoBuyAll = e.target.checked;
        saveState();
        showToast(state.runeAutoBuyAll ? "Auto-Roll Runes enabled!" : "Auto-Roll Runes paused.");
      });
    }
    const r1 = $("btnRollRune1");
    const r5 = $("btnRollRune5");
    if (r1) r1.addEventListener("click", () => rollRunes(1, false));
    if (r5) r5.addEventListener("click", () => rollRunes(5, false));

    // Trade-Up Contract controls
    const tuSel = $("tradeUpTierSelect");
    if (tuSel) tuSel.addEventListener("change", () => {
      selectedTradeUpUids = [];
      renderTradeUp();
    });
    const tuAuto = $("btnTradeUpAuto");
    if (tuAuto) tuAuto.addEventListener("click", autoFillTradeUp);
    const tuClear = $("btnTradeUpClear");
    if (tuClear) tuClear.addEventListener("click", () => {
      selectedTradeUpUids = [];
      renderTradeUp();
    });
    const tuCraft = $("btnCraftTradeUp");
    if (tuCraft) tuCraft.addEventListener("click", craftSelectedTradeUp);

    $("btnResetProgress").addEventListener("click", () => {
      if (confirm("Reset all balance, skill tree, upgrades, range squad, and inventory back to $0.00?")) {
        localStorage.removeItem(STORAGE_KEY);
        PREV_KEYS.forEach((k) => localStorage.removeItem(k));
        state = DEFAULT_STATE();
        sound.setEnabled(state.soundEnabled);
        saveState();
        renderAll();
      }
    });

    window.addEventListener("keydown", (e) => {
      const tag = (e.target && e.target.tagName) || "";
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

      if (e.code === "Escape") {
        closeRevealModal();
        closeInspectModal();
        closeOddsModal();
        closePickerModal();
        closePartyModal();
      } else if (e.code === "Space") {
        if ($("revealModal").classList.contains("open")) {
          e.preventDefault();
          const crate = getActiveCrate();
          if (state.balance >= getEffectiveCost(crate, state.openQty)) {
            closeRevealModal();
            startOpenCrates();
          }
        } else if (activeTab === "dungeon") {
          // Space is handled directly by TopDownDungeon when running
          if (!tdDungeon || !tdDungeon.running) {
            e.preventDefault();
            startDungeonRun();
          }
        } else if (activeTab === "open" && !isSpinning) {
          e.preventDefault();
          startOpenCrates();
        }
      }
    });

    window.addEventListener("resize", () => {
      resizeCanvas();
      if (!isSpinning && activeTab === "open") {
        renderIdleReels();
      }
    });
  }

  sound.setEnabled(state.soundEnabled);
  setupMultiplayerEvents();
  resizeCanvas();
  bindEvents();
  renderAll();
  checkAuthGate(false);
  // Attempt gentle background cloud leaderboard fetch when hosted via server.js
  if (window.location.protocol === "http:" || window.location.protocol === "https:") {
    setTimeout(() => {
      syncCloudScore();
      if (mp) {
        mp.fetchInfo();
        mp.fetchRooms();
        // Auto-open join code if arriving from an invite link (?join=K7P2)
        try {
          const joinCode = new URLSearchParams(window.location.search).get("join");
          if (joinCode && $("srvJoinCodeInput")) {
            $("srvJoinCodeInput").value = joinCode.toUpperCase();
            switchTab("server");
            showToast(`Invite detected for Lobby ${joinCode.toUpperCase()} — click Join!`);
          }
        } catch {}
      }
    }, 450);
  }
  // Run passive shooting range loop & rune auto-buy smoothly
  setInterval(stepRangeLoop, 50);
  setInterval(stepRuneAutoBuy, 900);
})();
