// DestructibleWorld — 1:1 port of world.py (64x64 crater floor, 8 multi-tier houses, structural collapse & debris)
(function () {
  const ARENA_HALF_SIZE = 60.0;
  const GRID_N = 64;
  const TILE_SIZE = (ARENA_HALF_SIZE * 2) / GRID_N; // 1.875m
  const SLAB_THICK = 2.4;
  const MAX_CRATER_DEPTH = -3.2;
  const STATIC_YAW = -Math.PI * 0.5;
  const INSTANCE_STRIDE = 14;

  const HOUSE_SPECS = [
    [-22, -20, 9.0, 8.0, "south", [0.76, 0.72, 0.65], [0.52, 0.18, 0.18]],
    [22, -20, 10.0, 8.0, "south", [0.68, 0.72, 0.76], [0.20, 0.25, 0.36]],
    [-24, 20, 9.5, 8.5, "north", [0.74, 0.68, 0.62], [0.46, 0.20, 0.24]],
    [24, 20, 9.0, 8.5, "north", [0.70, 0.70, 0.68], [0.22, 0.30, 0.28]],
    [-38, -2, 8.5, 10.0, "east", [0.75, 0.71, 0.63], [0.48, 0.22, 0.16]],
    [38, -2, 8.5, 10.0, "west", [0.66, 0.69, 0.73], [0.24, 0.22, 0.38]],
    [-36, -38, 10.5, 9.0, "east", [0.72, 0.67, 0.61], [0.44, 0.17, 0.20]],
    [36, -38, 10.5, 9.0, "west", [0.74, 0.74, 0.70], [0.20, 0.27, 0.35]],
  ];

  function rand(a, b) {
    return a + Math.random() * (b - a);
  }

  function pushInst(arr, x, y, z, sx, sy, sz, yaw, pitch, roll, r, g, b, a, em) {
    arr.push(x, y, z, sx, sy, sz, yaw, pitch, roll, r, g, b, a, em);
  }

  class DestructibleWorld {
    constructor() {
      this.floorHeights = new Float32Array(GRID_N * GRID_N);
      this.floorColors = new Float32Array(GRID_N * GRID_N * 3);
      this.floorInstanceData = new Float32Array(GRID_N * GRID_N * INSTANCE_STRIDE);
      this.floorDirty = true;

      this.blocks = [];
      this.debris = [];
      this.houseInitialCounts = new Array(HOUSE_SPECS.length).fill(0);
      this.houseDestroyedFlags = new Array(HOUSE_SPECS.length).fill(false);
      this.housesDestroyedCount = 0;
      this.damagedHousesPending = new Set();

      this.resetWorld();
    }

    resetWorld() {
      this.blocks.length = 0;
      this.debris.length = 0;
      this.damagedHousesPending.clear();
      this.houseInitialCounts.fill(0);
      this.houseDestroyedFlags.fill(false);
      this.housesDestroyedCount = 0;

      for (let gz = 0; gz < GRID_N; gz++) {
        for (let gx = 0; gx < GRID_N; gx++) {
          const idx = gz * GRID_N + gx;
          this.floorHeights[idx] = 0.0;
          const wx = -ARENA_HALF_SIZE + (gx + 0.5) * TILE_SIZE;
          const wz = -ARENA_HALF_SIZE + (gz + 0.5) * TILE_SIZE;
          const checker = ((gx + gz) & 1) * 0.022;
          let r, g, b;
          if (Math.abs(wx) < 5.6 || Math.abs(wz) < 5.6) {
            r = 0.19 + checker;
            g = 0.21 + checker;
            b = 0.26 + checker;
          } else {
            const fade = 1.04 - 0.22 * Math.min(1.0, Math.hypot(wx, wz) / 81.0);
            r = (0.23 + checker) * fade;
            g = (0.26 + checker) * fade;
            b = (0.31 + checker) * fade;
          }
          this.floorColors[idx * 3] = r;
          this.floorColors[idx * 3 + 1] = g;
          this.floorColors[idx * 3 + 2] = b;
        }
      }
      this._rebuildFloorBuffer();

      for (let hid = 0; hid < HOUSE_SPECS.length; hid++) {
        this._buildHouse(hid, ...HOUSE_SPECS[hid]);
      }
    }

    _rebuildFloorBuffer() {
      const drawW = TILE_SIZE * 0.992;
      let o = 0;
      const d = this.floorInstanceData;
      for (let gz = 0; gz < GRID_N; gz++) {
        const wz = -ARENA_HALF_SIZE + (gz + 0.5) * TILE_SIZE;
        for (let gx = 0; gx < GRID_N; gx++) {
          const idx = gz * GRID_N + gx;
          const wx = -ARENA_HALF_SIZE + (gx + 0.5) * TILE_SIZE;
          const h = this.floorHeights[idx];
          d[o++] = wx;
          d[o++] = h - SLAB_THICK * 0.5;
          d[o++] = wz;
          d[o++] = drawW;
          d[o++] = SLAB_THICK;
          d[o++] = drawW;
          d[o++] = STATIC_YAW;
          d[o++] = 0;
          d[o++] = 0;
          d[o++] = this.floorColors[idx * 3];
          d[o++] = this.floorColors[idx * 3 + 1];
          d[o++] = this.floorColors[idx * 3 + 2];
          d[o++] = 1.0;
          d[o++] = 0.0;
        }
      }
      this.floorDirty = true;
    }

    _addBlock(x, y, z, sx, sy, sz, col, hp, houseId, tier) {
      this.blocks.push({
        x, y, z, sx, sy, sz,
        r: col[0], g: col[1], b: col[2],
        hp, maxHp: hp, houseId, tier, alive: true
      });
      this.houseInitialCounts[houseId]++;
    }

    _buildHouse(hid, cx, cz, w, d, doorSide, wallCol, roofCol) {
      const wt = 0.48;
      const hx = w * 0.5, hz = d * 0.5;
      const tiers = [
        [0.55, 1.10],
        [1.70, 1.20],
        [2.85, 1.10],
      ];
      const wood = [0.26, 0.17, 0.11];
      const stone = [0.34, 0.35, 0.38];

      // Corner posts
      for (let t = 0; t < 3; t++) {
        const [cy, sy] = tiers[t];
        const col = t === 0 ? stone : wood;
        for (const sxSign of [-1, 1]) {
          for (const szSign of [-1, 1]) {
            this._addBlock(
              cx + sxSign * (hx - wt * 0.5),
              cy,
              cz + szSign * (hz - wt * 0.5),
              0.5376, sy, 0.5376,
              col, 45, hid, t
            );
          }
        }
      }

      // North & South walls
      const segW = (w - 2 * wt) / 5;
      for (const [sideName, zPos] of [["north", cz - hz + wt * 0.5], ["south", cz + hz - wt * 0.5]]) {
        for (let t = 0; t < 3; t++) {
          const [cy, sy] = tiers[t];
          for (let i = 0; i < 5; i++) {
            if (sideName === doorSide && i === 2 && (t === 0 || t === 1)) continue;
            if (t === 1 && (i === 1 || i === 3)) continue;
            let col = wallCol;
            if (t === 0 && i % 2 === 0) col = stone;
            if (sideName === doorSide && i === 2 && t === 2) col = wood;
            const bx = cx - hx + wt + (i + 0.5) * segW;
            this._addBlock(bx, cy, zPos, segW * 0.98, sy, wt, col, 32, hid, t);
          }
        }
      }

      // West & East walls
      const segD = (d - 2 * wt) / 5;
      for (const [sideName, xPos] of [["west", cx - hx + wt * 0.5], ["east", cx + hx - wt * 0.5]]) {
        for (let t = 0; t < 3; t++) {
          const [cy, sy] = tiers[t];
          for (let i = 0; i < 5; i++) {
            if (sideName === doorSide && i === 2 && (t === 0 || t === 1)) continue;
            if (t === 1 && (i === 1 || i === 3)) continue;
            let col = wallCol;
            if (sideName === doorSide && i === 2 && t === 2) col = wood;
            const bz = cz - hz + wt + (i + 0.5) * segD;
            this._addBlock(xPos, cy, bz, wt, sy, segD * 0.98, col, 32, hid, t);
          }
        }
      }

      // 3-Layer Stepped Roof
      const roofLayers = [
        [3.62, 0.38, w + 1.1, d + 1.1, 3, 3],
        [4.08, 0.42, w * 0.74, d * 0.74, 2, 2],
        [4.54, 0.42, w * 0.42, d * 0.38, 2, 1],
      ];
      for (let L = 0; L < roofLayers.length; L++) {
        const [ry, rth, rw, rd, nx, nz] = roofLayers[L];
        const shade = 1 - 0.08 * L;
        const rCol = [roofCol[0] * shade, roofCol[1] * shade, roofCol[2] * shade];
        const subW = rw / nx, subD = rd / nz;
        for (let ix = 0; ix < nx; ix++) {
          for (let iz = 0; iz < nz; iz++) {
            const bx = cx - rw * 0.5 + (ix + 0.5) * subW;
            const bz = cz - rd * 0.5 + (iz + 0.5) * subD;
            this._addBlock(bx, ry, bz, subW * 0.99, rth, subD * 0.99, rCol, 28, hid, 3 + L);
          }
        }
      }
    }

    getFloorHeight(x, z) {
      const gx = Math.max(0, Math.min(GRID_N - 1, Math.floor((x + ARENA_HALF_SIZE) / TILE_SIZE)));
      const gz = Math.max(0, Math.min(GRID_N - 1, Math.floor((z + ARENA_HALF_SIZE) / TILE_SIZE)));
      return this.floorHeights[gz * GRID_N + gx];
    }

    carveFloor(cx, cz, radius, maxDepth, scorchRGB = [0.16, 0.14, 0.18], spawnChunks = true, impulseY = 9.0) {
      const minGx = Math.max(0, Math.floor((cx - radius + ARENA_HALF_SIZE) / TILE_SIZE));
      const maxGx = Math.min(GRID_N - 1, Math.floor((cx + radius + ARENA_HALF_SIZE) / TILE_SIZE));
      const minGz = Math.max(0, Math.floor((cz - radius + ARENA_HALF_SIZE) / TILE_SIZE));
      const maxGz = Math.min(GRID_N - 1, Math.floor((cz + radius + ARENA_HALF_SIZE) / TILE_SIZE));
      let changed = false;

      for (let gz = minGz; gz <= maxGz; gz++) {
        const wz = -ARENA_HALF_SIZE + (gz + 0.5) * TILE_SIZE;
        for (let gx = minGx; gx <= maxGx; gx++) {
          const wx = -ARENA_HALF_SIZE + (gx + 0.5) * TILE_SIZE;
          const d = Math.hypot(wx - cx, wz - cz);
          if (d >= radius) continue;
          const idx = gz * GRID_N + gx;
          const old = this.floorHeights[idx];
          const target = Math.max(
            MAX_CRATER_DEPTH,
            Math.min(old, -Math.abs(maxDepth) * Math.pow(1.0 - d / radius, 0.75))
          );
          if (target < old - 0.06) {
            const drop = old - target;
            this.floorHeights[idx] = target;
            const mix = 0.48 * Math.min(1.0, Math.abs(target) / 1.8);
            const cOff = idx * 3;
            this.floorColors[cOff] = this.floorColors[cOff] * (1 - mix) + scorchRGB[0] * mix;
            this.floorColors[cOff + 1] = this.floorColors[cOff + 1] * (1 - mix) + scorchRGB[1] * mix;
            this.floorColors[cOff + 2] = this.floorColors[cOff + 2] * (1 - mix) + scorchRGB[2] * mix;
            changed = true;

            if (spawnChunks && drop > 0.2 && this.debris.length < 950 && Math.random() < 0.48) {
              const cs = rand(0.24, 0.52);
              const ang = Math.atan2(wz - cz, wx - cx) + rand(-0.45, 0.45);
              const spd = rand(2.5, 9.5);
              const life = rand(0.8, 1.7);
              this.debris.push({
                x: wx, y: old + 0.2, z: wz,
                vx: Math.cos(ang) * spd, vy: rand(3.5, impulseY), vz: Math.sin(ang) * spd,
                sx: cs, sy: cs * 0.65, sz: cs,
                yaw: rand(0, 6.28), pitch: rand(-1, 1), roll: rand(-1, 1),
                vyaw: rand(-7, 7), vpitch: rand(-7, 7), vroll: rand(-7, 7),
                r: 0.24, g: 0.25, b: 0.29, a: 1.0,
                additive: false, grav: 22.0, age: 0, life
              });
            }
          }
        }
      }
      if (changed) this._rebuildFloorBuffer();
      return changed;
    }

    damageHousesSphere(cx, cy, cz, radius, dmg, mode = "repel", dirVec = [0, 0, 1], accentColor = [0.78, 0.25, 1.0, 0.92]) {
      let broken = 0;
      for (let i = 0; i < this.blocks.length; i++) {
        const b = this.blocks[i];
        if (!b.alive) continue;
        const dx = b.x - cx, dy = b.y - cy, dz = b.z - cz;
        const d = Math.hypot(dx, dy, dz);
        if (d > radius) continue;
        b.hp -= dmg * (1.0 - 0.65 * (d / Math.max(0.01, radius)));
        if (b.hp <= 0) {
          b.alive = false;
          broken++;
          this.damagedHousesPending.add(b.houseId);
          this._spawnBlockDebris(b, cx, cy, cz, mode, dirVec, accentColor);
        }
      }
      return broken;
    }

    _spawnBlockDebris(b, cx, cy, cz, mode, dirVec, accentColor) {
      if (this.debris.length > 1200) return;
      const n = mode === "erase" ? 4 : 3;
      for (let k = 0; k < n; k++) {
        const cs = rand(0.22, 0.48);
        let vx = 0, vy = 0, vz = 0, grav = 22.0, life = rand(0.9, 1.7), additive = false;
        let cr = b.r, cg = b.g, cb = b.b, ca = 1.0;

        if (mode === "attract") {
          const dx = cx - b.x, dy = cy - b.y, dz = cz - b.z;
          const dl = Math.max(0.1, Math.hypot(dx, dy, dz));
          const sp = rand(7, 14);
          vx = (dx / dl) * sp;
          vy = (dy / dl) * rand(5, 10) + rand(1.5, 4.5);
          vz = (dz / dl) * sp;
          grav = 12.0;
          life = rand(0.7, 1.4);
        } else if (mode === "erase") {
          const sp = rand(5, 14);
          vx = dirVec[0] * sp + rand(-5, 5);
          vy = rand(2, 9);
          vz = dirVec[2] * sp + rand(-5, 5);
          if (k % 2 === 0) {
            additive = true;
            cr = accentColor[0]; cg = accentColor[1]; cb = accentColor[2]; ca = accentColor[3] ?? 0.92;
            grav = 5.0;
            life = rand(0.35, 0.75);
          } else {
            grav = 20.0;
            life = rand(0.8, 1.5);
          }
        } else if (mode === "collapse") {
          const ang = rand(0, Math.PI * 2);
          const sp = rand(1.5, 4.5);
          vx = Math.cos(ang) * sp;
          vy = rand(-1.0, 2.5);
          vz = Math.sin(ang) * sp;
          grav = 23.0;
          life = rand(0.9, 1.7);
        } else {
          // repel
          const dx = b.x - cx, dy = b.y - cy, dz = b.z - cz;
          const dl = Math.max(0.1, Math.hypot(dx, dy, dz));
          const sp = rand(6, 17);
          vx = (dx / dl) * sp + rand(-3, 3);
          vy = Math.max(2, (dy / dl) * sp) + rand(3, 9.5);
          vz = (dz / dl) * sp + rand(-3, 3);
          grav = 23.0;
          life = rand(1.0, 2.1);
        }

        this.debris.push({
          x: b.x + rand(-0.2, 0.2), y: b.y + rand(-0.15, 0.15), z: b.z + rand(-0.2, 0.2),
          vx, vy, vz,
          sx: 1.15 * cs, sy: 0.75 * cs, sz: cs,
          yaw: rand(0, 6.28), pitch: rand(-1, 1), roll: rand(-1, 1),
          vyaw: rand(-8, 8), vpitch: rand(-8, 8), vroll: rand(-8, 8),
          r: cr, g: cg, b: cb, a: ca,
          additive, grav, age: 0, life
        });
      }
    }

    _runStructuralCollapse(hid) {
      let collapsedAny = true;
      while (collapsedAny) {
        collapsedAny = false;
        for (let i = 0; i < this.blocks.length; i++) {
          const b = this.blocks[i];
          if (!b.alive || b.houseId !== hid || b.tier < 1) continue;
          let supported = false;
          for (let j = 0; j < this.blocks.length; j++) {
            const sb = this.blocks[j];
            if (!sb.alive || sb.houseId !== hid || sb.tier >= b.tier || sb.y >= b.y) continue;
            if (Math.abs(b.x - sb.x) <= b.sx * 0.75 + 0.75 && Math.abs(b.z - sb.z) <= b.sz * 0.75 + 0.75) {
              supported = true;
              break;
            }
          }
          if (!supported) {
            b.alive = false;
            collapsedAny = true;
            this._spawnBlockDebris(b, b.x, b.y - 1, b.z, "collapse", [0, 0, 1], [0.78, 0.25, 1, 0.9]);
          }
        }
      }

      if (!this.houseDestroyedFlags[hid]) {
        let aliveCount = 0;
        for (let i = 0; i < this.blocks.length; i++) {
          if (this.blocks[i].houseId === hid && this.blocks[i].alive) aliveCount++;
        }
        if (aliveCount <= this.houseInitialCounts[hid] * 0.38) {
          this.houseDestroyedFlags[hid] = true;
          this.housesDestroyedCount++;
        }
      }
    }

    update(dt, infinityActive = false, infX = 0, infY = 0, infZ = 0) {
      if (this.damagedHousesPending.size > 0) {
        for (const hid of this.damagedHousesPending) {
          this._runStructuralCollapse(hid);
        }
        this.damagedHousesPending.clear();
      }

      for (let i = this.debris.length - 1; i >= 0; i--) {
        const c = this.debris[i];
        let ldt = dt;
        if (infinityActive) {
          const d = Math.hypot(c.x - infX, c.y - infY, c.z - infZ);
          if (d < 5.2) {
            const u = Math.max(0, (d - 1.2) / (5.2 - 1.2));
            ldt *= Math.max(0.03, u * u * u);
          }
        }
        c.age += ldt;
        if (c.age >= c.life) {
          this.debris.splice(i, 1);
          continue;
        }
        c.vy -= c.grav * ldt;
        c.x += c.vx * ldt;
        c.y += c.vy * ldt;
        c.z += c.vz * ldt;
        c.yaw += c.vyaw * ldt;
        c.pitch += c.vpitch * ldt;
        c.roll += c.vroll * ldt;

        const fl = this.getFloorHeight(c.x, c.z) + c.sy * 0.5;
        if (c.y < fl) {
          c.y = fl;
          c.vy = Math.abs(c.vy) * 0.28;
          c.vx *= 0.72;
          c.vz *= 0.72;
          c.vyaw *= 0.65;
          c.vpitch *= 0.55;
          c.vroll *= 0.55;
        }
      }
    }

    resolveHorizontalCollision(x, feetY, headY, z, r) {
      let support = this.getFloorHeight(x, z);
      let px = x, pz = z;

      for (let i = 0; i < this.blocks.length; i++) {
        const b = this.blocks[i];
        if (!b.alive) continue;
        const hbx = b.sx * 0.5, hbz = b.sz * 0.5;
        const top = b.y + b.sy * 0.5, bot = b.y - b.sy * 0.5;

        if (Math.abs(px - b.x) <= hbx + r * 0.6 && Math.abs(pz - b.z) <= hbz + r * 0.6) {
          if (top <= feetY + 0.38 && top > support) {
            support = top;
          }
        }

        if (headY > bot + 0.12 && feetY < top - 0.32) {
          const cx = Math.max(b.x - hbx, Math.min(b.x + hbx, px));
          const cz = Math.max(b.z - hbz, Math.min(b.z + hbz, pz));
          const dx = px - cx, dz = pz - cz;
          const d2 = dx * dx + dz * dz;
          if (d2 < r * r) {
            if (d2 > 1e-8) {
              const d = Math.sqrt(d2);
              const ov = r - d;
              px += (dx / d) * ov;
              pz += (dz / d) * ov;
            } else {
              const penX = hbx + r - Math.abs(px - b.x);
              const penZ = hbz + r - Math.abs(pz - b.z);
              if (penX < penZ) px += (px >= b.x ? 1 : -1) * penX;
              else pz += (pz >= b.z ? 1 : -1) * penZ;
            }
          }
        }
      }
      const lim = ARENA_HALF_SIZE - 1.2;
      px = Math.max(-lim, Math.min(lim, px));
      pz = Math.max(-lim, Math.min(lim, pz));
      return { x: px, z: pz, support };
    }

    appendToBuffers(opaqueCubes, additiveCubes) {
      // Under-plate slab
      pushInst(opaqueCubes, 0, -4.1, 0, 123.6, 1.2, 123.6, STATIC_YAW, 0, 0, 0.08, 0.07, 0.11, 1.0, 0.0);

      for (let i = 0; i < this.blocks.length; i++) {
        const b = this.blocks[i];
        if (!b.alive) continue;
        pushInst(opaqueCubes, b.x, b.y, b.z, b.sx, b.sy, b.sz, STATIC_YAW, 0, 0, b.r, b.g, b.b, 1.0, 0.0);
      }

      for (let i = 0; i < this.debris.length; i++) {
        const c = this.debris[i];
        const rem = Math.max(0, 1 - c.age / c.life);
        if (c.additive) {
          const sc = 0.4 + 0.6 * rem;
          pushInst(
            additiveCubes,
            c.x, c.y, c.z,
            c.sx * sc, c.sy * sc, c.sz * sc,
            c.yaw, c.pitch, c.roll,
            c.r, c.g, c.b, c.a * rem, 1.0
          );
        } else {
          const sc = rem < 0.25 ? rem / 0.25 : 1.0;
          pushInst(
            opaqueCubes,
            c.x, c.y, c.z,
            c.sx * sc, c.sy * sc, c.sz * sc,
            c.yaw, c.pitch, c.roll,
            c.r, c.g, c.b, 1.0, 0.0
          );
        }
      }
    }
  }

  window.JJKWorld = {
    ARENA_HALF_SIZE,
    GRID_N,
    INSTANCE_STRIDE,
    STATIC_YAW,
    HOUSE_COUNT: HOUSE_SPECS.length,
    DestructibleWorld,
    pushInst,
  };
})();
