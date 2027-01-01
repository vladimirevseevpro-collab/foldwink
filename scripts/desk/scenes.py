"""Render the procedural desk scenes: the hearth, the chalkboard and the silk.

Usage: python scripts/desk/scenes.py   (needs numpy + Pillow)
Writes public/desk/{hearth,chalk,silk}/*.webp. Deterministic, no source images.
"""

import math
import os

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.join(os.path.dirname(__file__), "..", "..", "public", "desk")
rng = np.random.default_rng(11)


def noise(h: int, w: int, fx: float, fy: float | None = None) -> np.ndarray:
    """Smooth random field, -1..1; fx / fy are the band limits in cycles per pixel."""
    fy = fy or fx
    spectrum = np.fft.rfft2(rng.standard_normal((h, w)))
    gx, gy = np.meshgrid(np.fft.rfftfreq(w), np.fft.fftfreq(h))
    field = np.fft.irfft2(spectrum * np.exp(-((gx / fx) ** 2 + (gy / fy) ** 2) / 2), (h, w))
    return np.clip(field / (field.std() * 2.6), -1, 1)


def step(lo: float, hi: float, v: np.ndarray) -> np.ndarray:
    t = np.clip((v - lo) / (hi - lo), 0, 1)
    return t * t * (3 - 2 * t)


def relief(height: np.ndarray, strength: float) -> np.ndarray:
    """Lambert light from the upper left on a height field, about 0.4..1.5."""
    gy, gx = np.gradient(height)
    nx, ny = -gx * strength, -gy * strength
    return (nx * -0.45 + ny * -0.6 + 0.75) / np.sqrt(nx**2 + ny**2 + 1) / 0.75


def save(name: str, rgb: np.ndarray, alpha: np.ndarray | None = None, quality: int = 62) -> None:
    layers = rgb if alpha is None else np.dstack([rgb, alpha * 255])
    img = Image.fromarray(np.clip(layers, 0, 255).astype("uint8"))
    path = os.path.join(ROOT, name)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    img.save(path, quality=quality, method=6)
    print(name, img.size, os.path.getsize(path))


# ---------------------------------------------------------------- hearth wall


def brick_wall(size: int = 1200) -> None:
    y, x = np.mgrid[0:size, 0:size].astype(float)
    wobble = 3.5 * noise(size, size, 0.012)
    row_h, brick_w = 75.0, 200.0
    yy, xx = y + wobble, x + 3.5 * noise(size, size, 0.012)
    row = np.floor(yy / row_h).astype(int)
    xx = xx + (row % 2) * brick_w / 2
    col = np.floor(xx / brick_w).astype(int)
    dy = np.minimum(yy % row_h, row_h - yy % row_h)
    dx = np.minimum(xx % brick_w, brick_w - xx % brick_w)
    edge = np.minimum(dx, dy) + 2.2 * noise(size, size, 0.05)
    face = step(3, 11, edge)
    tone = rng.uniform(0.66, 1.22, (32, 16))[row % 32, col % 16]
    warm = rng.uniform(-1, 1, (32, 16))[row % 32, col % 16]
    grit = noise(size, size, 0.22)
    pits = step(0.42, 0.8, noise(size, size, 0.07))
    height = face * 9 + grit * 1.1 + 2.4 * noise(size, size, 0.03) - pits * 3.5 * face
    light = np.clip(relief(height, 0.42), 0.3, 1.7)
    brick = np.dstack([122 + 14 * warm, 66 + 5 * warm, 46 - 3 * warm]) * tone[..., None]
    mortar = np.array([64.0, 50.0, 42.0])
    color = brick * face[..., None] + mortar * (1 - face[..., None])
    soot = 0.62 + 0.38 * step(-0.7, 0.8, noise(size, size, 0.004))
    # Firelight climbs the wall from below and dies out in the soot above.
    fire = 0.34 + 0.86 * (y / size) ** 1.7
    save("hearth/desk.webp", color * (light * soot * fire)[..., None], quality=58)


def heat_color(t: np.ndarray) -> np.ndarray:
    """Black-body-like ramp: dull red, orange, yellow-white."""
    return np.dstack([255 * step(0, 0.42, t), 214 * step(0.16, 1.0, t), 120 * step(0.62, 1.15, t)])


def embers(w: int = 1600, h: int = 400) -> None:
    # Coals grow towards the viewer; work in a stretched space per row of coals.
    # Higher at the sides, lower in the middle where the buttons are. The edge
    # of the heap is the edge of whole coals.
    def crest(at):
        turns = np.asarray(at) / w * 2 * math.pi
        return -30 * np.cos(turns) + 13 * np.sin(turns * 2.6 + 2) + 9 * np.sin(turns * 6.3)

    seeds = []
    base = 104.0
    y0 = base
    while y0 < h + 60:
        size = 22 + 40 * (y0 / h)
        for x0 in np.arange(-size, w + size, size * 1.55):
            seeds.append((x0 + rng.uniform(-0.45, 0.45) * size, y0 + crest(x0) + rng.uniform(-0.4, 0.4) * size,
                          size * rng.uniform(0.8, 1.35), rng.uniform(0, 1), rng.uniform(0, math.pi)))
        y0 += size * 0.72
    y, x = np.mgrid[0:h, 0:w].astype("float32")
    warp_x, warp_y = 7 * noise(h, w, 0.03), 7 * noise(h, w, 0.03)
    top = np.full((h, w), -1e9, "float32")
    second = np.full((h, w), -1e9, "float32")
    seed = np.zeros((h, w), "float32")
    for sx, sy, size, tone, turn in seeds:
        x_a, x_b = int(max(0, sx - size * 1.6)), int(min(w, sx + size * 1.6))
        y_a, y_b = int(max(0, sy - size * 1.4)), int(min(h, sy + size * 1.4))
        if x_a >= x_b or y_a >= y_b:
            continue
        box = np.s_[y_a:y_b, x_a:x_b]
        ax, ay = x[box] + warp_x[box] - sx, (y[box] + warp_y[box] - sy) * 1.25
        u = ax * math.cos(turn) + ay * math.sin(turn)
        v = -ax * math.sin(turn) + ay * math.cos(turn)
        # Chunky, slightly squared lumps; nearer rows overlap the ones behind.
        r = ((np.abs(u) / (size * 1.05)) ** 2.7 + (np.abs(v) / (size * 0.78)) ** 2.7) ** (1 / 2.7)
        z = np.where(r < 1.25, (1 - r) * size * 0.9 + sy * 0.16, -1e9)
        front = z > top[box]
        second[box] = np.where(front, top[box], np.maximum(second[box], z))
        seed[box] = np.where(front, tone, seed[box])
        top[box] = np.where(front, z, top[box])
    solid = top > -1e8
    gap = np.where(solid, top - np.maximum(second, top - 60), 0)
    body = np.where(solid, top, 0) + 2.6 * noise(h, w, 0.12) + 3 * noise(h, w, 0.05)
    light = np.clip(relief(body, 0.16), 0.35, 1.6)
    ash = step(0.15, 0.9, noise(h, w, 0.05) * 0.6 + light - 0.75) * step(4, 16, gap)
    coal = np.dstack([26 + 72 * ash, 20 + 62 * ash, 18 + 56 * ash]) * light[..., None]
    # Heat lives in the gaps between coals; only a few coals glow right through.
    region = step(-0.5, 0.8, noise(h, w, 0.006))
    hot = np.exp(-np.maximum(gap, 0) / 4.2) * 0.8 + 0.5 * seed**5
    hot *= (0.12 + 0.95 * region) * (0.8 + 0.3 * noise(h, w, 0.09)) * step(40, 100, y - crest(x))
    hot = np.clip(hot, 0, 1)
    rgb = coal * (1 - 0.8 * np.clip(hot, 0, 1)[..., None]) + heat_color(hot * 0.74)
    alpha = np.asarray(Image.fromarray((solid * 255).astype("uint8")).filter(
        ImageFilter.GaussianBlur(1.4)), dtype=float) / 255
    # The heap stands in front of the wall: a close shadow behind its edge.
    lifted = np.roll((solid * 255).astype("uint8"), -3, axis=0)
    shadow = np.asarray(Image.fromarray(lifted).filter(ImageFilter.GaussianBlur(4)), dtype=float) / 255 * 0.7
    shown = alpha + shadow * (1 - alpha)
    save("hearth/embers.webp", rgb * (alpha / np.maximum(shown, 1e-3))[..., None], shown, 60)
    # Two breathing layers, half size and soft: each brightens other coals.
    patches = noise(h, w, 0.007)
    for name, mask in (("glow-1", step(-0.1, 0.6, patches)), ("glow-2", step(-0.1, 0.6, -patches))):
        glow = Image.fromarray((np.clip(hot * mask, 0, 1) * 255).astype("uint8"))
        wide = np.asarray(glow.filter(ImageFilter.GaussianBlur(11)).resize((w // 2, h // 2)), dtype=float)
        core = np.asarray(glow.filter(ImageFilter.GaussianBlur(1.5)).resize((w // 2, h // 2)), dtype=float)
        a = np.clip(core * 0.8 + wide * 0.6, 0, 255) / 255
        small = np.asarray(Image.fromarray((alpha * 255).astype("uint8")).resize((w // 2, h // 2)), dtype=float)
        save(f"hearth/{name}.webp", heat_color(0.3 + a * 0.6), a * small / 255, 45)


# ---------------------------------------------------------------- chalkboard


def board(size: int = 1200) -> None:
    dust = noise(size, size, 0.004) * 0.6 + 0.4 * noise(size, size, 0.012)
    y, x = np.mgrid[0:size, 0:size].astype(float)
    # Eraser swipes: wide arcs of streaked dust.
    wipe = np.zeros((size, size))
    streak = noise(1, 4096, 0.09)[0]
    for _ in range(11):
        cx, cy = rng.uniform(-300, size + 300), rng.uniform(size * 0.8, size * 2.2)
        radius = np.hypot(x - cx, y - cy)
        mid = np.hypot(rng.uniform(150, size - 150) - cx, rng.uniform(100, size - 100) - cy)
        band = np.exp(-(((radius - mid) / 62) ** 4))
        angle = np.arctan2(y - cy, x - cx)
        along = step(-0.2, 0.7, np.sin(angle * 3 + rng.uniform(0, 6)))
        lines = streak[((radius - mid) * 1.0 + 2048).astype(int) % 4096]
        wipe += band * along * (0.6 + 0.4 * lines)
    grain = noise(size, size, 0.35)
    level = 1 + 0.16 * dust + 0.05 * grain
    chalk = np.clip(13 * wipe + 9 * step(-0.2, 1, dust) + 3.5 * grain, 0, 60)
    slate = np.array([37.0, 54.0, 48.0])
    rgb = slate * level[..., None] + chalk[..., None] * np.array([1.0, 1.04, 1.0])
    save("chalk/desk.webp", rgb, quality=52)


def chalk_strokes(name: str, w: int, h: int, draw_on) -> None:
    """Draws lines, then breaks them up with board grain so they read as chalk."""
    layers = {}
    draw_on(lambda tint: layers.setdefault(tint, Image.new("L", (w, h), 0)))
    rgb, alpha = np.zeros((h, w, 3)), np.zeros((h, w))
    tooth = noise(h, w, 0.33) * 0.75 + noise(h, w, 0.06) * 0.35
    for tint, layer in layers.items():
        line = np.asarray(layer.filter(ImageFilter.GaussianBlur(0.9)), dtype=float) / 255
        halo = np.asarray(layer.filter(ImageFilter.GaussianBlur(7)), dtype=float) / 255
        a = line * step(-0.75, 0.25, tooth) * 0.95 + halo * 0.13
        rgb = np.where((a > alpha)[..., None], np.array(tint, dtype=float), rgb)
        alpha = np.maximum(alpha, a)
    save(name, rgb, np.clip(alpha, 0, 1), 45)


WHITE, YELLOW, PINK, BLUE = (244, 244, 234), (246, 214, 118), (242, 160, 150), (156, 200, 232)


def stroke(img: Image.Image, points, width: int = 5, close: bool = False) -> None:
    """A hand-held line: subdivided with a slow wander and varying pressure."""
    pen = ImageDraw.Draw(img)
    pts = list(points) + ([points[0]] if close else [])
    drift = np.zeros(2)
    last = None
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        n = max(2, int(math.hypot(x1 - x0, y1 - y0) / 5))
        for i in range(n + 1):
            drift = drift * 0.9 + rng.normal(0, 0.22, 2)
            here = (x0 + (x1 - x0) * i / n + drift[0], y0 + (y1 - y0) * i / n + drift[1])
            if last:
                r = width * rng.uniform(0.85, 1.12)
                pen.line([last, here], fill=int(rng.uniform(205, 255)), width=max(1, round(r)))
            last = here


def dashed(img: Image.Image, a, b, width: int = 4) -> None:
    n = max(2, int(math.dist(a, b) / 24))
    for i in range(n):
        p, q = i / n, (i + 0.55) / n
        stroke(img, [(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t) for t in (p, q)], width)


def arc(cx, cy, r, start, end, squash=1.0, n=26):
    return [(cx + r * math.cos(math.radians(start + (end - start) * i / n)),
             cy + squash * r * math.sin(math.radians(start + (end - start) * i / n))) for i in range(n + 1)]


def crane_drawing(ink) -> None:
    white, yellow = ink(WHITE), ink(YELLOW)
    body = [(250, 300), (330, 214), (412, 300), (330, 372)]
    stroke(white, body, 6, close=True)
    stroke(white, [(250, 300), (128, 176), (84, 214), (128, 176), (212, 306), (250, 300)], 6)
    stroke(white, [(412, 300), (560, 156), (466, 314), (412, 300)], 6)
    stroke(white, [(286, 262), (150, 34), (330, 214), (440, 26), (376, 262)], 6)
    stroke(white, [(330, 214), (330, 372)], 4)
    dashed(yellow, (150, 34), (300, 246))
    dashed(yellow, (440, 26), (350, 236))
    for k in range(3):
        stroke(yellow, arc(330, 420 + k * 16, 90 - k * 26, 200, 340, 0.35), 4)


def fold_steps(ink) -> None:
    white, blue, pink, yellow = ink(WHITE), ink(BLUE), ink(PINK), ink(YELLOW)
    # 1: a square with both diagonals; 2: folded triangle; 3: small triangle.
    stroke(white, [(130, 40), (230, 140), (130, 240), (30, 140)], 6, close=True)
    dashed(blue, (30, 140), (230, 140))
    dashed(blue, (130, 40), (130, 240))
    stroke(pink, arc(130, 140, 62, -80, 62), 5)
    stroke(pink, [(142, 190), (160, 197), (166, 178)], 5)
    stroke(white, [(270, 250), (470, 250), (370, 352)], 6, close=True)
    dashed(blue, (370, 250), (370, 352))
    stroke(pink, arc(370, 236, 52, 200, 340, 0.8), 5)
    stroke(pink, [(404, 204), (420, 218), (424, 197)], 5)
    stroke(white, [(120, 382), (220, 382), (220, 484)], 6, close=True)
    stroke(yellow, arc(170, 436, 78, 100, 250), 4)
    for (cx, cy), r in (((420, 90), 30), ((470, 440), 20), ((330, 470), 13)):
        star = [(cx + r * (1 if i % 2 else 0.42) * math.cos(math.pi * i / 5 + 0.31),
                 cy + r * (1 if i % 2 else 0.42) * math.sin(math.pi * i / 5 + 0.31)) for i in range(10)]
        stroke(yellow, star, 4, close=True)


def swirls(ink) -> None:
    white, pink = ink(WHITE), ink(PINK)
    for x in range(3):
        stroke(white, arc(120 + x * 120, 200, 58, 180, 360, 0.9), 5)
        stroke(white, arc(120 + x * 120, 200, 36, 180, 360, 0.9), 4)
        stroke(white, arc(120 + x * 120, 200, 15, 180, 360, 0.9), 4)
    stroke(pink, [(150 + t * 9 + 0, 300 + 16 * math.sin(t * 0.9)) for t in range(24)], 5)


def ledge(w: int = 1600, h: int = 170) -> None:
    """The wooden chalk tray along the bottom, with chalk sticks and an eraser."""
    y, x = np.mgrid[0:h, 0:w].astype(float)
    grain = noise(h, w, 0.004, 0.16) * 0.6 + noise(h, w, 0.012, 0.4) * 0.4
    wood = np.array([128.0, 82.0, 48.0]) * (1 + 0.3 * grain)[..., None]
    top = 74
    # Tray surface behind a rounded front lip.
    shade = np.where(y < top + 34, 0.5 + 0.34 * step(top, top + 34, y),
                     1.2 - 0.75 * np.abs((y - (top + 52)) / 48) ** 1.6)
    wood = wood * np.clip(shade, 0.12, 1.3)[..., None]
    dust = step(0.0, 0.9, noise(h, w, 0.015, 0.05)) * (y < top + 34)
    wood = wood * (1 - 0.32 * dust)[..., None] + 205 * 0.32 * dust[..., None]
    img = Image.fromarray(np.clip(wood, 0, 255).astype("uint8")).convert("RGBA")
    img.putalpha(Image.fromarray(((y >= top) * 255).astype("uint8")))

    def cylinder(length: int, r: int, tint, at, angle: float) -> None:
        yy, xx = np.mgrid[0 : 2 * r, 0:length].astype(float)
        across = (yy - r + 0.5) / r
        lit = np.sqrt(np.clip(1 - across**2, 0, 1)) * 0.62 + 0.42 - across * 0.2
        worn = 1 + 0.07 * noise(2 * r, length, 0.2)
        rgb = np.array(tint, dtype=float) * (lit * worn)[..., None]
        ends = np.minimum(xx, length - xx)
        a = (ends > r * 0.35 * across**2) * 255.0
        piece = Image.fromarray(np.dstack([np.clip(rgb, 0, 255), a]).astype("uint8"))
        piece = piece.rotate(angle, expand=True, resample=Image.BICUBIC)
        shadow = Image.new("RGBA", piece.size, (10, 6, 3, 0))
        shadow.putalpha(piece.getchannel("A").point(lambda v: v * 0.6))
        pad = Image.new("RGBA", img.size)
        pad.paste(shadow, (at[0] + 3, at[1] + 7))
        img.alpha_composite(pad.filter(ImageFilter.GaussianBlur(4)))
        img.alpha_composite(piece, at)

    cylinder(104, 11, WHITE, (150, 76), 0)
    cylinder(70, 11, YELLOW, (286, 74), -4)
    cylinder(88, 11, PINK, (1180, 74), 3)
    cylinder(46, 11, BLUE, (1296, 78), 0)
    cylinder(120, 11, WHITE, (770, 76), 0)
    # Felt eraser: wooden back on a dusty grey pad.
    pen = ImageDraw.Draw(img)
    pen.rounded_rectangle((1392, 34, 1540, 66), 7, fill=(158, 106, 62, 255))
    pen.rectangle((1396, 38, 1536, 43), fill=(196, 142, 92, 255))
    pen.rounded_rectangle((1394, 62, 1538, 100), 4, fill=(74, 76, 80, 255))
    for i in range(9):
        pen.rectangle((1394 + i * 16, 64, 1396 + i * 16, 99), fill=(48, 49, 53, 255))
    pen.rectangle((1394, 90, 1538, 99), fill=(176, 178, 174, 255))
    img = img.convert("RGBA")
    arr = np.asarray(img, dtype=float)
    save("chalk/ledge.webp", arr[..., :3], arr[..., 3] / 255, 62)


# ---------------------------------------------------------------------- silk


def silk(size: int = 1200) -> None:
    """Loosely draped satin: long folds fanning out from a corner."""
    y, x = np.mgrid[0:size, 0:size].astype(float) / size
    # Slow sums of sines instead of noise: silk has no small bumps.
    wave = 0.05 * np.sin(5.1 * x + 2.2 * y + 0.4) + 0.035 * np.sin(3.3 * y - 6.4 * x + 1.9)
    fan = np.arctan2(y + 0.55 + wave, x + 0.75 - 0.4 * wave)
    reach = np.hypot(x + 0.75, y + 0.55)
    height = np.zeros((size, size))
    for freq, depth, phase in ((21.0, 1.0, 0.3), (37.0, 0.5, 2.0), (64.0, 0.2, 4.4)):
        fade = 0.55 + 0.45 * np.sin(reach * (2.1 + freq * 0.07) + phase * 2)
        fold = 0.5 + 0.5 * np.sin(fan * freq + phase + 1.3 * np.sin(reach * 2.6 + phase))
        height += depth / freq * fold**1.7 * fade
    gy, gx = np.gradient(height * size * 5.2)
    length = np.sqrt(gx**2 + gy**2 + 1)
    nx, ny, nz = -gx / length, -gy / length, 1 / length
    diffuse = np.clip(nx * -0.42 + ny * -0.5 + nz * 0.76, 0, 1)
    sheen = np.clip(nx * -0.23 + ny * -0.27 + nz * 0.935, 0, 1)
    thread = 1 + 0.02 * noise(size, size, 0.45, 0.02)
    rgb = np.array([128.0, 92.0, 80.0]) * (0.1 + 0.85 * diffuse**1.6)[..., None]
    rgb += np.array([255.0, 232.0, 204.0]) * (0.42 * sheen**22)[..., None]
    save("silk/desk.webp", rgb * thread[..., None], quality=80)


brick_wall()
embers()
board()
chalk_strokes("chalk/c.webp", 640, 470, crane_drawing)
chalk_strokes("chalk/a.webp", 520, 520, fold_steps)
chalk_strokes("chalk/b.webp", 480, 360, swirls)
ledge()
silk()
