# -*- coding: utf-8 -*-
"""Quiet Signal - canvas artwork generator (canvas-design skill).
Renders hero + background PNGs used as default, offline-safe assets for the captive portal."""
import math, os
import numpy as np
from PIL import Image, ImageDraw, ImageFont

# The bundled canvas-fonts TTFs are corrupted on this machine, so the same families
# (Geist Mono / Instrument Serif) are loaded from Fontsource instead.
FS = r"C:\Users\P0P\Documents\AN-HOME\web\design\fonts\node_modules\@fontsource"
FONT_FILES = {
    "GeistMono-Regular.ttf": FS + r"\geist-mono\files\geist-mono-latin-400-normal.woff2",
    "InstrumentSerif-Italic.ttf": FS + r"\instrument-serif\files\instrument-serif-latin-400-italic.woff2",
}
OUT = r"C:\Users\P0P\Documents\AN-HOME\web\public\assets"
os.makedirs(OUT, exist_ok=True)

NAVY_DEEP = np.array([7, 13, 31], dtype=np.float32)
NAVY = np.array([16, 30, 66], dtype=np.float32)
GOLD = np.array([214, 178, 106], dtype=np.float32)
MIST = np.array([196, 206, 228], dtype=np.float32)


def font(name, size):
    return ImageFont.truetype(FONT_FILES[name], size)


def smoothstep(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0, 1)
    return t * t * (3 - 2 * t)


def render(W, H, ox, oy, spacing, bands, wedge_deg, s=2, origin_dot=True):
    """Render at s-times resolution, return RGB float array (H*s, W*s, 3) plus scale."""
    w, h = W * s, H * s
    ox, oy, spacing = ox * s, oy * s, spacing * s
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    dx, dy = xx - ox, yy - oy
    r = np.sqrt(dx * dx + dy * dy)
    theta = np.degrees(np.arctan2(dx, -dy))  # 0 = straight up

    # Background: deep radial gradient toward the origin
    diag = math.hypot(w, h)
    g = smoothstep(0, diag * 0.85, r)[..., None]
    img = NAVY * (1 - g) + NAVY_DEEP * g

    # Concentric hairlines (analytic AA)
    idx = np.round(r / spacing)
    d = np.abs(r - idx * spacing)
    major = (idx % 6 == 0)
    lw = np.where(major, 1.25 * s, 0.6 * s)
    line = np.clip(1 - d / lw, 0, 1)

    decay = np.exp(-r / (diag * 0.55))
    wedge = 1 - smoothstep(wedge_deg * 0.78, wedge_deg, np.abs(theta))

    # Three luminous bands inside the wedge (quiet quotation)
    band = np.zeros_like(r)
    for (br, bw) in bands:
        band += np.exp(-((r - br * s) ** 2) / (2 * (bw * s) ** 2))
    band = np.clip(band, 0, 1)

    base_alpha = np.where(major, 0.16, 0.075) * decay
    lit_alpha = wedge * (0.10 + 0.78 * band) * np.where(major, 1.0, 0.72)
    a = line * np.clip(base_alpha + lit_alpha, 0, 1)

    # Mist for the quiet field, gold for the lit sector
    mix = np.clip(wedge * (0.25 + band), 0, 1)[..., None]
    col = MIST * (1 - mix) + GOLD * mix
    img = img * (1 - a[..., None]) + col * a[..., None]

    # Soft glow at the origin
    glow = np.exp(-(r ** 2) / (2 * (spacing * 3.2) ** 2)) * 0.35
    img = img * (1 - glow[..., None]) + GOLD * glow[..., None]

    im = Image.fromarray(np.clip(img, 0, 255).astype(np.uint8), "RGB")
    dr = ImageDraw.Draw(im, "RGBA")

    # Coordinate lattice
    step = int(spacing * 4)
    for gy in range(step // 2, h, step):
        for gx in range(step // 2, w, step):
            dd = math.hypot(gx - ox, gy - oy)
            alpha = int(46 * math.exp(-dd / (diag * 0.6)))
            if alpha < 6:
                continue
            rr = 0.9 * s
            dr.ellipse([gx - rr, gy - rr, gx + rr, gy + rr], fill=(196, 206, 228, alpha))

    # Instrument ticks along the wedge edge
    ang = math.radians(wedge_deg * 0.89)
    for k in range(1, 400):
        rad = k * spacing
        px, py = ox + math.sin(ang) * rad, oy - math.cos(ang) * rad
        if not (0 <= px < w and 0 <= py < h):
            if rad > diag:
                break
            continue
        is_major = k % 6 == 0
        tl = (9 if is_major else 4) * s
        nx, ny = math.cos(ang), math.sin(ang)
        dr.line([px, py, px + nx * tl, py + ny * tl],
                fill=(214, 178, 106, 150 if is_major else 38), width=max(1, int(0.8 * s)))

    if origin_dot:
        rr = spacing * 0.55
        dr.ellipse([ox - rr, oy - rr, ox + rr, oy + rr], fill=(226, 196, 132, 255))
        rr2 = spacing * 1.4
        dr.ellipse([ox - rr2, oy - rr2, ox + rr2, oy + rr2], outline=(214, 178, 106, 90), width=max(1, int(0.8 * s)))
    return im, dr, s, ang, (ox, oy), spacing


def labels(dr, s, W, H, ang, origin, spacing, big=False):
    m = (56 if big else 44) * s
    mono = font("GeistMono-Regular.ttf", (15 if big else 13) * s)
    mono_s = font("GeistMono-Regular.ttf", (12 if big else 10) * s)
    serif_i = font("InstrumentSerif-Italic.ttf", (26 if big else 20) * s)
    ink = (196, 206, 228, 150)
    gold = (214, 178, 106, 210)

    def tracked(x, y, text, f, fill, track):
        for ch in text:
            dr.text((x, y), ch, font=f, fill=fill)
            x += dr.textlength(ch, font=f) + track

    def tracked_w(text, f, track):
        return sum(dr.textlength(c, font=f) + track for c in text) - track

    tracked(m, m, "N\u00b0 01", mono, gold, 3 * s)
    tracked(m, m + 22 * s, "GUEST SIGNAL", mono_s, ink, 4 * s)
    t = "2.4  \u00b7  5 GHZ"
    tracked(W * s - m - tracked_w(t, mono_s, 4 * s), m + 4 * s, t, mono_s, ink, 4 * s)

    # Scale numerals beside major ticks
    ox, oy = origin
    for k, lab in ((6, "-30"), (12, "-50"), (18, "-70"), (24, "-90")):
        rad = k * spacing
        px = ox + math.sin(ang) * rad + math.cos(ang) * 16 * s
        py = oy - math.cos(ang) * rad + math.sin(ang) * 16 * s
        if m < px < W * s - m - 30 * s and m + 60 * s < py < H * s - m:
            dr.text((px, py - 6 * s), lab, font=mono_s, fill=(214, 178, 106, 130))

    cap = "Fig. 1 \u2014 propagation, observed"
    dr.text((m, H * s - m - 26 * s), cap, font=serif_i, fill=(196, 206, 228, 120))


def make(name, W, H, ox, oy, spacing, bands, wedge, big=False):
    im, dr, s, ang, origin, sp = render(W, H, ox, oy, spacing, bands, wedge)
    labels(dr, s, W, H, ang, origin, sp, big)
    im = im.resize((W, H), Image.LANCZOS)
    path = os.path.join(OUT, name)
    im.save(path, optimize=True, quality=90) if name.endswith(".jpg") else im.save(path, optimize=True)
    print("saved", path)


# Hero banner for the portal card (16:9)
make("quiet-signal-hero.png", 1600, 900, 800, 790, 9,
     bands=[(150, 20), (300, 24), (450, 28)], wedge=46)
# Full-page portrait background (behind glass card)
make("quiet-signal-bg.jpg", 1080, 1920, 540, 1840, 11,
     bands=[(420, 46), (820, 54), (1220, 62)], wedge=44, big=True)
