import math
import random
from characters import append_3d_beam, dir_to_yaw_pitch


def ortho_basis(nx: float, ny: float, nz: float):
    length = math.sqrt(nx * nx + ny * ny + nz * nz)
    if length <= 1e-8:
        nx, ny, nz = 0.0, 1.0, 0.0
    else:
        nx, ny, nz = nx / length, ny / length, nz / length
    ref = (0.0, 1.0, 0.0) if abs(ny) < 0.9 else (1.0, 0.0, 0.0)
    ux = ny * ref[2] - nz * ref[1]
    uy = nz * ref[0] - nx * ref[2]
    uz = nx * ref[1] - ny * ref[0]
    ul = max(1e-8, math.sqrt(ux * ux + uy * uy + uz * uz))
    ux, uy, uz = ux / ul, uy / ul, uz / ul
    vx = ny * uz - nz * uy
    vy = nz * ux - nx * uz
    vz = nx * uy - ny * ux
    return (ux, uy, uz), (vx, vy, vz)


def append_3d_ring(
    buf: list,
    cx: float,
    cy: float,
    cz: float,
    nx: float,
    ny: float,
    nz: float,
    radius: float,
    thickness: float,
    color: tuple,
    segments: int = 12,
    spin: float = 0.0,
    emissive: float = 1.0,
):
    """Draws a true hollow 3D glowing ring oriented perpendicular to (nx, ny, nz)."""
    if radius <= 0.02:
        return
    u, v = ortho_basis(nx, ny, nz)
    pts = []
    for i in range(segments):
        ang = spin + (math.tau * i) / segments
        ca, sa = math.cos(ang), math.sin(ang)
        pts.append(
            (
                cx + (u[0] * ca + v[0] * sa) * radius,
                cy + (u[1] * ca + v[1] * sa) * radius,
                cz + (u[2] * ca + v[2] * sa) * radius,
            )
        )
    for i in range(segments):
        a = pts[i]
        b = pts[(i + 1) % segments]
        append_3d_beam(buf, *a, *b, thickness, thickness, 0.0, color, emissive)


class SparkParticle:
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
        "color",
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
        size,
        yaw,
        color,
        life,
        additive=True,
        gravity=0.0,
        elongate=1.0,
    ):
        self.x = x
        self.y = y
        self.z = z
        self.vx = vx
        self.vy = vy
        self.vz = vz
        self.sx = size
        self.sy = size
        self.sz = size * elongate
        if elongate > 1.2:
            self.yaw, self.pitch = dir_to_yaw_pitch(vx, vy, vz)
        else:
            self.yaw, self.pitch = yaw, 0.0
        self.roll = yaw
        self.color = color
        self.life = life
        self.max_life = life
        self.additive = additive
        self.gravity = gravity


class LightningBolt3D:
    """Jagged 3D anime lightning arc (supports Black Flash black-core + crimson-sheath!)."""

    def __init__(
        self,
        ax,
        ay,
        az,
        bx,
        by,
        bz,
        rng: random.Random,
        core_color=(0.95, 0.92, 1.0, 1.0),
        glow_color=(0.72, 0.22, 1.0, 0.85),
        thickness=0.11,
        jitter=0.55,
        duration=0.16,
        segments=7,
        opaque_core=False,
    ):
        self.core_color = core_color
        self.glow_color = glow_color
        self.thickness = thickness
        self.age = 0.0
        self.duration = duration
        self.opaque_core = opaque_core

        dx, dy, dz = bx - ax, by - ay, bz - az
        u, v = ortho_basis(dx, dy, dz)
        self.points = [(ax, ay, az)]
        for i in range(1, segments):
            t = i / segments
            envelope = math.sin(math.pi * t)
            off_u = rng.uniform(-jitter, jitter) * envelope
            off_v = rng.uniform(-jitter, jitter) * envelope
            self.points.append(
                (
                    ax + dx * t + u[0] * off_u + v[0] * off_v,
                    ay + dy * t + u[1] * off_u + v[1] * off_v,
                    az + dz * t + u[2] * off_u + v[2] * off_v,
                )
            )
        self.points.append((bx, by, bz))

    def append_instances(self, opaque_cubes: list, additive_cubes: list):
        fade = max(0.0, 1.0 - self.age / self.duration)
        t_core = self.thickness * (0.45 + 0.55 * fade)
        t_glow = t_core * 2.5
        core_target = opaque_cubes if self.opaque_core else additive_cubes
        cr, cg, cb, ca = self.core_color
        gr, gg, gb, ga = self.glow_color
        c_col = (cr, cg, cb, ca if self.opaque_core else ca * fade)
        g_col = (gr, gg, gb, ga * fade)

        for i in range(len(self.points) - 1):
            p0 = self.points[i]
            p1 = self.points[i + 1]
            append_3d_beam(core_target, *p0, *p1, t_core, t_core, 0.0, c_col, 1.0)
            append_3d_beam(additive_cubes, *p0, *p1, t_glow, t_glow, 0.4, g_col, 1.0)


class RingWave3D:
    """Expanding hollow 3D shockwave ring."""

    def __init__(self, x, y, z, nx, ny, nz, start_r, end_r, thickness, color, duration, segments=14):
        self.x, self.y, self.z = x, y, z
        self.nx, self.ny, self.nz = nx, ny, nz
        self.start_r = start_r
        self.end_r = end_r
        self.thickness = thickness
        self.color = color
        self.age = 0.0
        self.duration = duration
        self.segments = segments

    def append_instances(self, additive_cubes: list):
        p = min(1.0, self.age / self.duration)
        ease = 1.0 - (1.0 - p) ** 2.4
        r = self.start_r + (self.end_r - self.start_r) * ease
        fade = 1.0 - p
        cr, cg, cb = self.color[:3]
        append_3d_ring(
            additive_cubes,
            self.x,
            self.y,
            self.z,
            self.nx,
            self.ny,
            self.nz,
            r,
            self.thickness * (0.35 + 0.65 * fade),
            (cr, cg, cb, 0.88 * fade),
            segments=self.segments,
            spin=p * 1.4,
        )


class ShockwaveSphere:
    """Expanding Fresnel-rim glowing energy dome/bubble (emissive=2.0)."""

    def __init__(self, x, y, z, start_r, end_r, color, duration):
        self.x, self.y, self.z = x, y, z
        self.start_r = start_r
        self.end_r = end_r
        self.color = color
        self.age = 0.0
        self.duration = duration


class BlueOrb:
    """Gojo [1] Lapse: Blue — gravitational vortex with tilted accretion rings & lightning."""

    def __init__(self, x, y, z, dx, dy, dz):
        self.x, self.y, self.z = x, y, z
        self.dx, self.dy, self.dz = dx, dy, dz
        self.speed = 19.5
        self.age = 0.0
        self.max_age = 3.1
        self._carve_accum = 0.0


class RedProjectile:
    """Gojo [2] Reversal: Red — crimson bolt trailing compression rings."""

    def __init__(self, x, y, z, dx, dy, dz):
        self.x, self.y, self.z = x, y, z
        self.dx, self.dy, self.dz = dx, dy, dz
        self.speed = 48.0
        self.age = 0.0
        self.max_age = 1.65
        self._ring_accum = 0.0


class HollowPurpleProjectile:
    """Gojo [3] Imaginary Technique: Hollow Purple — orbiting halo rings, lightning & sonic booms."""

    def __init__(self, x, y, z, dx, dy, dz):
        self.x, self.y, self.z = x, y, z
        self.dx, self.dy, self.dz = dx, dy, dz
        self.speed = 36.0
        self.age = 0.0
        self.max_age = 3.4
        self._ring_accum = 0.0


class SlashBlade3D:
    """Sukuna / Yuji flying 3D curved crescent razor slash."""

    def __init__(
        self,
        x,
        y,
        z,
        dx,
        dy,
        dz,
        roll: float,
        width: float = 5.4,
        speed: float = 52.0,
        max_age: float = 1.15,
        core_rgb=(1.0, 0.92, 0.95),
        glow_rgb=(1.0, 0.14, 0.28),
        damage: float = 140.0,
    ):
        self.x, self.y, self.z = x, y, z
        self.dx, self.dy, self.dz = dx, dy, dz
        self.roll = roll
        self.width = width
        self.speed = speed
        self.age = 0.0
        self.max_age = max_age
        self.core_rgb = core_rgb
        self.glow_rgb = glow_rgb
        self.damage = damage
        self.hit_ids: set[int] = set()

    def append_instances(self, opaque_cubes: list, additive_cubes: list):
        yaw, pitch = dir_to_yaw_pitch(self.dx, self.dy, self.dz)
        # Build a curved 5-segment crescent blade in the local roll plane!
        cr, sr = math.cos(self.roll), math.sin(self.roll)
        u, v = ortho_basis(self.dx, self.dy, self.dz)
        # Blade span axis along rolled u/v
        bx = u[0] * cr + v[0] * sr
        by = u[1] * cr + v[1] * sr
        bz = u[2] * cr + v[2] * sr

        fade = max(0.2, 1.0 - (self.age / self.max_age) * 0.5)
        n_seg = 6
        pts = []
        for i in range(n_seg + 1):
            t = (i / n_seg) * 2.0 - 1.0  # -1..+1
            bow = (1.0 - t * t) * (self.width * 0.24)
            pts.append(
                (
                    self.x + bx * (t * self.width * 0.5) + self.dx * bow,
                    self.y + by * (t * self.width * 0.5) + self.dy * bow,
                    self.z + bz * (t * self.width * 0.5) + self.dz * bow,
                )
            )
        for i in range(n_seg):
            taper = math.sin(math.pi * (i + 0.5) / n_seg)
            th = max(0.04, 0.13 * taper)
            append_3d_beam(
                additive_cubes, *pts[i], *pts[i + 1], th, th * 2.2, self.roll, (*self.core_rgb, 0.95 * fade), 1.0
            )
            append_3d_beam(
                additive_cubes,
                *pts[i],
                *pts[i + 1],
                th * 2.8,
                th * 5.2,
                self.roll,
                (*self.glow_rgb, 0.58 * fade),
                1.0,
            )


class FireArrowProjectile:
    """Sukuna [3] Divine Flame: Furnace (*Fuga*) blazing arrow."""

    def __init__(self, x, y, z, dx, dy, dz):
        self.x, self.y, self.z = x, y, z
        self.dx, self.dy, self.dz = dx, dy, dz
        self.speed = 54.0
        self.age = 0.0
        self.max_age = 1.6


class FirePillar:
    """Colossal 18m roaring fire tornado erupted by Sukuna's Divine Flame."""

    def __init__(self, x, y, z):
        self.x, self.y, self.z = x, y, z
        self.age = 0.0
        self.duration = 1.45


class DelayedDivergentImpact:
    """Yuji [1] Divergent Fist delayed second cursed-energy detonation."""

    def __init__(self, x, y, z, dx, dz):
        self.x, self.y, self.z = x, y, z
        self.dx, self.dz = dx, dz
        self.timer = 0.28


class NueShikigami:
    """Megumi [1] Nue — giant 3D winged purple Shikigami swooping & calling lightning."""

    def __init__(self, x, y, z, dx, dz):
        horiz = max(1e-5, math.hypot(dx, dz))
        self.dx, self.dz = dx / horiz, dz / horiz
        self.x = x - self.dx * 2.0
        self.y = y + 5.2
        self.z = z - self.dz * 2.0
        self.speed = 25.0
        self.age = 0.0
        self.max_age = 1.85
        self.bolt_timer = 0.05

    def append_instances(self, opaque_cubes: list, additive_cubes: list):
        yaw, _ = dir_to_yaw_pitch(self.dx, 0.0, self.dz)
        flap = math.sin(self.age * 20.0) * 0.52
        s, c = math.sin(yaw), math.cos(yaw)

        def part(lx, ly, lz, sx, sy, sz, col, roll=0.0, emissive=0.0, target=opaque_cubes):
            wx = self.x + lx * (-s) + lz * (-c)
            wy = self.y + ly
            wz = self.z + lx * c + lz * (-s)
            target.extend((wx, wy, wz, sx, sy, sz, yaw, 0.0, roll, *col, emissive))

        fur = (0.58, 0.28, 0.16, 1.0)
        wing_c = (0.48, 0.22, 0.28, 1.0)
        skull_c = (0.90, 0.88, 0.84, 1.0)
        part(0.0, 0.0, 0.0, 1.05, 0.72, 1.85, fur)
        part(0.0, 0.15, -1.05, 0.65, 0.58, 0.65, skull_c)  # White skull mask
        part(-0.18, 0.20, -1.39, 0.14, 0.10, 0.05, (0.85, 0.35, 1.0, 1.0), emissive=1.0)
        part(0.18, 0.20, -1.39, 0.14, 0.10, 0.05, (0.85, 0.35, 1.0, 1.0), emissive=1.0)
        # Flapping giant wings + purple lightning wing aura
        part(-1.75, math.sin(flap) * 0.65, -0.1, 2.7, 0.16, 1.25, wing_c, roll=-flap)
        part(1.75, math.sin(flap) * 0.65, -0.1, 2.7, 0.16, 1.25, wing_c, roll=flap)
        part(-1.85, math.sin(flap) * 0.65, -0.1, 2.9, 0.24, 1.4, (0.72, 0.25, 1.0, 0.38), roll=-flap, emissive=1.0, target=additive_cubes)
        part(1.85, math.sin(flap) * 0.65, -0.1, 2.9, 0.24, 1.4, (0.72, 0.25, 1.0, 0.38), roll=flap, emissive=1.0, target=additive_cubes)


class DivineDogShikigami:
    """Megumi [2] Divine Dog: Totality — giant bounding jet-black shadow wolf."""

    def __init__(self, x, y, z, dx, dz):
        horiz = max(1e-5, math.hypot(dx, dz))
        self.dx, self.dz = dx / horiz, dz / horiz
        self.x, self.y, self.z = x, y, z
        self.speed = 30.0
        self.age = 0.0
        self.max_age = 1.35
        self.hit_ids: set[int] = set()

    def append_instances(self, opaque_cubes: list, additive_cubes: list):
        yaw, _ = dir_to_yaw_pitch(self.dx, 0.0, self.dz)
        stride = math.sin(self.age * 24.0) * 0.45
        leap_y = abs(math.sin(self.age * 12.0)) * 0.45
        s, c = math.sin(yaw), math.cos(yaw)

        def part(lx, ly, lz, sx, sy, sz, col, pitch=0.0, emissive=0.0, target=opaque_cubes):
            wx = self.x + lx * (-s) + lz * (-c)
            wy = self.y + ly + leap_y
            wz = self.z + lx * c + lz * (-s)
            target.extend((wx, wy, wz, sx, sy, sz, yaw, pitch, 0.0, *col, emissive))

        dark = (0.06, 0.06, 0.09, 1.0)
        part(0.0, 1.05, 0.0, 0.92, 0.88, 2.15, dark)
        part(0.0, 1.45, -1.18, 0.68, 0.64, 0.82, dark)
        part(0.0, 1.32, -1.68, 0.42, 0.36, 0.48, dark)  # Snout
        part(0.0, 1.72, -1.32, 0.24, 0.08, 0.24, (0.95, 0.95, 1.0, 1.0), emissive=0.9)  # Totality white mark
        part(-0.22, 1.85, -1.05, 0.16, 0.36, 0.18, dark, pitch=0.2)
        part(0.22, 1.85, -1.05, 0.16, 0.36, 0.18, dark, pitch=0.2)
        part(-0.18, 1.54, -1.56, 0.10, 0.07, 0.06, (1.0, 0.20, 0.32, 1.0), emissive=1.0)
        part(0.18, 1.54, -1.56, 0.10, 0.07, 0.06, (1.0, 0.20, 0.32, 1.0), emissive=1.0)
        for lx_s, z_base, sw in ((-0.36, -0.75, stride), (0.36, -0.75, -stride), (-0.36, 0.78, -stride), (0.36, 0.78, stride)):
            part(lx_s, 0.48, z_base + sw, 0.24, 0.95, 0.26, dark)
        part(0.0, 1.05, 0.0, 1.25, 1.15, 2.5, (0.35, 0.18, 0.68, 0.28), emissive=1.0, target=additive_cubes)


class MaxElephantShikigami:
    """Megumi [3] Max Elephant — giant 3D Elephant plummeting from the sky & crushing targets."""

    def __init__(self, tx, floor_y, tz, yaw: float):
        self.x = tx
        self.y = floor_y + 18.0
        self.floor_y = floor_y
        self.z = tz
        self.vy = -6.0
        self.yaw = yaw
        self.impacted = False
        self.linger = 0.75

    def append_instances(self, opaque_cubes: list):
        s, c = math.sin(self.yaw), math.cos(self.yaw)
        pink_gray = (0.72, 0.56, 0.62, 1.0)
        crown_c = (0.22, 0.20, 0.26, 1.0)
        tusk_c = (0.96, 0.95, 0.90, 1.0)

        def part(lx, ly, lz, sx, sy, sz, col, pitch=0.0):
            wx = self.x + lx * (-s) + lz * (-c)
            wy = self.y + ly
            wz = self.z + lx * c + lz * (-s)
            opaque_cubes.extend((wx, wy, wz, sx, sy, sz, self.yaw, pitch, 0.0, *col, 0.0))

        part(0.0, 2.3, 0.0, 2.9, 2.5, 4.2, pink_gray)
        part(0.0, 2.7, -2.3, 1.9, 1.85, 1.7, pink_gray)
        part(0.0, 3.72, -2.3, 1.3, 0.35, 1.2, crown_c)
        # Giant ears, trunk & tusks
        part(-1.35, 2.65, -2.1, 0.95, 1.65, 0.28, pink_gray)
        part(1.35, 2.65, -2.1, 0.95, 1.65, 0.28, pink_gray)
        part(0.0, 1.45, -3.25, 0.58, 2.1, 0.58, pink_gray, pitch=0.22)
        part(-0.58, 1.95, -3.25, 0.20, 0.20, 1.25, tusk_c, pitch=0.25)
        part(0.58, 1.95, -3.25, 0.20, 0.20, 1.25, tusk_c, pitch=0.25)
        for lx_s in (-0.95, 0.95):
            for lz_s in (-1.35, 1.35):
                part(lx_s, 0.75, lz_s, 0.82, 1.5, 0.82, pink_gray)


class ActiveDomain:
    """Supports Gojo's 'void', Sukuna's 'shrine', and Megumi's 'shadow_garden'."""

    def __init__(self, kind: str, x: float, y: float, z: float, yaw: float):
        self.kind = kind  # "void", "shrine", "shadow_garden"
        self.x, self.y, self.z = x, y, z
        self.yaw = yaw
        self.age = 0.0
        self.expand_time = 0.55
        self.max_age = 6.8
        self.max_radius = 30.0
        self.tick_accum = 0.0

    @property
    def current_radius(self) -> float:
        if self.age < self.expand_time:
            p = self.age / self.expand_time
            return self.max_radius * (1.0 - (1.0 - p) ** 3)
        if self.age > self.max_age - 0.35:
            rem = max(0.0, (self.max_age - self.age) / 0.35)
            return self.max_radius * rem
        return self.max_radius

    def append_monument(self, opaque_cubes: list, additive_cubes: list, sim_time: float):
        rise = min(1.0, self.age / 0.50)
        if self.kind == "shrine":
            # Towering 9.5m 3D Malevolent Shrine (stepped dark-stone altar, 4 crimson pillars, horned skull, pagoda roof!)
            by = self.y - (1.0 - rise) * 9.0
            cx, cz = self.x, self.z
            stone = (0.14, 0.12, 0.14, 1.0)
            crimson = (0.58, 0.08, 0.12, 1.0)
            roof = (0.10, 0.07, 0.09, 1.0)
            bone = (0.86, 0.82, 0.75, 1.0)

            opaque_cubes.extend((cx, by + 0.45, cz, 8.6, 0.9, 8.6, 0.0, 0.0, 0.0, *stone, 0.0))
            opaque_cubes.extend((cx, by + 1.15, cz, 6.8, 0.6, 6.8, 0.0, 0.0, 0.0, *stone, 0.0))
            opaque_cubes.extend((cx, by + 3.4, cz, 3.6, 4.1, 3.6, 0.0, 0.0, 0.0, 0.06, 0.03, 0.04, 1.0, 0.0))

            for px in (-2.5, 2.5):
                for pz in (-2.5, 2.5):
                    opaque_cubes.extend((cx + px, by + 3.5, cz + pz, 0.58, 4.3, 0.58, 0.0, 0.0, 0.0, *crimson, 0.0))

            # Giant horned skull shrines on all 4 faces + glowing crimson mouth shrines
            for ang in (0.0, math.pi * 0.5, math.pi, math.pi * 1.5):
                fx, fz = math.cos(ang), math.sin(ang)
                opaque_cubes.extend((cx + fx * 2.1, by + 3.7, cz + fz * 2.1, 1.5, 1.7, 1.5, ang, 0.0, 0.0, *bone, 0.0))
                additive_cubes.extend((cx + fx * 2.0, by + 2.3, cz + fz * 2.0, 1.4, 1.3, 1.4, ang, 0.0, 0.0, 1.0, 0.12, 0.22, 0.65, 1.0))

            # Tiered demonic pagoda roofs
            opaque_cubes.extend((cx, by + 5.95, cz, 9.2, 0.65, 9.2, 0.0, 0.0, 0.0, *roof, 0.0))
            opaque_cubes.extend((cx, by + 6.55, cz, 7.2, 0.55, 7.2, 0.0, 0.0, 0.0, *crimson, 0.0))
            opaque_cubes.extend((cx, by + 7.45, cz, 5.4, 1.2, 5.4, 0.0, 0.0, 0.0, *roof, 0.0))
            opaque_cubes.extend((cx, by + 8.35, cz, 2.8, 0.8, 2.8, 0.0, 0.0, 0.0, *bone, 0.0))

        elif self.kind == "shadow_garden":
            # Flood floor in pitch-black liquid shadow abyss + towering curved bone-spine columns!
            r = self.current_radius
            opaque_cubes.extend((self.x, self.y + 0.06, self.z, r * 1.85, 0.10, r * 1.85, sim_time * 0.2, 0.0, 0.0, 0.02, 0.015, 0.035, 1.0, 1.0))
            append_3d_ring(additive_cubes, self.x, self.y + 0.16, self.z, 0.0, 1.0, 0.0, r * 0.92, 0.25, (0.48, 0.22, 0.88, 0.72), segments=20, spin=sim_time)

            # Giant central vertebrae spine structure behind Megumi
            spine_c = (0.14, 0.12, 0.18, 1.0)
            for k in range(8):
                sy = self.y + (k * 1.1 + 0.6) * rise
                sway = math.sin(k * 0.55 + sim_time * 1.5) * 0.65
                w_rib = 3.6 - k * 0.28
                opaque_cubes.extend((self.x + sway, sy, self.z, 0.95, 0.85, 0.95, 0.0, 0.0, 0.0, *spine_c, 0.0))
                opaque_cubes.extend((self.x + sway, sy, self.z, w_rib, 0.24, 0.36, k * 0.4, 0.2, 0.0, 0.22, 0.18, 0.28, 1.0, 0.0))
