(function () {
  const STORAGE_KEY = "game_vault_meta_v1";
  const games = Array.isArray(window.ARCADE_GAMES) ? window.ARCADE_GAMES : [];

  const grid = document.getElementById("gamesGrid");
  const filterBar = document.getElementById("filterBar");
  const searchInput = document.getElementById("searchInput");
  const sortSelect = document.getElementById("sortSelect");
  const spotlightCard = document.getElementById("spotlightCard");

  const statTotalGames = document.getElementById("statTotalGames");
  const statFavorites = document.getElementById("statFavorites");
  const statSessions = document.getElementById("statSessions");

  const overlay = document.getElementById("playerOverlay");
  const frame = document.getElementById("playerFrame");
  const playerTitle = document.getElementById("playerTitle");
  const playerCategory = document.getElementById("playerCategory");
  const btnBack = document.getElementById("btnPlayerBack");
  const btnNewTab = document.getElementById("btnPlayerNewTab");
  const btnFullscreen = document.getElementById("btnPlayerFullscreen");
  const btnCopyShareLink = document.getElementById("btnCopyShareLink");
  const btnReloadGame = document.getElementById("btnReloadGame");
  const btnToggleControls = document.getElementById("btnToggleControls");
  const controlsDrawer = document.getElementById("controlsDrawer");
  const controlsDrawerText = document.getElementById("controlsDrawerText");

  const btnRandomGame = document.getElementById("btnRandomGame");
  const btnTestLocalHtml = document.getElementById("btnTestLocalHtml");
  const btnFooterTestHtml = document.getElementById("btnFooterTestHtml");
  const localHtmlInput = document.getElementById("localHtmlInput");
  const dropOverlay = document.getElementById("dropOverlay");

  const addModalBackdrop = document.getElementById("addModalBackdrop");
  const btnOpenAddGuide = document.getElementById("btnOpenAddGuide");
  const btnFooterAddGuide = document.getElementById("btnFooterAddGuide");
  const btnCloseAddModal = document.getElementById("btnCloseAddModal");
  const btnCopyPrompt = document.getElementById("btnCopyPrompt");
  const agyPromptText = document.getElementById("agyPromptText");

  let activeCategory = "All";
  let currentGame = null;
  let activeBlobUrl = null;

  function loadMeta() {
    try {
      const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
      return {
        favorites: Array.isArray(parsed.favorites) ? parsed.favorites : [],
        plays: parsed.plays && typeof parsed.plays === "object" ? parsed.plays : {},
        lastPlayed: parsed.lastPlayed && typeof parsed.lastPlayed === "object" ? parsed.lastPlayed : {},
        lastGameId: parsed.lastGameId || null,
      };
    } catch {
      return { favorites: [], plays: {}, lastPlayed: {}, lastGameId: null };
    }
  }

  function saveMeta() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(meta));
    } catch {}
  }

  const meta = loadMeta();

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
    renderSpotlight();
    renderGames();
  }

  function updateStats() {
    const totalPlays = Object.values(meta.plays).reduce((sum, n) => sum + (Number(n) || 0), 0);
    if (statTotalGames) statTotalGames.textContent = String(games.length);
    if (statFavorites) statFavorites.textContent = String(meta.favorites.length);
    if (statSessions) statSessions.textContent = String(totalPlays);
  }

  function renderSpotlight() {
    if (!spotlightCard || !games.length) return;
    const recent = meta.lastGameId ? games.find((g) => g.id === meta.lastGameId) : null;
    const spot = recent || games.find((g) => g.featured) || games[0];
    const kicker = recent ? "CONTINUE PLAYING" : "FEATURED SPOTLIGHT";
    const bgStyle = spot.thumbnail ? `background-image: url('${escapeHtml(spot.thumbnail)}');` : "";
    spotlightCard.setAttribute("style", `${bgStyle} --card-accent:${escapeHtml(spot.accent || "#38bdf8")};`);
    spotlightCard.innerHTML = `
      <div class="spotlight-overlay"></div>
      <div class="spotlight-content">
        <span class="spotlight-kicker">${escapeHtml(kicker)}</span>
        <h2 class="spotlight-title">${escapeHtml(spot.title)}</h2>
        <p class="spotlight-desc">${escapeHtml(spot.description || "")}</p>
        <div class="spotlight-actions">
          <button class="btn-play" type="button" id="btnSpotlightPlay">▶ Launch ${escapeHtml(spot.title)}</button>
          <a class="btn-tab" href="${escapeHtml(spot.path)}" target="_blank" rel="noopener" title="Open in full tab">↗</a>
        </div>
      </div>
    `;
    const btnSpot = document.getElementById("btnSpotlightPlay");
    if (btnSpot) {
      btnSpot.addEventListener("click", () => openGame(spot));
    }
  }

  function getCategories() {
    const list = ["All"];
    if (meta.favorites.length > 0 || activeCategory === "★ Favorites") {
      list.push("★ Favorites");
    }
    const set = new Set();
    for (const g of games) {
      if (g.category) set.add(g.category);
    }
    return list.concat(Array.from(set));
  }

  function renderFilters() {
    const cats = getCategories();
    if (!cats.includes(activeCategory)) activeCategory = "All";
    filterBar.innerHTML = cats
      .map(
        (c) =>
          `<button class="filter-pill ${c === activeCategory ? "active" : ""}" data-cat="${escapeHtml(c)}" role="tab" aria-selected="${c === activeCategory}">${escapeHtml(c)}</button>`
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

  function cleanupBlobUrl() {
    if (activeBlobUrl) {
      try {
        URL.revokeObjectURL(activeBlobUrl);
      } catch {}
      activeBlobUrl = null;
    }
  }

  function openGame(game, updateHash = true) {
    if (game.id !== "__local__") cleanupBlobUrl();
    currentGame = game;
    recordPlay(game.id);

    playerTitle.textContent = game.title;
    if (playerCategory) playerCategory.textContent = game.category || "HTML5";
    btnNewTab.href = game.path;
    if (btnCopyShareLink) {
      btnCopyShareLink.style.display = game.id === "__local__" ? "none" : "";
    }

    if (controlsDrawerText) {
      controlsDrawerText.textContent = game.controls || "Mouse & Keyboard supported — click inside the game window to focus.";
    }

    frame.src = game.path;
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
        title: `${cleanName} (Local Preview)`,
        category: "Local HTML",
        controls: "Local HTML preview — progress uses your browser storage. Publish to GitHub to host permanently.",
        path: activeBlobUrl,
      },
      false
    );
  }

  function closeGame() {
    currentGame = null;
    overlay.classList.add("hidden");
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
  }

  function openAddModal() {
    addModalBackdrop.classList.remove("hidden");
  }

  function closeAddModal() {
    addModalBackdrop.classList.add("hidden");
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
    const q = (searchInput.value || "").trim().toLowerCase();
    const filtered = sortGames(
      games.filter((g) => {
        if (activeCategory === "★ Favorites" && !isFav(g.id)) return false;
        if (activeCategory !== "All" && activeCategory !== "★ Favorites" && g.category !== activeCategory) {
          return false;
        }
        if (!q) return true;
        const hay = [g.title, g.description, g.category, ...(g.tags || [])].join(" ").toLowerCase();
        return hay.includes(q);
      })
    );

    if (!filtered.length) {
      grid.innerHTML = `<div class="empty-state"><strong>No games matched your filter.</strong><p>Try clearing the search box or click <strong>+ Add Game</strong> above.</p></div>`;
      return;
    }

    grid.innerHTML = filtered
      .map((g) => {
        const accent = g.accent || "#38bdf8";
        const tags = Array.isArray(g.tags) ? g.tags : [];
        const fav = isFav(g.id);
        const plays = meta.plays[g.id] || 0;
        const thumbStyle = g.thumbnail ? `background-image: url('${escapeHtml(g.thumbnail)}');` : "";

        return `
          <article class="game-card" style="--card-accent:${escapeHtml(accent)};">
            <div class="game-banner" style="${thumbStyle}" data-banner-play="${escapeHtml(g.id)}" title="Click to play ${escapeHtml(g.title)}">
              <span class="game-badge">${escapeHtml(g.category || "Game")}</span>
              <button
                class="btn-fav ${fav ? "is-fav" : ""}"
                type="button"
                data-fav-id="${escapeHtml(g.id)}"
                aria-label="${fav ? "Remove from favorites" : "Add to favorites"}"
                title="${fav ? "Pinned to Favorites" : "Star as Favorite"}"
              >${fav ? "★" : "☆"}</button>
            </div>
            <div class="game-body">
              <div class="game-title-row">
                <h2 class="game-title">${escapeHtml(g.title)}</h2>
                ${plays > 0 ? `<span class="play-meta">${plays} play${plays === 1 ? "" : "s"}</span>` : ""}
              </div>
              <p class="game-desc">${escapeHtml(g.description || "")}</p>
              ${
                tags.length
                  ? `<div class="game-tags">${tags.map((t) => `<span class="game-tag">${escapeHtml(t)}</span>`).join("")}</div>`
                  : ""
              }
              <div class="game-actions">
                <button class="btn-play" type="button" data-play-id="${escapeHtml(g.id)}">▶ PLAY</button>
                <a class="btn-tab" href="${escapeHtml(g.path)}" target="_blank" rel="noopener" title="Open in full browser tab">↗</a>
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

    grid.querySelectorAll("[data-banner-play]").forEach((banner) => {
      banner.addEventListener("click", (e) => {
        if (e.target.closest("[data-fav-id]")) return;
        const g = games.find((x) => x.id === banner.dataset.bannerPlay);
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

  // Player controls
  btnBack.addEventListener("click", closeGame);
  btnFullscreen.addEventListener("click", () => {
    if (!document.fullscreenElement) {
      (overlay.requestFullscreen || frame.requestFullscreen).call(overlay).catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  });

  if (btnReloadGame) {
    btnReloadGame.addEventListener("click", () => {
      if (!currentGame) return;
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
          btnCopyShareLink.textContent = "✓ Copied!";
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
      const pool = games.length > 1 && currentGame ? games.filter((g) => g.id !== currentGame.id) : games;
      const pick = pool[Math.floor(Math.random() * pool.length)];
      if (pick) openGame(pick);
    });
  }

  function triggerLocalHtmlPicker() {
    if (localHtmlInput) {
      localHtmlInput.value = "";
      localHtmlInput.click();
    }
  }

  if (btnTestLocalHtml) btnTestLocalHtml.addEventListener("click", triggerLocalHtmlPicker);
  if (btnFooterTestHtml) btnFooterTestHtml.addEventListener("click", triggerLocalHtmlPicker);
  if (localHtmlInput) {
    localHtmlInput.addEventListener("change", () => {
      const file = localHtmlInput.files && localHtmlInput.files[0];
      if (file) openLocalHtmlFile(file);
    });
  }

  // Drag & drop local .html file onto page
  let dragDepth = 0;
  window.addEventListener("dragenter", (e) => {
    if (e.dataTransfer && Array.from(e.dataTransfer.types || []).includes("Files")) {
      dragDepth++;
      if (dropOverlay) dropOverlay.classList.remove("hidden");
    }
  });
  window.addEventListener("dragover", (e) => {
    if (dropOverlay && !dropOverlay.classList.contains("hidden")) {
      e.preventDefault();
    }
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

  if (btnOpenAddGuide) btnOpenAddGuide.addEventListener("click", openAddModal);
  if (btnFooterAddGuide) btnFooterAddGuide.addEventListener("click", openAddModal);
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
          btnCopyPrompt.textContent = "✓ Prompt Copied!";
          setTimeout(() => {
            btnCopyPrompt.textContent = prev;
          }, 1800);
        })
        .catch(() => {});
    });
  }

  searchInput.addEventListener("input", renderGames);
  if (sortSelect) sortSelect.addEventListener("change", renderGames);

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (addModalBackdrop && !addModalBackdrop.classList.contains("hidden")) {
        closeAddModal();
      } else if (!overlay.classList.contains("hidden")) {
        closeGame();
      }
    } else if (e.key === "/" && overlay.classList.contains("hidden") && document.activeElement !== searchInput) {
      e.preventDefault();
      searchInput.focus();
    }
  });

  function checkHashPlay() {
    const hash = window.location.hash || "";
    if (hash.startsWith("#play=")) {
      const id = decodeURIComponent(hash.slice("#play=".length));
      const g = games.find((x) => x.id === id);
      if (g) openGame(g, false);
    }
  }

  window.addEventListener("hashchange", checkHashPlay);

  updateStats();
  renderSpotlight();
  renderFilters();
  renderGames();
  checkHashPlay();
})();
