(function () {
  const games = Array.isArray(window.ARCADE_GAMES) ? window.ARCADE_GAMES : [];
  const grid = document.getElementById("gamesGrid");
  const filterBar = document.getElementById("filterBar");
  const searchInput = document.getElementById("searchInput");
  const countBadge = document.getElementById("gameCountBadge");

  const overlay = document.getElementById("playerOverlay");
  const frame = document.getElementById("playerFrame");
  const playerTitle = document.getElementById("playerTitle");
  const btnBack = document.getElementById("btnPlayerBack");
  const btnNewTab = document.getElementById("btnPlayerNewTab");
  const btnFullscreen = document.getElementById("btnPlayerFullscreen");
  const btnCopyShareLink = document.getElementById("btnCopyShareLink");

  const addModalBackdrop = document.getElementById("addModalBackdrop");
  const btnOpenAddGuide = document.getElementById("btnOpenAddGuide");
  const btnFooterAddGuide = document.getElementById("btnFooterAddGuide");
  const btnCloseAddModal = document.getElementById("btnCloseAddModal");
  const btnCopyPrompt = document.getElementById("btnCopyPrompt");
  const agyPromptText = document.getElementById("agyPromptText");

  let activeCategory = "All";
  let currentGame = null;

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function getCategories() {
    const set = new Set(["All"]);
    for (const g of games) {
      if (g.category) set.add(g.category);
    }
    return Array.from(set);
  }

  function renderFilters() {
    const cats = getCategories();
    if (cats.length <= 2) {
      filterBar.innerHTML = "";
      return;
    }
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

  function openGame(game, updateHash = true) {
    currentGame = game;
    playerTitle.textContent = game.title;
    btnNewTab.href = game.path;
    frame.src = game.path;
    overlay.classList.remove("hidden");
    document.body.style.overflow = "hidden";
    if (updateHash) {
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

  function closeGame() {
    currentGame = null;
    overlay.classList.add("hidden");
    frame.src = "about:blank";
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

  function renderGames() {
    const q = (searchInput.value || "").trim().toLowerCase();
    const filtered = games.filter((g) => {
      if (activeCategory !== "All" && g.category !== activeCategory) return false;
      if (!q) return true;
      const hay = [g.title, g.description, g.category, ...(g.tags || [])].join(" ").toLowerCase();
      return hay.includes(q);
    });

    countBadge.textContent = `${games.length} Game${games.length === 1 ? "" : "s"}`;

    if (!filtered.length) {
      grid.innerHTML = `<div class="empty-state"><strong>No games matched your filter.</strong><p>Try clearing the search box or click <strong>+ Add Game</strong> above.</p></div>`;
      return;
    }

    grid.innerHTML = filtered
      .map((g) => {
        const accent = g.accent || "#38bdf8";
        const tags = Array.isArray(g.tags) ? g.tags : [];
        const thumbStyle = g.thumbnail
          ? `background-image: linear-gradient(180deg, rgba(8,11,17,0.28) 0%, rgba(16,22,34,0.88) 100%), url('${escapeHtml(g.thumbnail)}'); background-size: cover; background-position: center;`
          : "";
        return `
          <article class="game-card" style="--card-accent:${escapeHtml(accent)};">
            <div class="game-banner" style="${thumbStyle}">
              <span class="game-icon" aria-hidden="true">${escapeHtml(g.icon || "🎮")}</span>
              <span class="game-badge">${escapeHtml(g.category || "Game")}</span>
            </div>
            <div class="game-body">
              <h2 class="game-title">${escapeHtml(g.title)}</h2>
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
  }

  btnBack.addEventListener("click", closeGame);
  btnFullscreen.addEventListener("click", () => {
    if (!document.fullscreenElement) {
      (overlay.requestFullscreen || frame.requestFullscreen).call(overlay).catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  });

  if (btnCopyShareLink) {
    btnCopyShareLink.addEventListener("click", () => {
      if (!currentGame) return;
      const base = window.location.href.split("#")[0];
      const url = `${base}#play=${encodeURIComponent(currentGame.id)}`;
      navigator.clipboard.writeText(url).then(() => {
        const prev = btnCopyShareLink.textContent;
        btnCopyShareLink.textContent = "✓ Copied!";
        setTimeout(() => {
          btnCopyShareLink.textContent = prev;
        }, 1600);
      }).catch(() => {});
    });
  }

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
      navigator.clipboard.writeText(agyPromptText.textContent.trim()).then(() => {
        const prev = btnCopyPrompt.textContent;
        btnCopyPrompt.textContent = "✓ Prompt Copied!";
        setTimeout(() => {
          btnCopyPrompt.textContent = prev;
        }, 1800);
      }).catch(() => {});
    });
  }

  searchInput.addEventListener("input", renderGames);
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

  renderFilters();
  renderGames();
  checkHashPlay();
})();
