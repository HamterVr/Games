import array
import math
import random

ARENA_HALF_SIZE = 60.0
FLOOR_GRID_N = 64
FLOOR_TILE_SIZE = (ARENA_HALF_SIZE * 2.0) / FLOOR_GRID_N  # 1.875m per tile
FLOOR_SLAB_THICKNESS = 2.4
MAX_CRATER_DEPTH = -3.2
INSTANCE_STRIDE = 14  # x, y, z, sx, sy, sz, yaw, pitch, roll, r, g, b, a, emissive


class HouseBlock:
    """Single destructible structural element of a 3D house."""

    __slots__ = (
        "x",
        "y",
        "z",
        "sx",
        "sy",
        "sz",
        "color",
        "hp",
        "house_id",
        "tier",
        "alive",
    )

    def __init__(self, x, y, z, sx, sy, sz, color, hp, house_id, tier):
        self.x = x
        self.y = y
        self.z = z
        self.sx = sx
        self.sy = sy
        self.sz = sz
        self.color = color
        self.hp = hp
        self.house_id = house_id
        self.tier = tier
        self.alive = True


class DebrisChunk:
    """Flying 3D physics debris with full 3-axis tumbling rotation."""

    __slots__ = (
        "x",
        "y",
        "z",
        "vx",
        "vy",
        "vz",
        "sx",
        "sy",
        "sz",
        "yaw",
        "pitch",
        "roll",
        "spin_y",
        "spin_p",
        "color",
        "emissive",
        "life",
        "max_life",
        "additive",
        "gravity",
    )

    def __init__(
        self,
        x,
        y,
        z,
        vx,
        vy,
        vz,
        sx,
        sy,
        sz,
        yaw,
        spin_y,
        color,
        life,
        pitch=0.0,
        roll=0.0,
        spin_p=0.0,
        emissive=0.0,
        additive=False,
        gravity=22.0,
    ):
        self.x = x
        self.y = y
        self.z = z
        self.vx = vx
        self.vy = vy
        self.vz = vz
        self.sx = sx
        self.sy = sy
        self.sz = sz
        self.yaw = yaw
        self.pitch = pitch
        self.roll = roll
        self.spin_y = spin_y
        self.spin_p = spin_p
        self.color = color
        self.emissive = emissive
        self.life = life
        self.max_life = life
        self.additive = additive
        self.gravity = gravity


class DestructibleWorld:
    """Manages the 3D destructible tile floor, destructible houses, and tumbling rubble."""

    def __init__(self, rng: random.Random):
        self.rng = rng
        self.grid_n = FLOOR_GRID_N
        self.tile_size = FLOOR_TILE_SIZE

        self.heights = [0.0] * (self.grid_n * self.grid_n)
        self.floor_instances = array.array(
            "f", [0.0] * (self.grid_n * self.grid_n * INSTANCE_STRIDE)
        )
        self.floor_dirty = True

        self.blocks: list[HouseBlock] = []
        self.house_initial_counts: dict[int, int] = {}
        self.house_destroyed_flags: set[int] = set()
        self.houses_destroyed_count = 0

        self.debris: list[DebrisChunk] = []
        self._pending_collapse_houses: set[int] = set()

        self.reset_world()

    def reset_world(self):
        n = self.grid_n
        ts = self.tile_size
        half = ARENA_HALF_SIZE
        inst = self.floor_instances

        for gz in range(n):
            wz = -half + (gz + 0.5) * ts
            for gx in range(n):
                wx = -half + (gx + 0.5) * ts
                idx = gz * n + gx
                self.heights[idx] = 0.0

                checker = ((gx + gz) & 1) * 0.022
                dist_norm = min(1.0, math.hypot(wx, wz) / (half * 1.35))
                is_road = abs(wx) < 5.6 or abs(wz) < 5.6
                if is_road:
                    r, g, b = 0.19 + checker, 0.21 + checker, 0.26 + checker
                else:
                    fade = 1.04 - 0.22 * dist_norm
                    r = (0.23 + checker) * fade
                    g = (0.26 + checker) * fade
                    b = (0.31 + checker) * fade

                base = idx * INSTANCE_STRIDE
                inst[base + 0] = wx
                inst[base + 1] = -FLOOR_SLAB_THICKNESS * 0.5
                inst[base + 2] = wz
                inst[base + 3] = ts * 0.992
                inst[base + 4] = FLOOR_SLAB_THICKNESS
                inst[base + 5] = ts * 0.992
                inst[base + 6] = -math.pi * 0.5
                inst[base + 7] = 0.0
                inst[base + 8] = 0.0
                inst[base + 9] = r
                inst[base + 10] = g
                inst[base + 11] = b
                inst[base + 12] = 1.0
                inst[base + 13] = 0.0

        self.floor_dirty = True
        self.blocks.clear()
        self.house_initial_counts.clear()
        self.house_destroyed_flags.clear()
        self.houses_destroyed_count = 0
        self.debris.clear()
        self._pending_collapse_houses.clear()

        self._build_town()

    def _build_town(self):
        house_specs = [
            (-22.0, -20.0, 9.0, 8.0, "south", (0.76, 0.72, 0.65), (0.52, 0.18, 0.18)),
            (22.0, -20.0, 10.0, 8.0, "south", (0.68, 0.72, 0.76), (0.20, 0.25, 0.36)),
            (-24.0, 20.0, 9.5, 8.5, "north", (0.74, 0.68, 0.62), (0.46, 0.20, 0.24)),
            (24.0, 20.0, 9.0, 8.5, "north", (0.70, 0.70, 0.68), (0.22, 0.30, 0.28)),
            (-38.0, -2.0, 8.5, 10.0, "east", (0.75, 0.71, 0.63), (0.48, 0.22, 0.16)),
            (38.0, -2.0, 8.5, 10.0, "west", (0.66, 0.69, 0.73), (0.24, 0.22, 0.38)),
            (-36.0, -38.0, 10.5, 9.0, "east", (0.72, 0.67, 0.61), (0.44, 0.17, 0.20)),
            (36.0, -38.0, 10.5, 9.0, "west", (0.74, 0.74, 0.70), (0.20, 0.27, 0.35)),
        ]
        for hid, (cx, cz, w, d, door_side, wall_rgb, roof_rgb) in enumerate(house_specs):
            self._build_single_house(hid, cx, cz, w, d, door_side, wall_rgb, roof_rgb)

    def _build_single_house(self, hid, cx, cz, w, d, door_side, wall_rgb, roof_rgb):
        start_len = len(self.blocks)
        wall_col = (*wall_rgb, 1.0)
        wood_col = (0.26, 0.17, 0.11, 1.0)
        stone_col = (0.34, 0.35, 0.38, 1.0)
        roof_col = (*roof_rgb, 1.0)

        wt = 0.48
        tier_heights = [(0.55, 1.10, 0), (1.70, 1.20, 1), (2.85, 1.10, 2)]
        hx, hz = w * 0.5, d * 0.5

        for px in (cx - hx + wt * 0.5, cx + hx - wt * 0.5):
            for pz in (cz - hz + wt * 0.5, cz + hz - wt * 0.5):
                for cy, sy, tier in tier_heights:
                    col = stone_col if tier == 0 else wood_col
                    self.blocks.append(
                        HouseBlock(px, cy, pz, wt * 1.12, sy, wt * 1.12, col, 45.0, hid, tier)
                    )

        n_seg = 5
        seg_w = (w - 2.0 * wt) / n_seg
        for side_name, wz in (("north", cz - hz + wt * 0.5), ("south", cz + hz - wt * 0.5)):
            for s_idx in range(n_seg):
                sx_center = (cx - hx + wt) + (s_idx + 0.5) * seg_w
                for cy, sy, tier in tier_heights:
                    if side_name == door_side and s_idx == 2 and tier in (0, 1):
                        continue
                    if s_idx in (1, 3) and tier == 1:
                        continue
                    col = stone_col if tier == 0 and s_idx % 2 == 0 else wall_col
                    if tier == 2 and s_idx == 2 and side_name == door_side:
                        col = wood_col
                    self.blocks.append(
                        HouseBlock(sx_center, cy, wz, seg_w * 0.98, sy, wt, col, 32.0, hid, tier)
                    )

        seg_d = (d - 2.0 * wt) / n_seg
        for side_name, wx in (("west", cx - hx + wt * 0.5), ("east", cx + hx - wt * 0.5)):
            for s_idx in range(n_seg):
                sz_center = (cz - hz + wt) + (s_idx + 0.5) * seg_d
                for cy, sy, tier in tier_heights:
                    if side_name == door_side and s_idx == 2 and tier in (0, 1):
                        continue
                    if s_idx in (1, 3) and tier == 1:
                        continue
                    col = wood_col if (tier == 2 and s_idx == 2 and side_name == door_side) else wall_col
                    self.blocks.append(
                        HouseBlock(wx, cy, sz_center, wt, sy, seg_d * 0.98, col, 32.0, hid, tier)
                    )

        roof_layers = [
            (3.62, 0.38, w + 1.1, d + 1.1, 3, 3),
            (4.08, 0.42, w * 0.74, d * 0.74, 2, 2),
            (4.54, 0.42, w * 0.42, d * 0.38, 2, 1),
        ]
        for layer_idx, (ry, rsy, rw, rd, nx, nz) in enumerate(roof_layers):
            sub_w, sub_d = rw / nx, rd / nz
            tier_num = 3 + layer_idx
            shade = 1.0 - layer_idx * 0.08
            r_col = (roof_col[0] * shade, roof_col[1] * shade, roof_col[2] * shade, 1.0)
            for ix in range(nx):
                rx = cx - rw * 0.5 + (ix + 0.5) * sub_w
                for iz in range(nz):
                    rz = cz - rd * 0.5 + (iz + 0.5) * sub_d
                    self.blocks.append(
                        HouseBlock(rx, ry, rz, sub_w * 0.99, rsy, sub_d * 0.99, r_col, 28.0, hid, tier_num)
                    )

        self.house_initial_counts[hid] = len(self.blocks) - start_len

    def get_floor_height(self, x: float, z: float) -> float:
        gx = int((x + ARENA_HALF_SIZE) / self.tile_size)
        gz = int((z + ARENA_HALF_SIZE) / self.tile_size)
        if 0 <= gx < self.grid_n and 0 <= gz < self.grid_n:
            return self.heights[gz * self.grid_n + gx]
        return 0.0

    def carve_floor(
        self,
        cx: float,
        cz: float,
        radius: float,
        max_depth: float,
        scorch_rgb=(0.18, 0.11, 0.24),
        spawn_chunks: bool = True,
        impulse_y: float = 9.0,
    ) -> bool:
        n = self.grid_n
        ts = self.tile_size
        half = ARENA_HALF_SIZE

        gx_min = max(0, int((cx - radius + half) / ts))
        gx_max = min(n - 1, int((cx + radius + half) / ts))
        gz_min = max(0, int((cz - radius + half) / ts))
        gz_max = min(n - 1, int((cz + radius + half) / ts))

        r2 = radius * radius
        inst = self.floor_instances
        modified = False
        rng = self.rng

        for gz in range(gz_min, gz_max + 1):
            wz = -half + (gz + 0.5) * ts
            dz = wz - cz
            for gx in range(gx_min, gx_max + 1):
                wx = -half + (gx + 0.5) * ts
                dx = wx - cx
                d2 = dx * dx + dz * dz
                if d2 > r2:
                    continue

                falloff = 1.0 - math.sqrt(d2) / radius
                delta = -abs(max_depth) * (falloff ** 0.75)
                idx = gz * n + gx
                old_h = self.heights[idx]
                target_h = max(MAX_CRATER_DEPTH, min(old_h, delta))

                if target_h < old_h - 0.06:
                    drop = old_h - target_h
                    self.heights[idx] = target_h
                    base = idx * INSTANCE_STRIDE
                    inst[base + 1] = target_h - FLOOR_SLAB_THICKNESS * 0.5

                    scorch_amt = min(1.0, abs(target_h) / 1.8)
                    inst[base + 9] = inst[base + 9] * (1.0 - 0.48 * scorch_amt) + scorch_rgb[0] * 0.48 * scorch_amt
                    inst[base + 10] = inst[base + 10] * (1.0 - 0.48 * scorch_amt) + scorch_rgb[1] * 0.48 * scorch_amt
                    inst[base + 11] = inst[base + 11] * (1.0 - 0.48 * scorch_amt) + scorch_rgb[2] * 0.48 * scorch_amt
                    modified = True

                    if spawn_chunks and drop > 0.20 and len(self.debris) < 950 and rng.random() < 0.48:
                        ang = math.atan2(dz, dx) if d2 > 0.01 else rng.uniform(0.0, math.tau)
                        out_spd = rng.uniform(2.5, 9.5)
                        cs = rng.uniform(0.24, 0.52)
                        self.debris.append(
                            DebrisChunk(
                                wx + rng.uniform(-0.4, 0.4),
                                old_h + 0.2,
                                wz + rng.uniform(-0.4, 0.4),
                                math.cos(ang) * out_spd,
                                rng.uniform(3.5, impulse_y),
                                math.sin(ang) * out_spd,
                                cs,
                                cs * 0.65,
                                cs,
                                rng.uniform(0.0, math.tau),
                                rng.uniform(-7.0, 7.0),
                                (0.24, 0.25, 0.29, 1.0),
                                rng.uniform(0.8, 1.7),
                                pitch=rng.uniform(-0.8, 0.8),
                                spin_p=rng.uniform(-7.0, 7.0),
                            )
                        )

        if modified:
            self.floor_dirty = True
        return modified

    def damage_houses_sphere(
        self,
        cx: float,
        cy: float,
        cz: float,
        radius: float,
        damage: float,
        mode: str = "repel",
        dir_vec=(0.0, 0.0, 0.0),
        accent_color=(0.78, 0.25, 1.0, 0.92),
    ) -> int:
        r2 = radius * radius
        broken = 0
        rng = self.rng

        for blk in self.blocks:
            if not blk.alive:
                continue
            dx, dy, dz = blk.x - cx, blk.y - cy, blk.z - cz
            d2 = dx * dx + dy * dy + dz * dz
            if d2 > r2:
                continue

            falloff = 1.0 - (math.sqrt(d2) / radius) * 0.65
            blk.hp -= damage * falloff
            if blk.hp <= 0.0:
                blk.alive = False
                broken += 1
                self._pending_collapse_houses.add(blk.house_id)
                self._spawn_block_debris(blk, cx, cy, cz, mode, dir_vec, accent_color, rng)

        return broken

    def _spawn_block_debris(
        self, blk: HouseBlock, cx, cy, cz, mode: str, dir_vec, accent_color, rng: random.Random
    ):
        if len(self.debris) > 1200:
            return
        dx, dy, dz = blk.x - cx, blk.y - cy, blk.z - cz
        dist = max(0.2, math.sqrt(dx * dx + dy * dy + dz * dz))
        nx, ny, nz = dx / dist, dy / dist, dz / dist

        n_chunks = 3 if mode != "erase" else 4
        for i in range(n_chunks):
            if mode == "attract":
                vx = -nx * rng.uniform(7.0, 14.0) + rng.uniform(-2.5, 2.5)
                vy = -ny * rng.uniform(5.0, 10.0) + rng.uniform(1.5, 4.5)
                vz = -nz * rng.uniform(7.0, 14.0) + rng.uniform(-2.5, 2.5)
                col, emissive, additive, grav, life = blk.color, 0.0, False, 12.0, rng.uniform(0.7, 1.4)
            elif mode == "erase":
                vx = dir_vec[0] * rng.uniform(5.0, 14.0) + rng.uniform(-5.0, 5.0)
                vy = rng.uniform(2.0, 9.0)
                vz = dir_vec[2] * rng.uniform(5.0, 14.0) + rng.uniform(-5.0, 5.0)
                if i % 2 == 0:
                    col, emissive, additive, grav, life = accent_color, 1.0, True, 5.0, rng.uniform(0.35, 0.75)
                else:
                    col, emissive, additive, grav, life = blk.color, 0.0, False, 20.0, rng.uniform(0.8, 1.5)
            else:
                spd = rng.uniform(6.0, 17.0) if mode == "repel" else rng.uniform(1.5, 4.5)
                vx = nx * spd + rng.uniform(-3.0, 3.0)
                vy = max(2.0, ny * spd) + rng.uniform(3.0, 9.5) if mode == "repel" else rng.uniform(-1.0, 2.5)
                vz = nz * spd + rng.uniform(-3.0, 3.0)
                col, emissive, additive, grav, life = blk.color, 0.0, False, 23.0, rng.uniform(1.0, 2.1)

            cs = rng.uniform(0.22, 0.48)
            self.debris.append(
                DebrisChunk(
                    blk.x + rng.uniform(-0.25, 0.25),
                    blk.y + rng.uniform(-0.2, 0.2),
                    blk.z + rng.uniform(-0.25, 0.25),
                    vx,
                    vy,
                    vz,
                    cs * 1.15,
                    cs * 0.75,
                    cs,
                    rng.uniform(0.0, math.tau),
                    rng.uniform(-8.0, 8.0),
                    col,
                    life,
                    pitch=rng.uniform(-1.0, 1.0),
                    roll=rng.uniform(-1.0, 1.0),
                    spin_p=rng.uniform(-8.0, 8.0),
                    emissive=emissive,
                    additive=additive,
                    gravity=grav,
                )
            )

    def _process_structural_collapse(self):
        if not self._pending_collapse_houses:
            return
        houses_to_check = list(self._pending_collapse_houses)
        self._pending_collapse_houses.clear()

        for hid in houses_to_check:
            house_blks = [b for b in self.blocks if b.alive and b.house_id == hid]
            alive_count = len(house_blks)

            by_tier: dict[int, list[HouseBlock]] = {}
            for b in house_blks:
                by_tier.setdefault(b.tier, []).append(b)

            for tier in sorted(by_tier.keys()):
                if tier == 0:
                    continue
                lower_blks = []
                for lt in range(tier):
                    lower_blks.extend(by_tier.get(lt, ()))

                surviving_tier: list[HouseBlock] = []
                for ub in by_tier[tier]:
                    supported = False
                    reach_x, reach_z = ub.sx * 0.75 + 0.75, ub.sz * 0.75 + 0.75
                    for lb in lower_blks:
                        if lb.alive and abs(lb.x - ub.x) <= reach_x and abs(lb.z - ub.z) <= reach_z and lb.y < ub.y:
                            supported = True
                            break
                    if not supported:
                        ub.alive = False
                        alive_count -= 1
                        self._spawn_block_debris(
                            ub, ub.x, ub.y + 1.0, ub.z, "collapse", (0, -1, 0), (1, 1, 1, 1), self.rng
                        )
                    else:
                        surviving_tier.append(ub)
                by_tier[tier] = surviving_tier

            init_cnt = self.house_initial_counts.get(hid, 1)
            if hid not in self.house_destroyed_flags and alive_count <= init_cnt * 0.38:
                self.house_destroyed_flags.add(hid)
                self.houses_destroyed_count += 1

    def resolve_horizontal_collision(self, x: float, feet_y: float, head_y: float, z: float, radius: float):
        support_y = self.get_floor_height(x, z)

        for blk in self.blocks:
            if not blk.alive:
                continue
            hx, hy, hz = blk.sx * 0.5, blk.sy * 0.5, blk.sz * 0.5
            b_top, b_bot = blk.y + hy, blk.y - hy

            if (blk.x - hx - radius * 0.6) <= x <= (blk.x + hx + radius * 0.6) and (
                blk.z - hz - radius * 0.6
            ) <= z <= (blk.z + hz + radius * 0.6):
                if feet_y >= b_top - 0.38 and b_top > support_y:
                    support_y = b_top

            if head_y <= b_bot + 0.12 or feet_y >= b_top - 0.32:
                continue

            cx = max(blk.x - hx, min(x, blk.x + hx))
            cz = max(blk.z - hz, min(z, blk.z + hz))
            dx, dz = x - cx, z - cz
            d2 = dx * dx + dz * dz
            if d2 < radius * radius:
                if d2 > 1e-6:
                    d = math.sqrt(d2)
                    push = radius - d
                    x += (dx / d) * push
                    z += (dz / d) * push
                else:
                    ox_l, ox_r = abs(x - (blk.x - hx)), abs((blk.x + hx) - x)
                    oz_t, oz_b = abs(z - (blk.z - hz)), abs((blk.z + hz) - z)
                    m = min(ox_l, ox_r, oz_t, oz_b)
                    if m == ox_l:
                        x = blk.x - hx - radius
                    elif m == ox_r:
                        x = blk.x + hx + radius
                    elif m == oz_t:
                        z = blk.z - hz - radius
                    else:
                        z = blk.z + hz + radius

        return x, z, support_y

    def update(self, dt: float, infinity_pos=None, infinity_radius: float = 0.0):
        self._process_structural_collapse()

        live_debris = []
        for d in self.debris:
            d.life -= dt
            if d.life <= 0.0:
                continue

            time_scale = 1.0
            if infinity_pos is not None:
                ix, iy, iz = infinity_pos
                dist = math.sqrt((d.x - ix) ** 2 + (d.y - iy) ** 2 + (d.z - iz) ** 2)
                if dist < infinity_radius:
                    ratio = max(0.0, (dist - 1.2) / max(0.1, infinity_radius - 1.2))
                    time_scale = max(0.03, ratio * ratio * ratio)

            eff_dt = dt * time_scale
            d.vy -= d.gravity * eff_dt
            d.x += d.vx * eff_dt
            d.y += d.vy * eff_dt
            d.z += d.vz * eff_dt
            d.yaw += d.spin_y * eff_dt
            d.pitch += d.spin_p * eff_dt

            floor_y = self.get_floor_height(d.x, d.z) + d.sy * 0.5
            if d.y < floor_y:
                d.y = floor_y
                d.vy = abs(d.vy) * 0.28
                d.vx *= 0.72
                d.vz *= 0.72
                d.spin_y *= 0.65
                d.spin_p *= 0.55

            live_debris.append(d)
        self.debris = live_debris

    def append_instances(self, opaque_out: list, additive_out: list):
        for blk in self.blocks:
            if blk.alive:
                opaque_out.extend(
                    (
                        blk.x,
                        blk.y,
                        blk.z,
                        blk.sx,
                        blk.sy,
                        blk.sz,
                        -math.pi * 0.5,
                        0.0,
                        0.0,
                        *blk.color,
                        0.0,
                    )
                )

        for d in self.debris:
            ratio = max(0.0, min(1.0, d.life / d.max_life))
            scale_fade = 0.4 + 0.6 * ratio if d.additive else (1.0 if ratio > 0.25 else ratio * 4.0)
            r, g, b, a = d.color
            target = additive_out if d.additive else opaque_out
            target.extend(
                (
                    d.x,
                    d.y,
                    d.z,
                    d.sx * scale_fade,
                    d.sy * scale_fade,
                    d.sz * scale_fade,
                    d.yaw,
                    d.pitch,
                    d.roll,
                    r,
                    g,
                    b,
                    a * (ratio if d.additive else 1.0),
                    d.emissive,
                )
            )
