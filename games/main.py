import math
import random
import struct
import pygame
import moderngl

from audio import SoundBank
from world import ARENA_HALF_SIZE, DestructibleWorld, INSTANCE_STRIDE
from characters import (
    Enemy,
    PLAYABLE_CHARACTERS,
    SPECIAL_NPC_TYPES,
    append_3d_beam,
    append_first_person_hands,
    dir_to_yaw_pitch,
)
from techniques import (
    ActiveDomain,
    BlueOrb,
    DelayedDivergentImpact,
    DivineDogShikigami,
    FireArrowProjectile,
    FirePillar,
    HollowPurpleProjectile,
    LightningBolt3D,
    MaxElephantShikigami,
    NueShikigami,
    RedProjectile,
    RingWave3D,
    ShockwaveSphere,
    SlashBlade3D,
    SparkParticle,
    append_3d_ring,
)
from ui import JujutsuHUD

WIDTH, HEIGHT = 1280, 720

EYE_HEIGHT = 1.75
PLAYER_RADIUS = 0.45
WALK_SPEED = 6.8
SPRINT_SPEED = 13.0
JUMP_SPEED = 9.5
GRAVITY = 24.0
MOUSE_SENSITIVITY = 0.12
MAX_CE = 100.0

TARGET_ENEMY_COUNT = 18
ENEMY_RESPAWN_INTERVAL = 1.4

RED_CHARGE_TIME = 0.24
PURPLE_MERGE_TIME = 0.72
PURPLE_TOTAL_TIME = 0.90
FLAME_CHARGE_TIME = 0.48

MAX_CUBE_INSTANCES = 12288
MAX_SPHERE_INSTANCES = 256


MESH_VERT_SHADER = """
#version 330 core
in vec3 in_vert;
in vec3 in_norm;

in vec3 in_pos;
in vec3 in_scale;
in vec3 in_rot;      // (yaw, pitch, roll)
in vec4 in_color;
in float in_emissive;

out vec3 v_world_pos;
out vec3 v_norm;
out vec4 v_color;
out float v_emissive;

uniform mat4 u_mvp;

vec3 rotate_ypr(vec3 p, vec3 r) {
    // 1. Roll around Z
    float cr = cos(r.z), sr = sin(r.z);
    vec3 p1 = vec3(p.x * cr - p.y * sr, p.x * sr + p.y * cr, p.z);
    // 2. Pitch around X (tilts -Z forward up toward +Y when pitch > 0)
    float cp = cos(r.y), sp = sin(r.y);
    vec3 p2 = vec3(p1.x, p1.y * cp - p1.z * sp, p1.y * sp + p1.z * cp);
    // 3. Yaw around Y (identity at yaw = -pi/2)
    float cy = cos(r.x), sy = sin(r.x);
    return vec3(p2.x * (-sy) + p2.z * (-cy), p2.y, p2.x * cy + p2.z * (-sy));
}

void main() {
    vec3 scaled = in_vert * in_scale;
    vec3 world_p = rotate_ypr(scaled, in_rot) + in_pos;

    vec3 inv_n = in_norm / max(in_scale, vec3(0.0001));
    vec3 world_n = normalize(rotate_ypr(inv_n, in_rot));

    v_world_pos = world_p;
    v_norm = world_n;
    v_color = in_color;
    v_emissive = in_emissive;
    gl_Position = u_mvp * vec4(world_p, 1.0);
}
"""

MESH_FRAG_SHADER = """
#version 330 core
in vec3 v_world_pos;
in vec3 v_norm;
in vec4 v_color;
in float v_emissive;

out vec4 frag_color;

uniform vec3 u_cam_pos;
uniform vec3 u_glow1_pos;
uniform vec3 u_glow1_col;
uniform float u_glow1_pow;
uniform vec3 u_glow2_pos;
uniform vec3 u_glow2_col;
uniform float u_glow2_pow;
uniform vec3 u_glow3_pos;
uniform vec3 u_glow3_col;
uniform float u_glow3_pow;
uniform vec3 u_domain_tint;
uniform float u_domain_mix;

void main() {
    vec3 n = normalize(v_norm);

    // Fresnel energy shell mode (v_emissive >= 1.5): bright glowing rim & translucent core!
    if (v_emissive > 1.5) {
        vec3 view_dir = normalize(u_cam_pos - v_world_pos);
        float fresnel = pow(1.0 - min(1.0, abs(dot(n, view_dir))), 1.85);
        vec3 rim_rgb = v_color.rgb * (0.65 + 1.35 * fresnel);
        float rim_a = v_color.a * (0.16 + 0.84 * fresnel);
        frag_color = vec4(rim_rgb, rim_a);
        return;
    }

    vec3 sun_dir = normalize(vec3(0.42, 0.86, 0.34));
    float diff = max(dot(n, sun_dir), 0.0);
    float hemi = 0.5 + 0.5 * n.y;

    float ambient = mix(0.30, 0.18, u_domain_mix);
    float sun_str = mix(0.58, 0.20, u_domain_mix);
    vec3 lit = v_color.rgb * (ambient + 0.18 * hemi + sun_str * diff);

    lit = mix(lit, lit * u_domain_tint + u_domain_tint * 0.04, u_domain_mix * 0.72);

    vec3 d1 = u_glow1_pos - v_world_pos;
    lit += u_glow1_col * (u_glow1_pow * (max(dot(n, normalize(d1)), 0.0) * 0.65 + 0.35) / (dot(d1, d1) + 2.0));

    vec3 d2 = u_glow2_pos - v_world_pos;
    lit += u_glow2_col * (u_glow2_pow * (max(dot(n, normalize(d2)), 0.0) * 0.65 + 0.35) / (dot(d2, d2) + 2.0));

    vec3 d3 = u_glow3_pos - v_world_pos;
    lit += u_glow3_col * (u_glow3_pow * (max(dot(n, normalize(d3)), 0.0) * 0.65 + 0.35) / (dot(d3, d3) + 2.0));

    vec3 rgb = mix(lit, v_color.rgb, clamp(v_emissive, 0.0, 1.0));
    frag_color = vec4(rgb, v_color.a);
}
"""

UI_VERT_SHADER = """
#version 330 core
in vec2 in_pos;
in vec2 in_uv;
out vec2 v_uv;
void main() {
    v_uv = in_uv;
    gl_Position = vec4(in_pos, 0.0, 1.0);
}
"""

UI_FRAG_SHADER = """
#version 330 core
in vec2 v_uv;
out vec4 frag_color;
uniform sampler2D u_ui_tex;
void main() {
    frag_color = texture(u_ui_tex, v_uv);
}
"""


def vec3_sub(a, b):
    return (a[0] - b[0], a[1] - b[1], a[2] - b[2])


def vec3_dot(a, b):
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]


def vec3_cross(a, b):
    return (
        a[1] * b[2] - a[2] * b[1],
        a[2] * b[0] - a[0] * b[2],
        a[0] * b[1] - a[1] * b[0],
    )


def vec3_normalize(v):
    length = math.sqrt(vec3_dot(v, v))
    if length <= 1e-9:
        return (0.0, 0.0, 0.0)
    return (v[0] / length, v[1] / length, v[2] / length)


def mat4_mul(a, b):
    return [
        [sum(a[r][k] * b[k][c] for k in range(4)) for c in range(4)]
        for r in range(4)
    ]


def mat4_to_gl_bytes(m):
    return struct.pack("16f", *(m[r][c] for c in range(4) for r in range(4)))


def perspective(fov_deg, aspect, near, far):
    f = 1.0 / math.tan(math.radians(fov_deg) * 0.5)
    nf = 1.0 / (near - far)
    return [
        [f / aspect, 0.0, 0.0, 0.0],
        [0.0, f, 0.0, 0.0],
        [0.0, 0.0, (far + near) * nf, (2.0 * far * near) * nf],
        [0.0, 0.0, -1.0, 0.0],
    ]


def look_at(eye, target, up):
    f = vec3_normalize(vec3_sub(target, eye))
    s = vec3_normalize(vec3_cross(f, up))
    u = vec3_cross(s, f)
    return [
        [s[0], s[1], s[2], -vec3_dot(s, eye)],
        [u[0], u[1], u[2], -vec3_dot(u, eye)],
        [-f[0], -f[1], -f[2], vec3_dot(f, eye)],
        [0.0, 0.0, 0.0, 1.0],
    ]


def build_unit_cube_bytes():
    faces = [
        ((0, 1, 0), [(-0.5, 0.5, -0.5), (-0.5, 0.5, 0.5), (0.5, 0.5, 0.5), (0.5, 0.5, -0.5)]),
        ((0, -1, 0), [(-0.5, -0.5, -0.5), (0.5, -0.5, -0.5), (0.5, -0.5, 0.5), (-0.5, -0.5, 0.5)]),
        ((0, 0, 1), [(-0.5, -0.5, 0.5), (0.5, -0.5, 0.5), (0.5, 0.5, 0.5), (-0.5, 0.5, 0.5)]),
        ((0, 0, -1), [(0.5, -0.5, -0.5), (-0.5, -0.5, -0.5), (-0.5, 0.5, -0.5), (0.5, 0.5, -0.5)]),
        ((1, 0, 0), [(0.5, -0.5, 0.5), (0.5, -0.5, -0.5), (0.5, 0.5, -0.5), (0.5, 0.5, 0.5)]),
        ((-1, 0, 0), [(-0.5, -0.5, -0.5), (-0.5, -0.5, 0.5), (-0.5, 0.5, 0.5), (-0.5, 0.5, -0.5)]),
    ]
    floats = []
    for (nx, ny, nz), q in faces:
        for idx in (0, 1, 2, 0, 2, 3):
            vx, vy, vz = q[idx]
            floats.extend((vx, vy, vz, nx, ny, nz))
    return struct.pack(f"{len(floats)}f", *floats)


def build_unit_sphere_bytes(rings=18, sectors=28):
    def pt(phi, theta):
        sp = math.sin(phi)
        return (sp * math.cos(theta), math.cos(phi), sp * math.sin(theta))

    floats = []
    for i in range(rings):
        p0, p1 = math.pi * i / rings, math.pi * (i + 1) / rings
        for j in range(sectors):
            t0, t1 = math.tau * j / sectors, math.tau * (j + 1) / sectors
            v00, v10, v11, v01 = pt(p0, t0), pt(p1, t0), pt(p1, t1), pt(p0, t1)
            for v in (v00, v10, v11, v00, v11, v01):
                floats.extend((*v, *v))
    return struct.pack(f"{len(floats)}f", *floats)


def pack_instances(float_list: list) -> tuple[bytes, int]:
    count = len(float_list) // INSTANCE_STRIDE
    if count == 0:
        return b"", 0
    return struct.pack(f"{len(float_list)}f", *float_list), count


def set_mouse_captured(captured: bool):
    pygame.event.set_grab(captured)
    pygame.mouse.set_visible(not captured)
    pygame.mouse.get_rel()


def spawn_enemy_away_from(
    px: float, pz: float, world: DestructibleWorld, rng: random.Random, archetype: str = "curse"
) -> Enemy:
    limit = ARENA_HALF_SIZE - 6.0
    for _ in range(30):
        ex, ez = rng.uniform(-limit, limit), rng.uniform(-limit, limit)
        if math.hypot(ex - px, ez - pz) < 13.0:
            continue
        inside_house = any(
            b.alive and b.tier == 0 and abs(ex - b.x) < b.sx + 0.9 and abs(ez - b.z) < b.sz + 0.9
            for b in world.blocks
        )
        if not inside_house:
            return Enemy(ex, ez, world.get_floor_height(ex, ez), rng, archetype=archetype)
    return Enemy(0.0, -limit + 3.0, world.get_floor_height(0.0, -limit + 3.0), rng, archetype=archetype)


def point_hits_house(x: float, y: float, z: float, pad: float, world: DestructibleWorld) -> bool:
    for b in world.blocks:
        if not b.alive:
            continue
        if (
            abs(x - b.x) <= b.sx * 0.5 + pad
            and abs(y - b.y) <= b.sy * 0.5 + pad
            and abs(z - b.z) <= b.sz * 0.5 + pad
        ):
            return True
    return False


def raycast_aim_point(ox, oy, oz, dx, dy, dz, max_dist, world: DestructibleWorld):
    bound = ARENA_HALF_SIZE - 1.0
    for i in range(1, int(max_dist / 0.75) + 1):
        d = i * 0.75
        tx = max(-bound, min(bound, ox + dx * d))
        ty = oy + dy * d
        tz = max(-bound, min(bound, oz + dz * d))
        fl_h = world.get_floor_height(tx, tz)
        if ty <= fl_h + 0.25 or point_hits_house(tx, ty, tz, 0.3, world):
            return tx, max(fl_h, ty), tz
    tx = max(-bound, min(bound, ox + dx * max_dist))
    tz = max(-bound, min(bound, oz + dz * max_dist))
    return tx, max(world.get_floor_height(tx, tz), oy + dy * max_dist), tz


def main():
    pygame.init()
    sounds = SoundBank()

    pygame.display.gl_set_attribute(pygame.GL_CONTEXT_MAJOR_VERSION, 3)
    pygame.display.gl_set_attribute(pygame.GL_CONTEXT_MINOR_VERSION, 3)
    pygame.display.gl_set_attribute(
        pygame.GL_CONTEXT_PROFILE_MASK, pygame.GL_CONTEXT_PROFILE_CORE
    )

    width, height = WIDTH, HEIGHT
    pygame.display.set_mode(
        (width, height), pygame.OPENGL | pygame.DOUBLEBUF | pygame.RESIZABLE
    )
    pygame.display.set_caption(
        "Jujutsu Kaisen 3D Sandbox | Gojo • Sukuna • Yuji • Megumi | ESC: Mouse/Quit"
    )

    ctx = moderngl.create_context()
    ctx.enable(moderngl.DEPTH_TEST)

    rng = random.Random()
    world = DestructibleWorld(rng)
    hud = JujutsuHUD(width, height)

    mesh_prog = ctx.program(
        vertex_shader=MESH_VERT_SHADER, fragment_shader=MESH_FRAG_SHADER
    )
    cube_geo_vbo = ctx.buffer(build_unit_cube_bytes())

    inst_fmt = "3f 3f 3f 4f 1f /i"
    inst_attrs = ("in_pos", "in_scale", "in_rot", "in_color", "in_emissive")

    floor_tile_count = len(world.floor_instances) // INSTANCE_STRIDE
    floor_inst_vbo = ctx.buffer(world.floor_instances)
    floor_vao = ctx.vertex_array(
        mesh_prog,
        [(cube_geo_vbo, "3f 3f", "in_vert", "in_norm"), (floor_inst_vbo, inst_fmt, *inst_attrs)],
    )
    world.floor_dirty = False

    cube_inst_vbo = ctx.buffer(reserve=MAX_CUBE_INSTANCES * INSTANCE_STRIDE * 4, dynamic=True)
    cube_vao = ctx.vertex_array(
        mesh_prog,
        [(cube_geo_vbo, "3f 3f", "in_vert", "in_norm"), (cube_inst_vbo, inst_fmt, *inst_attrs)],
    )

    sphere_geo_vbo = ctx.buffer(build_unit_sphere_bytes(18, 28))
    sphere_inst_vbo = ctx.buffer(reserve=MAX_SPHERE_INSTANCES * INSTANCE_STRIDE * 4, dynamic=True)
    sphere_vao = ctx.vertex_array(
        mesh_prog,
        [(sphere_geo_vbo, "3f 3f", "in_vert", "in_norm"), (sphere_inst_vbo, inst_fmt, *inst_attrs)],
    )

    ui_prog = ctx.program(vertex_shader=UI_VERT_SHADER, fragment_shader=UI_FRAG_SHADER)
    ui_prog["u_ui_tex"].value = 0
    ui_quad_vbo = ctx.buffer(
        struct.pack(
            "24f",
            -1.0,  1.0, 0.0, 0.0,
            -1.0, -1.0, 0.0, 1.0,
             1.0, -1.0, 1.0, 1.0,
            -1.0,  1.0, 0.0, 0.0,
             1.0, -1.0, 1.0, 1.0,
             1.0,  1.0, 1.0, 0.0,
        )
    )
    ui_vao = ctx.vertex_array(ui_prog, [(ui_quad_vbo, "2f 2f", "in_pos", "in_uv")])
    ui_tex = ctx.texture((width, height), 4)
    ui_tex.filter = (moderngl.LINEAR, moderngl.LINEAR)
    ui_refresh_timer = 0.0
    ui_force_dirty = True

    # Player & Character Roster State
    char_index = 0  # 0=Gojo, 1=Sukuna, 2=Yuji, 3=Megumi
    cam_x, cam_y, cam_z = 0.0, EYE_HEIGHT, 8.0
    vel_y = 0.0
    on_ground = True
    crater_leap_active = False
    yaw, pitch = -90.0, -4.0
    current_fov = 70.0
    bob_timer = 0.0
    step_timer = 0.0
    shake_trauma = 0.0

    cursed_energy = MAX_CE
    selected_lmb_slot = 2
    cooldowns = {"1": 0.0, "2": 0.0, "3": 0.0, "4": 0.0, "5": 0.0, "E": 0.0}

    toggle_active = False  # [4] mode: Gojo Infinity, Sukuna Air-Step, Yuji Zone, Megumi Shadow Meld
    floating_active = False
    charging_mode = ""  # "", "red", "purple", "flame"
    charge_timer = 0.0
    hand_anim_mode = ""
    hand_anim_timer = 0.0

    # Active Technique Entities
    blue_orbs: list[BlueOrb] = []
    red_bolts: list[RedProjectile] = []
    purple_orbs: list[HollowPurpleProjectile] = []
    slash_blades: list[SlashBlade3D] = []
    fire_arrows: list[FireArrowProjectile] = []
    fire_pillars: list[FirePillar] = []
    divergent_impacts: list[DelayedDivergentImpact] = []
    nue_birds: list[NueShikigami] = []
    divine_dogs: list[DivineDogShikigami] = []
    elephants: list[MaxElephantShikigami] = []
    lightning_bolts: list[LightningBolt3D] = []
    ring_waves: list[RingWave3D] = []
    shockwaves: list[ShockwaveSphere] = []
    sparks: list[SparkParticle] = []
    active_domain: ActiveDomain | None = None

    piercing_blood_timer = 0.0
    soul_barrage_timer = 0.0
    soul_barrage_tick = 0.0

    erased_total = 0
    total_houses_initial = len(world.house_initial_counts)

    # Spawn initial 4 Special-Grade JJK Rivals + wandering Curses!
    enemies: list[Enemy] = [
        spawn_enemy_away_from(cam_x, cam_z, world, rng, archetype=arch)
        for arch in SPECIAL_NPC_TYPES
    ]
    for _ in range(TARGET_ENEMY_COUNT - len(enemies)):
        enemies.append(spawn_enemy_away_from(cam_x, cam_z, world, rng, archetype="curse"))
    respawn_timer = ENEMY_RESPAWN_INTERVAL

    mouse_captured = True
    set_mouse_captured(True)

    def current_char():
        return PLAYABLE_CHARACTERS[char_index]

    def set_hand_anim(mode: str, duration: float = 0.36):
        nonlocal hand_anim_mode, hand_anim_timer
        hand_anim_mode = mode
        hand_anim_timer = duration

    def switch_character(new_idx: int):
        nonlocal char_index, toggle_active, floating_active, charging_mode, piercing_blood_timer, ui_force_dirty
        new_idx = new_idx % len(PLAYABLE_CHARACTERS)
        if new_idx == char_index:
            return
        char_index = new_idx
        toggle_active = False
        floating_active = False
        charging_mode = ""
        piercing_blood_timer = 0.0
        for k in cooldowns:
            cooldowns[k] = 0.0
        cmeta = current_char()
        sounds.play("infinity_toggle", 0.85)
        hud.trigger_banner(cmeta["name"].upper(), f"SWITCHED SORCERER • {cmeta['title'].upper()}", cmeta["theme_rgb"])
        ui_force_dirty = True

    def get_cam_basis():
        yr, pr = math.radians(yaw), math.radians(pitch)
        fwd = (math.cos(yr) * math.cos(pr), math.sin(pr), math.sin(yr) * math.cos(pr))
        right = vec3_normalize(vec3_cross(fwd, (0.0, 1.0, 0.0)))
        up = vec3_cross(right, fwd)
        return fwd, right, up

    def spend_ce(slot_idx: int) -> bool:
        nonlocal cursed_energy
        meta = current_char()["moves"][slot_idx]
        if active_domain is not None:
            return True
        if cursed_energy < meta["cost"]:
            return False
        cursed_energy -= meta["cost"]
        cooldowns[meta["key"]] = meta["cd"]
        return True

    def spawn_black_flash_bolts(cx, cy, cz, count=9, span=7.5):
        for _ in range(count):
            ang = rng.uniform(0.0, math.tau)
            elev = rng.uniform(-0.25, 0.95)
            r = rng.uniform(2.8, span)
            bx = cx + math.cos(ang) * math.cos(elev) * r
            by = max(world.get_floor_height(cx, cz) + 0.15, cy + math.sin(elev) * r)
            bz = cz + math.sin(ang) * math.cos(elev) * r
            lightning_bolts.append(
                LightningBolt3D(
                    cx, cy, cz, bx, by, bz, rng,
                    core_color=(0.02, 0.01, 0.03, 1.0),
                    glow_color=(1.0, 0.08, 0.22, 0.94),
                    thickness=0.14, jitter=0.85, duration=0.22, segments=8, opaque_core=True,
                )
            )

    def defeat_enemy(enemy: Enemy, impulse_dx: float, impulse_dz: float, theme="purple"):
        nonlocal erased_total, shake_trauma, ui_force_dirty
        erased_total += 1
        ui_force_dirty = True
        sounds.play("obliterate", 0.85, min_interval=0.04)
        dist = math.hypot(enemy.x - cam_x, enemy.z - cam_z)
        shake_trauma = min(1.0, shake_trauma + max(0.06, 0.42 / (1.0 + dist * 0.08)))
        if enemy.is_special:
            hud.trigger_banner(f"{enemy.display_name.upper()} DEFEATED!", "SPECIAL GRADE EXORCISED", (255, 195, 95))

        palette = {
            "blue": (0.18, 0.65, 1.0, 0.95),
            "red": (1.0, 0.20, 0.32, 0.95),
            "flame": (1.0, 0.55, 0.12, 0.95),
            "teal": (0.15, 0.88, 0.95, 0.95),
            "shadow": (0.52, 0.25, 0.95, 0.95),
        }.get(theme, (0.82, 0.28, 1.0, 0.95))

        for _ in range(30):
            ang = rng.uniform(0.0, math.tau)
            spd = rng.uniform(3.0, 12.0)
            vx = math.cos(ang) * spd + impulse_dx * rng.uniform(3.0, 11.0)
            vy = rng.uniform(2.0, 9.5)
            vz = math.sin(ang) * spd + impulse_dz * rng.uniform(3.0, 11.0)
            py = enemy.y + rng.uniform(0.2, 1.9) * enemy.scale
            is_glow = rng.random() < 0.72
            col = palette if is_glow else (*enemy.body_color[:3], 1.0)
            sparks.append(
                SparkParticle(
                    enemy.x + rng.uniform(-0.35, 0.35), py, enemy.z + rng.uniform(-0.35, 0.35),
                    vx, vy, vz, rng.uniform(0.10, 0.25), ang, col, rng.uniform(0.32, 0.80),
                    additive=is_glow, gravity=5.5 if is_glow else 19.0, elongate=2.2 if is_glow else 1.0,
                )
            )

    def damage_enemies_radius(cx, cy, cz, radius, dmg, knock_strength=0.0, theme="red", dir_xz=(0.0, 0.0)):
        nonlocal enemies
        survivors = []
        for e in enemies:
            dx, dy, dz = e.x - cx, (e.y + 1.0 * e.scale) - cy, e.z - cz
            d = math.sqrt(dx * dx + dy * dy + dz * dz)
            if d <= radius:
                nx = dir_xz[0] if (abs(dir_xz[0]) + abs(dir_xz[1])) > 0.01 else dx / max(0.1, d)
                nz = dir_xz[1] if (abs(dir_xz[0]) + abs(dir_xz[1])) > 0.01 else dz / max(0.1, d)
                if e.take_damage(dmg):
                    defeat_enemy(e, nx, nz, theme=theme)
                    continue
                elif knock_strength > 0.0:
                    fall = 1.0 - (d / radius) * 0.6
                    e.apply_impulse(nx * knock_strength * fall, 7.5 + knock_strength * 0.3, nz * knock_strength * fall, 0.9)
            survivors.append(e)
        enemies = survivors

    def trigger_red_explosion(ex: float, ey: float, ez: float):
        nonlocal shake_trauma, ui_force_dirty
        sounds.play("red_blast", 0.95)
        sounds.play("structure_break", 0.75, min_interval=0.08)
        dist_cam = math.sqrt((ex - cam_x) ** 2 + (ey - cam_y) ** 2 + (ez - cam_z) ** 2)
        shake_trauma = min(1.0, shake_trauma + max(0.25, 1.15 / (1.0 + dist_cam * 0.09)))

        world.carve_floor(ex, ez, radius=8.8, max_depth=2.3, scorch_rgb=(0.38, 0.10, 0.14), impulse_y=14.0)
        world.damage_houses_sphere(ex, ey, ez, radius=8.4, damage=140.0, mode="repel")
        ui_force_dirty = True

        # Multi-layered Fresnel dome + triple expanding 3D shockwave rings!
        shockwaves.append(ShockwaveSphere(ex, ey, ez, 0.8, 9.6, (1.0, 0.16, 0.28), 0.32))
        ring_waves.append(RingWave3D(ex, ey + 0.25, ez, 0.0, 1.0, 0.0, 0.8, 11.5, 0.24, (1.0, 0.25, 0.38), 0.36, 16))
        ring_waves.append(RingWave3D(ex, ey + 0.8, ez, 0.3, 0.9, 0.2, 0.5, 8.2, 0.16, (1.0, 0.65, 0.72), 0.28, 14))

        for _ in range(4):
            ang = rng.uniform(0.0, math.tau)
            lightning_bolts.append(
                LightningBolt3D(
                    ex, ey + 0.4, ez,
                    ex + math.cos(ang) * 6.5, ey + rng.uniform(1.5, 5.5), ez + math.sin(ang) * 6.5,
                    rng, core_color=(1.0, 0.85, 0.88, 1.0), glow_color=(1.0, 0.15, 0.28, 0.9), thickness=0.11,
                )
            )

        damage_enemies_radius(ex, ey, ez, 4.2, 300.0, knock_strength=26.0, theme="red")
        damage_enemies_radius(ex, ey, ez, 13.5, 55.0, knock_strength=28.0, theme="red")

    def trigger_flame_explosion(ex: float, ey: float, ez: float):
        nonlocal shake_trauma, ui_force_dirty
        sounds.play("flame_boom", 1.0)
        sounds.play("structure_break", 0.9, min_interval=0.06)
        shake_trauma = min(1.0, shake_trauma + 0.92)

        world.carve_floor(ex, ez, radius=11.0, max_depth=2.8, scorch_rgb=(0.45, 0.16, 0.04), impulse_y=16.0)
        world.damage_houses_sphere(
            ex, ey + 2.0, ez, radius=11.2, damage=320.0, mode="repel", accent_color=(1.0, 0.52, 0.12, 0.95)
        )
        ui_force_dirty = True

        fire_pillars.append(FirePillar(ex, world.get_floor_height(ex, ez), ez))
        shockwaves.append(ShockwaveSphere(ex, ey, ez, 1.2, 13.5, (1.0, 0.45, 0.08), 0.44))
        ring_waves.append(RingWave3D(ex, ey + 0.3, ez, 0.0, 1.0, 0.0, 1.2, 16.5, 0.34, (1.0, 0.55, 0.12), 0.48, 18))
        ring_waves.append(RingWave3D(ex, ey + 2.5, ez, 0.0, 1.0, 0.0, 0.8, 12.0, 0.24, (1.0, 0.82, 0.28), 0.40, 16))
        damage_enemies_radius(ex, ey + 1.5, ez, 12.0, 380.0, knock_strength=32.0, theme="flame")

    # --- Unified Move Dispatcher for Slots 1, 2, 3, 4, 5, E across all 4 JJK Characters ---
    def cast_slot(slot_key: str):
        nonlocal charging_mode, charge_timer, toggle_active, floating_active, active_domain
        nonlocal cursed_energy, cam_x, cam_y, cam_z, vel_y, on_ground, crater_leap_active
        nonlocal piercing_blood_timer, soul_barrage_timer, soul_barrage_tick, shake_trauma, ui_force_dirty

        cid = current_char()["id"]
        if cooldowns[slot_key] > 0.0 or charging_mode:
            return
        fwd, right, up = get_cam_basis()

        # SLOT [1]
        if slot_key == "1":
            if not spend_ce(0):
                return
            ui_force_dirty = True
            if cid == "gojo":
                set_hand_anim("point", 0.35)
                blue_orbs.append(BlueOrb(cam_x + fwd[0] * 2.4, cam_y + fwd[1] * 2.4 - 0.1, cam_z + fwd[2] * 2.4, *fwd))
                sounds.play("blue_cast", 0.95)
                hud.trigger_banner("LAPSE: BLUE", "CURSED TECHNIQUE LAPSE", (65, 175, 255))
            elif cid == "sukuna":
                set_hand_anim("point", 0.28)
                sounds.play("slash", 0.95)
                for r_ang in (-0.52, 0.52, 0.0):
                    slash_blades.append(
                        SlashBlade3D(
                            cam_x + fwd[0] * 2.2, cam_y + fwd[1] * 2.2 - 0.1, cam_z + fwd[2] * 2.2,
                            fwd[0], fwd[1], fwd[2], roll=r_ang, width=5.8, speed=54.0,
                        )
                    )
                hud.trigger_banner("DISMANTLE", "SHRINE • FLYING SLASHES", (255, 78, 98))
            elif cid == "yuji":
                set_hand_anim("punch", 0.32)
                sounds.play("thunder", 0.85)
                hx, hy, hz = cam_x + fwd[0] * 3.4, cam_y + fwd[1] * 3.4 - 0.2, cam_z + fwd[2] * 3.4
                ring_waves.append(RingWave3D(hx, hy, hz, *fwd, 0.3, 4.2, 0.18, (0.15, 0.88, 1.0), 0.24))
                world.damage_houses_sphere(hx, hy, hz, 3.8, 80.0, mode="repel")
                damage_enemies_radius(hx, hy, hz, 4.4, 95.0, knock_strength=14.0, theme="teal", dir_xz=(fwd[0], fwd[2]))
                divergent_impacts.append(DelayedDivergentImpact(hx, hy, hz, fwd[0], fwd[2]))
                hud.trigger_banner("DIVERGENT FIST", "DOUBLE CURSED IMPACT", (55, 225, 245))
            elif cid == "megumi":
                set_hand_anim("shadow_sign", 0.40)
                sounds.play("thunder", 0.9)
                nue_birds.append(NueShikigami(cam_x, cam_y, cam_z, fwd[0], fwd[2]))
                hud.trigger_banner("NUE", "TEN SHADOWS • THUNDER SWOOP", (195, 105, 255))

        # SLOT [2]
        elif slot_key == "2":
            if not spend_ce(1):
                return
            ui_force_dirty = True
            if cid == "gojo":
                charging_mode = "red"
                charge_timer = 0.0
                set_hand_anim("point", 0.35)
                sounds.play("red_charge", 0.9)
                hud.trigger_banner("REVERSAL: RED", "CURSED TECHNIQUE REVERSAL", (255, 68, 95))
            elif cid == "sukuna":
                # Cleave Spiderweb: projects instant criss-cross grid of 10 razor slashes at target!
                set_hand_anim("cleave", 0.35)
                tx, ty, tz = raycast_aim_point(cam_x, cam_y, cam_z, *fwd, 20.0, world)
                sounds.play("slash", 1.0)
                sounds.play("structure_break", 0.8, min_interval=0.06)
                shake_trauma = min(1.0, shake_trauma + 0.48)
                world.carve_floor(tx, tz, 6.2, 1.8, scorch_rgb=(0.32, 0.06, 0.10))
                world.damage_houses_sphere(tx, ty + 1.0, tz, 6.8, 220.0, mode="erase", accent_color=(1.0, 0.18, 0.30, 0.95))
                damage_enemies_radius(tx, ty + 1.0, tz, 7.2, 280.0, knock_strength=16.0, theme="red")
                for k in range(8):
                    ang = (math.pi * k) / 4.0
                    slash_blades.append(
                        SlashBlade3D(
                            tx - math.cos(ang) * 2.5, ty + 1.2 + (k % 3) * 0.7, tz - math.sin(ang) * 2.5,
                            math.cos(ang), 0.0, math.sin(ang), roll=(k * 0.78), width=6.5, speed=24.0, max_age=0.26,
                        )
                    )
                ring_waves.append(RingWave3D(tx, ty + 0.3, tz, 0.0, 1.0, 0.0, 0.6, 7.8, 0.20, (1.0, 0.15, 0.28), 0.28))
                hud.trigger_banner("CLEAVE: SPIDERWEB", "SHRINE • MINCING GRID", (255, 45, 75))
            elif cid == "yuji":
                # BLACK FLASH (Kokusen)!
                set_hand_anim("punch", 0.40)
                sounds.play("black_flash", 1.0)
                sounds.play("structure_break", 0.85, min_interval=0.05)
                # Brief forward dash lunge into the punch!
                hx, hy, hz = cam_x + fwd[0] * 4.2, cam_y + fwd[1] * 4.2 - 0.2, cam_z + fwd[2] * 4.2
                shake_trauma = min(1.0, shake_trauma + 0.88)
                spawn_black_flash_bolts(hx, hy, hz, count=12, span=9.5)
                shockwaves.append(ShockwaveSphere(hx, hy, hz, 0.6, 7.5, (0.95, 0.08, 0.22), 0.28))
                ring_waves.append(RingWave3D(hx, hy, hz, *fwd, 0.5, 9.0, 0.26, (1.0, 0.10, 0.24), 0.32))
                world.carve_floor(hx, hz, 7.4, 2.2, scorch_rgb=(0.12, 0.03, 0.05), impulse_y=14.0)
                world.damage_houses_sphere(hx, hy, hz, 7.5, 290.0, mode="repel", accent_color=(1.0, 0.10, 0.22, 0.95))
                damage_enemies_radius(hx, hy, hz, 8.0, 340.0, knock_strength=32.0, theme="red", dir_xz=(fwd[0], fwd[2]))
                hud.trigger_banner("BLACK FLASH!", "KOKUSEN • SPATIAL DISTORTION", (255, 32, 68))
            elif cid == "megumi":
                set_hand_anim("shadow_sign", 0.38)
                sounds.play("warp", 0.9)
                fl_y = world.get_floor_height(cam_x + fwd[0] * 2.5, cam_z + fwd[2] * 2.5)
                ring_waves.append(RingWave3D(cam_x + fwd[0] * 2.5, fl_y + 0.15, cam_z + fwd[2] * 2.5, 0, 1, 0, 0.4, 3.8, 0.18, (0.35, 0.18, 0.65), 0.32))
                divine_dogs.append(DivineDogShikigami(cam_x + fwd[0] * 2.5, fl_y, cam_z + fwd[2] * 2.5, fwd[0], fwd[2]))
                hud.trigger_banner("DIVINE DOG: TOTALITY", "TEN SHADOWS • CLAW RUSH", (150, 165, 225))

        # SLOT [3]
        elif slot_key == "3":
            if not spend_ce(2):
                return
            ui_force_dirty = True
            if cid == "gojo":
                charging_mode = "purple"
                charge_timer = 0.0
                set_hand_anim("purple", PURPLE_TOTAL_TIME)
                sounds.play("purple_charge", 0.95)
                hud.trigger_banner("HOLLOW PURPLE", "IMAGINARY TECHNIQUE", (200, 92, 255))
            elif cid == "sukuna":
                charging_mode = "flame"
                charge_timer = 0.0
                set_hand_anim("bow", FLAME_CHARGE_TIME)
                sounds.play("flame_charge", 0.95)
                hud.trigger_banner("DIVINE FLAME: OPEN", "FURNACE (KAMINO • FUGA)", (255, 160, 38))
            elif cid == "yuji":
                piercing_blood_timer = 0.88
                set_hand_anim("piercing", 0.88)
                sounds.play("piercing_blood", 0.95)
                hud.trigger_banner("PIERCING BLOOD", "BLOOD MANIPULATION • CONVERGENCE", (235, 28, 58))
            elif cid == "megumi":
                set_hand_anim("shadow_sign", 0.45)
                tx, ty, tz = raycast_aim_point(cam_x, cam_y, cam_z, *fwd, 26.0, world)
                sounds.play("blue_cast", 0.9)
                elephants.append(MaxElephantShikigami(tx, world.get_floor_height(tx, tz), tz, math.radians(yaw)))
                hud.trigger_banner("MAX ELEPHANT", "TEN SHADOWS • METEOR CRUSH", (105, 205, 255))

        # SLOT [4] (Character Toggle State!)
        elif slot_key == "4":
            cooldowns["4"] = current_char()["moves"][3]["cd"]
            toggle_active = not toggle_active
            if not toggle_active:
                floating_active = False
            ui_force_dirty = True
            sounds.play("infinity_toggle", 0.85)
            if toggle_active:
                titles = {
                    "gojo": ("INFINITY", "NEUTRAL LIMITLESS • HOLD SPACE TO FLOAT", (115, 240, 255)),
                    "sukuna": ("KING'S AIR-STEP", "MULTI AIR-KICK & CRIMSON RUSH", (255, 95, 115)),
                    "yuji": ("AWAKENED ZONE", "1.45X SPEED & SUPER LEAP", (255, 55, 85)),
                    "megumi": ("SHADOW MELD", "HIGH-SPEED LIQUID SHADOW GLIDE", (145, 110, 235)),
                }
                hud.trigger_banner(*titles[cid])

        # SLOT [5] (Ultimate / Domain Expansion!)
        elif slot_key == "5":
            if cid == "yuji":
                if not spend_ce(4):
                    return
                soul_barrage_timer = 1.15
                soul_barrage_tick = 0.0
                set_hand_anim("punch", 1.15)
                sounds.play("black_flash", 1.0)
                hud.trigger_banner("SOUL DISMANTLE BARRAGE", "AWAKENED BLACK FLASH STORM", (255, 38, 95))
                ui_force_dirty = True
            else:
                if active_domain is not None:
                    return
                meta5 = current_char()["moves"][4]
                if cursed_energy < meta5["cost"]:
                    return
                cursed_energy = MAX_CE
                cooldowns["5"] = meta5["cd"]
                set_hand_anim("domain", 0.65)
                fl_here = world.get_floor_height(cam_x, cam_z)
                shake_trauma = min(1.0, shake_trauma + 0.65)
                sounds.play("domain_cast", 1.0)
                ui_force_dirty = True
                if cid == "gojo":
                    active_domain = ActiveDomain("void", cam_x, max(fl_here, cam_y - 1.2), cam_z, math.radians(yaw))
                    hud.trigger_banner("UNLIMITED VOID", "DOMAIN EXPANSION", (232, 210, 255))
                elif cid == "sukuna":
                    # Summon Malevolent Shrine monument slightly behind/around Sukuna so you see it tower overhead!
                    sx_m = cam_x - math.cos(math.radians(yaw)) * 5.5
                    sz_m = cam_z - math.sin(math.radians(yaw)) * 5.5
                    active_domain = ActiveDomain("shrine", sx_m, world.get_floor_height(sx_m, sz_m), sz_m, math.radians(yaw))
                    hud.trigger_banner("MALEVOLENT SHRINE", "DOMAIN EXPANSION • FUKUMA MIZUSHI", (255, 42, 68))
                elif cid == "megumi":
                    active_domain = ActiveDomain("shadow_garden", cam_x, fl_here, cam_z, math.radians(yaw))
                    hud.trigger_banner("CHIMERA SHADOW GARDEN", "DOMAIN EXPANSION", (168, 105, 255))

        # SLOT [E] (Mobility / Blitz)
        elif slot_key == "E":
            if not spend_ce(5):
                return
            ui_force_dirty = True
            if cid == "yuji":
                # Superhuman Crater Leap!
                world.carve_floor(cam_x, cam_z, 4.2, 1.1, scorch_rgb=(0.24, 0.14, 0.18))
                ring_waves.append(RingWave3D(cam_x, cam_y - EYE_HEIGHT + 0.15, cam_z, 0, 1, 0, 0.4, 5.2, 0.20, (1.0, 0.35, 0.45), 0.28))
                vel_y = max(13.5, fwd[1] * 22.0 + 11.5)
                cam_x += fwd[0] * 1.5
                cam_z += fwd[2] * 1.5
                on_ground = False
                crater_leap_active = True
                sounds.play("red_blast", 0.7)
            else:
                # Spatial Warp / Shrine Blitz / Shadow Step
                old_x, old_y, old_z = cam_x, cam_y, cam_z
                best_x, best_y, best_z = cam_x, cam_y, cam_z
                bound = ARENA_HALF_SIZE - 1.5
                max_steps = 38 if cid == "gojo" else 32
                for step_i in range(1, max_steps):
                    dist = step_i * 0.6
                    tx = max(-bound, min(bound, old_x + fwd[0] * dist))
                    ty = old_y + fwd[1] * dist
                    tz = max(-bound, min(bound, old_z + fwd[2] * dist))
                    if point_hits_house(tx, ty - 0.5, tz, PLAYER_RADIUS, world):
                        break
                    fl_y = world.get_floor_height(tx, tz) + EYE_HEIGHT
                    if ty < fl_y:
                        best_x, best_y, best_z = tx, fl_y, tz
                        break
                    best_x, best_y, best_z = tx, ty, tz

                if cid == "sukuna":
                    # Shrine Blitz slices every enemy along the dash line!
                    sounds.play("slash", 0.95)
                    mid_x, mid_y, mid_z = (old_x + best_x) * 0.5, (old_y + best_y) * 0.5, (old_z + best_z) * 0.5
                    damage_enemies_radius(mid_x, mid_y, mid_z, 6.5, 190.0, knock_strength=15.0, theme="red", dir_xz=(fwd[0], fwd[2]))
                    slash_blades.append(SlashBlade3D(mid_x, mid_y - 0.3, mid_z, *fwd, roll=0.4, width=6.0, speed=18.0, max_age=0.22))
                    w_col = (1.0, 0.22, 0.35)
                elif cid == "megumi":
                    sounds.play("warp", 0.9)
                    w_col = (0.52, 0.28, 0.95)
                else:
                    sounds.play("warp", 0.9)
                    w_col = (0.35, 0.85, 1.0)

                ring_waves.append(RingWave3D(old_x, old_y - 0.4, old_z, *fwd, 0.3, 2.8, 0.14, w_col, 0.25))
                ring_waves.append(RingWave3D(best_x, best_y - 0.4, best_z, *fwd, 0.3, 2.8, 0.14, w_col, 0.25))
                cam_x, cam_y, cam_z = best_x, best_y, best_z
                vel_y = max(0.0, vel_y)
                on_ground = False

    clock = pygame.time.Clock()
    running = True
    sim_time = 0.0

    while running:
        dt = min(0.05, clock.tick(60) / 1000.0)
        sim_time += dt
        shake_trauma = max(0.0, shake_trauma - dt * 1.9)
        if hand_anim_timer > 0.0:
            hand_anim_timer = max(0.0, hand_anim_timer - dt)
            if hand_anim_timer <= 0.0 and not charging_mode and piercing_blood_timer <= 0.0:
                hand_anim_mode = ""

        cid = current_char()["id"]
        cd_rate = 3.0 if active_domain is not None else (1.35 if (cid == "yuji" and toggle_active) else 1.0)
        for k in cooldowns:
            if cooldowns[k] > 0.0:
                cooldowns[k] = max(0.0, cooldowns[k] - dt * cd_rate)

        if active_domain is not None:
            cursed_energy = MAX_CE
        else:
            if toggle_active:
                cursed_energy -= 4.2 * dt
                if cursed_energy <= 0.0:
                    cursed_energy = 0.0
                    toggle_active = False
                    floating_active = False
                    ui_force_dirty = True
            else:
                cursed_energy = min(MAX_CE, cursed_energy + 17.0 * dt)

        for event in pygame.event.get():
            if event.type == pygame.QUIT:
                running = False
            elif event.type == pygame.VIDEORESIZE:
                width, height = max(1, event.w), max(1, event.h)
                ctx.viewport = (0, 0, width, height)
                hud.resize(width, height)
                ui_tex.release()
                ui_tex = ctx.texture((width, height), 4)
                ui_tex.filter = (moderngl.LINEAR, moderngl.LINEAR)
                ui_force_dirty = True
            elif event.type == pygame.MOUSEWHEEL:
                selected_lmb_slot = (selected_lmb_slot - event.y) % 3
                ui_force_dirty = True
            elif event.type == pygame.KEYDOWN:
                if event.key == pygame.K_ESCAPE:
                    if mouse_captured:
                        mouse_captured = False
                        set_mouse_captured(False)
                    else:
                        running = False
                elif event.key == pygame.K_F1:
                    switch_character(0)
                elif event.key == pygame.K_F2:
                    switch_character(1)
                elif event.key == pygame.K_F3:
                    switch_character(2)
                elif event.key == pygame.K_F4:
                    switch_character(3)
                elif event.key == pygame.K_TAB:
                    switch_character(char_index + 1)
                elif event.key == pygame.K_SPACE:
                    if on_ground:
                        jump_mult = 1.38 if (cid == "yuji" and toggle_active) else 1.0
                        vel_y = JUMP_SPEED * jump_mult
                        on_ground = False
                        sounds.play("jump", 0.75)
                    elif cid == "sukuna" and toggle_active:
                        # Sukuna King's Air-Step: kick off a midair crimson shockwave ring!
                        vel_y = JUMP_SPEED * 1.08
                        sounds.play("warp", 0.75)
                        ring_waves.append(
                            RingWave3D(cam_x, cam_y - EYE_HEIGHT, cam_z, 0, 1, 0, 0.3, 3.2, 0.14, (1.0, 0.22, 0.35), 0.25)
                        )
                elif event.key == pygame.K_1:
                    selected_lmb_slot = 0
                    cast_slot("1")
                elif event.key == pygame.K_2:
                    selected_lmb_slot = 1
                    cast_slot("2")
                elif event.key in (pygame.K_3, pygame.K_f):
                    selected_lmb_slot = 2
                    cast_slot("3")
                elif event.key == pygame.K_4:
                    cast_slot("4")
                elif event.key in (pygame.K_5, pygame.K_g):
                    cast_slot("5")
                elif event.key == pygame.K_e:
                    cast_slot("E")
                elif event.key == pygame.K_r:
                    world.reset_world()
                    cam_y = max(cam_y, EYE_HEIGHT)
                    sounds.play("infinity_toggle", 0.9)
                    hud.trigger_banner("TOWN RESTORED", "ARENA & HOUSES REBUILT", (130, 230, 185))
                    ui_force_dirty = True
            elif event.type == pygame.MOUSEBUTTONDOWN:
                if event.button == 1:
                    if not mouse_captured:
                        mouse_captured = True
                        set_mouse_captured(True)
                    else:
                        cast_slot(("1", "2", "3")[selected_lmb_slot])
                elif event.button == 3 and mouse_captured:
                    selected_lmb_slot = (selected_lmb_slot + 1) % 3
                    ui_force_dirty = True

        if mouse_captured:
            dx, dy = pygame.mouse.get_rel()
            yaw += dx * MOUSE_SENSITIVITY
            pitch = max(-89.0, min(89.0, pitch - dy * MOUSE_SENSITIVITY))

        keys = pygame.key.get_pressed()
        sprinting = bool(keys[pygame.K_LSHIFT] or keys[pygame.K_RSHIFT])
        speed_boost = 1.0
        if toggle_active and cid in ("yuji", "sukuna", "megumi"):
            speed_boost = 1.48 if cid == "megumi" else 1.38
        move_speed = (SPRINT_SPEED if sprinting else WALK_SPEED) * speed_boost

        yaw_rad = math.radians(yaw)
        flat_fx, flat_fz = math.cos(yaw_rad), math.sin(yaw_rad)
        right_x, right_z = -flat_fz, flat_fx

        move_x, move_z = 0.0, 0.0
        if keys[pygame.K_w]:
            move_x += flat_fx
            move_z += flat_fz
        if keys[pygame.K_s]:
            move_x -= flat_fx
            move_z -= flat_fz
        if keys[pygame.K_d]:
            move_x += right_x
            move_z += right_z
        if keys[pygame.K_a]:
            move_x -= right_x
            move_z -= right_z
        if crater_leap_active:
            move_x += flat_fx * 1.4
            move_z += flat_fz * 1.4

        move_len = math.hypot(move_x, move_z)
        is_moving = move_len > 0.0
        if is_moving:
            cam_x += (move_x / move_len) * move_speed * dt
            cam_z += (move_z / move_len) * move_speed * dt
            bound = ARENA_HALF_SIZE - 1.2
            cam_x = max(-bound, min(bound, cam_x))
            cam_z = max(-bound, min(bound, cam_z))

        eye_offset = 0.85 if (cid == "megumi" and toggle_active and on_ground) else EYE_HEIGHT
        feet_y = cam_y - eye_offset
        cam_x, cam_z, support_floor_y = world.resolve_horizontal_collision(
            cam_x, feet_y, cam_y + 0.15, cam_z, PLAYER_RADIUS
        )
        target_eye_ground = support_floor_y + eye_offset

        if cid == "gojo" and toggle_active and not on_ground:
            if keys[pygame.K_SPACE]:
                floating_active = True
                vel_y += (8.8 - vel_y) * min(1.0, dt * 8.0)
            elif keys[pygame.K_LCTRL] or keys[pygame.K_c]:
                vel_y += (-9.0 - vel_y) * min(1.0, dt * 8.0)
            elif floating_active:
                vel_y *= max(0.0, 1.0 - 7.0 * dt)
            else:
                vel_y -= GRAVITY * dt
        else:
            floating_active = False
            vel_y -= GRAVITY * dt

        cam_y += vel_y * dt
        if cam_y <= target_eye_ground:
            impact_speed = -vel_y
            cam_y = target_eye_ground
            vel_y = 0.0
            if not on_ground and impact_speed > 3.0:
                sounds.play("land", min(1.0, impact_speed / 13.0))
                if crater_leap_active:
                    crater_leap_active = False
                    shake_trauma = min(1.0, shake_trauma + 0.55)
                    sounds.play("structure_break", 0.8)
                    world.carve_floor(cam_x, cam_z, 5.8, 1.6, scorch_rgb=(0.28, 0.12, 0.16))
                    world.damage_houses_sphere(cam_x, support_floor_y + 1.0, cam_z, 5.5, 130.0, mode="repel")
                    ring_waves.append(RingWave3D(cam_x, support_floor_y + 0.2, cam_z, 0, 1, 0, 0.5, 7.5, 0.22, (1.0, 0.25, 0.38), 0.30))
                    damage_enemies_radius(cam_x, support_floor_y + 1.0, cam_z, 6.5, 150.0, knock_strength=22.0, theme="red")
            on_ground = True
            crater_leap_active = False
            floating_active = False
        else:
            on_ground = False

        if on_ground and is_moving:
            cadence = 0.24 if sprinting else 0.40
            step_timer += dt
            bob_timer += dt * (13.5 if sprinting else 8.5)
            if step_timer >= cadence:
                step_timer -= cadence
                sounds.play("step", 0.80 if sprinting else 0.52)
        else:
            step_timer = 0.20
            bob_timer = 0.0

        target_fov = 80.0 if (sprinting and is_moving) else 70.0
        current_fov += (target_fov - current_fov) * min(1.0, dt * 10.0)
        cam_fwd, cam_right, cam_up = get_cam_basis()

        # Passive Toggle Auras (Gojo Infinity, Yuji Black Flash sparks, Megumi Shadow Puddle)
        inf_pos = (cam_x, cam_y - 0.5, cam_z) if (cid == "gojo" and toggle_active) else None
        inf_rad = 5.2 if inf_pos else 0.0

        opaque_cubes = [
            0.0, -4.1, 0.0, ARENA_HALF_SIZE * 2.06, 1.2, ARENA_HALF_SIZE * 2.06, -math.pi * 0.5, 0.0, 0.0, 0.08, 0.07, 0.11, 1.0, 0.0
        ]
        additive_cubes = []
        opaque_spheres = []
        additive_spheres = []
        glow_lights = []

        if toggle_active:
            if cid == "gojo" and rng.random() < 0.6:
                ang = rng.uniform(0.0, math.tau)
                sparks.append(
                    SparkParticle(
                        cam_x + math.cos(ang) * 1.6, cam_y - EYE_HEIGHT + 0.3, cam_z + math.sin(ang) * 1.6,
                        -math.sin(ang) * 2.2, 0.8, math.cos(ang) * 2.2, 0.06, ang, (0.45, 0.92, 1.0, 0.78), 0.26,
                    )
                )
            elif cid == "yuji" and rng.random() < 0.45:
                ang = rng.uniform(0.0, math.tau)
                lightning_bolts.append(
                    LightningBolt3D(
                        cam_x + math.cos(ang) * 0.9, cam_y - 0.7, cam_z + math.sin(ang) * 0.9,
                        cam_x + math.cos(ang + 0.8) * 1.4, cam_y + 0.3, cam_z + math.sin(ang + 0.8) * 1.4,
                        rng, core_color=(0.02, 0.01, 0.02, 1.0), glow_color=(1.0, 0.10, 0.25, 0.85),
                        thickness=0.045, jitter=0.25, duration=0.10, segments=5, opaque_core=True,
                    )
                )
            elif cid == "megumi":
                fl_p = world.get_floor_height(cam_x, cam_z)
                opaque_cubes.extend((cam_x, fl_p + 0.05, cam_z, 2.4, 0.08, 2.4, sim_time, 0.0, 0.0, 0.02, 0.015, 0.04, 1.0, 1.0))

        # --- Update Active Domain Expansions (Unlimited Void, Malevolent Shrine, Chimera Shadow Garden) ---
        void_center, void_rad = None, 0.0
        sg_center, sg_rad = None, 0.0
        domain_mix = 0.0
        domain_tint = (0.85, 0.82, 1.25)

        if active_domain is not None:
            active_domain.age += dt
            if active_domain.age >= active_domain.max_age:
                active_domain = None
                ui_force_dirty = True
            else:
                drad = active_domain.current_radius
                domain_mix = min(1.0, active_domain.age / 0.45) * min(
                    1.0, (active_domain.max_age - active_domain.age) / 0.35
                )
                dx_c, dy_c, dz_c = active_domain.x, active_domain.y, active_domain.z

                if active_domain.kind == "void":
                    void_center, void_rad = (dx_c, dy_c, dz_c), drad
                    domain_tint = (0.82, 0.80, 1.30)
                    opaque_spheres.extend((dx_c, dy_c, dz_c, drad, drad, drad, 0.0, 0.0, 0.0, 0.02, 0.015, 0.045, 1.0, 1.0))
                    bh_y = dy_c + 10.8
                    opaque_spheres.extend((dx_c, bh_y, dz_c, 3.3, 3.3, 3.3, 0.0, 0.0, 0.0, 0.01, 0.01, 0.02, 1.0, 1.0))
                    additive_spheres.extend((dx_c, bh_y, dz_c, 3.7, 3.7, 3.7, 0.0, 0.0, 0.0, 0.92, 0.86, 1.0, 0.72, 2.0))
                    append_3d_ring(additive_cubes, dx_c, bh_y, dz_c, 0.18, 0.96, 0.12, 5.4, 0.24, (0.95, 0.90, 1.0, 0.88), 20, sim_time * 1.6)
                    append_3d_ring(additive_cubes, dx_c, bh_y, dz_c, -0.22, 0.94, 0.16, 7.2, 0.16, (0.65, 0.42, 1.0, 0.65), 20, -sim_time * 1.2)
                    glow_lights.append(((dx_c, bh_y, dz_c), (0.68, 0.55, 1.0), 170.0))
                    for _ in range(4):
                        ang = rng.uniform(0.0, math.tau)
                        sr = rng.uniform(3.5, max(4.5, drad - 2.0))
                        sparks.append(
                            SparkParticle(
                                dx_c + math.cos(ang) * sr, dy_c + rng.uniform(0.5, 14.0), dz_c + math.sin(ang) * sr,
                                -math.sin(ang) * 9.5, 0.0, math.cos(ang) * 9.5,
                                rng.uniform(0.07, 0.15), ang, (0.88, 0.92, 1.0, 0.92), 0.42, elongate=4.5,
                            )
                        )

                elif active_domain.kind == "shrine":
                    domain_tint = (1.35, 0.42, 0.48)
                    active_domain.append_monument(opaque_cubes, additive_cubes, sim_time)
                    glow_lights.append(((dx_c, dy_c + 4.5, dz_c), (1.0, 0.14, 0.24), 190.0))
                    # Relentless storm of 3D Dismantle & Cleave slashes across the 28m Shrine killzone!
                    active_domain.tick_accum += dt
                    while active_domain.tick_accum >= 0.075:
                        active_domain.tick_accum -= 0.075
                        sounds.play("slash", 0.55, min_interval=0.09)
                        ang = rng.uniform(0.0, math.tau)
                        rad = rng.uniform(3.0, max(4.0, drad - 2.0))
                        sx_s, sz_s = dx_c + math.cos(ang) * rad, dz_c + math.sin(ang) * rad
                        sy_s = world.get_floor_height(sx_s, sz_s) + rng.uniform(0.6, 4.5)
                        s_dir = rng.uniform(0.0, math.tau)
                        slash_blades.append(
                            SlashBlade3D(
                                sx_s, sy_s, sz_s, math.cos(s_dir), rng.uniform(-0.35, 0.15), math.sin(s_dir),
                                roll=rng.uniform(-1.5, 1.5), width=5.6, speed=36.0, max_age=0.22, damage=65.0,
                            )
                        )

                elif active_domain.kind == "shadow_garden":
                    sg_center, sg_rad = (dx_c, dy_c, dz_c), drad
                    domain_tint = (0.65, 0.48, 1.25)
                    active_domain.append_monument(opaque_cubes, additive_cubes, sim_time)
                    glow_lights.append(((dx_c, dy_c + 5.0, dz_c), (0.55, 0.25, 1.0), 145.0))
                    active_domain.tick_accum += dt
                    if active_domain.tick_accum >= 0.24:
                        active_domain.tick_accum = 0.0
                        # Shadow tendrils & Totality strikes erupt beneath trapped enemies!
                        for e in list(enemies):
                            if math.hypot(e.x - dx_c, e.z - dz_c) <= drad:
                                append_3d_beam(
                                    opaque_cubes, e.x, dy_c, e.z, e.x, e.y + 2.4, e.z, 0.45, 0.45, 0.0, (0.04, 0.02, 0.08, 1.0), 1.0
                                )
                                ring_waves.append(RingWave3D(e.x, e.y + 0.2, e.z, 0, 1, 0, 0.2, 2.6, 0.14, (0.55, 0.25, 1.0), 0.24))
                                damage_enemies_radius(e.x, e.y + 1.0, e.z, 2.2, 34.0, knock_strength=4.0, theme="shadow")

        # Update destructible world & re-upload floor ONLY when modified
        prev_hd = world.houses_destroyed_count
        world.update(dt, infinity_pos=inf_pos, infinity_radius=inf_rad)
        if world.houses_destroyed_count != prev_hd:
            ui_force_dirty = True
        if world.floor_dirty:
            floor_inst_vbo.write(world.floor_instances)
            world.floor_dirty = False

        # Update enemies & maintain all 4 Special-Grade JJK Rivals!
        for e in enemies:
            e.update(dt, world, rng, inf_pos, inf_rad, void_center, void_rad, sg_center, sg_rad)
            if e.archetype == "jogo" and rng.random() < 0.25:
                sparks.append(
                    SparkParticle(
                        e.x + rng.uniform(-0.2, 0.2), e.y + 2.35 * e.scale, e.z + rng.uniform(-0.2, 0.2),
                        rng.uniform(-0.6, 0.6), rng.uniform(1.2, 2.8), rng.uniform(-0.6, 0.6),
                        0.07, 0.0, (1.0, 0.45, 0.08, 0.9), 0.32,
                    )
                )

        for i in range(len(enemies)):
            ei = enemies[i]
            for j in range(i + 1, len(enemies)):
                ej = enemies[j]
                if abs(ei.y - ej.y) > 1.8:
                    continue
                edx, edz = ej.x - ei.x, ej.z - ei.z
                edist = math.hypot(edx, edz)
                if 0.001 < edist < 1.35:
                    push = (1.35 - edist) * 0.5
                    nx, nz = edx / edist, edz / edist
                    ei.x -= nx * push
                    ei.z -= nz * push
                    ej.x += nx * push
                    ej.z += nz * push

        if len(enemies) < TARGET_ENEMY_COUNT:
            respawn_timer -= dt
            if respawn_timer <= 0.0:
                respawn_timer = ENEMY_RESPAWN_INTERVAL
                present_specials = {e.archetype for e in enemies if e.is_special}
                missing_specials = [s for s in SPECIAL_NPC_TYPES if s not in present_specials]
                next_arch = missing_specials[0] if missing_specials else "curse"
                enemies.append(spawn_enemy_away_from(cam_x, cam_z, world, rng, archetype=next_arch))
                ui_force_dirty = True

        # --- Charging Sequences (Gojo Red, Gojo Hollow Purple, Sukuna Divine Flame Bow) ---
        anchor_x = cam_x + cam_fwd[0] * 2.5 - cam_up[0] * 0.12
        anchor_y = cam_y + cam_fwd[1] * 2.5 - cam_up[1] * 0.12
        anchor_z = cam_z + cam_fwd[2] * 2.5 - cam_up[2] * 0.12

        if charging_mode == "red":
            charge_timer += dt
            p = min(1.0, charge_timer / RED_CHARGE_TIME)
            rx = cam_x + cam_fwd[0] * 1.85 + cam_right[0] * 0.16 - cam_up[0] * 0.10
            ry = cam_y + cam_fwd[1] * 1.85 + cam_right[1] * 0.16 - cam_up[1] * 0.10
            rz = cam_z + cam_fwd[2] * 1.85 + cam_right[2] * 0.16 - cam_up[2] * 0.10
            r_pt = 0.12 + 0.20 * p
            opaque_spheres.extend((rx, ry, rz, r_pt * 0.55, r_pt * 0.55, r_pt * 0.55, 0, 0, 0, 1.0, 0.9, 0.92, 1.0, 1.0))
            additive_spheres.extend((rx, ry, rz, r_pt * 1.5, r_pt * 1.5, r_pt * 1.5, 0, 0, 0, 1.0, 0.12, 0.26, 0.85, 2.0))
            append_3d_ring(additive_cubes, rx, ry, rz, *cam_fwd, 0.65 - 0.35 * p, 0.035, (1.0, 0.22, 0.36, 0.9), 12, sim_time * 12.0)
            glow_lights.append(((rx, ry, rz), (1.0, 0.16, 0.28), 22.0))
            if charge_timer >= RED_CHARGE_TIME:
                charging_mode = ""
                red_bolts.append(RedProjectile(rx, ry, rz, *cam_fwd))

        elif charging_mode == "purple":
            prev_t = charge_timer
            charge_timer += dt
            if prev_t < PURPLE_MERGE_TIME <= charge_timer:
                shake_trauma = min(1.0, shake_trauma + 0.42)
                ring_waves.append(RingWave3D(anchor_x, anchor_y, anchor_z, *cam_fwd, 0.3, 4.2, 0.16, (0.85, 0.45, 1.0), 0.25))

            if charge_timer < PURPLE_MERGE_TIME:
                p = charge_timer / PURPLE_MERGE_TIME
                ease = p * p * (3.0 - 2.0 * p)
                sep = 1.5 * (1.0 - ease)
                twist = (1.0 - ease) * 2.2
                ox = (cam_right[0] * math.cos(twist) + cam_up[0] * math.sin(twist) * 0.4) * sep
                oy = (cam_right[1] * math.cos(twist) + cam_up[1] * math.sin(twist) * 0.4) * sep
                oz = (cam_right[2] * math.cos(twist) + cam_up[2] * math.sin(twist) * 0.4) * sep
                bx, by, bz = anchor_x - ox, anchor_y - oy, anchor_z - oz
                rx, ry, rz = anchor_x + ox, anchor_y + oy, anchor_z + oz
                ro = 0.30 + 0.18 * ease

                opaque_spheres.extend((bx, by, bz, ro * 0.52, ro * 0.52, ro * 0.52, 0, 0, 0, 0.80, 0.95, 1.0, 1.0, 1.0))
                additive_spheres.extend((bx, by, bz, ro * 1.25, ro * 1.25, ro * 1.25, 0, 0, 0, 0.12, 0.55, 1.0, 0.85, 2.0))
                append_3d_ring(additive_cubes, bx, by, bz, *cam_fwd, ro * 1.6, 0.035, (0.2, 0.7, 1.0, 0.85), 10, sim_time * 9.0)

                opaque_spheres.extend((rx, ry, rz, ro * 0.52, ro * 0.52, ro * 0.52, 0, 0, 0, 1.0, 0.80, 0.84, 1.0, 1.0))
                additive_spheres.extend((rx, ry, rz, ro * 1.25, ro * 1.25, ro * 1.25, 0, 0, 0, 1.0, 0.14, 0.28, 0.85, 2.0))
                append_3d_ring(additive_cubes, rx, ry, rz, *cam_fwd, ro * 1.6, 0.035, (1.0, 0.22, 0.36, 0.85), 10, -sim_time * 9.0)

                if p > 0.35 and rng.random() < 0.75:
                    lightning_bolts.append(
                        LightningBolt3D(
                            bx, by, bz, rx, ry, rz, rng,
                            core_color=(0.95, 0.88, 1.0, 1.0), glow_color=(0.75, 0.25, 1.0, 0.9),
                            thickness=0.045, jitter=0.28, duration=0.07, segments=5,
                        )
                    )
                glow_lights.append(((anchor_x, anchor_y, anchor_z), (0.65, 0.32, 1.0), 12.0 + 18.0 * ease))
            elif charge_timer < PURPLE_TOTAL_TIME:
                fp = (charge_timer - PURPLE_MERGE_TIME) / (PURPLE_TOTAL_TIME - PURPLE_MERGE_TIME)
                rf = 0.65 + 0.95 * fp
                opaque_spheres.extend((anchor_x, anchor_y, anchor_z, rf * 0.5, rf * 0.5, rf * 0.5, 0, 0, 0, 0.98, 0.90, 1.0, 1.0, 1.0))
                additive_spheres.extend((anchor_x, anchor_y, anchor_z, rf * 1.25, rf * 1.25, rf * 1.25, 0, 0, 0, 0.72, 0.18, 1.0, 0.9, 2.0))
                append_3d_ring(additive_cubes, anchor_x, anchor_y, anchor_z, *cam_up, rf * 1.65, 0.06, (0.85, 0.45, 1.0, 0.92), 14, sim_time * 14.0)
                append_3d_ring(additive_cubes, anchor_x, anchor_y, anchor_z, *cam_right, rf * 1.65, 0.06, (0.45, 0.65, 1.0, 0.88), 14, -sim_time * 14.0)
                glow_lights.append(((anchor_x, anchor_y, anchor_z), (0.80, 0.25, 1.0), 50.0))
            else:
                charging_mode = ""
                shake_trauma = min(1.0, shake_trauma + 0.78)
                sounds.play("purple_launch", 1.0)
                ring_waves.append(RingWave3D(anchor_x, anchor_y, anchor_z, *cam_fwd, 0.8, 7.5, 0.24, (0.82, 0.32, 1.0), 0.32, 16))
                purple_orbs.append(HollowPurpleProjectile(anchor_x, anchor_y, anchor_z, *cam_fwd))

        elif charging_mode == "flame":
            # Sukuna 3D Blazing Fire Bow & Arrow drawn right in front of your hands!
            charge_timer += dt
            p = min(1.0, charge_timer / FLAME_CHARGE_TIME)
            bow_cx = cam_x + cam_fwd[0] * 1.35
            bow_cy = cam_y + cam_fwd[1] * 1.35 - 0.08
            bow_cz = cam_z + cam_fwd[2] * 1.35
            tail_x = bow_cx - cam_fwd[0] * (0.75 * p)
            tail_y = bow_cy - cam_fwd[1] * (0.75 * p)
            tail_z = bow_cz - cam_fwd[2] * (0.75 * p)
            tip_x = bow_cx + cam_fwd[0] * 0.65
            tip_y = bow_cy + cam_fwd[1] * 0.65
            tip_z = bow_cz + cam_fwd[2] * 0.65

            # Blazing arrow shaft + swirling fire arrowhead ring + flame bow limbs!
            append_3d_beam(additive_cubes, tail_x, tail_y, tail_z, tip_x, tip_y, tip_z, 0.07, 0.07, sim_time * 10.0, (1.0, 0.92, 0.55, 0.98), 1.0)
            append_3d_beam(additive_cubes, tail_x, tail_y, tail_z, tip_x, tip_y, tip_z, 0.18, 0.18, -sim_time * 8.0, (1.0, 0.42, 0.08, 0.72), 1.0)
            top_limb = (bow_cx + cam_up[0] * 0.65 - cam_fwd[0] * 0.18, bow_cy + cam_up[1] * 0.65 - cam_fwd[1] * 0.18, bow_cz + cam_up[2] * 0.65 - cam_fwd[2] * 0.18)
            bot_limb = (bow_cx - cam_up[0] * 0.65 - cam_fwd[0] * 0.18, bow_cy - cam_up[1] * 0.65 - cam_fwd[1] * 0.18, bow_cz - cam_up[2] * 0.65 - cam_fwd[2] * 0.18)
            append_3d_beam(additive_cubes, bow_cx, bow_cy, bow_cz, *top_limb, 0.08, 0.12, 0.0, (1.0, 0.55, 0.12, 0.9), 1.0)
            append_3d_beam(additive_cubes, bow_cx, bow_cy, bow_cz, *bot_limb, 0.08, 0.12, 0.0, (1.0, 0.55, 0.12, 0.9), 1.0)
            append_3d_ring(additive_cubes, tip_x, tip_y, tip_z, *cam_fwd, 0.25 + 0.35 * p, 0.05, (1.0, 0.65, 0.15, 0.92), 12, sim_time * 16.0)
            glow_lights.append(((tip_x, tip_y, tip_z), (1.0, 0.52, 0.12), 38.0))
            if charge_timer >= FLAME_CHARGE_TIME:
                charging_mode = ""
                ring_waves.append(RingWave3D(tip_x, tip_y, tip_z, *cam_fwd, 0.4, 4.5, 0.18, (1.0, 0.55, 0.12), 0.25))
                fire_arrows.append(FireArrowProjectile(tip_x, tip_y, tip_z, *cam_fwd))

        # --- Yuji Continuous [3] Piercing Blood Sweeping Laser & [5] Soul Dismantle Storm ---
        if piercing_blood_timer > 0.0:
            piercing_blood_timer = max(0.0, piercing_blood_timer - dt)
            sx = cam_x + cam_fwd[0] * 0.95 - cam_up[0] * 0.12
            sy = cam_y + cam_fwd[1] * 0.95 - cam_up[1] * 0.12
            sz = cam_z + cam_fwd[2] * 0.95 - cam_up[2] * 0.12
            ex, ey, ez = raycast_aim_point(sx, sy, sz, *cam_fwd, 52.0, world)

            append_3d_beam(additive_cubes, sx, sy, sz, ex, ey, ez, 0.09, 0.09, sim_time * 20.0, (1.0, 0.85, 0.88, 0.98), 1.0)
            append_3d_beam(additive_cubes, sx, sy, sz, ex, ey, ez, 0.26, 0.26, -sim_time * 15.0, (0.95, 0.08, 0.22, 0.78), 1.0)
            for ring_d in (1.5, 6.0, 13.0, 22.0):
                rx_r, ry_r, rz_r = sx + cam_fwd[0] * ring_d, sy + cam_fwd[1] * ring_d, sz + cam_fwd[2] * ring_d
                if (rx_r - sx) ** 2 + (rz_r - sz) ** 2 <= (ex - sx) ** 2 + (ez - sz) ** 2:
                    append_3d_ring(additive_cubes, rx_r, ry_r, rz_r, *cam_fwd, 0.45, 0.04, (1.0, 0.18, 0.32, 0.85), 10, sim_time * 18.0)

            world.carve_floor(ex, ez, 2.4, 1.1, scorch_rgb=(0.35, 0.05, 0.10), spawn_chunks=rng.random() < 0.3)
            if world.damage_houses_sphere(ex, ey, ez, 2.6, 520.0 * dt, mode="erase", accent_color=(1.0, 0.12, 0.26, 0.95)) > 0:
                sounds.play("structure_break", 0.55, min_interval=0.11)
            # Hit any enemy along the laser ray
            for d_step in range(3, 52, 3):
                px_b, py_b, pz_b = sx + cam_fwd[0] * d_step, sy + cam_fwd[1] * d_step, sz + cam_fwd[2] * d_step
                if (px_b - sx) ** 2 + (pz_b - sz) ** 2 > (ex - sx) ** 2 + (ez - sz) ** 2 + 4.0:
                    break
                damage_enemies_radius(px_b, py_b, pz_b, 2.1, 340.0 * dt, knock_strength=10.0, theme="red", dir_xz=(cam_fwd[0], cam_fwd[2]))
            glow_lights.append(((ex, ey + 0.5, ez), (1.0, 0.12, 0.25), 42.0))

        if soul_barrage_timer > 0.0:
            soul_barrage_timer = max(0.0, soul_barrage_timer - dt)
            soul_barrage_tick -= dt
            if soul_barrage_tick <= 0.0:
                soul_barrage_tick = 0.11
                sounds.play("slash", 0.75)
                hx = cam_x + cam_fwd[0] * rng.uniform(3.2, 7.5) + rng.uniform(-2.0, 2.0)
                hy = cam_y + cam_fwd[1] * 4.0 + rng.uniform(-1.0, 1.5)
                hz = cam_z + cam_fwd[2] * rng.uniform(3.2, 7.5) + rng.uniform(-2.0, 2.0)
                spawn_black_flash_bolts(hx, hy, hz, count=4, span=5.0)
                slash_blades.append(SlashBlade3D(hx, hy, hz, *cam_fwd, roll=rng.uniform(-1.5, 1.5), width=5.2, speed=28.0, max_age=0.20))
                world.carve_floor(hx, hz, 3.6, 1.2, scorch_rgb=(0.16, 0.04, 0.08))
                world.damage_houses_sphere(hx, hy, hz, 4.5, 95.0, mode="repel")
                damage_enemies_radius(hx, hy, hz, 5.2, 115.0, knock_strength=16.0, theme="red", dir_xz=(cam_fwd[0], cam_fwd[2]))

        # --- Update Projectiles & Shikigami ---
        # 1. Gojo Blue Orbs (with tilted accretion rings + azure lightning)
        live_blues = []
        for b_orb in blue_orbs:
            b_orb.age += dt
            b_orb.speed = max(3.6, b_orb.speed * (1.0 - 1.35 * dt))
            b_orb.x += b_orb.dx * b_orb.speed * dt
            b_orb.y += b_orb.dy * b_orb.speed * dt
            b_orb.z += b_orb.dz * b_orb.speed * dt
            fl_h = world.get_floor_height(b_orb.x, b_orb.z)
            if b_orb.y < fl_h + 1.4:
                b_orb.y = fl_h + 1.4
                b_orb.dy = max(0.0, b_orb.dy)

            b_orb._carve_accum += dt
            if b_orb._carve_accum >= 0.06:
                b_orb._carve_accum = 0.0
                if b_orb.y - fl_h < 4.2 and world.carve_floor(b_orb.x, b_orb.z, 3.6, 1.35, (0.08, 0.24, 0.48), impulse_y=7.5):
                    sounds.play("structure_break", 0.45, min_interval=0.14)
                if world.damage_houses_sphere(b_orb.x, b_orb.y, b_orb.z, 5.6, 20.0, mode="attract") > 0:
                    sounds.play("structure_break", 0.65, min_interval=0.11)

            survivors = []
            for e in enemies:
                dx, dy, dz = b_orb.x - e.x, b_orb.y - (e.y + 0.9), b_orb.z - e.z
                d = math.sqrt(dx * dx + dy * dy + dz * dz)
                if d < 14.5:
                    nx, ny, nz = dx / max(0.1, d), dy / max(0.1, d), dz / max(0.1, d)
                    pull = (1.0 - d / 14.5) * 34.0 + 9.0
                    e.vx += (nx * pull - nz * 10.0 - e.vx * 2.5) * dt * 4.5
                    e.vy += (ny * pull + 6.5 - e.vy * 1.5) * dt * 4.0
                    e.vz += (nz * pull + nx * 10.0 - e.vz * 2.5) * dt * 4.5
                    e.ragdoll_timer = max(e.ragdoll_timer, 0.25)
                    if d < 2.3:
                        if e.take_damage(220.0 * dt) or b_orb.age >= b_orb.max_age:
                            defeat_enemy(e, nx, nz, theme="blue")
                            continue
                survivors.append(e)
            enemies = survivors

            if b_orb.age >= b_orb.max_age:
                shockwaves.append(ShockwaveSphere(b_orb.x, b_orb.y, b_orb.z, 3.2, 0.2, (0.20, 0.72, 1.0), 0.22))
                ring_waves.append(RingWave3D(b_orb.x, b_orb.y, b_orb.z, 0, 1, 0, 4.2, 0.2, 0.18, (0.25, 0.78, 1.0), 0.22))
                continue

            rb = 1.15 * (1.0 + 0.11 * math.sin(sim_time * 28.0))
            opaque_spheres.extend((b_orb.x, b_orb.y, b_orb.z, rb * 0.48, rb * 0.48, rb * 0.48, 0, 0, 0, 0.85, 0.97, 1.0, 1.0, 1.0))
            additive_spheres.extend((b_orb.x, b_orb.y, b_orb.z, rb * 1.15, rb * 1.15, rb * 1.15, 0, 0, 0, 0.12, 0.58, 1.0, 0.88, 2.0))
            additive_spheres.extend((b_orb.x, b_orb.y, b_orb.z, rb * 1.85, rb * 1.85, rb * 1.85, 0, 0, 0, 0.08, 0.38, 1.0, 0.45, 2.0))
            append_3d_ring(additive_cubes, b_orb.x, b_orb.y, b_orb.z, 0.25, 0.92, 0.2, rb * 1.95, 0.07, (0.35, 0.82, 1.0, 0.88), 14, sim_time * 10.0)
            append_3d_ring(additive_cubes, b_orb.x, b_orb.y, b_orb.z, -0.3, 0.88, -0.25, rb * 1.5, 0.05, (0.7, 0.92, 1.0, 0.75), 12, -sim_time * 12.0)
            if rng.random() < 0.45:
                ang = rng.uniform(0.0, math.tau)
                lightning_bolts.append(
                    LightningBolt3D(
                        b_orb.x + math.cos(ang) * 3.4, b_orb.y + rng.uniform(-1.4, 1.4), b_orb.z + math.sin(ang) * 3.4,
                        b_orb.x, b_orb.y, b_orb.z, rng,
                        core_color=(0.8, 0.95, 1.0, 1.0), glow_color=(0.15, 0.65, 1.0, 0.85), thickness=0.06, duration=0.09,
                    )
                )
            glow_lights.append(((b_orb.x, b_orb.y, b_orb.z), (0.15, 0.62, 1.0), 62.0))
            live_blues.append(b_orb)
        blue_orbs = live_blues

        # 2. Gojo Red Bolts
        live_reds = []
        for r_proj in red_bolts:
            r_proj.age += dt
            r_proj._ring_accum += dt
            prev_p = (r_proj.x, r_proj.y, r_proj.z)
            exploded = False
            for _ in range(3):
                sd = (r_proj.speed * dt) / 3.0
                r_proj.x += r_proj.dx * sd
                r_proj.y += r_proj.dy * sd
                r_proj.z += r_proj.dz * sd
                fl_h = world.get_floor_height(r_proj.x, r_proj.z)
                hit_e = any((e.x - r_proj.x) ** 2 + ((e.y + 1.0) - r_proj.y) ** 2 + (e.z - r_proj.z) ** 2 < 2.2 for e in enemies)
                if r_proj.y <= fl_h + 0.38 or point_hits_house(r_proj.x, r_proj.y, r_proj.z, 0.4, world) or hit_e or abs(r_proj.x) > ARENA_HALF_SIZE or abs(r_proj.z) > ARENA_HALF_SIZE:
                    trigger_red_explosion(r_proj.x, max(fl_h + 0.3, r_proj.y), r_proj.z)
                    exploded = True
                    break
            if exploded or r_proj.age >= r_proj.max_age:
                if not exploded:
                    trigger_red_explosion(r_proj.x, r_proj.y, r_proj.z)
                continue
            append_3d_beam(additive_cubes, *prev_p, r_proj.x, r_proj.y, r_proj.z, 0.22, 0.22, 0.0, (1.0, 0.20, 0.34, 0.85), 1.0)
            if r_proj._ring_accum >= 0.055:
                r_proj._ring_accum = 0.0
                ring_waves.append(RingWave3D(r_proj.x, r_proj.y, r_proj.z, r_proj.dx, r_proj.dy, r_proj.dz, 0.3, 1.8, 0.07, (1.0, 0.25, 0.38), 0.18, 10))
            opaque_spheres.extend((r_proj.x, r_proj.y, r_proj.z, 0.30, 0.30, 0.30, 0, 0, 0, 1.0, 0.9, 0.92, 1.0, 1.0))
            additive_spheres.extend((r_proj.x, r_proj.y, r_proj.z, 0.78, 0.78, 0.78, 0, 0, 0, 1.0, 0.14, 0.28, 0.9, 2.0))
            glow_lights.append(((r_proj.x, r_proj.y, r_proj.z), (1.0, 0.16, 0.28), 44.0))
            live_reds.append(r_proj)
        red_bolts = live_reds

        # 3. Gojo Hollow Purple (upgraded with gyroscopic rings, sonic boom rings & crackling 3D lightning!)
        live_purples = []
        for proj in purple_orbs:
            proj.age += dt
            if proj.age > proj.max_age:
                continue
            sd = proj.speed * dt
            proj.x += proj.dx * sd
            proj.y += proj.dy * sd
            proj.z += proj.dz * sd

            if proj.y < 1.45:
                proj.y = 1.45
                if proj.dy < 0.0:
                    proj.dy = 0.0
                    h_len = math.hypot(proj.dx, proj.dz)
                    if h_len > 1e-5:
                        proj.dx, proj.dz = proj.dx / h_len, proj.dz / h_len

            if proj.y < 4.8 and world.carve_floor(proj.x, proj.z, 5.2, 2.7, (0.30, 0.08, 0.46), impulse_y=11.5):
                sounds.play("structure_break", 0.55, min_interval=0.10)
            if world.damage_houses_sphere(proj.x, proj.y, proj.z, 5.4, 999.0, mode="erase", dir_vec=(proj.dx, proj.dy, proj.dz)) > 0:
                sounds.play("structure_break", 0.85, min_interval=0.08)
                shake_trauma = min(1.0, shake_trauma + 0.18)

            damage_enemies_radius(proj.x, proj.y, proj.z, 5.0, 999.0, theme="purple", dir_xz=(proj.dx, proj.dz))

            pulse = 1.0 + 0.09 * math.sin(sim_time * 36.0)
            rm = 2.3 * pulse
            opaque_spheres.extend((proj.x, proj.y, proj.z, rm * 0.50, rm * 0.50, rm * 0.50, 0, 0, 0, 0.98, 0.92, 1.0, 1.0, 1.0))
            additive_spheres.extend((proj.x, proj.y, proj.z, rm, rm, rm, 0, 0, 0, 0.72, 0.16, 1.0, 0.90, 2.0))
            additive_spheres.extend((proj.x, proj.y, proj.z, rm * 1.55, rm * 1.55, rm * 1.55, 0, 0, 0, 0.48, 0.10, 0.98, 0.52, 2.0))
            # Gyroscopic interlocking violet/blue/red halo rings around the orb!
            append_3d_ring(additive_cubes, proj.x, proj.y, proj.z, proj.dx, proj.dy, proj.dz, rm * 1.38, 0.11, (0.92, 0.65, 1.0, 0.92), 16, sim_time * 14.0)
            append_3d_ring(additive_cubes, proj.x, proj.y, proj.z, -proj.dz, 0.6, proj.dx, rm * 1.25, 0.08, (0.35, 0.68, 1.0, 0.80), 14, -sim_time * 11.0)

            proj._ring_accum += dt
            if proj._ring_accum >= 0.09:
                proj._ring_accum = 0.0
                ring_waves.append(RingWave3D(proj.x, proj.y, proj.z, proj.dx, proj.dy, proj.dz, rm * 0.8, rm * 2.1, 0.14, (0.78, 0.25, 1.0), 0.28, 14))

            if rng.random() < 0.85:
                ang = rng.uniform(0.0, math.tau)
                g_col = (0.78, 0.22, 1.0, 0.92) if rng.random() < 0.6 else ((0.2, 0.65, 1.0, 0.9) if rng.random() < 0.5 else (1.0, 0.2, 0.36, 0.9))
                lightning_bolts.append(
                    LightningBolt3D(
                        proj.x, proj.y, proj.z,
                        proj.x + math.cos(ang) * 4.8, max(0.15, proj.y + rng.uniform(-2.4, 2.8)), proj.z + math.sin(ang) * 4.8,
                        rng, core_color=(0.98, 0.92, 1.0, 1.0), glow_color=g_col, thickness=0.10, jitter=0.65, duration=0.11,
                    )
                )
            glow_lights.append(((proj.x, proj.y, proj.z), (0.76, 0.22, 1.0), 115.0))
            live_purples.append(proj)
        purple_orbs = live_purples

        # 4. Sukuna / Yuji 3D Crescent Razor Slash Blades
        live_slashes = []
        for sb in slash_blades:
            sb.age += dt
            if sb.age >= sb.max_age:
                continue
            sd = sb.speed * dt
            sb.x += sb.dx * sd
            sb.y += sb.dy * sd
            sb.z += sb.dz * sd
            fl_h = world.get_floor_height(sb.x, sb.z)
            if sb.y < fl_h + 2.2:
                world.carve_floor(sb.x, sb.z, 2.2, 1.15, (0.28, 0.05, 0.08), spawn_chunks=rng.random() < 0.25)
            if world.damage_houses_sphere(sb.x, sb.y, sb.z, sb.width * 0.48, sb.damage * 1.4, mode="erase", dir_vec=(sb.dx, sb.dy, sb.dz), accent_color=(1.0, 0.18, 0.30, 0.92)) > 0:
                sounds.play("structure_break", 0.55, min_interval=0.10)

            survivors = []
            for e in enemies:
                if id(e) not in sb.hit_ids:
                    if (e.x - sb.x) ** 2 + ((e.y + 1.0) - sb.y) ** 2 + (e.z - sb.z) ** 2 <= (sb.width * 0.58) ** 2:
                        sb.hit_ids.add(id(e))
                        if e.take_damage(sb.damage):
                            defeat_enemy(e, sb.dx, sb.dz, theme="red")
                            continue
                        else:
                            e.apply_impulse(sb.dx * 12.0, 4.5, sb.dz * 12.0, 0.4)
                survivors.append(e)
            enemies = survivors

            sb.append_instances(opaque_cubes, additive_cubes)
            glow_lights.append(((sb.x, sb.y, sb.z), (1.0, 0.15, 0.28), 32.0))
            live_slashes.append(sb)
        slash_blades = live_slashes

        # 5. Sukuna Fire Arrows & 18m Fire Tornado Pillars
        live_arrows = []
        for fa in fire_arrows:
            fa.age += dt
            prev_a = (fa.x, fa.y, fa.z)
            sd = fa.speed * dt
            fa.x += fa.dx * sd
            fa.y += fa.dy * sd
            fa.z += fa.dz * sd
            fl_h = world.get_floor_height(fa.x, fa.z)
            hit_e = any((e.x - fa.x) ** 2 + ((e.y + 1.0) - fa.y) ** 2 + (e.z - fa.z) ** 2 < 2.8 for e in enemies)
            if fa.y <= fl_h + 0.4 or point_hits_house(fa.x, fa.y, fa.z, 0.5, world) or hit_e or fa.age >= fa.max_age:
                trigger_flame_explosion(fa.x, max(fl_h + 0.3, fa.y), fa.z)
                continue
            append_3d_beam(additive_cubes, *prev_a, fa.x, fa.y, fa.z, 0.28, 0.28, sim_time * 12.0, (1.0, 0.72, 0.22, 0.95), 1.0)
            append_3d_ring(additive_cubes, fa.x, fa.y, fa.z, fa.dx, fa.dy, fa.dz, 0.75, 0.08, (1.0, 0.45, 0.10, 0.88), 10, sim_time * 15.0)
            glow_lights.append(((fa.x, fa.y, fa.z), (1.0, 0.52, 0.12), 68.0))
            live_arrows.append(fa)
        fire_arrows = live_arrows

        live_pillars = []
        for fp in fire_pillars:
            fp.age += dt
            if fp.age >= fp.duration:
                continue
            p = fp.age / fp.duration
            fade = min(1.0, p * 6.0) * (1.0 - p)
            h_col = 18.0 * min(1.0, p * 4.5)
            r_col = (2.8 + 1.8 * p) * (0.4 + 0.6 * fade)
            append_3d_beam(additive_cubes, fp.x, fp.y, fp.z, fp.x, fp.y + h_col, fp.z, r_col * 0.9, r_col * 0.9, sim_time * 6.0, (1.0, 0.88, 0.42, 0.85 * fade), 1.0)
            append_3d_beam(additive_cubes, fp.x, fp.y, fp.z, fp.x, fp.y + h_col * 1.05, fp.z, r_col * 1.9, r_col * 1.9, -sim_time * 5.0, (1.0, 0.35, 0.06, 0.52 * fade), 1.0)
            for k in range(5):
                ry = fp.y + ((k * 3.4 + sim_time * 14.0) % max(1.0, h_col))
                append_3d_ring(additive_cubes, fp.x, ry, fp.z, 0, 1, 0, r_col * 1.35, 0.22, (1.0, 0.55, 0.12, 0.78 * fade), 14, sim_time * 8.0 + k)
            glow_lights.append(((fp.x, fp.y + 5.0, fp.z), (1.0, 0.48, 0.10), 185.0 * fade))
            live_pillars.append(fp)
        fire_pillars = live_pillars

        # 6. Yuji Delayed Divergent Fist Second Impact
        live_div = []
        for di in divergent_impacts:
            di.timer -= dt
            if di.timer <= 0.0:
                sounds.play("black_flash", 0.75)
                shake_trauma = min(1.0, shake_trauma + 0.38)
                ring_waves.append(RingWave3D(di.x, di.y, di.z, di.dx, 0.2, di.dz, 0.3, 6.2, 0.22, (0.12, 0.95, 1.0), 0.28))
                shockwaves.append(ShockwaveSphere(di.x, di.y, di.z, 0.4, 5.2, (0.12, 0.85, 1.0), 0.25))
                world.carve_floor(di.x, di.z, 4.5, 1.4, (0.06, 0.28, 0.36))
                world.damage_houses_sphere(di.x, di.y, di.z, 4.8, 120.0, mode="repel")
                damage_enemies_radius(di.x, di.y, di.z, 5.5, 150.0, knock_strength=22.0, theme="teal", dir_xz=(di.dx, di.dz))
            else:
                additive_spheres.extend((di.x, di.y, di.z, 0.55, 0.55, 0.55, 0, 0, 0, 0.15, 0.92, 1.0, 0.85, 2.0))
                live_div.append(di)
        divergent_impacts = live_div

        # 7. Megumi Shikigami: Nue, Divine Dog: Totality & Max Elephant
        live_nues = []
        for nb in nue_birds:
            nb.age += dt
            if nb.age >= nb.max_age:
                continue
            nb.x += nb.dx * nb.speed * dt
            nb.z += nb.dz * nb.speed * dt
            nb.bolt_timer -= dt
            if nb.bolt_timer <= 0.0:
                nb.bolt_timer = 0.16
                fl_b = world.get_floor_height(nb.x, nb.z)
                sounds.play("thunder", 0.72, min_interval=0.10)
                lightning_bolts.append(
                    LightningBolt3D(
                        nb.x, nb.y - 0.3, nb.z, nb.x + rng.uniform(-1.2, 1.2), fl_b + 0.1, nb.z + rng.uniform(-1.2, 1.2),
                        rng, core_color=(0.98, 0.90, 1.0, 1.0), glow_color=(0.75, 0.25, 1.0, 0.95), thickness=0.15, jitter=0.8, duration=0.20,
                    )
                )
                ring_waves.append(RingWave3D(nb.x, fl_b + 0.2, nb.z, 0, 1, 0, 0.4, 5.0, 0.16, (0.78, 0.30, 1.0), 0.25))
                world.carve_floor(nb.x, nb.z, 3.8, 1.2, (0.24, 0.10, 0.36))
                world.damage_houses_sphere(nb.x, fl_b + 1.8, nb.z, 4.8, 110.0, mode="repel")
                damage_enemies_radius(nb.x, fl_b + 1.2, nb.z, 5.2, 145.0, knock_strength=16.0, theme="shadow")
            nb.append_instances(opaque_cubes, additive_cubes)
            glow_lights.append(((nb.x, nb.y - 1.5, nb.z), (0.75, 0.28, 1.0), 55.0))
            live_nues.append(nb)
        nue_birds = live_nues

        live_dogs = []
        for dd in divine_dogs:
            dd.age += dt
            if dd.age >= dd.max_age:
                continue
            dd.x += dd.dx * dd.speed * dt
            dd.z += dd.dz * dd.speed * dt
            dd.y = world.get_floor_height(dd.x, dd.z)
            if world.damage_houses_sphere(dd.x, dd.y + 1.2, dd.z, 2.8, 160.0, mode="repel") > 0:
                sounds.play("structure_break", 0.65, min_interval=0.10)
            survivors = []
            for e in enemies:
                if id(e) not in dd.hit_ids and math.hypot(e.x - dd.x, e.z - dd.z) < 3.0:
                    dd.hit_ids.add(id(e))
                    sounds.play("slash", 0.85)
                    slash_blades.append(SlashBlade3D(e.x, e.y + 1.1, e.z, dd.dx, 0.1, dd.dz, roll=0.6, width=3.8, speed=12.0, max_age=0.18, glow_rgb=(0.65, 0.2, 1.0)))
                    if e.take_damage(210.0):
                        defeat_enemy(e, dd.dx, dd.dz, theme="shadow")
                        continue
                    else:
                        e.apply_impulse(dd.dx * 22.0, 9.0, dd.dz * 22.0, 0.8)
                survivors.append(e)
            enemies = survivors
            dd.append_instances(opaque_cubes, additive_cubes)
            live_dogs.append(dd)
        divine_dogs = live_dogs

        live_elephants = []
        for el in elephants:
            if not el.impacted:
                el.vy -= 42.0 * dt
                el.y += el.vy * dt
                el.floor_y = world.get_floor_height(el.x, el.z)
                # Smash houses on the way down!
                world.damage_houses_sphere(el.x, el.y + 1.5, el.z, 4.5, 240.0, mode="repel")
                if el.y <= el.floor_y:
                    el.y = el.floor_y
                    el.impacted = True
                    shake_trauma = min(1.0, shake_trauma + 0.88)
                    sounds.play("red_blast", 0.95)
                    sounds.play("structure_break", 0.9)
                    world.carve_floor(el.x, el.z, 9.6, 2.5, (0.08, 0.26, 0.42), impulse_y=15.0)
                    world.damage_houses_sphere(el.x, el.y + 1.5, el.z, 9.2, 280.0, mode="repel")
                    # Tidal water shockwave rings!
                    ring_waves.append(RingWave3D(el.x, el.y + 0.35, el.z, 0, 1, 0, 1.2, 14.5, 0.32, (0.22, 0.75, 1.0), 0.45, 18))
                    shockwaves.append(ShockwaveSphere(el.x, el.y + 0.5, el.z, 1.0, 10.5, (0.20, 0.70, 1.0), 0.35))
                    damage_enemies_radius(el.x, el.y + 1.0, el.z, 11.0, 320.0, knock_strength=30.0, theme="blue")
            else:
                el.linger -= dt
                if el.linger <= 0.0:
                    continue
            el.append_instances(opaque_cubes)
            live_elephants.append(el)
        elephants = live_elephants

        # --- Update Lightning Bolts, 3D Ring Waves, Fresnel Domes & Sparks ---
        live_bolts = []
        for lb in lightning_bolts:
            lb.age += dt
            if lb.age < lb.duration:
                lb.append_instances(opaque_cubes, additive_cubes)
                live_bolts.append(lb)
        lightning_bolts = live_bolts

        live_rings = []
        for rw in ring_waves:
            rw.age += dt
            if rw.age < rw.duration:
                rw.append_instances(additive_cubes)
                live_rings.append(rw)
        ring_waves = live_rings

        live_waves = []
        for sw in shockwaves:
            sw.age += dt
            if sw.age < sw.duration:
                p = sw.age / sw.duration
                r_cur = sw.start_r + (sw.end_r - sw.start_r) * (1.0 - (1.0 - p) ** 2.2)
                additive_spheres.extend((sw.x, sw.y, sw.z, r_cur, r_cur, r_cur, 0, 0, 0, *sw.color, (1.0 - p) * 0.85, 2.0))
                live_waves.append(sw)
        shockwaves = live_waves

        world.append_instances(opaque_cubes, additive_cubes)
        for e in enemies:
            e.append_instances(opaque_cubes, additive_cubes, sim_time)

        live_sparks = []
        for pt in sparks:
            pt.life -= dt
            if pt.life <= 0.0:
                continue
            pt.vy -= pt.gravity * dt
            pt.x += pt.vx * dt
            pt.y += pt.vy * dt
            pt.z += pt.vz * dt
            fl_y = world.get_floor_height(pt.x, pt.z) + 0.05
            if pt.y < fl_y:
                pt.y = fl_y
                pt.vy = abs(pt.vy) * 0.3
                pt.vx *= 0.7
                pt.vz *= 0.7
            ratio = pt.life / pt.max_life
            fade_s = 0.35 + 0.65 * ratio
            r, g, b, a = pt.color
            t_buf = additive_cubes if pt.additive else opaque_cubes
            t_buf.extend(
                (
                    pt.x, pt.y, pt.z,
                    pt.sx * fade_s, pt.sy * fade_s, pt.sz * fade_s,
                    pt.yaw, pt.pitch, pt.roll,
                    r, g, b, a * ratio,
                    1.0 if pt.additive else 0.0,
                )
            )
            live_sparks.append(pt)
        sparks = live_sparks

        # --- Camera & First-Person Sorcerer Hands ---
        bob_y = math.sin(bob_timer) * (0.055 if sprinting else 0.032) if (on_ground and is_moving) else 0.0
        shake_amt = (shake_trauma * shake_trauma) * 0.24
        sh_x = rng.uniform(-shake_amt, shake_amt) if shake_amt > 0.0 else 0.0
        sh_y = rng.uniform(-shake_amt, shake_amt) if shake_amt > 0.0 else 0.0
        sh_z = rng.uniform(-shake_amt, shake_amt) if shake_amt > 0.0 else 0.0

        eye = (cam_x + sh_x, cam_y + bob_y + sh_y, cam_z + sh_z)
        active_hand_anim = charging_mode if charging_mode else hand_anim_mode
        if not (cid == "megumi" and toggle_active and on_ground):
            append_first_person_hands(
                opaque_cubes, additive_cubes, current_char(), eye, cam_fwd, cam_right, cam_up,
                bob_timer, active_hand_anim, charge_timer if charging_mode else (0.4 - hand_anim_timer), toggle_active,
            )

        target = (eye[0] + cam_fwd[0], eye[1] + cam_fwd[1], eye[2] + cam_fwd[2])
        proj_mat = perspective(current_fov, width / height, 0.1, 280.0)
        view_mat = look_at(eye, target, (0.0, 1.0, 0.0))
        mvp_bytes = mat4_to_gl_bytes(mat4_mul(proj_mat, view_mat))

        glow_lights.sort(key=lambda item: item[2], reverse=True)
        g1 = glow_lights[0] if len(glow_lights) >= 1 else ((0.0, -50.0, 0.0), (0.0, 0.0, 0.0), 0.0)
        g2 = glow_lights[1] if len(glow_lights) >= 2 else ((0.0, -50.0, 0.0), (0.0, 0.0, 0.0), 0.0)
        g3 = glow_lights[2] if len(glow_lights) >= 3 else ((0.0, -50.0, 0.0), (0.0, 0.0, 0.0), 0.0)

        mesh_prog["u_mvp"].write(mvp_bytes)
        mesh_prog["u_cam_pos"].value = eye
        mesh_prog["u_glow1_pos"].value, mesh_prog["u_glow1_col"].value, mesh_prog["u_glow1_pow"].value = g1
        mesh_prog["u_glow2_pos"].value, mesh_prog["u_glow2_col"].value, mesh_prog["u_glow2_pow"].value = g2
        mesh_prog["u_glow3_pos"].value, mesh_prog["u_glow3_col"].value, mesh_prog["u_glow3_pow"].value = g3
        mesh_prog["u_domain_tint"].value = domain_tint
        mesh_prog["u_domain_mix"].value = domain_mix

        # --- Pass 1: Opaque 3D World ---
        ctx.depth_mask = True
        ctx.disable(moderngl.BLEND)
        dom_sky = (0.18, 0.03, 0.05) if (active_domain and active_domain.kind == "shrine") else (0.02, 0.015, 0.04)
        sky_r = 0.07 * (1.0 - domain_mix) + dom_sky[0] * domain_mix
        sky_g = 0.09 * (1.0 - domain_mix) + dom_sky[1] * domain_mix
        sky_b = 0.14 * (1.0 - domain_mix) + dom_sky[2] * domain_mix
        ctx.clear(sky_r, sky_g, sky_b)

        floor_vao.render(instances=floor_tile_count)

        if opaque_cubes:
            raw, cnt = pack_instances(opaque_cubes[: MAX_CUBE_INSTANCES * INSTANCE_STRIDE])
            cube_inst_vbo.write(raw)
            cube_vao.render(instances=cnt)

        if opaque_spheres:
            raw, cnt = pack_instances(opaque_spheres[: MAX_SPHERE_INSTANCES * INSTANCE_STRIDE])
            sphere_inst_vbo.write(raw)
            sphere_vao.render(instances=cnt)

        # --- Pass 2: Additive Fresnel Shells, Rings, Lightning & Slashes ---
        if additive_spheres or additive_cubes:
            ctx.enable(moderngl.BLEND)
            ctx.blend_func = (moderngl.SRC_ALPHA, moderngl.ONE)
            ctx.depth_mask = False

            if additive_spheres:
                raw, cnt = pack_instances(additive_spheres[: MAX_SPHERE_INSTANCES * INSTANCE_STRIDE])
                sphere_inst_vbo.write(raw)
                sphere_vao.render(instances=cnt)

            if additive_cubes:
                raw, cnt = pack_instances(additive_cubes[: MAX_CUBE_INSTANCES * INSTANCE_STRIDE])
                cube_inst_vbo.write(raw)
                cube_vao.render(instances=cnt)

            ctx.depth_mask = True

        # --- Pass 3: 2D JJK Character & Ability UI HUD ---
        hud.update(dt)
        ui_refresh_timer -= dt
        if ui_force_dirty or ui_refresh_timer <= 0.0:
            ui_force_dirty = False
            ui_refresh_timer = 0.033
            moves_cur = current_char()["moves"]
            cd_snapshot = {m["key"]: (cooldowns[m["key"]], m["cd"]) for m in moves_cur}
            dom_rem = max(0.0, active_domain.max_age - active_domain.age) if active_domain else 0.0
            active_rivals = [e.display_name for e in enemies if e.is_special]
            rgba_bytes = hud.render(
                char_index=char_index,
                selected_lmb_slot=selected_lmb_slot,
                cooldowns=cd_snapshot,
                cursed_energy=cursed_energy,
                max_ce=MAX_CE,
                toggle_active=toggle_active,
                floating_active=floating_active,
                domain_remaining=dom_rem,
                erased_count=erased_total,
                houses_destroyed=world.houses_destroyed_count,
                total_houses=total_houses_initial,
                active_rivals=active_rivals,
                charging_state=charging_mode,
            )
            ui_tex.write(rgba_bytes)

        ctx.disable(moderngl.DEPTH_TEST)
        ctx.enable(moderngl.BLEND)
        ctx.blend_func = (moderngl.SRC_ALPHA, moderngl.ONE_MINUS_SRC_ALPHA)
        ui_tex.use(location=0)
        ui_vao.render()
        ctx.enable(moderngl.DEPTH_TEST)

        pygame.display.flip()

    pygame.quit()


if __name__ == "__main__":
    main()
