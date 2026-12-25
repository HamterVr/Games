(function () {
  window.CrateGame = window.CrateGame || {};

  const W = 960;
  const H = 540;
  const PLAYER_R = 14;
  const WALL_PAD = 18;
  const PORTAL_CLEAR_RADIUS = 96;

  // Biome themes shifting every 5 floors for rich visual progression
  const BIOMES = [
    { name: "Slate Crypt", floor: "#101622", wall: "#1f2937", wallTop: "#293548", grid: "rgba(255,255,255,0.036)", ember: "#94a3b8", shadow: "rgba(4,6,12,0.88)" },
    { name: "Amber Forge", floor: "#1a120d", wall: "#2e1f17", wallTop: "#3f2a1f", grid: "rgba(245,158,11,0.055)", ember: "#f59e0b", shadow: "rgba(10,5,3,0.88)" },
    { name: "Violet Abyss", floor: "#140e1f", wall: "#251a38", wallTop: "#33244d", grid: "rgba(168,85,247,0.06)", ember: "#c084fc", shadow: "rgba(6,3,12,0.89)" },
    { name: "Astral Spire", floor: "#0b1824", wall: "#122b40", wallTop: "#1a3c57", grid: "rgba(0,229,255,0.06)", ember: "#00e5ff", shadow: "rgba(2,7,14,0.88)" },
  ];

  const OPERATORS = [
    { id: "striker", icon: "⚡", name: "Striker", perk: "+25% Speed & Dash Blast", spd: 265, hpM: 1.0, col: "#38bdf8" },
    { id: "phantom", icon: "👻", name: "Phantom", perk: "Long Phase Dash & +25% Nova", spd: 255, hpM: 0.95, col: "#c084fc" },
    { id: "titan", icon: "🛡️", name: "Juggernaut", perk: "+45% Max HP & Armor", spd: 222, hpM: 1.45, col: "#4ade80" },
    { id: "pyro", icon: "🔥", name: " Warlord", perk: "Rapid [Q] Hellfire Nova", spd: 245, hpM: 1.1, col: "#fb923c" },
  ];

  function getBiome(floor) {
    const idx = Math.floor((Math.max(1, floor) - 1) / 5) % BIOMES.length;
    return BIOMES[idx];
  }

  class TopDownDungeon {
    constructor(canvas, hooks) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.hooks = hooks;

      this.shadowCanvas = document.createElement("canvas");
      this.shadowCanvas.width = W;
      this.shadowCanvas.height = H;
      this.sctx = this.shadowCanvas.getContext("2d");

      this.running = false;
      this.rafId = null;
      this.lastTime = 0;

      this.keys = new Set();
      this.mouse = { x: W * 0.6, y: H * 0.5, down: false };

      this.player = {
        x: 92,
        y: H / 2,
        angle: 0,
        hp: 110,
        maxHp: 110,
        speed: 230,
        invuln: 0,
        atkCd: 0,
        dashCd: 0,
        dashTimer: 0,
        dashDx: 1,
        dashDy: 0,
        overchargeTimer: 0,
        dualToggle: false,
        opIdx: 0,
        novaCd: 0,
      };

      this.allies = []; // Co-op friend clones / squadmates
      this.obstacles = [];
      this.decals = [];
      this.pickups = [];
      this.enemies = [];
      this.bullets = [];
      this.enemyOrbs = [];
      this.enemyBeams = [];
      this.slashes = [];
      this.particles = [];
      this.popups = [];
      this.embers = Array.from({ length: 28 }, () => ({
        x: Math.random() * W,
        y: Math.random() * H,
        vx: (Math.random() - 0.5) * 18,
        vy: -8 - Math.random() * 14,
        r: 1 + Math.random() * 1.8,
        a: 0.18 + Math.random() * 0.35,
      }));
      this.portal = null;

      this.banner = "";
      this.bannerTimer = 0;
      this.damageFlash = 0;
      this.shakeTime = 0;
      this.shakeAmp = 0;
      this.floorClearDelay = 0;
      this.bossSpinAngle = 0;
      this.netSyncTimer = 0;
      this.worldSyncTimer = 0;

      this.bindInputs();
    }

    bindInputs() {
      this._onKeyDown = (e) => {
        if (!this.running) return;
        const k = e.key.toLowerCase();
        if (["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright", " ", "shift", "c", "q"].includes(k)) {
          const tag = (e.target && e.target.tagName) || "";
          if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
          e.preventDefault();
          this.keys.add(k);
          if (k === "shift") this.tryDash();
          else if (k === "c" && !e.repeat) this.cycleOperator();
          else if (k === "q" && !e.repeat) this.castNova();
        }
      };
      this._onKeyUp = (e) => {
        this.keys.delete(e.key.toLowerCase());
      };
      this._onBlur = () => {
        this.keys.clear();
        this.mouse.down = false;
      };
      this._onMouseMove = (e) => {
        const rect = this.canvas.getBoundingClientRect();
        this.mouse.x = ((e.clientX - rect.left) / rect.width) * W;
        this.mouse.y = ((e.clientY - rect.top) / rect.height) * H;
      };
      this._onMouseDown = (e) => {
        if (e.button === 0) this.mouse.down = true;
      };
      this._onMouseUp = () => {
        this.mouse.down = false;
      };

      window.addEventListener("keydown", this._onKeyDown);
      window.addEventListener("keyup", this._onKeyUp);
      window.addEventListener("blur", this._onBlur);
      this.canvas.addEventListener("mousemove", this._onMouseMove);
      this.canvas.addEventListener("mousedown", this._onMouseDown);
      window.addEventListener("mouseup", this._onMouseUp);
      this.canvas.addEventListener("mouseleave", () => {
        this.mouse.down = false;
      });
    }

    start() {
      if (this.running) return;
      this.running = true;
      if (!this.obstacles.length) {
        this.loadFloor(this.hooks.getFloor());
      }
      this.lastTime = performance.now();
      this.loop(this.lastTime);
    }

    pause() {
      this.running = false;
      this.keys.clear();
      this.mouse.down = false;
      if (this.rafId) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
      this.render();
    }

    triggerShake(amp = 5, duration = 0.16) {
      this.shakeAmp = Math.max(this.shakeAmp, amp);
      this.shakeTime = Math.max(this.shakeTime, duration);
    }

    loadFloor(floor) {
      this.obstacles = this.generateObstacles(floor);
      this.decals = [];
      this.pickups = [];
      this.bullets = [];
      this.enemyOrbs = [];
      this.enemyBeams = [];
      this.slashes = [];
      this.particles = [];
      this.popups = [];
      this.portal = null;
      this.floorClearDelay = 0;

      const deepest = this.hooks.getDeepestFloor();
      const op = OPERATORS[this.player.opIdx || 0];
      this.player.speed = op.spd;
      this.player.maxHp = Math.round((115 + deepest * 18) * op.hpM);
      this.player.hp = this.player.maxHp;
      this.player.x = 76;
      this.player.y = H / 2;
      this.player.invuln = 1.0;
      this.player.atkCd = 0;
      this.player.dashCd = 0;
      this.player.dashTimer = 0;
      this.player.overchargeTimer = 0;

      // No AI bots in Co-Op! Only real players connected via Live Co-Op fight together.
      this.allies = [];

      const mp = window.CrateGame.mp;
      const livePeerCount = mp && mp.peers ? mp.peers.size : 0;
      this.enemies = this.spawnEnemiesForFloor(floor, livePeerCount);
      const isBoss = floor % 5 === 0;
      const biome = getBiome(floor);
      this.showBanner(
        isBoss
          ? `⚠ FLOOR B${floor} (${biome.name}) — BOSS CHAMBER! ⚠`
          : `FLOOR B${floor} · ${biome.name} — ${this.enemies.length} HOSTILES`,
        2.3
      );
      this.hooks.onHudUpdate(this.getHudState());
      this.render();
    }

    generateObstacles(floor) {
      const obs = [];
      const count = 7 + (floor % 4);
      const tries = 110;
      const cx = W / 2;
      const cy = H / 2;

      for (let t = 0; t < tries && obs.length < count; t++) {
        const w = 44 + Math.floor(Math.random() * 68);
        const h = 44 + Math.floor(Math.random() * 68);
        const x = 165 + Math.floor(Math.random() * (W - 250 - w));
        const y = 46 + Math.floor(Math.random() * (H - 92 - h));
        const rect = { x, y, w, h };

        // Keep center portal zone lightly favored clear from spawn
        const nearCenter =
          rect.x < cx + 58 &&
          rect.x + rect.w > cx - 58 &&
          rect.y < cy + 58 &&
          rect.y + rect.h > cy - 58;
        if (nearCenter && t < 65) continue;

        const overlaps = obs.some(
          (o) =>
            rect.x - 54 < o.x + o.w &&
            rect.x + rect.w + 54 > o.x &&
            rect.y - 54 < o.y + o.h &&
            rect.y + rect.h + 54 > o.y
        );
        if (!overlaps) obs.push(rect);
      }
      return obs;
    }

    // Remove EVERY obstacle overlapping or blocking the Exit Portal when it spawns!
    clearObstaclesForPortal(px, py, radius = PORTAL_CLEAR_RADIUS) {
      let removed = 0;
      this.obstacles = this.obstacles.filter((o) => {
        const cx = Math.max(o.x, Math.min(px, o.x + o.w));
        const cy = Math.max(o.y, Math.min(py, o.y + o.h));
        const dist = Math.hypot(px - cx, py - cy);
        if (dist < radius) {
          removed++;
          this.spawnBurst(o.x + o.w / 2, o.y + o.h / 2, "#00e5ff", 16);
          this.spawnBurst(o.x + o.w / 2, o.y + o.h / 2, "#94a3b8", 12);
          return false;
        }
        return true;
      });
      if (removed > 0) this.triggerShake(7, 0.24);
      return removed;
    }

    isInsideObstacle(x, y, r) {
      for (const o of this.obstacles) {
        if (x + r > o.x && x - r < o.x + o.w && y + r > o.y && y - r < o.y + o.h) {
          return true;
        }
      }
      return false;
    }

    spawnEnemiesForFloor(floor, partyCount = 0) {
      const D = window.CrateGame.DATA;
      const isBoss = floor % 5 === 0;
      const list = [];
      // Party Co-Op scales monster HP fairly so teaming up feels awesome & balanced!
      const partyScale = 1 + partyCount * 0.38;
      const count = isBoss ? 3 + partyCount : Math.min(10, 5 + Math.floor(floor / 2) + partyCount);

      const findFreeSpot = (r) => {
        for (let i = 0; i < 80; i++) {
          const x = 290 + Math.random() * (W - 340);
          const y = 50 + Math.random() * (H - 100);
          if (!this.isInsideObstacle(x, y, r + 6)) return { x, y };
        }
        return { x: W - 120, y: H / 2 };
      };

      if (isBoss) {
        const bData = D.spawnDungeonEnemy(floor, 1, true);
        const pos = findFreeSpot(30);
        const hp = Math.round(bData.maxHp * partyScale);
        list.push({
          ...bData,
          maxHp: hp,
          hp,
          x: pos.x,
          y: pos.y,
          r: 30,
          role: "boss",
          speed: 88,
          atkCd: 1.3,
          teleportCd: 5.5,
          hitFlash: 0,
        });
      }

      const minionCount = isBoss ? 2 + Math.min(2, partyCount) : count;
      for (let i = 0; i < minionCount; i++) {
        const eData = D.spawnDungeonEnemy(floor, 1, false);
        const isLaser = i % 2 === 1 || eData.name.includes("Wraith") || eData.name.includes("Golem");
        const r = isLaser ? 17 : 15;
        const pos = findFreeSpot(r);
        const hp = Math.round(eData.maxHp * partyScale);
        list.push({
          ...eData,
          maxHp: hp,
          hp,
          x: pos.x,
          y: pos.y,
          r,
          role: isLaser ? "laser" : "biter",
          speed: isLaser ? 68 : 118 + Math.min(60, floor * 2.8),
          atkCd: 0.8 + Math.random() * 1.0,
          hitFlash: 0,
        });
      }
      return list;
    }

    showBanner(text, sec = 1.8) {
      this.banner = text;
      this.bannerTimer = sec;
    }

    getHudState() {
      return {
        floor: this.hooks.getFloor(),
        enemiesLeft: this.enemies.length,
        hp: Math.max(0, Math.round(this.player.hp)),
        maxHp: this.player.maxHp,
        dashReady: this.player.dashCd <= 0,
        dashPct: Math.max(0, Math.min(1, 1 - this.player.dashCd / 1.8)),
        overcharge: this.player.overchargeTimer > 0,
        biome: getBiome(this.hooks.getFloor()).name,
      };
    }

    loop(now) {
      if (!this.running) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
      this.lastTime = now;

      this.update(dt);
      this.render();
      this.rafId = requestAnimationFrame((t) => this.loop(t));
    }

    tryDash() {
      if (this.player.dashCd > 0 || this.player.dashTimer > 0) return;
      let dx = 0;
      let dy = 0;
      if (this.keys.has("w") || this.keys.has("arrowup")) dy -= 1;
      if (this.keys.has("s") || this.keys.has("arrowdown")) dy += 1;
      if (this.keys.has("a") || this.keys.has("arrowleft")) dx -= 1;
      if (this.keys.has("d") || this.keys.has("arrowright")) dx += 1;
      if (dx === 0 && dy === 0) {
        dx = Math.cos(this.player.angle);
        dy = Math.sin(this.player.angle);
      } else {
        const len = Math.hypot(dx, dy);
        dx /= len;
        dy /= len;
      }
      this.player.dashDx = dx;
      this.player.dashDy = dy;
      const op = OPERATORS[this.player.opIdx || 0];
      this.player.dashTimer = op.id === "phantom" ? 0.24 : 0.16;
      this.player.dashCd = 1.6;
      this.player.invuln = Math.max(this.player.invuln, op.id === "phantom" ? 0.45 : 0.25);
      this.spawnBurst(this.player.x, this.player.y, op.col, 12);
    }

    cycleOperator() {
      this.player.opIdx = ((this.player.opIdx || 0) + 1) % OPERATORS.length;
      const op = OPERATORS[this.player.opIdx];
      const ratio = this.player.hp / Math.max(1, this.player.maxHp);
      const deepest = this.hooks.getDeepestFloor();
      this.player.speed = op.spd;
      this.player.maxHp = Math.round((115 + deepest * 18) * op.hpM);
      this.player.hp = Math.max(1, Math.round(this.player.maxHp * ratio));
      this.showBanner(`${op.icon} OPERATOR: ${op.name.trim().toUpperCase()} (${op.perk})`, 1.8);
      this.spawnBurst(this.player.x, this.player.y, op.col, 14);
    }

    castNova() {
      if (this.player.novaCd > 0) return;
      const op = OPERATORS[this.player.opIdx || 0];
      this.player.novaCd = op.id === "pyro" ? 3.8 : 5.8;
      this.enemyOrbs = this.enemyOrbs.filter((orb) => Math.hypot(orb.x - this.player.x, orb.y - this.player.y) > 190);
      this.spawnBurst(this.player.x, this.player.y, op.col, 26);
      this.triggerShake(6, 0.18);
      const baseDmg = Math.round((45 + this.hooks.getFloor() * 18) * (op.id === "phantom" ? 1.25 : 1));
      for (let j = this.enemies.length - 1; j >= 0; j--) {
        const e = this.enemies[j];
        if (Math.hypot(e.x - this.player.x, e.y - this.player.y) <= 185 + e.r) {
          this.damageEnemy(e, j, baseDmg, true, op.col);
        }
      }
      this.popups.push({ x: this.player.x, y: this.player.y - 26, text: "⚡ NOVA BLAST!", color: op.col, life: 0.9 });
    }

    resolveCircleWalls(ent, r) {
      ent.x = Math.max(WALL_PAD + r, Math.min(W - WALL_PAD - r, ent.x));
      ent.y = Math.max(WALL_PAD + r, Math.min(H - WALL_PAD - r, ent.y));

      for (const o of this.obstacles) {
        const cx = Math.max(o.x, Math.min(ent.x, o.x + o.w));
        const cy = Math.max(o.y, Math.min(ent.y, o.y + o.h));
        const dx = ent.x - cx;
        const dy = ent.y - cy;
        const distSq = dx * dx + dy * dy;
        if (distSq < r * r) {
          const dist = Math.sqrt(distSq);
          if (dist > 0.0001) {
            const push = r - dist;
            ent.x += (dx / dist) * push;
            ent.y += (dy / dist) * push;
          } else {
            ent.y = o.y - r;
          }
        }
      }
    }

    raycastWalls(x1, y1, x2, y2) {
      let closestT = 1;
      let hitWall = false;
      const dx = x2 - x1;
      const dy = y2 - y1;

      for (const o of this.obstacles) {
        const t = this.segmentIntersectsRect(x1, y1, dx, dy, o);
        if (t !== null && t < closestT) {
          closestT = t;
          hitWall = true;
        }
      }
      return { x: x1 + dx * closestT, y: y1 + dy * closestT, t: closestT, hitWall };
    }

    segmentIntersectsRect(x1, y1, dx, dy, r) {
      let tmin = 0;
      let tmax = 1;

      if (Math.abs(dx) < 1e-8) {
        if (x1 < r.x || x1 > r.x + r.w) return null;
      } else {
        let tx1 = (r.x - x1) / dx;
        let tx2 = (r.x + r.w - x1) / dx;
        if (tx1 > tx2) { const tmp = tx1; tx1 = tx2; tx2 = tmp; }
        tmin = Math.max(tmin, tx1);
        tmax = Math.min(tmax, tx2);
        if (tmin > tmax) return null;
      }

      if (Math.abs(dy) < 1e-8) {
        if (y1 < r.y || y1 > r.y + r.h) return null;
      } else {
        let ty1 = (r.y - y1) / dy;
        let ty2 = (r.y + r.h - y1) / dy;
        if (ty1 > ty2) { const tmp = ty1; ty1 = ty2; ty2 = tmp; }
        tmin = Math.max(tmin, ty1);
        tmax = Math.min(tmax, ty2);
        if (tmin > tmax) return null;
      }

      return tmin >= 0 && tmin <= 1 ? tmin : null;
    }

    hasLineOfSight(x1, y1, x2, y2) {
      return !this.raycastWalls(x1, y1, x2, y2).hitWall;
    }

    update(dt) {
      if (this.bannerTimer > 0) this.bannerTimer -= dt;
      if (this.damageFlash > 0) this.damageFlash = Math.max(0, this.damageFlash - dt * 2.5);
      if (this.shakeTime > 0) {
        this.shakeTime -= dt;
        if (this.shakeTime <= 0) this.shakeAmp = 0;
      }
      if (this.player.invuln > 0) this.player.invuln -= dt;
      if (this.player.atkCd > 0) this.player.atkCd -= dt;
      if (this.player.dashCd > 0) this.player.dashCd -= dt;
      if (this.player.novaCd > 0) this.player.novaCd -= dt;
      if (this.player.overchargeTimer > 0) this.player.overchargeTimer -= dt;

      // Ambient drifting embers
      for (const em of this.embers) {
        em.x += em.vx * dt;
        em.y += em.vy * dt;
        if (em.y < WALL_PAD) { em.y = H - WALL_PAD; em.x = Math.random() * W; }
        if (em.x < WALL_PAD) em.x = W - WALL_PAD;
        if (em.x > W - WALL_PAD) em.x = WALL_PAD;
      }

      // Player movement
      const speedMult = this.player.overchargeTimer > 0 ? 1.25 : 1.0;
      if (this.player.dashTimer > 0) {
        this.player.dashTimer -= dt;
        this.player.x += this.player.dashDx * 640 * dt;
        this.player.y += this.player.dashDy * 640 * dt;
      } else {
        let mx = 0;
        let my = 0;
        if (this.keys.has("w") || this.keys.has("arrowup")) my -= 1;
        if (this.keys.has("s") || this.keys.has("arrowdown")) my += 1;
        if (this.keys.has("a") || this.keys.has("arrowleft")) mx -= 1;
        if (this.keys.has("d") || this.keys.has("arrowright")) mx += 1;
        if (mx !== 0 || my !== 0) {
          const len = Math.hypot(mx, my);
          this.player.x += (mx / len) * this.player.speed * speedMult * dt;
          this.player.y += (my / len) * this.player.speed * speedMult * dt;
        }
      }
      this.resolveCircleWalls(this.player, PLAYER_R);
      this.player.angle = Math.atan2(this.mouse.y - this.player.y, this.mouse.x - this.player.x);

      // Player attack
      if ((this.mouse.down || this.keys.has(" ")) && this.player.atkCd <= 0) {
        this.firePlayerWeapon();
      }

      // Update enemies & unique boss patterns (AI bots removed — real friends sync via mp.peers!)

      // Update Pickups (medkits & overcharge orbs!)
      for (let i = this.pickups.length - 1; i >= 0; i--) {
        const pk = this.pickups[i];
        pk.life -= dt;
        pk.bob += dt * 4;
        if (pk.life <= 0) { this.pickups.splice(i, 1); continue; }
        const d = Math.hypot(this.player.x - pk.x, this.player.y - pk.y);
        if (d < PLAYER_R + pk.r + 6) {
          if (pk.type === "medkit") {
            const heal = Math.round(this.player.maxHp * 0.28);
            this.player.hp = Math.min(this.player.maxHp, this.player.hp + heal);
            this.popups.push({ x: this.player.x, y: this.player.y - 24, text: `+${heal} HP`, color: "#4ade80", life: 0.9 });
          } else {
            this.player.overchargeTimer = 5.0;
            this.popups.push({ x: this.player.x, y: this.player.y - 24, text: `OVERCHARGE!`, color: "#38bdf8", life: 1.0 });
          }
          this.spawnBurst(pk.x, pk.y, pk.type === "medkit" ? "#22c55e" : "#38bdf8", 10);
          this.pickups.splice(i, 1);
        }
      }

      // Update player & ally bullets
      for (let i = this.bullets.length - 1; i >= 0; i--) {
        const b = this.bullets[i];
        const nx = b.x + b.vx * dt;
        const ny = b.y + b.vy * dt;
        b.life -= dt;

        const hit = this.raycastWalls(b.x, b.y, nx, ny);
        if (hit.hitWall || nx < WALL_PAD || nx > W - WALL_PAD || ny < WALL_PAD || ny > H - WALL_PAD || b.life <= 0) {
          this.spawnBurst(hit.x, hit.y, b.color, 4);
          this.bullets.splice(i, 1);
          continue;
        }

        b.x = nx;
        b.y = ny;

        let consumed = false;
        for (let j = this.enemies.length - 1; j >= 0; j--) {
          const e = this.enemies[j];
          if (b.hitIds && b.hitIds.has(e)) continue;
          if (Math.hypot(e.x - b.x, e.y - b.y) < e.r + b.r) {
            this.damageEnemy(e, j, b.dmg, b.isCrit, b.color);
            if (b.pierce > 0) {
              b.pierce--;
              if (!b.hitIds) b.hitIds = new Set();
              b.hitIds.add(e);
            } else {
              consumed = true;
              break;
            }
          }
        }
        if (consumed) this.bullets.splice(i, 1);
      }

      // Update Boss Homing/Plasma Orbs
      for (let i = this.enemyOrbs.length - 1; i >= 0; i--) {
        const orb = this.enemyOrbs[i];
        orb.life -= dt;
        if (orb.homing) {
          const desired = Math.atan2(this.player.y - orb.y, this.player.x - orb.x);
          const cur = Math.atan2(orb.vy, orb.vx);
          let diff = desired - cur;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          const spd = Math.hypot(orb.vx, orb.vy);
          const nextAng = cur + Math.max(-1.6 * dt, Math.min(1.6 * dt, diff));
          orb.vx = Math.cos(nextAng) * spd;
          orb.vy = Math.sin(nextAng) * spd;
        }
        const nx = orb.x + orb.vx * dt;
        const ny = orb.y + orb.vy * dt;
        const wallHit = this.raycastWalls(orb.x, orb.y, nx, ny);
        if (wallHit.hitWall || orb.life <= 0 || nx < WALL_PAD || nx > W - WALL_PAD || ny < WALL_PAD || ny > H - WALL_PAD) {
          this.spawnBurst(wallHit.x, wallHit.y, orb.color, 6);
          this.enemyOrbs.splice(i, 1);
          continue;
        }
        orb.x = nx;
        orb.y = ny;

        if (Math.hypot(this.player.x - orb.x, this.player.y - orb.y) < PLAYER_R + orb.r) {
          this.hurtPlayer(orb.dmg);
          this.enemyOrbs.splice(i, 1);
        }
      }

      // Melee slashes
      for (let i = this.slashes.length - 1; i >= 0; i--) {
        this.slashes[i].life -= dt;
        if (this.slashes[i].life <= 0) this.slashes.splice(i, 1);
      }

      // Enemies & Unique Boss Patterns
      this.bossSpinAngle += dt * 0.9;
      for (const e of this.enemies) {
        if (e.hitFlash > 0) e.hitFlash -= dt;
        const dx = this.player.x - e.x;
        const dy = this.player.y - e.y;
        const dist = Math.hypot(dx, dy) || 1;
        const hasLoS = this.hasLineOfSight(e.x, e.y, this.player.x, this.player.y);

        if (e.role === "laser") {
          if (dist > 290 || !hasLoS) {
            e.x += (dx / dist) * e.speed * dt;
            e.y += (dy / dist) * e.speed * dt;
          } else if (dist < 165) {
            e.x -= (dx / dist) * e.speed * 0.75 * dt;
            e.y -= (dy / dist) * e.speed * 0.75 * dt;
          }
        } else {
          e.x += (dx / dist) * e.speed * dt;
          e.y += (dy / dist) * e.speed * dt;
        }
        this.resolveCircleWalls(e, e.r);

        // Bite contact
        if (dist < e.r + PLAYER_R + 4) {
          this.hurtPlayer(e.dmg);
        }

        // Attack patterns
        e.atkCd -= dt;
        if (e.role === "boss" && e.atkCd <= 0) {
          const baseAng = Math.atan2(dy, dx);
          if (e.bossPattern === "cross") {
            // Iron Warden: 4-way laser cross
            for (let k = 0; k < 4; k++) {
              this.spawnLaser(e, e.x, e.y, this.bossSpinAngle + (k * Math.PI) / 2, e.dmg, e.color, 0.72);
            }
            e.atkCd = 2.5;
          } else if (e.bossPattern === "fan") {
            // Shadow Hydra: 5-way aimed fan volley
            [-0.44, -0.22, 0, 0.22, 0.44].forEach((off) => {
              this.spawnLaser(e, e.x, e.y, baseAng + off, e.dmg, e.color, 0.65);
            });
            e.atkCd = 2.4;
          } else if (e.bossPattern === "orb") {
            // Crimson Lich: homing crimson orbs!
            for (let k = -1; k <= 1; k++) {
              const a = baseAng + k * 0.35;
              this.enemyOrbs.push({
                x: e.x, y: e.y,
                vx: Math.cos(a) * 185,
                vy: Math.sin(a) * 185,
                r: 9,
                dmg: Math.round(e.dmg * 0.85),
                color: e.color,
                homing: true,
                life: 3.8,
              });
            }
            e.atkCd = 2.8;
          } else {
            // Astral Titan: 6-way radial laser ring
            for (let k = 0; k < 6; k++) {
              this.spawnLaser(e, e.x, e.y, this.bossSpinAngle + (k * Math.PI) / 3, e.dmg, e.color, 0.68);
            }
            e.atkCd = 2.2;
          }
        } else if (e.role === "laser" && e.atkCd <= 0 && hasLoS && dist < 560) {
          this.spawnLaser(e, e.x, e.y, Math.atan2(dy, dx), e.dmg, e.color, 0.58);
          e.atkCd = 2.15 + Math.random() * 0.65;
        }
      }

      // Soft separation
      for (let i = 0; i < this.enemies.length; i++) {
        for (let j = i + 1; j < this.enemies.length; j++) {
          const a = this.enemies[i];
          const b = this.enemies[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const d = Math.hypot(dx, dy) || 1;
          const minD = a.r + b.r + 4;
          if (d < minD) {
            const push = (minD - d) * 0.5;
            a.x -= (dx / d) * push;
            a.y -= (dy / d) * push;
            b.x += (dx / d) * push;
            b.y += (dy / d) * push;
          }
        }
      }

      // Enemy beams — immediately kill any laser whose owner died!
      for (let i = this.enemyBeams.length - 1; i >= 0; i--) {
        const l = this.enemyBeams[i];
        if (!l.owner || l.owner.hp <= 0 || !this.enemies.includes(l.owner)) {
          this.enemyBeams.splice(i, 1);
          continue;
        }
        l.timer -= dt;
        const hit = this.raycastWalls(l.owner.x, l.owner.y, l.owner.x + Math.cos(l.angle) * 900, l.owner.y + Math.sin(l.angle) * 900);
        l.x = l.owner.x;
        l.y = l.owner.y;
        l.ex = hit.x;
        l.ey = hit.y;
        if (l.phase === "warn" && l.timer <= 0) {
          l.phase = "fire";
          l.timer = 0.22;
          this.triggerShake(3.5, 0.1);
          if (this.pointToSegmentDist(this.player.x, this.player.y, l.x, l.y, l.ex, l.ey) < PLAYER_R + 4) {
            this.hurtPlayer(l.dmg);
          }
        } else if (l.phase === "fire" && l.timer <= 0) {
          this.enemyBeams.splice(i, 1);
        }
      }

      // Particles & popups
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.92;
        p.vy *= 0.92;
        p.life -= dt;
        if (p.life <= 0) this.particles.splice(i, 1);
      }

      for (let i = this.popups.length - 1; i >= 0; i--) {
        const pop = this.popups[i];
        pop.y -= 36 * dt;
        pop.life -= dt;
        if (pop.life <= 0) this.popups.splice(i, 1);
      }

      // Floor Clear -> SPAWN PORTAL & OBLITERATE ANY OBSTACLES BLOCKING IT!
      if (this.enemies.length === 0 && !this.portal) {
        const floor = this.hooks.getFloor();
        this.hooks.onFloorCleared(floor);
        this.portal = { x: W / 2, y: H / 2, r: 30, pulse: 0 };
        const cleared = this.clearObstaclesForPortal(this.portal.x, this.portal.y, PORTAL_CLEAR_RADIUS);
        this.showBanner(
          cleared > 0
            ? `FLOOR B${floor} CLEARED! Portal shattered ${cleared} blocking wall(s)!`
            : `FLOOR B${floor} CLEARED! Step into the Portal!`,
          2.6
        );
        this.floorClearDelay = 3.6;
      }

      if (this.portal) {
        this.portal.pulse += dt * 4.5;
        this.floorClearDelay -= dt;
        const dPortal = Math.hypot(this.player.x - this.portal.x, this.player.y - this.portal.y);
        if (dPortal < this.portal.r + PLAYER_R + 6 || this.floorClearDelay <= 0) {
          this.loadFloor(this.hooks.getFloor());
        }
      }

      // Live Online Co-Op Sync
      const mp = window.CrateGame.mp;
      if (mp && mp.roomCode && mp.connected) {
        this.netSyncTimer -= dt;
        if (this.netSyncTimer <= 0) {
          this.netSyncTimer = 0.06;
          const w = this.hooks.getWeapon();
          mp.send({
            type: "player_state",
            x: Math.round(this.player.x),
            y: Math.round(this.player.y),
            angle: Number(this.player.angle.toFixed(2)),
            hp: Math.round(this.player.hp),
            maxHp: this.player.maxHp,
            weaponType: w ? w.type : "pistol",
            weaponColor: w && window.CrateGame.DATA.RARITIES[w.rarity] ? window.CrateGame.DATA.RARITIES[w.rarity].color : "#e2e8f0",
          });
        }
        if (this.hooks.isCoopHost && this.hooks.isCoopHost()) {
          this.worldSyncTimer -= dt;
          if (this.worldSyncTimer <= 0) {
            this.worldSyncTimer = 0.14;
            mp.send({
              type: "world_sync",
              floor: this.hooks.getFloor(),
              enemies: this.enemies,
              portal: this.portal,
              obstacles: this.obstacles,
            });
          }
        }
      }

      this.hooks.onHudUpdate(this.getHudState());
    }

    updateAllies(dt) {
      const playerWs = this.hooks.getWeaponStats(this.hooks.getWeapon());
      for (const ally of this.allies) {
        if (ally.down) continue;
        if (ally.invuln > 0) ally.invuln -= dt;

        // Find nearest visible enemy
        let target = null;
        let bestDist = Infinity;
        for (const e of this.enemies) {
          const d = Math.hypot(e.x - ally.x, e.y - ally.y);
          if (d < bestDist) { bestDist = d; target = e; }
        }

        // Follow player cleanly at flanking offset
        const followX = this.player.x + (ally === this.allies[0] ? -42 : 42);
        const followY = this.player.y + (ally === this.allies[0] ? -38 : 38);
        const fdx = followX - ally.x;
        const fdy = followY - ally.y;
        const fd = Math.hypot(fdx, fdy);
        if (fd > 18) {
          ally.x += (fdx / fd) * 185 * dt;
          ally.y += (fdy / fd) * 185 * dt;
        }
        this.resolveCircleWalls(ally, ally.r);

        if (target) {
          ally.angle = Math.atan2(target.y - ally.y, target.x - ally.x);
          ally.atkCd -= dt;
          if (ally.atkCd <= 0 && this.hasLineOfSight(ally.x, ally.y, target.x, target.y)) {
            ally.atkCd = Math.max(0.35, 0.72);
            const dmg = Math.max(2, Math.round(playerWs.dps * 0.28));
            this.bullets.push({
              x: ally.x + Math.cos(ally.angle) * 14,
              y: ally.y + Math.sin(ally.angle) * 14,
              vx: Math.cos(ally.angle) * 690,
              vy: Math.sin(ally.angle) * 690,
              r: 3,
              dmg,
              isCrit: false,
              color: ally.color,
              life: 1.0,
              pierce: 0,
            });
          }
        }
      }
    }

    spawnLaser(owner, x, y, angle, dmg, color, warnTime) {
      const hit = this.raycastWalls(x, y, x + Math.cos(angle) * 900, y + Math.sin(angle) * 900);
      this.enemyBeams.push({ owner, x, y, ex: hit.x, ey: hit.y, angle, dmg, color, phase: "warn", timer: warnTime });
    }

    pointToSegmentDist(px, py, x1, y1, x2, y2) {
      const dx = x2 - x1;
      const dy = y2 - y1;
      const lenSq = dx * dx + dy * dy;
      if (lenSq === 0) return Math.hypot(px - x1, py - y1);
      const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
      return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
    }

    firePlayerWeapon() {
      const weapon = this.hooks.getWeapon();
      const ws = this.hooks.getWeaponStats(weapon);
      const ocSpeed = this.player.overchargeTimer > 0 ? 0.72 : 1.0;
      this.player.atkCd = ws.interval * ocSpeed;

      const isCrit = Math.random() < ws.critChance;
      const dmg = Math.max(1, Math.round(ws.dmg * (isCrit ? ws.critMult : 1)));
      const wType = weapon ? weapon.type : "gloves";

      if (ws.profile.isMelee) {
        const reach = wType === "scythe" || wType === "katana" ? 116 : 86;
        this.slashes.push({
          x: this.player.x, y: this.player.y, angle: this.player.angle,
          reach, color: ws.profile.burstColor, life: 0.16, maxLife: 0.16,
        });
        for (let j = this.enemies.length - 1; j >= 0; j--) {
          const e = this.enemies[j];
          const dx = e.x - this.player.x;
          const dy = e.y - this.player.y;
          if (Math.hypot(dx, dy) <= reach + e.r) {
            let diff = Math.abs(Math.atan2(dy, dx) - this.player.angle);
            if (diff > Math.PI) diff = Math.PI * 2 - diff;
            if (diff < 1.18) {
              this.damageEnemy(e, j, dmg, isCrit, ws.profile.burstColor);
            }
          }
        }
        this.hooks.onShootSound(wType, isCrit);
        return;
      }

      let pellets = 1;
      let spread = 0.03;
      let speed = 800;
      let pierce = 0;

      if (wType === "shotgun") { pellets = 5; spread = 0.34; speed = 660; }
      else if (wType === "smg" || wType === "lmg") { spread = 0.12; speed = 780; }
      else if (wType === "sniper" || wType === "crossbow") { spread = 0.01; speed = 1150; pierce = 2; }
      else if (wType === "revolver") { spread = 0.025; speed = 920; }

      const sideOffset = wType === "dualies" ? (this.player.dualToggle ? 7 : -7) : 0;
      this.player.dualToggle = !this.player.dualToggle;
      const sx = this.player.x + Math.cos(this.player.angle) * 18 + Math.cos(this.player.angle + Math.PI / 2) * sideOffset;
      const sy = this.player.y + Math.sin(this.player.angle) * 18 + Math.sin(this.player.angle + Math.PI / 2) * sideOffset;

      for (let p = 0; p < pellets; p++) {
        const a = this.player.angle + (Math.random() - 0.5) * spread;
        this.bullets.push({
          x: sx, y: sy,
          vx: Math.cos(a) * speed,
          vy: Math.sin(a) * speed,
          r: wType === "sniper" || wType === "crossbow" ? 4.5 : 3.5,
          dmg: pellets > 1 ? Math.max(1, Math.round(dmg / (pellets * 0.65))) : dmg,
          isCrit,
          color: isCrit ? "#fde047" : ws.profile.burstColor,
          life: 1.3,
          pierce,
        });
      }

      this.spawnBurst(sx, sy, "#fef08a", 3);
      if (window.CrateGame.mp && window.CrateGame.mp.roomCode) {
        window.CrateGame.mp.send({
          type: "peer_shot", x: sx, y: sy, angle: this.player.angle,
          dmg, isCrit, color: ws.profile.burstColor, weaponType: wType,
        });
      }
      this.hooks.onShootSound(wType, isCrit);
    }

    damageEnemy(enemy, idx, dmg, isCrit, color) {
      enemy.hp -= dmg;
      enemy.hitFlash = 0.12;
      if (isCrit) this.triggerShake(3, 0.08);
      this.spawnBurst(enemy.x, enemy.y, color, isCrit ? 10 : 5);
      this.popups.push({
        x: enemy.x + (Math.random() - 0.5) * 16,
        y: enemy.y - enemy.r - 4,
        text: (isCrit ? "CRIT -" : "-") + dmg.toLocaleString(),
        color: isCrit ? "#fde047" : "#ffffff",
        life: 0.65,
      });

      if (enemy.hp <= 0) {
        // Immediately cancel any laser beams belonging to this enemy when it dies!
        this.enemyBeams = this.enemyBeams.filter((l) => l.owner !== enemy);
        this.decals.push({ x: enemy.x, y: enemy.y, r: enemy.isBoss ? 34 : 18, color: enemy.color });
        if (this.decals.length > 26) this.decals.shift();
        this.spawnBurst(enemy.x, enemy.y, enemy.color, enemy.isBoss ? 34 : 15);
        if (enemy.isBoss) this.triggerShake(9, 0.35);

        // Chance to drop Medkit or Overcharge buff!
        const dropRoll = Math.random();
        if (enemy.isBoss || dropRoll < 0.22) {
          this.pickups.push({
            x: enemy.x, y: enemy.y, r: 10,
            type: dropRoll < 0.15 || enemy.isBoss ? "medkit" : "overcharge",
            bob: 0, life: 11,
          });
        }

        const earned = this.hooks.onEnemyKilled(enemy);
        this.popups.push({
          x: enemy.x, y: enemy.y - enemy.r - 18,
          text: `+$${earned.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
          color: "#4ade80", life: 0.95,
        });
        this.enemies.splice(idx, 1);
      }
    }

    hurtPlayer(amount) {
      if (this.player.invuln > 0) return;
      this.player.hp -= amount;
      this.player.invuln = 0.55;
      this.damageFlash = 0.85;
      this.triggerShake(6, 0.18);
      this.popups.push({ x: this.player.x, y: this.player.y - 24, text: `-${amount} HP`, color: "#f87171", life: 0.75 });

      if (this.player.hp <= 0) {
        this.pause();
        this.showBanner(`Knocked out on B${this.hooks.getFloor()}! Press PLAY to retry.`, 4);
        this.hooks.onPlayerDead();
      }
    }

    spawnRemoteShot(shot) {
      const a = shot.angle;
      if (["karambit", "butterfly", "bayonet", "gloves", "katana", "scythe"].includes(shot.weaponType)) {
        this.slashes.push({ x: shot.x, y: shot.y, angle: a, reach: 90, color: shot.color || "#22c55e", life: 0.16, maxLife: 0.16 });
        return;
      }
      this.bullets.push({
        x: shot.x, y: shot.y,
        vx: Math.cos(a) * 780, vy: Math.sin(a) * 780,
        r: 3.5, dmg: Math.max(1, Math.round(shot.dmg || 4)),
        isCrit: Boolean(shot.isCrit), color: shot.color || "#22c55e",
        life: 1.1, pierce: 0,
      });
    }

    applyWorldSync(msg) {
      if (Array.isArray(msg.obstacles) && msg.obstacles.length) {
        this.obstacles = msg.obstacles;
      }
      if (Array.isArray(msg.enemies)) {
        this.enemies = msg.enemies;
      }
      this.portal = msg.portal || null;
    }

    spawnBurst(x, y, color, count) {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 45 + Math.random() * 155;
        this.particles.push({
          x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd,
          r: 2 + Math.random() * 3.2, color, life: 0.25 + Math.random() * 0.28,
        });
      }
    }

    buildShadowMask(biome) {
      const s = this.sctx;
      const px = this.player.x;
      const py = this.player.y;

      s.globalCompositeOperation = "source-over";
      s.clearRect(0, 0, W, H);
      s.fillStyle = biome.shadow;
      s.fillRect(0, 0, W, H);

      const rad = s.createRadialGradient(px, py, 65, px, py, 560);
      rad.addColorStop(0, "rgba(0,0,0,1)");
      rad.addColorStop(0.55, "rgba(0,0,0,0.92)");
      rad.addColorStop(1, "rgba(0,0,0,0.18)");
      s.globalCompositeOperation = "destination-out";
      s.fillStyle = rad;
      s.beginPath();
      s.arc(px, py, 560, 0, Math.PI * 2);
      s.fill();

      s.globalCompositeOperation = "source-over";
      s.fillStyle = "rgba(3, 4, 9, 0.94)";
      const EXT = 1400;

      for (const o of this.obstacles) {
        const corners = [
          { x: o.x, y: o.y },
          { x: o.x + o.w, y: o.y },
          { x: o.x + o.w, y: o.y + o.h },
          { x: o.x, y: o.y + o.h },
        ];
        const edges = [
          [corners[0], corners[1], 0, -1],
          [corners[1], corners[2], 1, 0],
          [corners[2], corners[3], 0, 1],
          [corners[3], corners[0], -1, 0],
        ];
        for (const [a, b, nx, ny] of edges) {
          const midX = (a.x + b.x) / 2;
          const midY = (a.y + b.y) / 2;
          if ((midX - px) * nx + (midY - py) * ny > 0) {
            const da = Math.hypot(a.x - px, a.y - py) || 1;
            const db = Math.hypot(b.x - px, b.y - py) || 1;
            s.beginPath();
            s.moveTo(a.x, a.y);
            s.lineTo(b.x, b.y);
            s.lineTo(b.x + ((b.x - px) / db) * EXT, b.y + ((b.y - py) / db) * EXT);
            s.lineTo(a.x + ((a.x - px) / da) * EXT, a.y + ((a.y - py) / da) * EXT);
            s.closePath();
            s.fill();
          }
        }
      }
    }

    drawPlayerWeaponInHands(ctx, weapon) {
      const wType = weapon ? weapon.type : "pistol";
      const rarityCol = weapon && window.CrateGame.DATA.RARITIES[weapon.rarity]
        ? window.CrateGame.DATA.RARITIES[weapon.rarity].color
        : "#e2e8f0";

      ctx.fillStyle = rarityCol;
      if (wType === "sniper" || wType === "crossbow") {
        ctx.fillRect(6, -2.5, 26, 5);
      } else if (wType === "dualies") {
        ctx.fillRect(6, -8, 15, 4);
        ctx.fillRect(6, 4, 15, 4);
      } else if (["katana", "scythe", "karambit", "butterfly", "bayonet"].includes(wType)) {
        ctx.fillStyle = rarityCol;
        ctx.shadowColor = rarityCol;
        ctx.shadowBlur = 8;
        ctx.fillRect(8, -2, wType === "katana" || wType === "scythe" ? 26 : 16, 4);
        ctx.shadowBlur = 0;
      } else if (wType === "lmg" || wType === "shotgun") {
        ctx.fillRect(5, -4, 21, 8);
      } else {
        ctx.fillRect(6, -3, 18, 6);
      }
    }

    renderMinimap(ctx, biome) {
      const mw = 118;
      const mh = 66;
      const mx = W - mw - 24;
      const my = 24;
      const sx = mw / W;
      const sy = mh / H;

      ctx.save();
      ctx.fillStyle = "rgba(8, 12, 20, 0.78)";
      ctx.strokeStyle = "rgba(255,255,255,0.22)";
      ctx.lineWidth = 1;
      ctx.fillRect(mx, my, mw, mh);
      ctx.strokeRect(mx, my, mw, mh);

      // Obstacles
      ctx.fillStyle = biome.wallTop;
      for (const o of this.obstacles) {
        ctx.fillRect(mx + o.x * sx, my + o.y * sy, Math.max(2, o.w * sx), Math.max(2, o.h * sy));
      }
      // Portal
      if (this.portal) {
        ctx.fillStyle = "#00e5ff";
        ctx.beginPath(); ctx.arc(mx + this.portal.x * sx, my + this.portal.y * sy, 3.5, 0, Math.PI * 2); ctx.fill();
      }
      // Enemies
      for (const e of this.enemies) {
        ctx.fillStyle = e.isBoss ? "#f59e0b" : "#ef4444";
        ctx.beginPath(); ctx.arc(mx + e.x * sx, my + e.y * sy, e.isBoss ? 3.5 : 2, 0, Math.PI * 2); ctx.fill();
      }
      // Allies
      for (const a of this.allies) {
        ctx.fillStyle = a.color;
        ctx.beginPath(); ctx.arc(mx + a.x * sx, my + a.y * sy, 2.3, 0, Math.PI * 2); ctx.fill();
      }
      // Player
      ctx.fillStyle = "#ffffff";
      ctx.beginPath(); ctx.arc(mx + this.player.x * sx, my + this.player.y * sy, 2.8, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    render() {
      const ctx = this.ctx;
      const floor = this.hooks.getFloor();
      const biome = getBiome(floor);
      ctx.save();

      // Screen shake
      if (this.shakeTime > 0 && this.shakeAmp > 0) {
        ctx.translate((Math.random() - 0.5) * this.shakeAmp * 2, (Math.random() - 0.5) * this.shakeAmp * 2);
      }

      // Floor & grid
      ctx.fillStyle = biome.floor;
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = biome.grid;
      ctx.lineWidth = 1;
      for (let x = 0; x <= W; x += 48) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
      for (let y = 0; y <= H; y += 48) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

      // Floor decals
      for (const d of this.decals) {
        ctx.fillStyle = d.color;
        ctx.globalAlpha = 0.16;
        ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Ambient embers
      ctx.fillStyle = biome.ember;
      for (const em of this.embers) {
        ctx.globalAlpha = em.a;
        ctx.beginPath(); ctx.arc(em.x, em.y, em.r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Border walls
      ctx.fillStyle = biome.wall;
      ctx.fillRect(0, 0, W, WALL_PAD);
      ctx.fillRect(0, H - WALL_PAD, W, WALL_PAD);
      ctx.fillRect(0, 0, WALL_PAD, H);
      ctx.fillRect(W - WALL_PAD, 0, WALL_PAD, H);

      // Exit Portal
      if (this.portal) {
        const pr = this.portal.r + Math.sin(this.portal.pulse) * 5;
        const grad = ctx.createRadialGradient(this.portal.x, this.portal.y, 4, this.portal.x, this.portal.y, pr + 18);
        grad.addColorStop(0, "#ffffff");
        grad.addColorStop(0.42, "#00e5ff");
        grad.addColorStop(1, "rgba(0,229,255,0)");
        ctx.fillStyle = grad;
        ctx.beginPath(); ctx.arc(this.portal.x, this.portal.y, pr + 18, 0, Math.PI * 2); ctx.fill();
        ctx.font = "800 11px 'JetBrains Mono', monospace";
        ctx.textAlign = "center";
        ctx.fillStyle = "#e0f2fe";
        ctx.fillText("NEXT FLOOR", this.portal.x, this.portal.y - pr - 12);
      }

      // Pickups
      for (const pk of this.pickups) {
        const yOff = Math.sin(pk.bob) * 3;
        ctx.save();
        ctx.translate(pk.x, pk.y + yOff);
        ctx.fillStyle = pk.type === "medkit" ? "#22c55e" : "#38bdf8";
        ctx.shadowColor = ctx.fillStyle;
        ctx.shadowBlur = 12;
        ctx.beginPath(); ctx.arc(0, 0, pk.r, 0, Math.PI * 2); ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = "#ffffff";
        ctx.font = "900 12px system-ui";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(pk.type === "medkit" ? "+" : "⚡", 0, 1);
        ctx.restore();
      }

      // Aim sightline
      const aimEnd = this.raycastWalls(
        this.player.x, this.player.y,
        this.player.x + Math.cos(this.player.angle) * 520,
        this.player.y + Math.sin(this.player.angle) * 520
      );
      ctx.save();
      ctx.strokeStyle = this.player.overchargeTimer > 0 ? "rgba(56,189,248,0.55)" : "rgba(56,189,248,0.24)";
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 6]);
      ctx.beginPath(); ctx.moveTo(this.player.x, this.player.y); ctx.lineTo(aimEnd.x, aimEnd.y); ctx.stroke();
      ctx.restore();

      // Enemies (hidden in shadows!)
      for (const e of this.enemies) {
        if (!this.hasLineOfSight(this.player.x, this.player.y, e.x, e.y)) continue;
        ctx.save();
        ctx.translate(e.x, e.y);
        ctx.fillStyle = e.hitFlash > 0 ? "#ffffff" : e.color;
        ctx.globalAlpha = 0.28;
        ctx.beginPath(); ctx.arc(0, 0, e.r + 6, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1;
        ctx.font = `${e.isBoss ? 48 : 26}px system-ui, sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(e.icon, 0, 1);

        if (!e.isBoss) {
          const bw = 34;
          const pct = Math.max(0, e.hp / e.maxHp);
          ctx.fillStyle = "rgba(0,0,0,0.75)";
          ctx.fillRect(-bw / 2, -e.r - 12, bw, 5);
          ctx.fillStyle = "#ef4444";
          ctx.fillRect(-bw / 2, -e.r - 12, bw * pct, 5);
        }
        ctx.restore();
      }

      // Live Online Co-Op Peers!
      const mp = window.CrateGame.mp;
      if (mp && mp.peers && mp.peers.size > 0) {
        for (const p of mp.peers.values()) {
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.angle || 0);
          ctx.fillStyle = p.weaponColor || "#e2e8f0";
          ctx.fillRect(6, -2.5, 17, 5);
          ctx.fillStyle = p.color || "#22c55e";
          ctx.beginPath(); ctx.arc(0, 0, PLAYER_R, 0, Math.PI * 2); ctx.fill();
          ctx.lineWidth = 2.5; ctx.strokeStyle = "#fde047"; ctx.stroke();
          ctx.restore();

          ctx.font = "800 10px 'Inter', sans-serif";
          ctx.textAlign = "center";
          ctx.fillStyle = "#fde047";
          ctx.fillText(`★ ${p.username}`, p.x, p.y - PLAYER_R - 8);
        }
      }

      // Allies (Co-Op Party!)
      for (const a of this.allies) {
        ctx.save();
        ctx.translate(a.x, a.y);
        ctx.rotate(a.angle);
        ctx.fillStyle = "#cbd5e1";
        ctx.fillRect(5, -2.5, 14, 5);
        ctx.fillStyle = a.color;
        ctx.beginPath(); ctx.arc(0, 0, a.r, 0, Math.PI * 2); ctx.fill();
        ctx.lineWidth = 2; ctx.strokeStyle = "#ffffff"; ctx.stroke();
        ctx.restore();

        ctx.font = "700 10px 'Inter', sans-serif";
        ctx.textAlign = "center";
        ctx.fillStyle = a.color;
        ctx.fillText(a.name, a.x, a.y - a.r - 7);
      }

      // Bullets & Enemy Orbs & Slashes
      for (const b of this.bullets) {
        ctx.fillStyle = b.color;
        ctx.shadowColor = b.color;
        ctx.shadowBlur = 8;
        ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill();
        ctx.shadowBlur = 0;
      }

      for (const orb of this.enemyOrbs) {
        ctx.fillStyle = orb.color;
        ctx.shadowColor = orb.color;
        ctx.shadowBlur = 14;
        ctx.beginPath(); ctx.arc(orb.x, orb.y, orb.r, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#fff";
        ctx.beginPath(); ctx.arc(orb.x, orb.y, orb.r * 0.4, 0, Math.PI * 2); ctx.fill();
        ctx.shadowBlur = 0;
      }

      for (const sl of this.slashes) {
        const alpha = Math.max(0, sl.life / sl.maxLife);
        ctx.save();
        ctx.translate(sl.x, sl.y);
        ctx.rotate(sl.angle);
        ctx.strokeStyle = sl.color;
        ctx.globalAlpha = alpha;
        ctx.lineWidth = 9 * alpha + 2;
        ctx.shadowColor = sl.color;
        ctx.shadowBlur = 16;
        ctx.beginPath(); ctx.arc(0, 0, sl.reach * (0.75 + 0.25 * (1 - alpha)), -0.98, 0.98); ctx.stroke();
        ctx.restore();
      }

      // Player Operator
      const weapon = this.hooks.getWeapon();
      ctx.save();
      ctx.translate(this.player.x, this.player.y);
      ctx.rotate(this.player.angle);
      if (this.player.invuln > 0 && Math.floor(this.player.invuln * 16) % 2 === 0) ctx.globalAlpha = 0.55;
      if (this.player.overchargeTimer > 0) {
        ctx.strokeStyle = "#38bdf8";
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(0, 0, PLAYER_R + 7, 0, Math.PI * 2); ctx.stroke();
      }
      this.drawPlayerWeaponInHands(ctx, weapon);
      ctx.fillStyle = this.hooks.getPlayerColor() || "#38bdf8";
      ctx.beginPath(); ctx.arc(0, 0, PLAYER_R, 0, Math.PI * 2); ctx.fill();
      ctx.lineWidth = 2.5; ctx.strokeStyle = "#ffffff"; ctx.stroke();
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(4, -7, 7, 14);
      ctx.restore();

      // Particles
      for (const p of this.particles) {
        ctx.globalAlpha = Math.max(0, p.life * 2);
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x - p.r / 2, p.y - p.r / 2, p.r, p.r);
      }
      ctx.globalAlpha = 1;

      // 2D Raycast Shadow Mask
      this.buildShadowMask(biome);
      ctx.drawImage(this.shadowCanvas, 0, 0);

      // Obstacles drawn crisp above shadow cones
      for (const o of this.obstacles) {
        ctx.fillStyle = biome.wall;
        ctx.fillRect(o.x, o.y, o.w, o.h);
        ctx.fillStyle = biome.wallTop;
        ctx.fillRect(o.x + 3, o.y + 3, o.w - 6, o.h - 10);
        ctx.strokeStyle = "rgba(148, 163, 184, 0.35)";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(o.x, o.y, o.w, o.h);
      }

      // Laser Beams (always visible for fair dodging!)
      for (const l of this.enemyBeams) {
        ctx.save();
        if (l.phase === "warn") {
          ctx.strokeStyle = l.color;
          ctx.globalAlpha = 0.55 + Math.sin(performance.now() * 0.04) * 0.35;
          ctx.lineWidth = 2;
          ctx.setLineDash([8, 6]);
        } else {
          ctx.strokeStyle = "#ffffff";
          ctx.shadowColor = l.color;
          ctx.shadowBlur = 18;
          ctx.lineWidth = 7.5;
        }
        ctx.beginPath(); ctx.moveTo(l.x, l.y); ctx.lineTo(l.ex, l.ey); ctx.stroke();
        ctx.restore();
      }

      // Popups
      for (const pop of this.popups) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, pop.life * 1.5));
        ctx.font = "800 13px 'JetBrains Mono', ui-monospace, monospace";
        ctx.textAlign = "center";
        ctx.fillStyle = "#000";
        ctx.fillText(pop.text, pop.x + 1, pop.y + 1);
        ctx.fillStyle = pop.color;
        ctx.fillText(pop.text, pop.x, pop.y);
        ctx.restore();
      }

      // Dedicated Boss Health Bar across top of arena!
      const boss = this.enemies.find((e) => e.isBoss);
      if (boss) {
        const bw = 420;
        const bx = (W - bw) / 2;
        const by = 24;
        ctx.fillStyle = "rgba(0,0,0,0.82)";
        ctx.strokeStyle = boss.color;
        ctx.lineWidth = 2;
        ctx.fillRect(bx, by, bw, 18);
        ctx.fillStyle = boss.color;
        ctx.fillRect(bx + 2, by + 2, Math.max(0, (bw - 4) * (boss.hp / boss.maxHp)), 14);
        ctx.strokeRect(bx, by, bw, 18);
        ctx.font = "800 11px 'Space Grotesk', system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillStyle = "#ffffff";
        ctx.fillText(`${boss.name}  —  ${Math.max(0, Math.round(boss.hp)).toLocaleString()} / ${boss.maxHp.toLocaleString()}`, W / 2, by + 13);
      }

      // Minimap Radar
      this.renderMinimap(ctx, biome);

      // Operator & [Q] Nova Skill Pill (bottom-left of Dungeon canvas)
      {
        const op = OPERATORS[this.player.opIdx || 0];
        ctx.save();
        ctx.fillStyle = "rgba(8, 12, 20, 0.85)";
        ctx.strokeStyle = op.col;
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.roundRect(16, H - 40, 290, 26, 8); ctx.fill(); ctx.stroke();
        ctx.font = "700 11px 'JetBrains Mono', monospace";
        ctx.textAlign = "left";
        ctx.fillStyle = "#f8fafc";
        const novaTxt = this.player.novaCd > 0 ? `[Q] Nova ${this.player.novaCd.toFixed(1)}s` : `[Q] Nova READY`;
        ctx.fillText(`${op.icon} ${op.name.trim()} [C]  •  ${novaTxt}`, 26, H - 23);
        ctx.restore();
      }

      // Damage Flash
      if (this.damageFlash > 0) {
        ctx.fillStyle = `rgba(239, 68, 68, ${(this.damageFlash * 0.3).toFixed(2)})`;
        ctx.fillRect(0, 0, W, H);
      }

      // Reticle
      ctx.save();
      ctx.strokeStyle = this.player.overchargeTimer > 0 ? "#fde047" : "#38bdf8";
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(this.mouse.x, this.mouse.y, 9, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = "#fde047";
      ctx.beginPath(); ctx.arc(this.mouse.x, this.mouse.y, 2, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      // Banner
      if (this.bannerTimer > 0 && this.banner) {
        ctx.save();
        const by = boss ? 56 : 28;
        ctx.font = "700 15px 'Space Grotesk', system-ui, sans-serif";
        ctx.textAlign = "center";
        const tw = ctx.measureText(this.banner).width + 32;
        ctx.fillStyle = "rgba(8, 12, 20, 0.9)";
        ctx.strokeStyle = "rgba(250, 204, 21, 0.65)";
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.roundRect(W / 2 - tw / 2, by, tw, 34, 17); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#fde047";
        ctx.fillText(this.banner, W / 2, by + 22);
        ctx.restore();
      }

      ctx.restore();
    }
  }

  window.CrateGame.TopDownDungeon = TopDownDungeon;
})();
