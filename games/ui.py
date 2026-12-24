import pygame
from characters import PLAYABLE_CHARACTERS


class JujutsuHUD:
    """Renders the JJK character switcher, dynamic 6-move hotbar, cooldowns, CE bar, and banners."""

    def __init__(self, width: int, height: int):
        pygame.font.init()
        self.width = width
        self.height = height
        self.surface = pygame.Surface((width, height), pygame.SRCALPHA)
        self._init_fonts()

        self.banner_text = ""
        self.banner_sub = ""
        self.banner_color = (200, 140, 255)
        self.banner_timer = 0.0
        self.banner_duration = 1.80

    def _init_fonts(self):
        self.font_key = pygame.font.SysFont("segoeui", 14, bold=True)
        self.font_move = pygame.font.SysFont("segoeui", 13, bold=True)
        self.font_cd = pygame.font.SysFont("segoeui", 17, bold=True)
        self.font_stat = pygame.font.SysFont("segoeui", 14, bold=True)
        self.font_hint = pygame.font.SysFont("segoeui", 12, bold=False)
        self.font_char = pygame.font.SysFont("segoeui", 13, bold=True)
        self.font_banner = pygame.font.SysFont("segoeui", 27, bold=True)
        self.font_banner_sub = pygame.font.SysFont("segoeui", 13, bold=True)

    def resize(self, width: int, height: int):
        self.width = max(1, width)
        self.height = max(1, height)
        self.surface = pygame.Surface((self.width, self.height), pygame.SRCALPHA)

    def trigger_banner(self, title: str, subtitle: str, rgb: tuple[int, int, int]):
        self.banner_text = title
        self.banner_sub = subtitle
        self.banner_color = rgb
        self.banner_timer = self.banner_duration

    def update(self, dt: float):
        if self.banner_timer > 0.0:
            self.banner_timer = max(0.0, self.banner_timer - dt)

    def render(
        self,
        char_index: int,
        selected_lmb_slot: int,
        cooldowns: dict[str, tuple[float, float]],
        cursed_energy: float,
        max_ce: float,
        toggle_active: bool,
        floating_active: bool,
        domain_remaining: float,
        erased_count: int,
        houses_destroyed: int,
        total_houses: int,
        active_rivals: list[str],
        charging_state: str,
    ) -> bytes:
        surf = self.surface
        surf.fill((0, 0, 0, 0))
        w, h = self.width, self.height
        cx, cy = w // 2, h // 2

        char_meta = PLAYABLE_CHARACTERS[char_index]
        tr, tg, tb = char_meta["theme_rgb"]
        moves_meta = char_meta["moves"]

        # 1. Center Crosshair (tinted to active character!)
        ch_col = (tr, tg, tb, 240) if charging_state else (235, 245, 255, 195)
        pygame.draw.line(surf, ch_col, (cx - 11, cy), (cx - 4, cy), 2)
        pygame.draw.line(surf, ch_col, (cx + 4, cy), (cx + 11, cy), 2)
        pygame.draw.line(surf, ch_col, (cx, cy - 11), (cx, cy - 4), 2)
        pygame.draw.line(surf, ch_col, (cx, cy + 4), (cx, cy + 11), 2)

        # 2. Top-Left Stats & Controls Card
        panel_rect = pygame.Rect(16, 14, 396, 98)
        pygame.draw.rect(surf, (12, 14, 22, 190), panel_rect, border_radius=10)
        pygame.draw.rect(surf, (tr, tg, tb, 155), panel_rect, width=1, border_radius=10)

        stat_line = f"Defeated: {erased_count}    Houses Destroyed: {houses_destroyed} / {total_houses}"
        surf.blit(self.font_stat.render(stat_line, True, (238, 240, 252)), (28, 20))

        rivals_str = "Rivals on Field: " + (", ".join(active_rivals) if active_rivals else "Respawning...")
        surf.blit(self.font_hint.render(rivals_str, True, (255, 198, 130)), (28, 43))

        hint1 = "F1-F4 / Tab: Switch Character • 1-5 / E / LMB: Techniques"
        hint2 = "WASD + Shift Sprint • Space Jump/Float • R: Rebuild Town"
        surf.blit(self.font_hint.render(hint1, True, (180, 192, 215)), (28, 63))
        surf.blit(self.font_hint.render(hint2, True, (152, 168, 198)), (28, 81))

        # 3. Top-Right Playable JJK Character Switcher Bar
        pill_w, pill_h, p_gap = 148, 44, 8
        roster_w = len(PLAYABLE_CHARACTERS) * pill_w + (len(PLAYABLE_CHARACTERS) - 1) * p_gap
        rx_start = w - roster_w - 16
        ry = 14
        for i, cinfo in enumerate(PLAYABLE_CHARACTERS):
            px = rx_start + i * (pill_w + p_gap)
            cr, cg, cb = cinfo["theme_rgb"]
            selected = i == char_index
            pr = pygame.Rect(px, ry, pill_w, pill_h)
            pygame.draw.rect(
                surf,
                (26, 28, 44, 230) if selected else (13, 15, 24, 185),
                pr,
                border_radius=8,
            )
            if selected:
                pygame.draw.rect(
                    surf,
                    (cr, cg, cb, 240),
                    pygame.Rect(px + 2, ry + 2, pill_w - 4, 4),
                    border_top_left_radius=7,
                    border_top_right_radius=7,
                )
            pygame.draw.rect(
                surf,
                (cr, cg, cb, 245 if selected else 95),
                pr,
                width=2 if selected else 1,
                border_radius=8,
            )
            lbl = f"[{cinfo['fkey']}] {cinfo['name']}"
            t_col = (250, 252, 255) if selected else (168, 175, 192)
            surf.blit(self.font_char.render(lbl, True, t_col), (px + 9, ry + 6))
            sub_col = (cr, cg, cb) if selected else (120, 126, 142)
            surf.blit(self.font_hint.render(cinfo["title"], True, sub_col), (px + 9, ry + 24))

        # 4. Center-Top Technique Activation Banner
        if self.banner_timer > 0.0:
            p = self.banner_timer / self.banner_duration
            alpha = int(255 * min(1.0, p * 2.4) * min(1.0, (1.0 - p) * 7.0 + 0.15))
            r, g, b = self.banner_color

            sub_surf = self.font_banner_sub.render(self.banner_sub, True, (225, 232, 248))
            title_surf = self.font_banner.render(self.banner_text, True, (r, g, b))
            bw = max(title_surf.get_width(), sub_surf.get_width()) + 54
            bh = 64
            bx = cx - bw // 2
            by = 68

            banner_bg = pygame.Surface((bw, bh), pygame.SRCALPHA)
            pygame.draw.rect(banner_bg, (10, 10, 18, int(alpha * 0.82)), (0, 0, bw, bh), border_radius=10)
            pygame.draw.rect(banner_bg, (r, g, b, int(alpha * 0.88)), (0, 0, bw, bh), width=2, border_radius=10)
            sub_surf.set_alpha(alpha)
            title_surf.set_alpha(alpha)
            banner_bg.blit(sub_surf, ((bw - sub_surf.get_width()) // 2, 6))
            banner_bg.blit(title_surf, ((bw - title_surf.get_width()) // 2, 23))
            surf.blit(banner_bg, (bx, by))

        # 5. Character-Themed Cursed Energy Bar + Bottom Ability Hotbar
        card_w, card_h, gap = 126, 68, 10
        total_bar_w = len(moves_meta) * card_w + (len(moves_meta) - 1) * gap
        start_x = (w - total_bar_w) // 2
        cards_y = h - card_h - 18

        ce_y = cards_y - 26
        ce_rect = pygame.Rect(start_x, ce_y, total_bar_w, 16)
        pygame.draw.rect(surf, (14, 16, 26, 205), ce_rect, border_radius=7)

        ce_ratio = max(0.0, min(1.0, cursed_energy / max(1.0, max_ce)))
        fill_w = int((total_bar_w - 4) * ce_ratio)
        if fill_w > 0:
            ce_col = (225, 130, 255, 240) if domain_remaining > 0.0 else (tr, tg, tb, 230)
            pygame.draw.rect(
                surf,
                ce_col,
                pygame.Rect(start_x + 2, ce_y + 2, fill_w, 12),
                border_radius=5,
            )
        pygame.draw.rect(surf, (tr, tg, tb, 160), ce_rect, width=1, border_radius=7)

        ce_label = (
            f"{char_meta['name'].upper()} • DOMAIN ACTIVE ({domain_remaining:.1f}s)"
            if domain_remaining > 0.0
            else f"{char_meta['name'].upper()} • CURSED ENERGY: {int(cursed_energy)} / {int(max_ce)}"
        )
        ce_txt = self.font_hint.render(ce_label, True, (240, 246, 255))
        surf.blit(ce_txt, (cx - ce_txt.get_width() // 2, ce_y - 1))

        # 6. Ability Cards
        for idx, meta in enumerate(moves_meta):
            mx = start_x + idx * (card_w + gap)
            my = cards_y
            ar, ag, ab = meta["color"]
            key_str = meta["key"]
            cd_rem, cd_max = cooldowns.get(key_str, (0.0, 1.0))
            is_lmb_selected = idx == selected_lmb_slot
            is_active_toggle = (key_str == "4" and toggle_active) or (
                key_str == "5" and domain_remaining > 0.0
            )

            card_rect = pygame.Rect(mx, my, card_w, card_h)
            bg_col = (24, 30, 46, 228) if (is_lmb_selected or is_active_toggle) else (14, 16, 26, 205)
            pygame.draw.rect(surf, bg_col, card_rect, border_radius=9)

            pygame.draw.rect(
                surf,
                (ar, ag, ab, 238),
                pygame.Rect(mx + 2, my + 2, card_w - 4, 5),
                border_top_left_radius=8,
                border_top_right_radius=8,
            )

            if cd_rem > 0.01 and cd_max > 0.0:
                frac = min(1.0, cd_rem / cd_max)
                sweep_h = int((card_h - 4) * frac)
                pygame.draw.rect(
                    surf,
                    (6, 7, 12, 188),
                    pygame.Rect(mx + 2, my + card_h - 2 - sweep_h, card_w - 4, sweep_h),
                    border_radius=7,
                )

            badge_rect = pygame.Rect(mx + 8, my + 12, 24, 22)
            pygame.draw.rect(surf, (ar, ag, ab, 68), badge_rect, border_radius=5)
            pygame.draw.rect(surf, (ar, ag, ab, 195), badge_rect, width=1, border_radius=5)
            k_txt = self.font_key.render(key_str, True, (245, 248, 255))
            surf.blit(
                k_txt,
                (badge_rect.centerx - k_txt.get_width() // 2, badge_rect.centery - k_txt.get_height() // 2 - 1),
            )

            if is_active_toggle:
                pill_str = "FLOAT" if (key_str == "4" and floating_active) else "ON"
                p_txt = self.font_hint.render(pill_str, True, (15, 20, 28))
                pw = p_txt.get_width() + 10
                pr = pygame.Rect(mx + card_w - pw - 7, my + 13, pw, 18)
                pygame.draw.rect(surf, (ar, ag, ab, 242), pr, border_radius=5)
                surf.blit(p_txt, (pr.x + 5, pr.y + 1))
            elif is_lmb_selected:
                p_txt = self.font_hint.render("LMB", True, (ar, ag, ab))
                surf.blit(p_txt, (mx + card_w - p_txt.get_width() - 8, my + 13))

            name_col = (150, 155, 170) if cd_rem > 0.01 else (238, 242, 252)
            n_txt = self.font_move.render(meta["name"], True, name_col)
            surf.blit(n_txt, (mx + 8, my + 42))

            if cd_rem > 0.05:
                cd_txt = self.font_cd.render(f"{cd_rem:.1f}s", True, (255, 255, 255))
                surf.blit(cd_txt, (mx + card_w - cd_txt.get_width() - 8, my + 12))

            border_w = 2 if (is_lmb_selected or is_active_toggle) else 1
            border_alpha = 248 if (is_lmb_selected or is_active_toggle) else 112
            pygame.draw.rect(
                surf,
                (ar, ag, ab, border_alpha),
                card_rect,
                width=border_w,
                border_radius=9,
            )

        return pygame.image.tobytes(surf, "RGBA", False)
