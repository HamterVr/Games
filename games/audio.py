import array
import math
import random
import time
import pygame

SAMPLE_RATE = 22050


def _make_sound(samples_float):
    buf = array.array(
        "h",
        (int(max(-1.0, min(1.0, s)) * 32767.0) for s in samples_float),
    )
    return pygame.mixer.Sound(buffer=buf.tobytes())


class SoundBank:
    """Procedurally synthesized Jujutsu Kaisen SFX for Gojo, Sukuna, Yuji, Megumi & destruction."""

    def __init__(self):
        self.enabled = False
        self.sounds = {}
        self._last_played = {}
        try:
            if not pygame.mixer.get_init():
                pygame.mixer.init(
                    frequency=SAMPLE_RATE, size=-16, channels=1, buffer=512
                )
            pygame.mixer.set_num_channels(28)
            self._build_all()
            self.enabled = True
        except pygame.error:
            self.enabled = False

    def _build_all(self):
        rng = random.Random(1337)
        noise = [rng.uniform(-1.0, 1.0) for _ in range(8192)]
        sr = SAMPLE_RATE
        tau = math.tau

        # 1. Footstep
        n_step = int(sr * 0.085)
        step_samples, lp = [], 0.0
        for i in range(n_step):
            t = i / sr
            env = math.exp(-t * 42.0)
            lp = lp * 0.72 + noise[i & 8191] * 0.28
            step_samples.append((math.sin(tau * (95.0 - 50.0 * (i / n_step)) * t) * 0.7 + lp * 0.35) * env * 0.25)
        self.sounds["step"] = _make_sound(step_samples)

        # 2. Jump
        n_jump = int(sr * 0.18)
        jump_samples, phase, lp = [], 0.0, 0.0
        for i in range(n_jump):
            t, p = i / sr, i / n_jump
            env = math.sin(math.pi * p) * math.exp(-t * 5.0)
            phase += tau * (135.0 + 230.0 * (p ** 0.75)) / sr
            lp = lp * 0.65 + noise[i & 8191] * 0.35
            jump_samples.append((math.sin(phase) * 0.55 + lp * 0.35) * env * 0.35)
        self.sounds["jump"] = _make_sound(jump_samples)

        # 3. Land
        n_land = int(sr * 0.13)
        land_samples, phase, lp = [], 0.0, 0.0
        for i in range(n_land):
            t = i / sr
            env = math.exp(-t * 28.0)
            phase += tau * (82.0 * math.exp(-t * 14.0) + 28.0) / sr
            lp = lp * 0.8 + noise[(i * 3) & 8191] * 0.2
            land_samples.append((math.sin(phase) * 0.8 + lp * 0.3) * env * 0.40)
        self.sounds["land"] = _make_sound(land_samples)

        # 4. Lapse: Blue
        n_blue = int(sr * 0.85)
        blue_samples, ph1, ph2 = [], 0.0, 0.0
        for i in range(n_blue):
            t = i / sr
            env = min(1.0, t / 0.06) * math.exp(-t * 2.1)
            lfo = math.sin(tau * 14.0 * t)
            ph1 += tau * (110.0 + 35.0 * lfo + 80.0 * math.exp(-t * 4.0)) / sr
            ph2 += tau * (222.0 - 28.0 * lfo) / sr
            swirl = noise[(i * 2) & 8191] * 0.18 * (0.5 + 0.5 * lfo)
            blue_samples.append(math.tanh((math.sin(ph1) * 0.75 + math.sin(ph2) * 0.45 + swirl) * 1.2) * env * 0.52)
        self.sounds["blue_cast"] = _make_sound(blue_samples)

        # 5. Reversal: Red Charge & Blast
        n_rc = int(sr * 0.26)
        rc_samples, ph = [], 0.0
        for i in range(n_rc):
            t, p = i / sr, i / n_rc
            ph += tau * (320.0 + 680.0 * (p * p)) / sr
            env = min(1.0, t / 0.03) * (0.5 + 0.5 * p)
            rc_samples.append((math.sin(ph) * 0.7 + math.sin(ph * 1.5) * 0.3) * env * 0.42)
        self.sounds["red_charge"] = _make_sound(rc_samples)

        n_rb = int(sr * 0.78)
        rb_samples, ph, lp = [], 0.0, 0.0
        for i in range(n_rb):
            t = i / sr
            env = math.exp(-t * 4.2)
            ph += tau * (185.0 * math.exp(-t * 9.5) + 36.0) / sr
            lp = lp * 0.58 + noise[(i * 5) & 8191] * 0.42
            crack = math.sin(tau * 740.0 * t) * math.exp(-t * 28.0) * 0.45
            rb_samples.append(math.tanh((math.sin(ph) * 1.15 + lp * 0.65 + crack) * 1.45) * env * 0.66)
        self.sounds["red_blast"] = _make_sound(rb_samples)

        # 6. Hollow Purple Charge & Launch
        n_charge = int(sr * 0.92)
        charge_samples, ph_blue, ph_red = [], 0.0, 0.0
        for i in range(n_charge):
            t = i / sr
            p = min(1.0, t / 0.75)
            ph_blue += tau * (150.0 + 290.0 * (p * p)) / sr
            ph_red += tau * (225.0 + 435.0 * (p * p)) / sr
            wobble = 0.65 + 0.35 * math.sin(tau * (6.0 + 22.0 * p) * t)
            if t < 0.75:
                env = min(1.0, t / 0.08) * (0.45 + 0.55 * p)
                hum = (math.sin(ph_blue) + 0.8 * math.sin(ph_red)) * 0.45 * wobble
                s = (hum + noise[i & 8191] * 0.12 * (p ** 2)) * env * 0.48
            else:
                ft = t - 0.75
                chime = math.sin(tau * 660.0 * ft) * 0.5 + math.sin(tau * 990.0 * ft) * 0.35 + math.sin(tau * 110.0 * ft) * 0.6
                s = math.tanh(chime * 1.4) * math.exp(-ft * 14.0) * 0.55
            charge_samples.append(s)
        self.sounds["purple_charge"] = _make_sound(charge_samples)

        n_blast = int(sr * 1.15)
        blast_samples, ph_sub, ph_mid, lp = [], 0.0, 0.0, 0.0
        for i in range(n_blast):
            t = i / sr
            ph_sub += tau * (125.0 * math.exp(-t * 6.5) + 32.0) / sr
            ph_mid += tau * (240.0 * math.exp(-t * 2.2) + 65.0) / sr
            lp = lp * 0.62 + noise[i & 8191] * 0.38
            sub = math.sin(ph_sub) * 1.15 * math.exp(-t * 2.6)
            roar = math.sin(ph_mid + lp * 2.8) * 0.65 * math.exp(-t * 3.4)
            crackle = noise[(i * 7) & 8191] * 0.30 * math.exp(-t * 5.0)
            blast_samples.append(math.tanh((sub + roar + crackle) * 1.35) * 0.68)
        self.sounds["purple_launch"] = _make_sound(blast_samples)

        # 7. Infinity Toggle, Domain Cast & Warp
        n_inf = int(sr * 0.40)
        inf_samples = []
        for i in range(n_inf):
            t = i / sr
            env = min(1.0, t / 0.04) * math.exp(-t * 6.5)
            shimmer = math.sin(tau * 528.0 * t) * 0.45 + math.sin(tau * 792.0 * t) * 0.35 + math.sin(tau * 1056.0 * t) * 0.20
            inf_samples.append(shimmer * env * 0.40)
        self.sounds["infinity_toggle"] = _make_sound(inf_samples)

        n_dom = int(sr * 1.35)
        dom_samples, ph_void = [], 0.0
        for i in range(n_dom):
            t = i / sr
            if t < 0.32:
                s = (math.sin(tau * 880.0 * t) * 0.5 + math.sin(tau * 1320.0 * t) * 0.35) * math.exp(-t * 9.0) * 0.50
            elif t < 0.44:
                s = math.sin(tau * 70.0 * t) * 0.08
            else:
                dt_v = t - 0.44
                ph_void += tau * (98.0 * math.exp(-dt_v * 4.5) + 29.0) / sr
                cosmic = math.sin(tau * 440.0 * dt_v + math.sin(tau * 9.0 * dt_v) * 2.5) * 0.28 * math.exp(-dt_v * 3.0)
                s = math.tanh((math.sin(ph_void) * 1.2 + cosmic) * 1.3) * math.exp(-dt_v * 2.3) * 0.68
            dom_samples.append(s)
        self.sounds["domain_cast"] = _make_sound(dom_samples)

        n_warp = int(sr * 0.20)
        warp_samples, ph = [], 0.0
        for i in range(n_warp):
            t = i / sr
            ph += tau * (900.0 * math.exp(-t * 16.0) + 120.0) / sr
            warp_samples.append(math.tanh((math.sin(ph) * 0.8 + noise[i & 8191] * 0.25) * 1.2) * math.exp(-t * 18.0) * 0.46)
        self.sounds["warp"] = _make_sound(warp_samples)

        # 8. Sukuna: Dismantle / Cleave Metallic Razor Slash
        n_slash = int(sr * 0.24)
        slash_samples, ph1, ph2 = [], 0.0, 0.0
        for i in range(n_slash):
            t = i / sr
            env = math.exp(-t * 15.0)
            ph1 += tau * (1550.0 * math.exp(-t * 9.0) + 260.0) / sr
            ph2 += tau * (2320.0 * math.exp(-t * 11.0) + 390.0) / sr
            hiss = noise[(i * 5) & 8191] * 0.42 * math.exp(-t * 20.0)
            ring = math.sin(ph1) * 0.55 + math.sin(ph2) * 0.35
            slash_samples.append(math.tanh((ring + hiss) * 1.45) * env * 0.52)
        self.sounds["slash"] = _make_sound(slash_samples)

        # 9. Sukuna: Divine Flame (Furnace) Charge & Colossal Fire Pillar Boom
        n_fc = int(sr * 0.55)
        fc_samples, lp = [], 0.0
        for i in range(n_fc):
            t, p = i / sr, i / n_fc
            lp = lp * 0.78 + noise[i & 8191] * 0.22
            whoosh = lp * (0.4 + 0.8 * p) + math.sin(tau * (180.0 + 240.0 * p) * t) * 0.35
            fc_samples.append(math.tanh(whoosh * 1.2) * min(1.0, t / 0.06) * 0.48)
        self.sounds["flame_charge"] = _make_sound(fc_samples)

        n_fb = int(sr * 1.25)
        fb_samples, ph, lp = [], 0.0, 0.0
        for i in range(n_fb):
            t = i / sr
            ph += tau * (145.0 * math.exp(-t * 5.5) + 30.0) / sr
            lp = lp * 0.82 + noise[(i * 3) & 8191] * 0.18
            roar = lp * 1.35 * math.exp(-t * 2.0)
            boom = math.sin(ph) * 1.25 * math.exp(-t * 2.9)
            fb_samples.append(math.tanh((boom + roar) * 1.35) * 0.70)
        self.sounds["flame_boom"] = _make_sound(fb_samples)

        # 10. Yuji: Black Flash (distorted thunder-crack + spatial bass drop)
        n_bf = int(sr * 0.72)
        bf_samples, ph = [], 0.0
        for i in range(n_bf):
            t = i / sr
            ph += tau * (210.0 * math.exp(-t * 11.0) + 34.0) / sr
            snap = noise[(i * 9) & 8191] * math.exp(-t * 28.0) * 1.2
            zap = math.sin(tau * 920.0 * t + noise[i & 8191] * 1.8) * math.exp(-t * 16.0) * 0.65
            bass = math.sin(ph) * 1.35 * math.exp(-t * 3.8)
            bf_samples.append(math.tanh((bass + snap + zap) * 1.75) * 0.72)
        self.sounds["black_flash"] = _make_sound(bf_samples)

        # 11. Yuji: Piercing Blood (high-pressure sonic beam)
        n_pb = int(sr * 0.75)
        pb_samples, ph = [], 0.0
        for i in range(n_pb):
            t = i / sr
            env = min(1.0, t / 0.02) * math.exp(-t * 2.6)
            ph += tau * (620.0 - 160.0 * (t / 0.75)) / sr
            jet = noise[(i * 3) & 8191] * 0.45 + math.sin(ph) * 0.65 + math.sin(ph * 2.0) * 0.25
            pb_samples.append(math.tanh(jet * 1.3) * env * 0.52)
        self.sounds["piercing_blood"] = _make_sound(pb_samples)

        # 12. Megumi: Thunder / Shikigami Strike
        n_th = int(sr * 0.65)
        th_samples, ph, lp = [], 0.0, 0.0
        for i in range(n_th):
            t = i / sr
            ph += tau * (160.0 * math.exp(-t * 7.0) + 40.0) / sr
            lp = lp * 0.55 + noise[(i * 7) & 8191] * 0.45
            crack = lp * math.exp(-t * 6.5) * 0.95
            th_samples.append(math.tanh((math.sin(ph) * 0.95 * math.exp(-t * 3.8) + crack) * 1.4) * 0.62)
        self.sounds["thunder"] = _make_sound(th_samples)

        # 13. Structure Break & Enemy Obliteration
        n_brk = int(sr * 0.42)
        brk_samples, ph, lp = [], 0.0, 0.0
        for i in range(n_brk):
            t = i / sr
            env = math.exp(-t * 7.8)
            ph += tau * (105.0 * math.exp(-t * 8.0) + 34.0) / sr
            lp = lp * 0.74 + noise[(i * 11) & 8191] * 0.26
            crunch = noise[(i * 3) & 8191] * 0.35 * math.exp(-t * 16.0)
            brk_samples.append(math.tanh((math.sin(ph) * 0.75 + lp * 0.75 + crunch) * 1.3) * env * 0.52)
        self.sounds["structure_break"] = _make_sound(brk_samples)

        n_hit = int(sr * 0.30)
        hit_samples, phase = [], 0.0
        for i in range(n_hit):
            t = i / sr
            env = math.exp(-t * 11.5)
            phase += tau * (480.0 * math.exp(-t * 8.5) + 70.0) / sr
            shimmer = math.sin(tau * 1120.0 * t) * math.exp(-t * 22.0) * 0.3
            zap = math.sin(phase + noise[i & 8191] * 1.4) * 0.75
            hit_samples.append(math.tanh((zap + shimmer) * 1.2) * env * 0.48)
        self.sounds["obliterate"] = _make_sound(hit_samples)

    def play(self, name: str, volume: float = 1.0, min_interval: float = 0.0):
        if not self.enabled:
            return
        if min_interval > 0.0:
            now = time.perf_counter()
            if now - self._last_played.get(name, 0.0) < min_interval:
                return
            self._last_played[name] = now
        snd = self.sounds.get(name)
        if snd is not None:
            ch = pygame.mixer.find_channel(True)
            if ch is not None:
                ch.set_volume(max(0.0, min(1.0, volume)))
                ch.play(snd)
