import math
import random
from world import ARENA_HALF_SIZE, DestructibleWorld


PLAYABLE_CHARACTERS = [
    {
        "id": "gojo",
        "fkey": "F1",
        "name": "Satoru Gojo",
        "title": "Limitless & Six Eyes",
        "theme_rgb": (135, 105, 255),
        "sleeve_col": (0.10, 0.11, 0.16, 1.0),
        "hand_col": (0.94, 0.82, 0.74, 1.0),
        "aura_col": (0.35, 0.78, 1.0, 0.85),
        "moves": [
            {"key": "1", "name": "Lapse: Blue", "color": (45, 160, 255), "cost": 18, "cd": 2.8},
            {"key": "2", "name": "Reversal: Red", "color": (255, 52, 82), "cost": 20, "cd": 3.2},
            {"key": "3", "name": "Hollow Purple", "color": (192, 75, 255), "cost": 36, "cd": 5.4},
            {"key": "4", "name": "Infinity / Float", "color": (105, 240, 255), "cost": 0, "cd": 0.4},
            {"key": "5", "name": "Unlimited Void", "color": (225, 205, 255), "cost": 50, "cd": 13.5},
            {"key": "E", "name": "Limitless Warp", "color": (85, 200, 255), "cost": 10, "cd": 1.6},
        ],
    },
    {
        "id": "sukuna",
        "fkey": "F2",
        "name": "Ryomen Sukuna",
        "title": "King of Curses • Shrine",
        "theme_rgb": (255, 58, 78),
        "sleeve_col": (0.86, 0.83, 0.79, 1.0),
        "hand_col": (0.92, 0.76, 0.70, 1.0),
        "aura_col": (1.0, 0.18, 0.28, 0.88),
        "moves": [
            {"key": "1", "name": "Dismantle", "color": (255, 75, 95), "cost": 14, "cd": 1.5},
            {"key": "2", "name": "Cleave Web", "color": (255, 38, 68), "cost": 22, "cd": 3.0},
            {"key": "3", "name": "Divine Flame", "color": (255, 155, 35), "cost": 38, "cd": 5.8},
            {"key": "4", "name": "King's Air-Step", "color": (255, 95, 115), "cost": 0, "cd": 0.4},
            {"key": "5", "name": "Malevolent Shrine", "color": (215, 28, 52), "cost": 50, "cd": 14.0},
            {"key": "E", "name": "Shrine Blitz", "color": (255, 110, 120), "cost": 12, "cd": 1.8},
        ],
    },
    {
        "id": "yuji",
        "fkey": "F3",
        "name": "Yuji Itadori",
        "title": "Black Flash Vessel",
        "theme_rgb": (245, 48, 82),
        "sleeve_col": (0.12, 0.14, 0.22, 1.0),
        "hand_col": (0.94, 0.79, 0.71, 1.0),
        "aura_col": (0.95, 0.12, 0.24, 0.90),
        "moves": [
            {"key": "1", "name": "Divergent Fist", "color": (45, 215, 235), "cost": 14, "cd": 1.8},
            {"key": "2", "name": "Black Flash", "color": (240, 28, 58), "cost": 24, "cd": 3.2},
            {"key": "3", "name": "Piercing Blood", "color": (220, 22, 48), "cost": 30, "cd": 4.5},
            {"key": "4", "name": "Awakened Zone", "color": (255, 55, 85), "cost": 0, "cd": 0.4},
            {"key": "5", "name": "Soul Dismantle", "color": (255, 35, 95), "cost": 45, "cd": 11.0},
            {"key": "E", "name": "Crater Leap", "color": (255, 125, 95), "cost": 10, "cd": 1.8},
        ],
    },
    {
        "id": "megumi",
        "fkey": "F4",
        "name": "Megumi Fushiguro",
        "title": "Ten Shadows Technique",
        "theme_rgb": (155, 105, 245),
        "sleeve_col": (0.09, 0.11, 0.18, 1.0),
        "hand_col": (0.93, 0.81, 0.74, 1.0),
        "aura_col": (0.55, 0.28, 0.95, 0.88),
        "moves": [
            {"key": "1", "name": "Nue (Thunder)", "color": (190, 95, 255), "cost": 18, "cd": 2.6},
            {"key": "2", "name": "Divine Dog", "color": (125, 140, 185), "cost": 20, "cd": 2.8},
            {"key": "3", "name": "Max Elephant", "color": (95, 195, 255), "cost": 34, "cd": 5.2},
            {"key": "4", "name": "Shadow Meld", "color": (110, 85, 175), "cost": 0, "cd": 0.4},
            {"key": "5", "name": "Shadow Garden", "color": (145, 75, 235), "cost": 50, "cd": 13.5},
            {"key": "E", "name": "Shadow Step", "color": (130, 110, 210), "cost": 10, "cd": 1.6},
        ],
    },
]


SPECIAL_NPC_TYPES = ("jogo", "mahito", "hanami", "toji")


def dir_to_yaw_pitch(dx: float, dy: float, dz: float) -> tuple[float, float]:
    length = math.sqrt(dx * dx + dy * dy + dz * dz)
    if length <= 1e-8:
        return -math.pi * 0.5, 0.0
    nx, ny, nz = dx / length, dy / length, dz / length
    yaw = math.atan2(nz, nx)
    pitch = math.asin(max(-1.0, min(1.0, ny)))
    return yaw, pitch


def append_3d_beam(
    buf: list,
    ax: float,
    ay: float,
    az: float,
    bx: float,
    by: float,
    bz: float,
    width_x: float,
    width_y: float,
    roll: float,
    color: tuple,
    emissive: float = 1.0,
):
    dx, dy, dz = bx - ax, by - ay, bz - az
    length = math.sqrt(dx * dx + dy * dy + dz * dz)
    if length <= 1e-5:
        return
    yaw, pitch = dir_to_yaw_pitch(dx, dy, dz)
    mx, my, mz = (ax + bx) * 0.5, (ay + by) * 0.5, (az + bz) * 0.5
    buf.extend((mx, my, mz, width_x, width_y, length, yaw, pitch, roll, *color, emissive))


def append_first_person_hands(
    opaque_cubes: list,
    additive_cubes: list,
    char_meta: dict,
    eye: tuple,
    cam_fwd: tuple,
    cam_right: tuple,
    cam_up: tuple,
    bob_phase: float,
    anim_mode: str,
    anim_t: float,
    toggle_active: bool,
):
    """Renders stylized first-person 3D sorcerer forearms & hands with technique hand-signs."""
    char_id = char_meta["id"]
    sleeve = char_meta["sleeve_col"]
    skin = char_meta["hand_col"]
    aura = char_meta["aura_col"]

    sway_x = math.cos(bob_phase * 0.5) * 0.018
    sway_y = abs(math.sin(bob_phase)) * 0.016

    def cam_pt(f_dist, r_off, u_off):
        return (
            eye[0] + cam_fwd[0] * f_dist + cam_right[0] * (r_off + sway_x) + cam_up[0] * (u_off - sway_y),
            eye[1] + cam_fwd[1] * f_dist + cam_right[1] * (r_off + sway_x) + cam_up[1] * (u_off - sway_y),
            eye[2] + cam_fwd[2] * f_dist + cam_right[2] * (r_off + sway_x) + cam_up[2] * (u_off - sway_y),
        )

    # Default resting sorcerer stance
    l_sh = cam_pt(0.24, -0.34, -0.34)
    r_sh = cam_pt(0.24, 0.34, -0.34)
    l_hand = cam_pt(0.62, -0.24, -0.20)
    r_hand = cam_pt(0.64, 0.24, -0.19)

    if anim_mode in ("purple", "domain", "cleave", "piercing", "shadow_sign"):
        # Hands converge near center for hand-sign / blood compression / Ten Shadows puppet!
        l_hand = cam_pt(0.62, -0.06, -0.13)
        r_hand = cam_pt(0.63, 0.06, -0.12)
    elif anim_mode == "bow":
        # Sukuna Divine Flame: Left arm extended holding bow, right hand drawing fire string back!
        pull = min(1.0, anim_t * 2.2)
        l_hand = cam_pt(0.76, -0.05, -0.09)
        r_hand = cam_pt(0.52 - 0.14 * pull, 0.14, -0.10)
    elif anim_mode == "punch":
        # Yuji / Blitz forward punch thrust!
        thrust = math.sin(min(1.0, anim_t * 3.8) * math.pi)
        r_hand = cam_pt(0.64 + 0.36 * thrust, 0.18 - 0.14 * thrust, -0.17 + 0.08 * thrust)
        l_hand = cam_pt(0.54, -0.25, -0.22)
    elif anim_mode == "point":
        # Gojo Red / Blue or Sukuna Dismantle extended casting hand!
        r_hand = cam_pt(0.74, 0.10, -0.11)

    # Forearms
    append_3d_beam(opaque_cubes, *l_sh, *l_hand, 0.085, 0.085, 0.0, sleeve, 0.0)
    append_3d_beam(opaque_cubes, *r_sh, *r_hand, 0.085, 0.085, 0.0, sleeve, 0.0)

    # Yuji red hoodie cuff or Sukuna dark wrist tattoo band
    if char_id in ("yuji", "sukuna"):
        band_col = (0.78, 0.16, 0.22, 1.0) if char_id == "yuji" else (0.10, 0.08, 0.12, 1.0)
        l_wrist = tuple(l_sh[k] * 0.22 + l_hand[k] * 0.78 for k in range(3))
        r_wrist = tuple(r_sh[k] * 0.22 + r_hand[k] * 0.78 for k in range(3))
        append_3d_beam(opaque_cubes, *l_wrist, *l_hand, 0.092, 0.092, 0.0, band_col, 0.0)
        append_3d_beam(opaque_cubes, *r_wrist, *r_hand, 0.092, 0.092, 0.0, band_col, 0.0)

    # Hands / Fists
    yaw_f, pitch_f = dir_to_yaw_pitch(*cam_fwd)
    for hx, hy, hz in (l_hand, r_hand):
        opaque_cubes.extend((hx, hy, hz, 0.088, 0.082, 0.105, yaw_f, pitch_f, 0.0, *skin, 0.0))
        if toggle_active or anim_mode:
            additive_cubes.extend(
                (hx, hy, hz, 0.125, 0.120, 0.145, yaw_f, pitch_f, anim_t * 5.0, *aura[:3], 0.36, 1.0)
            )


def shortest_angle_diff(current: float, target: float) -> float:
    return (target - current + math.pi) % math.tau - math.pi


class Enemy:
    """Wandering Cursed Spirit OR Special-Grade JJK Rival (Jogō, Mahito, Hanami, Toji)."""

    def __init__(
        self,
        x: float,
        z: float,
        floor_y: float,
        rng: random.Random,
        archetype: str = "curse",
    ):
        self.x = x
        self.y = floor_y
        self.z = z
        self.vx = 0.0
        self.vy = 0.0
        self.vz = 0.0
        self.ragdoll_timer = 0.0
        self.blue_crush_exposure = 0.0
        self.archetype = archetype  # "curse", "jogo", "mahito", "hanami", "toji"

        self.is_special = archetype in SPECIAL_NPC_TYPES
        self.max_hp = 260.0 if self.is_special else 85.0
        self.hp = self.max_hp
        self.hit_flash = 0.0

        self.heading = rng.uniform(-math.pi, math.pi)
        self.target_heading = self.heading
        self.walking = True
        self.state_timer = rng.uniform(1.0, 3.8)
        self.walk_phase = rng.uniform(0.0, math.tau)
        self.domain_stunned = False

        if archetype == "jogo":
            self.display_name = "Jogō"
            self.speed = 3.8
            self.scale = 1.15
            self.body_color = (0.68, 0.58, 0.42, 1.0)  # Tan cloak
            self.limb_color = (0.20, 0.18, 0.18, 1.0)
            self.head_color = (0.42, 0.36, 0.33, 1.0)  # Volcano stone head
            self.eye_color = (1.0, 0.45, 0.10, 1.0)
            self.aura_rgb = (1.0, 0.42, 0.10)
        elif archetype == "mahito":
            self.display_name = "Mahito"
            self.speed = 4.1
            self.scale = 1.12
            self.body_color = (0.14, 0.16, 0.24, 1.0)
            self.limb_color = (0.76, 0.72, 0.74, 1.0)  # Patchwork skin
            self.head_color = (0.80, 0.76, 0.78, 1.0)
            self.eye_color = (0.55, 0.85, 1.0, 1.0)
            self.aura_rgb = (0.62, 0.28, 0.95)
        elif archetype == "hanami":
            self.display_name = "Hanami"
            self.speed = 3.3
            self.scale = 1.34
            self.body_color = (0.85, 0.83, 0.80, 1.0)  # Pale bark muscular body
            self.limb_color = (0.58, 0.16, 0.18, 1.0)  # Crimson hakama/wrap
            self.head_color = (0.84, 0.82, 0.78, 1.0)
            self.eye_color = (0.15, 0.10, 0.10, 1.0)
            self.aura_rgb = (0.35, 0.85, 0.45)
        elif archetype == "toji":
            self.display_name = "Toji Fushiguro"
            self.speed = 6.2  # Heavenly Restriction speed!
            self.scale = 1.18
            self.body_color = (0.10, 0.10, 0.12, 1.0)  # Fitted black shirt
            self.limb_color = (0.86, 0.86, 0.88, 1.0)  # White baggy pants
            self.head_color = (0.90, 0.76, 0.68, 1.0)
            self.eye_color = (0.25, 0.85, 0.45, 1.0)
            self.aura_rgb = (0.75, 0.22, 0.35)
        else:
            self.display_name = "Curse"
            self.speed = rng.uniform(2.5, 3.9)
            self.scale = rng.uniform(0.92, 1.18)
            tint = rng.uniform(0.0, 1.0)
            self.body_color = (0.14 + 0.08 * tint, 0.09 + 0.03 * tint, 0.17 + 0.07 * (1.0 - tint), 1.0)
            self.limb_color = (0.09, 0.07, 0.12, 1.0)
            self.head_color = self.body_color
            self.eye_color = (1.0, 0.18 + 0.16 * tint, 0.32, 1.0)
            self.aura_rgb = (0.85, 0.20, 0.45)

    def apply_impulse(self, ix: float, iy: float, iz: float, stun_time: float = 0.7):
        resist = 0.68 if self.is_special else 1.0
        self.vx += ix * resist
        self.vy += iy * resist
        self.vz += iz * resist
        self.ragdoll_timer = max(self.ragdoll_timer, stun_time * resist)

    def take_damage(self, amount: float) -> bool:
        """Returns True if defeated/erased."""
        self.hp -= amount
        self.hit_flash = 0.14
        return self.hp <= 0.0

    def update(
        self,
        dt: float,
        world: DestructibleWorld,
        rng: random.Random,
        infinity_pos=None,
        infinity_radius: float = 0.0,
        domain_center=None,
        domain_radius: float = 0.0,
        shadow_garden_center=None,
        shadow_garden_radius: float = 0.0,
    ):
        self.hit_flash = max(0.0, self.hit_flash - dt)
        self.domain_stunned = False
        if domain_center is not None:
            dx = self.x - domain_center[0]
            dy = (self.y + 1.0) - domain_center[1]
            dz = self.z - domain_center[2]
            if (dx * dx + dy * dy + dz * dz) <= domain_radius * domain_radius:
                self.domain_stunned = True

        time_scale = 1.0
        if infinity_pos is not None:
            dx = self.x - infinity_pos[0]
            dy = (self.y + 1.0) - infinity_pos[1]
            dz = self.z - infinity_pos[2]
            dist = math.sqrt(dx * dx + dy * dy + dz * dz)
            if dist < infinity_radius:
                ratio = max(0.0, (dist - 1.35) / max(0.1, infinity_radius - 1.35))
                time_scale = max(0.015, ratio * ratio * ratio)

        if shadow_garden_center is not None:
            if math.hypot(self.x - shadow_garden_center[0], self.z - shadow_garden_center[2]) <= shadow_garden_radius:
                time_scale *= 0.25  # Bogged down in Megumi's liquid shadow swamp!

        eff_dt = dt * time_scale
        limit = ARENA_HALF_SIZE - 3.5

        if self.ragdoll_timer > 0.0:
            self.ragdoll_timer = max(0.0, self.ragdoll_timer - eff_dt)
            self.vy -= 22.0 * eff_dt
            self.x += self.vx * eff_dt
            self.y += self.vy * eff_dt
            self.z += self.vz * eff_dt
            self.vx *= max(0.0, 1.0 - 2.2 * eff_dt)
            self.vz *= max(0.0, 1.0 - 2.2 * eff_dt)
        elif not self.domain_stunned:
            self.state_timer -= eff_dt
            if self.state_timer <= 0.0:
                if rng.random() < 0.82:
                    self.walking = True
                    self.state_timer = rng.uniform(1.8, 4.5)
                    if abs(self.x) > limit - 8.0 or abs(self.z) > limit - 8.0:
                        to_center = math.atan2(-self.z, -self.x)
                        self.target_heading = to_center + rng.uniform(-0.7, 0.7)
                    else:
                        self.target_heading = self.heading + rng.uniform(-2.1, 2.1)
                else:
                    self.walking = False
                    self.state_timer = rng.uniform(0.4, 1.2)
                    self.target_heading = self.heading + rng.uniform(-1.0, 1.0)

            diff = shortest_angle_diff(self.heading, self.target_heading)
            self.heading += diff * min(1.0, eff_dt * 5.0)

            if self.walking:
                self.walk_phase += eff_dt * self.speed * 3.1
                self.x += math.cos(self.heading) * self.speed * eff_dt
                self.z += math.sin(self.heading) * self.speed * eff_dt

            self.vy -= 22.0 * eff_dt
            self.y += self.vy * eff_dt

        self.x = max(-limit, min(limit, self.x))
        self.z = max(-limit, min(limit, self.z))

        self.x, self.z, support_y = world.resolve_horizontal_collision(
            self.x, self.y, self.y + 1.95 * self.scale, self.z, 0.42 * self.scale
        )
        if self.y <= support_y:
            self.y = support_y
            if self.vy < 0.0:
                self.vy = 0.0

    def append_instances(self, opaque_out: list, additive_out: list, sim_time: float):
        sc = self.scale
        jitter_x = math.sin(sim_time * 55.0 + self.x) * 0.035 if self.domain_stunned else 0.0
        s = math.sin(self.heading)
        c = math.cos(self.heading)
        moving_anim = self.walking and not self.domain_stunned and self.ragdoll_timer <= 0.0
        swing = math.sin(self.walk_phase) * 0.24 if moving_anim else 0.0
        bob = abs(math.sin(self.walk_phase)) * 0.06 * sc if moving_anim else 0.0

        base_x = self.x + jitter_x
        base_y = self.y
        flash = 1.0 if self.hit_flash > 0.0 else 0.0

        def tint_flash(col):
            if flash <= 0.0:
                return col
            return (min(1.0, col[0] + 0.6), min(1.0, col[1] + 0.5), min(1.0, col[2] + 0.6), col[3])

        def add_part(lx, ly, lz, sx, sy, sz, color, emissive=0.0, use_bob=True, pitch=0.0, roll=0.0, target=opaque_out):
            wx = base_x + (lx * sc) * (-s) + (lz * sc) * (-c)
            wy = base_y + ly * sc + (bob if use_bob else 0.0)
            wz = self.z + (lx * sc) * c + (lz * sc) * (-s)
            target.extend(
                (wx, wy, wz, sx * sc, sy * sc, sz * sc, self.heading, pitch, roll, *tint_flash(color), emissive)
            )

        body_c = self.body_color
        limb_c = self.limb_color
        head_c = self.head_color
        arm_c = (0.90, 0.76, 0.68, 1.0) if self.archetype == "toji" else limb_c

        # Base humanoid legs, torso, arms, head
        add_part(-0.18, 0.38, -swing, 0.22, 0.76, 0.22, limb_c, 0.0, use_bob=False)
        add_part(0.18, 0.38, swing, 0.22, 0.76, 0.22, limb_c, 0.0, use_bob=False)
        add_part(0.0, 1.15, 0.0, 0.66, 0.82, 0.38, body_c, 0.0)
        add_part(-0.46, 1.13, swing * 0.9, 0.19, 0.70, 0.19, arm_c, 0.0)
        add_part(0.46, 1.13, -swing * 0.9, 0.19, 0.70, 0.19, arm_c, 0.0)
        add_part(0.0, 1.79, 0.0, 0.44, 0.44, 0.44, head_c, 0.0)

        # Character-specific silhouette details!
        if self.archetype == "jogo":
            # Volcano cone crater + glowing magma vent + single large cyclops eye + dark cape collar!
            add_part(0.0, 1.54, 0.0, 0.76, 0.16, 0.46, (0.16, 0.14, 0.15, 1.0), 0.0)
            add_part(0.0, 2.08, 0.0, 0.34, 0.24, 0.34, head_c, 0.0)
            add_part(0.0, 2.22, 0.0, 0.24, 0.08, 0.24, (1.0, 0.38, 0.06, 1.0), 1.0)
            add_part(0.0, 1.80, -0.23, 0.16, 0.14, 0.05, (1.0, 0.82, 0.20, 1.0), 1.0)
        elif self.archetype == "mahito":
            # Flowing light-blue hair blocks + heterochromia eyes
            hair_c = (0.58, 0.74, 0.88, 1.0)
            add_part(0.0, 2.03, 0.03, 0.48, 0.14, 0.48, hair_c, 0.0)
            add_part(-0.24, 1.72, 0.06, 0.10, 0.54, 0.36, hair_c, 0.0)
            add_part(0.24, 1.72, 0.06, 0.10, 0.54, 0.36, hair_c, 0.0)
            add_part(0.0, 1.62, 0.24, 0.42, 0.68, 0.10, hair_c, 0.0)
            add_part(-0.10, 1.81, -0.23, 0.09, 0.06, 0.04, (0.55, 0.85, 1.0, 1.0), 1.0)
            add_part(0.10, 1.81, -0.23, 0.09, 0.06, 0.04, (0.78, 0.78, 0.82, 1.0), 1.0)
        elif self.archetype == "hanami":
            # Red shoulder cloth + twin dark wooden branch horns jutting forward-up from eyes!
            add_part(-0.26, 1.32, 0.0, 0.32, 0.55, 0.44, (0.62, 0.16, 0.18, 1.0), 0.0)
            branch_c = (0.10, 0.07, 0.07, 1.0)
            add_part(-0.11, 1.92, -0.34, 0.08, 0.08, 0.38, branch_c, 0.0, pitch=0.45)
            add_part(0.11, 1.92, -0.34, 0.08, 0.08, 0.38, branch_c, 0.0, pitch=0.45)
        elif self.archetype == "toji":
            # Black hair + purple Inventory Curse draped across torso + silver Inverted Spear of Heaven!
            add_part(0.0, 2.02, 0.0, 0.47, 0.14, 0.47, (0.08, 0.08, 0.10, 1.0), 0.0)
            worm_c = (0.44, 0.28, 0.54, 1.0)
            add_part(0.0, 1.35, 0.0, 0.76, 0.22, 0.46, worm_c, 0.0, roll=0.35)
            # Inverted Spear of Heaven in right hand
            add_part(0.48, 1.02, -0.38 - swing * 0.9, 0.05, 0.08, 0.72, (0.85, 0.88, 0.95, 1.0), 0.6)
            add_part(-0.10, 1.82, -0.225, 0.08, 0.05, 0.04, (0.20, 0.88, 0.48, 1.0), 1.0)
            add_part(0.10, 1.82, -0.225, 0.08, 0.05, 0.04, (0.20, 0.88, 0.48, 1.0), 1.0)
        else:
            eye_col = (0.65, 0.92, 1.0, 1.0) if self.domain_stunned else self.eye_color
            add_part(-0.10, 1.82, -0.225, 0.09, 0.055, 0.04, eye_col, 1.0)
            add_part(0.10, 1.82, -0.225, 0.09, 0.055, 0.04, eye_col, 1.0)
            add_part(0.0, 1.20, -0.195, 0.16, 0.16, 0.04, eye_col, 0.85)

        # Floating overhead HP bar & Cursed Aura ring for Special-Grade JJK Rivals!
        if self.is_special:
            hp_ratio = max(0.0, min(1.0, self.hp / self.max_hp))
            ar, ag, ab = self.aura_rgb
            add_part(0.0, 2.52, 0.0, 0.92, 0.08, 0.08, (0.12, 0.12, 0.16, 0.95), 1.0)
            if hp_ratio > 0.01:
                add_part(
                    -(1.0 - hp_ratio) * 0.45,
                    2.52,
                    -0.01,
                    0.90 * hp_ratio,
                    0.065,
                    0.09,
                    (ar, ag, ab, 1.0),
                    1.0,
                )
            # Subtle pulsing ground cursed aura beneath rival
            pulse_r = 0.85 + 0.12 * math.sin(sim_time * 6.0 + self.x)
            additive_out.extend(
                (base_x, base_y + 0.06, self.z, pulse_r, 0.05, pulse_r, sim_time * 1.8, 0.0, 0.0, ar, ag, ab, 0.26, 1.0)
            )
