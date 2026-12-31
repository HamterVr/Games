(function () {
  const STORAGE_KEY = "game_vault_meta_v2";
  const games = Array.isArray(window.ARCADE_GAMES) ? window.ARCADE_GAMES : [];

  const grid = document.getElementById("gamesGrid");
  const filterBar = document.getElementById("filterBar");
  const searchInput = document.getElementById("searchInput");
  const sortSelect = document.getElementById("sortSelect");

  const showcaseSection = document.getElementById("showcaseSection");
  const showcaseStage = document.getElementById("showcaseStage");
  const showcaseRail = document.getElementById("showcaseRail");

  const statTotalGames = document.getElementById("statTotalGames");
  const statFavorites = document.getElementById("statFavorites");
  const statSessions = document.getElementById("statSessions");
  const statPlaytime = document.getElementById("statPlaytime");
  const recentSection = document.getElementById("recentSection");
  const recentRail = document.getElementById("recentRail");
  const recentTotalTimeLbl = document.getElementById("recentTotalTimeLbl");

  const btnCycleTheme = document.getElementById("btnCycleTheme");
  const themeNameLbl = document.getElementById("themeNameLbl");
  const btnOpenProfile = document.getElementById("btnOpenProfile");
  const navRankLbl = document.getElementById("navRankLbl");
  const profileModalBackdrop = document.getElementById("profileModalBackdrop");
  const btnCloseProfileModal = document.getElementById("btnCloseProfileModal");
  const btnExportSaves = document.getElementById("btnExportSaves");
  const btnImportSaves = document.getElementById("btnImportSaves");
  const importSavesInput = document.getElementById("importSavesInput");
  const vaultToast = document.getElementById("vaultToast");
  const btnNextGame = document.getElementById("btnNextGame");
  const playerSessionTimer = document.getElementById("playerSessionTimer");

  const overlay = document.getElementById("playerOverlay");
  const playerBar = document.getElementById("playerBar");
  const frame = document.getElementById("playerFrame");
  const playerTitle = document.getElementById("playerTitle");
  const playerCategory = document.getElementById("playerCategory");
  const btnBack = document.getElementById("btnPlayerBack");
  const btnNewTab = document.getElementById("btnPlayerNewTab");
  const btnFullscreen = document.getElementById("btnPlayerFullscreen");
  const btnCopyShareLink = document.getElementById("btnCopyShareLink");
  const btnReloadGame = document.getElementById("btnReloadGame");
  const btnToggleControls = document.getElementById("btnToggleControls");
  const btnCollapseBar = document.getElementById("btnCollapseBar");
  const btnRestoreBar = document.getElementById("btnRestoreBar");
  const controlsDrawer = document.getElementById("controlsDrawer");
  const controlsDrawerText = document.getElementById("controlsDrawerText");

  const btnRandomGame = document.getElementById("btnRandomGame");
  const btnTestLocalHtml = document.getElementById("btnTestLocalHtml");
  const btnBannerTestHtml = document.getElementById("btnBannerTestHtml");
  const localHtmlInput = document.getElementById("localHtmlInput");
  const dropOverlay = document.getElementById("dropOverlay");

  const addModalBackdrop = document.getElementById("addModalBackdrop");
  const btnOpenAddGuide = document.getElementById("btnOpenAddGuide");
  const btnBannerAddGuide = document.getElementById("btnBannerAddGuide");
  const btnCloseAddModal = document.getElementById("btnCloseAddModal");
  const btnCopyPrompt = document.getElementById("btnCopyPrompt");
  const agyPromptText = document.getElementById("agyPromptText");
  const brandHomeLink = document.getElementById("brandHomeLink");

  let activeCategory = "All";
  let currentGame = null;
  let activeBlobUrl = null;
  let showcaseIndex = 0;
  let showcaseTimer = null;
  let showcasePaused = false;

  function loadMeta() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem("game_vault_meta_v1") || "{}";
      const parsed = JSON.parse(raw);
      return {
        favorites: Array.isArray(parsed.favorites) ? parsed.favorites : [],
        plays: parsed.plays && typeof parsed.plays === "object" ? parsed.plays : {},
        playSeconds: parsed.playSeconds && typeof parsed.playSeconds === "object" ? parsed.playSeconds : {},
        lastPlayed: parsed.lastPlayed && typeof parsed.lastPlayed === "object" ? parsed.lastPlayed : {},
        achievements: parsed.achievements && typeof parsed.achievements === "object" ? parsed.achievements : {},
        usedRandom: !!parsed.usedRandom,
        exportedBackup: !!parsed.exportedBackup,
        themeIdx: Number(parsed.themeIdx) || 0,
        lastGameId: parsed.lastGameId || null,
      };
    } catch {
      return {
        favorites: [],
        plays: {},
        playSeconds: {},
        lastPlayed: {},
        achievements: {},
        usedRandom: false,
        exportedBackup: false,
        themeIdx: 0,
        lastGameId: null,
      };
    }
  }

  function saveMeta() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(meta));
    } catch {}
  }

  const meta = loadMeta();
  let sessionSeconds = 0;

  const VAULT_THEMES = [
    { name: "Cyber",   primary: "#38bdf8", violet: "#a855f7", pink: "#f472b6", a1: "#38bdf8", a2: "#c084fc" },
    { name: "Scout",   primary: "#f59e0b", violet: "#34d399", pink: "#fb7185", a1: "#f59e0b", a2: "#10b981" },
    { name: "Cursed",  primary: "#c084fc", violet: "#6366f1", pink: "#ec4899", a1: "#a855f7", a2: "#ef4444" },
    { name: "Terra",   primary: "#4ade80", violet: "#22d3ee", pink: "#fbbf24", a1: "#22c55e", a2: "#0ea5e9" },
    { name: "Crimson", primary: "#fb7185", violet: "#f97316", pink: "#fde047", a1: "#f43f5e", a2: "#f59e0b" },
  ];

  function applyVaultTheme(idx) {
    meta.themeIdx = ((idx % VAULT_THEMES.length) + VAULT_THEMES.length) % VAULT_THEMES.length;
    const t = VAULT_THEMES[meta.themeIdx];
    const root = document.documentElement;
    root.style.setProperty("--primary", t.primary);
    root.style.setProperty("--violet", t.violet);
    root.style.setProperty("--pink", t.pink);
    const aur1 = document.querySelector(".aurora-1");
    const aur2 = document.querySelector(".aurora-2");
    if (aur1) aur1.style.background = `radial-gradient(circle, ${t.a1}, ${t.violet})`;
    if (aur2) aur2.style.background = `radial-gradient(circle, ${t.a2}, ${t.pink})`;
    if (themeNameLbl) themeNameLbl.textContent = t.name;
    saveMeta();
  }

  const ACHIEVEMENTS = [
    { id: "first_play",   icon: "🚀", name: "First Launch",      desc: "Launch your first game in Game Vault.", check: () => getTotalPlays() >= 1 },
    { id: "curator",      icon: "⭐", name: "Vault Curator",     desc: "Star 3 or more favorite games.",         check: () => meta.favorites.length >= 3 },
    { id: "surprise",     icon: "🎲", name: "Feeling Lucky",     desc: "Roll a game with Surprise Me.",          check: () => !!meta.usedRandom },
    { id: "all_genres",   icon: "🧭", name: "Four-Genre Tour",   desc: "Play a Tycoon, Sandbox, Action & Sim.",  check: () => ["Tycoon", "Sandbox", "Action", "Simulation"].every((c) => games.some((g) => g.category === c && (meta.plays[g.id] || 0) > 0)) },
    { id: "ten_sessions", icon: "🕹️", name: "Arcade Regular",    desc: "Reach 10 total game sessions.",          check: () => getTotalPlays() >= 10 },
    { id: "play_15m",     icon: "⏱️", name: "Quarter-Hour Run",  desc: "Log 15 minutes of total arcade time.",   check: () => getTotalPlaySeconds() >= 900 },
    { id: "play_60m",     icon: "🔥", name: "One-Hour Veteran",  desc: "Log 60 minutes of total arcade time.",   check: () => getTotalPlaySeconds() >= 3600 },
    { id: "explorer_8",   icon: "🗺️", name: "Vault Explorer",    desc: "Try at least 8 different hosted games.", check: () => getExploredCount() >= 8 },
    { id: "master_all",   icon: "👑", name: "Completionist",     desc: "Play every hosted game in the Vault!",   check: () => games.length > 0 && getExploredCount() >= games.length },
    { id: "backup_pro",   icon: "💾", name: "Save Archivist",    desc: "Export a .JSON backup of your saves.",   check: () => !!meta.exportedBackup },
  ];

  let toastTimer = null;
  function showVaultToast(msg) {
    if (!vaultToast) return;
    vaultToast.textContent = msg;
    vaultToast.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => vaultToast.classList.add("hidden"), 3000);
  }

  function getTotalPlays() {
    return Object.values(meta.plays).reduce((sum, n) => sum + (Number(n) || 0), 0);
  }
  function getTotalPlaySeconds() {
    return Object.values(meta.playSeconds).reduce((sum, n) => sum + (Number(n) || 0), 0);
  }
  function getExploredCount() {
    return games.filter((g) => (meta.plays[g.id] || 0) > 0).length;
  }
  function formatDurationShort(sec) {
    const s = Math.max(0, Math.floor(sec || 0));
    if (s >= 3600) return `${(s / 3600).toFixed(1)}h`;
    if (s >= 60) return `${Math.floor(s / 60)}m`;
    return s > 0 ? `${s}s` : "0m";
  }
  function formatClock(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }

  function getArcadeXpAndLevel() {
    const achCount = Object.keys(meta.achievements).filter((k) => meta.achievements[k]).length;
    const xp = getTotalPlays() * 20 + getExploredCount() * 45 + Math.floor(getTotalPlaySeconds() / 60) * 12 + achCount * 60;
    const level = 1 + Math.floor(xp / 150);
    const intoLevel = xp % 150;
    const ranks = ["ROOKIE JUMPER", "VAULT SCOUT", "ARCADE RUNNER", "GENRE CAPTAIN", "VAULT VETERAN", "ANTIGRAVITY LEGEND"];
    const rankTitle = ranks[Math.min(ranks.length - 1, Math.floor((level - 1) / 2))];
    return { xp, level, intoLevel, nextNeed: 150, rankTitle, achCount };
  }

  function evaluateAchievements(silent = false) {
    let changed = false;
    for (const a of ACHIEVEMENTS) {
      if (!meta.achievements[a.id] && a.check()) {
        meta.achievements[a.id] = Date.now();
        changed = true;
        if (!silent) showVaultToast(`🏆 Achievement Unlocked: ${a.name}!`);
      }
    }
    if (changed) saveMeta();
  }

  function renderRecentShelf() {
    if (!recentSection || !recentRail) return;
    const q = ((searchInput && searchInput.value) || "").trim();
    const played = games
      .filter((g) => (meta.lastPlayed[g.id] || 0) > 0)
      .sort((a, b) => (meta.lastPlayed[b.id] || 0) - (meta.lastPlayed[a.id] || 0))
      .slice(0, 4);

    if (!played.length || q.length > 0) {
      recentSection.classList.add("hidden");
      return;
    }
    recentSection.classList.remove("hidden");
    if (recentTotalTimeLbl) {
      recentTotalTimeLbl.textContent = `${formatDurationShort(getTotalPlaySeconds())} total arcade time`;
    }

    recentRail.innerHTML = played
      .map((g) => {
        const pCount = meta.plays[g.id] || 0;
        const tStr = formatDurationShort(meta.playSeconds[g.id] || 0);
        return `
          <div class="recent-card" style="--rc-accent:${escapeHtml(g.accent || "#38bdf8")};" data-recent-id="${escapeHtml(g.id)}">
            ${g.thumbnail ? `<img class="recent-thumb" src="${escapeHtml(g.thumbnail)}" alt="" />` : ""}
            <div class="recent-meta">
              <div class="recent-title">${escapeHtml(g.title)}</div>
              <div class="recent-stats">${pCount} play${pCount === 1 ? "" : "s"} • ⏱ ${tStr}</div>
            </div>
            <span class="recent-play-tag">▶ Resume</span>
          </div>
        `;
      })
      .join("");

    recentRail.querySelectorAll("[data-recent-id]").forEach((el) => {
      el.addEventListener("click", () => {
        const g = games.find((x) => x.id === el.dataset.recentId);
        if (g) openGame(g);
      });
    });
  }

  function renderProfileModal() {
    const info = getArcadeXpAndLevel();
    const elTitle = document.getElementById("profileRankTitle");
    const elLvl = document.getElementById("profileLevelBig");
    const elTime = document.getElementById("pkpiTime");
    const elExp = document.getElementById("pkpiExplored");
    const elAch = document.getElementById("pkpiAch");
    const elFill = document.getElementById("profileXpFill");
    const elSub = document.getElementById("profileXpSub");
    const achGrid = document.getElementById("achGrid");

    if (elTitle) elTitle.textContent = info.rankTitle;
    if (elLvl) elLvl.textContent = `Level ${info.level}`;
    if (elTime) elTime.textContent = formatDurationShort(getTotalPlaySeconds());
    if (elExp) elExp.textContent = `${getExploredCount()}/${games.length}`;
    if (elAch) elAch.textContent = `${info.achCount}/${ACHIEVEMENTS.length}`;
    if (elFill) elFill.style.width = `${Math.min(100, (info.intoLevel / info.nextNeed) * 100)}%`;
    if (elSub) elSub.textContent = `${info.intoLevel} / ${info.nextNeed} XP to Level ${info.level + 1} (${info.xp} total XP)`;

    if (achGrid) {
      achGrid.innerHTML = ACHIEVEMENTS.map((a) => {
        const unl = !!meta.achievements[a.id];
        return `
          <div class="ach-item ${unl ? "unlocked" : ""}">
            <div class="ach-icon">${a.icon}</div>
            <div>
              <div class="ach-name">${escapeHtml(a.name)}</div>
              <div class="ach-desc">${escapeHtml(a.desc)}</div>
            </div>
          </div>
        `;
      }).join("");
    }
  }

  const showcaseGames = games.filter((g) => g.featured).slice(0, 5);
  if (!showcaseGames.length && games.length) showcaseGames.push(...games.slice(0, 5));

  // Start showcase on most recently played game if one exists
  if (meta.lastGameId) {
    const idx = showcaseGames.findIndex((g) => g.id === meta.lastGameId);
    if (idx >= 0) showcaseIndex = idx;
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function isFav(id) {
    return meta.favorites.includes(id);
  }

  function toggleFav(id) {
    if (isFav(id)) {
      meta.favorites = meta.favorites.filter((x) => x !== id);
    } else {
      meta.favorites.push(id);
    }
    saveMeta();
    updateStats();
    renderShowcaseStage();
    renderFilters();
    renderGames();
  }

  function recordPlay(id) {
    if (!id || id === "__local__") return;
    meta.plays[id] = (meta.plays[id] || 0) + 1;
    meta.lastPlayed[id] = Date.now();
    meta.lastGameId = id;
    saveMeta();
    updateStats();
    renderGames();
  }

  function updateStats() {
    evaluateAchievements(false);
    const totalPlays = getTotalPlays();
    const totalSec = getTotalPlaySeconds();
    const info = getArcadeXpAndLevel();
    if (statTotalGames) statTotalGames.textContent = String(games.length);
    if (statFavorites) statFavorites.textContent = String(meta.favorites.length);
    if (statSessions) statSessions.textContent = String(totalPlays);
    if (statPlaytime) statPlaytime.textContent = formatDurationShort(totalSec);
    if (navRankLbl) navRankLbl.textContent = `Lv.${info.level}`;
    renderRecentShelf();
  }

  /* Featured Hero Showcase */
  function renderShowcaseStage() {
    if (!showcaseStage || !showcaseGames.length) return;
    const g = showcaseGames[showcaseIndex] || showcaseGames[0];
    const accent = g.accent || "#38bdf8";
    const fav = isFav(g.id);
    const isRecent = meta.lastGameId === g.id;
    const kicker = isRecent ? "CONTINUE PLAYING" : "FEATURED SPOTLIGHT";
    const tags = Array.isArray(g.tags) ? g.tags : [];

    showcaseStage.style.setProperty("--stage-accent", accent);
    showcaseStage.innerHTML = `
      ${g.thumbnail ? `<img class="stage-art" src="${escapeHtml(g.thumbnail)}" alt="${escapeHtml(g.title)} cover artwork" />` : ""}
      <div class="stage-scrim"></div>
      <div class="stage-content">
        <div class="stage-badges">
          <span class="stage-kicker">${escapeHtml(kicker)}</span>
          <span class="stage-genre">${escapeHtml(g.category || "Arcade")}</span>
        </div>
        <h1 class="stage-title">${escapeHtml(g.title)}</h1>
        <p class="stage-tagline">${escapeHtml(g.tagline || g.description || "")}</p>
        ${
          tags.length
            ? `<div class="stage-tags">${tags.map((t) => `<span class="stage-tag">${escapeHtml(t)}</span>`).join("")}</div>`
            : ""
        }
        <div class="stage-cta-row">
          <button class="btn-stage-play" type="button" id="btnStagePlay">▶ PLAY NOW</button>
          <a class="btn-stage-sec" href="${escapeHtml(g.path)}" target="_blank" rel="noopener">↗ Open Full Tab</a>
          <button class="btn-stage-sec ${fav ? "is-fav" : ""}" type="button" id="btnStageFav">
            ${fav ? "★ Starred" : "☆ Favorite"}
          </button>
        </div>
      </div>
    `;

    const btnStagePlay = document.getElementById("btnStagePlay");
    if (btnStagePlay) btnStagePlay.addEventListener("click", () => openGame(g));

    const btnStageFav = document.getElementById("btnStageFav");
    if (btnStageFav) btnStageFav.addEventListener("click", () => toggleFav(g.id));
  }

  function renderShowcaseRail() {
    if (!showcaseRail || !showcaseGames.length) return;
    showcaseRail.innerHTML = showcaseGames
      .map((g, idx) => {
        const active = idx === showcaseIndex;
        return `
          <button
            class="rail-item ${active ? "active" : ""}"
            type="button"
            role="tab"
            aria-selected="${active}"
            style="--item-accent:${escapeHtml(g.accent || "#38bdf8")};"
            data-rail-idx="${idx}"
          >
            ${g.thumbnail ? `<img class="rail-thumb" src="${escapeHtml(g.thumbnail)}" alt="" />` : ""}
            <div class="rail-meta">
              <div class="rail-cat">${escapeHtml(g.category || "Game")}</div>
              <div class="rail-title">${escapeHtml(g.title)}</div>
            </div>
            <span class="rail-progress"></span>
          </button>
        `;
      })
      .join("");

    showcaseRail.querySelectorAll("[data-rail-idx]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.dataset.railIdx) || 0;
        if (idx === showcaseIndex) {
          openGame(showcaseGames[idx]);
          return;
        }
        showcaseIndex = idx;
        renderShowcaseStage();
        renderShowcaseRail();
        scheduleShowcaseCycle();
      });
    });
  }

  function scheduleShowcaseCycle() {
    if (showcaseTimer) clearInterval(showcaseTimer);
    if (showcaseGames.length <= 1) return;
    showcaseTimer = setInterval(() => {
      if (showcasePaused || (overlay && !overlay.classList.contains("hidden")) || document.hidden) return;
      showcaseIndex = (showcaseIndex + 1) % showcaseGames.length;
      renderShowcaseStage();
      renderShowcaseRail();
    }, 6000);
  }

  if (showcaseSection) {
    showcaseSection.addEventListener("mouseenter", () => {
      showcasePaused = true;
    });
    showcaseSection.addEventListener("mouseleave", () => {
      showcasePaused = false;
    });
  }

  /* Filters & Grid */
  const CATEGORY_ORDER = ["Tycoon", "Sandbox", "Action", "Simulation"];
  function getCategoryEntries() {
    const entries = [{ name: "All", count: games.length }];
    if (meta.favorites.length > 0 || activeCategory === "★ Favorites") {
      entries.push({ name: "★ Favorites", count: meta.favorites.length });
    }
    const counts = new Map();
    for (const c of CATEGORY_ORDER) counts.set(c, 0);
    for (const g of games) {
      if (g.category) counts.set(g.category, (counts.get(g.category) || 0) + 1);
    }
    for (const [name, count] of counts.entries()) {
      if (count > 0) entries.push({ name, count });
    }
    return entries;
  }

  function renderFilters() {
    if (!filterBar) return;
    const entries = getCategoryEntries();
    if (!entries.some((e) => e.name === activeCategory)) activeCategory = "All";

    filterBar.innerHTML = entries
      .map(
        (e) => `
          <button
            class="filter-chip ${e.name === activeCategory ? "active" : ""}"
            type="button"
            role="tab"
            aria-selected="${e.name === activeCategory}"
            data-cat="${escapeHtml(e.name)}"
          >
            <span>${escapeHtml(e.name)}</span>
            <span class="chip-count">${e.count}</span>
          </button>
        `
      )
      .join("");

    filterBar.querySelectorAll("[data-cat]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeCategory = btn.dataset.cat;
        renderFilters();
        renderGames();
      });
    });
  }

  function sortGames(list) {
    const mode = sortSelect ? sortSelect.value : "featured";
    const copy = list.slice();
    if (mode === "az") {
      copy.sort((a, b) => String(a.title).localeCompare(String(b.title)));
    } else if (mode === "popular") {
      copy.sort((a, b) => (meta.plays[b.id] || 0) - (meta.plays[a.id] || 0));
    } else if (mode === "recent") {
      copy.sort((a, b) => (meta.lastPlayed[b.id] || 0) - (meta.lastPlayed[a.id] || 0));
    } else {
      copy.sort((a, b) => Number(isFav(b.id)) - Number(isFav(a.id)));
    }
    return copy;
  }

  function renderGames() {
    if (!grid) return;
    const q = ((searchInput && searchInput.value) || "").trim().toLowerCase();

    // Hide hero showcase while actively typing a search filter so results jump right up
    if (showcaseSection) {
      showcaseSection.classList.toggle("hidden", q.length > 0);
    }

    const filtered = sortGames(
      games.filter((g) => {
        if (activeCategory === "★ Favorites" && !isFav(g.id)) return false;
        if (activeCategory !== "All" && activeCategory !== "★ Favorites" && g.category !== activeCategory) {
          return false;
        }
        if (!q) return true;
        const hay = [g.title, g.tagline, g.description, g.category, ...(g.tags || [])].join(" ").toLowerCase();
        return hay.includes(q);
      })
    );

    if (!filtered.length) {
      grid.innerHTML = `<div class="empty-state"><strong>No games matched "${escapeHtml(q || activeCategory)}".</strong><p>Clear the search bar or switch category tabs above.</p></div>`;
      return;
    }

    grid.innerHTML = filtered
      .map((g) => {
        const accent = g.accent || "#38bdf8";
        const tags = Array.isArray(g.tags) ? g.tags : [];
        const fav = isFav(g.id);
        const plays = meta.plays[g.id] || 0;

        return `
          <article class="game-card" style="--card-accent:${escapeHtml(accent)};">
            <div class="card-media" data-media-play="${escapeHtml(g.id)}">
              ${g.thumbnail ? `<img class="card-img" src="${escapeHtml(g.thumbnail)}" alt="${escapeHtml(g.title)}" loading="lazy" />` : ""}
              <div class="card-top-overlay">
                <div class="card-pills-left">
                  <span class="card-genre-pill">${escapeHtml(g.category || "Game")}</span>
                  ${g.badge ? `<span class="card-badge-new">${escapeHtml(g.badge)}</span>` : ""}
                </div>
                <button
                  class="card-fav-btn ${fav ? "is-fav" : ""}"
                  type="button"
                  data-fav-id="${escapeHtml(g.id)}"
                  aria-label="${fav ? "Unstar game" : "Star game"}"
                  title="${fav ? "Pinned to Favorites" : "Add to Favorites"}"
                >${fav ? "★" : "☆"}</button>
              </div>
              <div class="card-hover-play">
                <span class="hover-play-pill">▶ LAUNCH</span>
              </div>
            </div>
            <div class="card-body">
              <div class="card-heading-row">
                <h3 class="card-title">${escapeHtml(g.title)}</h3>
                ${
                  plays > 0
                    ? `<span class="card-plays">${plays} play${plays === 1 ? "" : "s"}${
                        (meta.playSeconds[g.id] || 0) >= 60 ? " • " + formatDurationShort(meta.playSeconds[g.id]) : ""
                      }</span>`
                    : ""
                }
              </div>
              <p class="card-desc">${escapeHtml(g.description || "")}</p>
              ${
                tags.length
                  ? `<div class="card-tags">${tags.map((t) => `<span class="card-tag">${escapeHtml(t)}</span>`).join("")}</div>`
                  : ""
              }
              <div class="card-footer">
                <button class="btn-card-play" type="button" data-play-id="${escapeHtml(g.id)}">▶ PLAY</button>
                <a class="btn-card-tab" href="${escapeHtml(g.path)}" target="_blank" rel="noopener" title="Open standalone tab">↗</a>
              </div>
            </div>
          </article>
        `;
      })
      .join("");

    grid.querySelectorAll("[data-play-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const g = games.find((x) => x.id === btn.dataset.playId);
        if (g) openGame(g);
      });
    });

    grid.querySelectorAll("[data-media-play]").forEach((media) => {
      media.addEventListener("click", (e) => {
        if (e.target.closest("[data-fav-id]")) return;
        const g = games.find((x) => x.id === media.dataset.mediaPlay);
        if (g) openGame(g);
      });
    });

    grid.querySelectorAll("[data-fav-id]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        toggleFav(btn.dataset.favId);
      });
    });
  }

  /* Arcade Player Overlay */
  function cleanupBlobUrl() {
    if (activeBlobUrl) {
      try {
        URL.revokeObjectURL(activeBlobUrl);
      } catch {}
      activeBlobUrl = null;
    }
  }

  function setBarCollapsed(collapsed) {
    if (!playerBar || !btnRestoreBar) return;
    playerBar.classList.toggle("hidden", collapsed);
    btnRestoreBar.classList.toggle("hidden", !collapsed);
    if (collapsed && controlsDrawer) {
      controlsDrawer.classList.add("hidden");
      if (btnToggleControls) btnToggleControls.classList.remove("is-active");
    }
  }

  function openGame(game, updateHash = true) {
    if (!overlay || !frame) return;
    if (game.id !== "__local__") cleanupBlobUrl();
    currentGame = game;
    sessionSeconds = 0;
    if (playerSessionTimer) playerSessionTimer.textContent = "⏱ 00:00";
    recordPlay(game.id);
    setBarCollapsed(false);

    const launchUrl = game.id === "__local__" ? game.path : `${game.path}${game.path.includes("?") ? "" : "?v=25"}`;
    if (playerTitle) playerTitle.textContent = game.title;
    if (playerCategory) playerCategory.textContent = game.category || "HTML5";
    if (btnNewTab) btnNewTab.href = launchUrl;
    if (btnCopyShareLink) {
      btnCopyShareLink.style.display = game.id === "__local__" ? "none" : "";
    }
    if (controlsDrawerText) {
      controlsDrawerText.textContent =
        game.controls || "Mouse & Keyboard supported — click inside the game viewport to focus.";
    }

    frame.src = launchUrl;
    overlay.classList.remove("hidden");
    document.body.style.overflow = "hidden";

    if (updateHash && game.id !== "__local__") {
      try {
        history.replaceState(null, "", `#play=${encodeURIComponent(game.id)}`);
      } catch {}
    }
    setTimeout(() => {
      try {
        frame.focus();
      } catch {}
    }, 60);
  }

  function openLocalHtmlFile(file) {
    if (!file) return;
    cleanupBlobUrl();
    activeBlobUrl = URL.createObjectURL(file);
    const cleanName = file.name.replace(/\.(html|htm)$/i, "");
    openGame(
      {
        id: "__local__",
        title: `${cleanName} (Sandbox)`,
        category: "Local HTML",
        controls: "Local .html sandbox preview — click + Add Game in the Vault to publish permanently to GitHub Pages.",
        path: activeBlobUrl,
      },
      false
    );
  }

  function closeGame() {
    if (!overlay || !frame) return;
    currentGame = null;
    overlay.classList.add("hidden");
    setBarCollapsed(false);
    frame.src = "about:blank";
    cleanupBlobUrl();
    document.body.style.overflow = "";
    try {
      if (window.location.hash.startsWith("#play=")) {
        history.replaceState(null, "", window.location.pathname + window.location.search);
      }
    } catch {}
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
    renderShowcaseStage();
  }

  if (btnBack) btnBack.addEventListener("click", closeGame);
  if (btnCollapseBar) btnCollapseBar.addEventListener("click", () => setBarCollapsed(true));
  if (btnRestoreBar) btnRestoreBar.addEventListener("click", () => setBarCollapsed(false));

  if (btnFullscreen) {
    btnFullscreen.addEventListener("click", () => {
      if (!document.fullscreenElement) {
        (overlay.requestFullscreen || frame.requestFullscreen).call(overlay).catch(() => {});
      } else {
        document.exitFullscreen().catch(() => {});
      }
    });
  }

  if (btnReloadGame) {
    btnReloadGame.addEventListener("click", () => {
      if (!currentGame || !frame) return;
      const src = currentGame.path;
      frame.src = "about:blank";
      setTimeout(() => {
        frame.src = src;
        try {
          frame.focus();
        } catch {}
      }, 30);
    });
  }

  if (btnToggleControls && controlsDrawer) {
    btnToggleControls.addEventListener("click", () => {
      const hidden = controlsDrawer.classList.toggle("hidden");
      btnToggleControls.classList.toggle("is-active", !hidden);
    });
  }

  if (btnCopyShareLink) {
    btnCopyShareLink.addEventListener("click", () => {
      if (!currentGame || currentGame.id === "__local__") return;
      const base = window.location.href.split("#")[0];
      const url = `${base}#play=${encodeURIComponent(currentGame.id)}`;
      navigator.clipboard
        .writeText(url)
        .then(() => {
          const prev = btnCopyShareLink.textContent;
          btnCopyShareLink.textContent = "✓ Link Copied";
          setTimeout(() => {
            btnCopyShareLink.textContent = prev;
          }, 1600);
        })
        .catch(() => {});
    });
  }

  if (btnRandomGame) {
    btnRandomGame.addEventListener("click", () => {
      if (!games.length) return;
      meta.usedRandom = true;
      saveMeta();
      const pool = games.length > 1 && currentGame ? games.filter((g) => g.id !== currentGame.id) : games;
      const pick = pool[Math.floor(Math.random() * pool.length)];
      if (pick) openGame(pick);
    });
  }

  if (btnNextGame) {
    btnNextGame.addEventListener("click", () => {
      if (!games.length) return;
      const curIdx = currentGame ? games.findIndex((g) => g.id === currentGame.id) : -1;
      const next = games[(curIdx + 1) % games.length];
      if (next) openGame(next);
    });
  }

  if (btnCycleTheme) {
    btnCycleTheme.addEventListener("click", () => {
      applyVaultTheme((meta.themeIdx || 0) + 1);
      showVaultToast(`🎨 Theme: ${VAULT_THEMES[meta.themeIdx].name}`);
    });
  }

  function openProfileModal() {
    evaluateAchievements(true);
    renderProfileModal();
    if (profileModalBackdrop) profileModalBackdrop.classList.remove("hidden");
  }
  function closeProfileModal() {
    if (profileModalBackdrop) profileModalBackdrop.classList.add("hidden");
  }
  if (btnOpenProfile) btnOpenProfile.addEventListener("click", openProfileModal);
  if (btnCloseProfileModal) btnCloseProfileModal.addEventListener("click", closeProfileModal);
  if (profileModalBackdrop) {
    profileModalBackdrop.addEventListener("click", (e) => {
      if (e.target === profileModalBackdrop) closeProfileModal();
    });
  }

  if (btnExportSaves) {
    btnExportSaves.addEventListener("click", () => {
      try {
        const dump = {};
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (k) dump[k] = localStorage.getItem(k);
        }
        meta.exportedBackup = true;
        saveMeta();
        dump[STORAGE_KEY] = localStorage.getItem(STORAGE_KEY);

        const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), storage: dump }, null, 2)], {
          type: "application/json",
        });
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = `game-vault-saves-${new Date().toISOString().slice(0, 10)}.json`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 1500);
        updateStats();
        renderProfileModal();
        showVaultToast("💾 Exported all Game Vault saves!");
      } catch {}
    });
  }

  if (btnImportSaves && importSavesInput) {
    btnImportSaves.addEventListener("click", () => {
      importSavesInput.value = "";
      importSavesInput.click();
    });
    importSavesInput.addEventListener("change", () => {
      const f = importSavesInput.files && importSavesInput.files[0];
      if (!f) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result || "{}"));
          const bag = parsed && parsed.storage && typeof parsed.storage === "object" ? parsed.storage : parsed;
          let count = 0;
          for (const [k, v] of Object.entries(bag || {})) {
            if (typeof v === "string") {
              localStorage.setItem(k, v);
              count++;
            }
          }
          showVaultToast(`✓ Restored ${count} save entries! Reloading…`);
          setTimeout(() => window.location.reload(), 900);
        } catch {
          showVaultToast("⚠ Could not parse backup JSON file.");
        }
      };
      reader.readAsText(f);
    });
  }

  // Live Playtime & Session Timer (ticks every second while a hosted game is open)
  setInterval(() => {
    if (!currentGame || !overlay || overlay.classList.contains("hidden") || document.hidden) return;
    sessionSeconds++;
    if (playerSessionTimer) playerSessionTimer.textContent = `⏱ ${formatClock(sessionSeconds)}`;
    if (currentGame.id !== "__local__") {
      meta.playSeconds[currentGame.id] = (meta.playSeconds[currentGame.id] || 0) + 1;
      if (sessionSeconds % 10 === 0) {
        saveMeta();
        updateStats();
      }
    }
  }, 1000);

  if (brandHomeLink) {
    brandHomeLink.addEventListener("click", (e) => {
      e.preventDefault();
      activeCategory = "All";
      if (searchInput) searchInput.value = "";
      renderFilters();
      renderGames();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  function triggerLocalPicker() {
    if (localHtmlInput) {
      localHtmlInput.value = "";
      localHtmlInput.click();
    }
  }

  if (btnTestLocalHtml) btnTestLocalHtml.addEventListener("click", triggerLocalPicker);
  if (btnBannerTestHtml) btnBannerTestHtml.addEventListener("click", triggerLocalPicker);
  if (localHtmlInput) {
    localHtmlInput.addEventListener("change", () => {
      const file = localHtmlInput.files && localHtmlInput.files[0];
      if (file) openLocalHtmlFile(file);
    });
  }

  /* Drag & Drop Local HTML */
  let dragDepth = 0;
  window.addEventListener("dragenter", (e) => {
    if (e.dataTransfer && Array.from(e.dataTransfer.types || []).includes("Files")) {
      dragDepth++;
      if (dropOverlay) dropOverlay.classList.remove("hidden");
    }
  });
  window.addEventListener("dragover", (e) => {
    if (dropOverlay && !dropOverlay.classList.contains("hidden")) e.preventDefault();
  });
  window.addEventListener("dragleave", () => {
    dragDepth = Math.max(0, dragDepth - 1);
    if (dragDepth === 0 && dropOverlay) dropOverlay.classList.add("hidden");
  });
  window.addEventListener("drop", (e) => {
    dragDepth = 0;
    if (dropOverlay) dropOverlay.classList.add("hidden");
    const files = e.dataTransfer && e.dataTransfer.files;
    if (files && files.length > 0) {
      const htmlFile = Array.from(files).find((f) => /\.(html|htm)$/i.test(f.name));
      if (htmlFile) {
        e.preventDefault();
        openLocalHtmlFile(htmlFile);
      }
    }
  });

  /* Publish Guide Modal */
  function openAddModal() {
    if (addModalBackdrop) addModalBackdrop.classList.remove("hidden");
  }
  function closeAddModal() {
    if (addModalBackdrop) addModalBackdrop.classList.add("hidden");
  }

  if (btnOpenAddGuide) btnOpenAddGuide.addEventListener("click", openAddModal);
  if (btnBannerAddGuide) btnBannerAddGuide.addEventListener("click", openAddModal);
  if (btnCloseAddModal) btnCloseAddModal.addEventListener("click", closeAddModal);
  if (addModalBackdrop) {
    addModalBackdrop.addEventListener("click", (e) => {
      if (e.target === addModalBackdrop) closeAddModal();
    });
  }

  if (btnCopyPrompt && agyPromptText) {
    btnCopyPrompt.addEventListener("click", () => {
      navigator.clipboard
        .writeText(agyPromptText.textContent.trim())
        .then(() => {
          const prev = btnCopyPrompt.textContent;
          btnCopyPrompt.textContent = "✓ Copied to Clipboard!";
          setTimeout(() => {
            btnCopyPrompt.textContent = prev;
          }, 1800);
        })
        .catch(() => {});
    });
  }

  if (searchInput) searchInput.addEventListener("input", () => { renderRecentShelf(); renderGames(); });
  if (sortSelect) sortSelect.addEventListener("change", renderGames);

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (profileModalBackdrop && !profileModalBackdrop.classList.contains("hidden")) {
        closeProfileModal();
      } else if (addModalBackdrop && !addModalBackdrop.classList.contains("hidden")) {
        closeAddModal();
      } else if (overlay && !overlay.classList.contains("hidden")) {
        closeGame();
      }
    } else if (
      e.key === "/" &&
      (!overlay || overlay.classList.contains("hidden")) &&
      document.activeElement !== searchInput
    ) {
      e.preventDefault();
      if (searchInput) searchInput.focus();
    }
  });

  /* Lightweight Ambient Starfield Canvas (auto-pauses during gameplay) */
  function initAmbientCanvas() {
    const canvas = document.getElementById("bgCanvas");
    if (!canvas || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let w = 0;
    let h = 0;
    const stars = [];
    const COUNT = 48;

    function resize() {
      w = canvas.width = window.innerWidth;
      h = canvas.height = window.innerHeight;
    }
    resize();
    window.addEventListener("resize", resize);

    for (let i = 0; i < COUNT; i++) {
      stars.push({
        x: Math.random() * w,
        y: Math.random() * h,
        r: Math.random() * 1.6 + 0.5,
        vx: (Math.random() - 0.5) * 0.18,
        vy: -Math.random() * 0.22 - 0.05,
        a: Math.random() * 0.55 + 0.2,
        hue: Math.random() > 0.5 ? "56, 189, 248" : "192, 132, 252",
      });
    }

    function tick() {
      requestAnimationFrame(tick);
      if (document.hidden || (overlay && !overlay.classList.contains("hidden"))) return;
      ctx.clearRect(0, 0, w, h);
      for (const s of stars) {
        s.x += s.vx;
        s.y += s.vy;
        if (s.y < -4) s.y = h + 4;
        if (s.x < -4) s.x = w + 4;
        if (s.x > w + 4) s.x = -4;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${s.hue}, ${s.a})`;
        ctx.fill();
      }
    }
    requestAnimationFrame(tick);
  }

  function checkHashPlay() {
    const hash = window.location.hash || "";
    if (hash.startsWith("#play=")) {
      const id = decodeURIComponent(hash.slice("#play=".length));
      const g = games.find((x) => x.id === id);
      if (g) openGame(g, false);
    }
  }

  window.addEventListener("hashchange", checkHashPlay);

  applyVaultTheme(meta.themeIdx || 0);
  evaluateAchievements(true);
  updateStats();
  renderShowcaseStage();
  renderShowcaseRail();
  scheduleShowcaseCycle();
  renderFilters();
  renderGames();
  initAmbientCanvas();
  checkHashPlay();
})();
