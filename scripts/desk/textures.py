"""Generate the tileable paper / felt textures and the bamboo shadow.

Usage: python scripts/desk/textures.py   (needs numpy + Pillow)
Writes public/textures/{washi,felt,bamboo-shadow}.webp. Deterministic.
"""

import math
import os

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

OUT = os.path.join(os.path.dirname(__file__), "..", "..", "public", "textures")
rng = np.random.default_rng(7)


def tile_noise(size: int, cutoff: float) -> np.ndarray:
    """Band-limited noise; FFT filtering makes it wrap seamlessly. Range -1..1."""
    spectrum = np.fft.fft2(rng.standard_normal((size, size)))
    fx, fy = np.meshgrid(np.fft.fftfreq(size), np.fft.fftfreq(size))
    spectrum *= np.exp(-(fx**2 + fy**2) / (2 * cutoff**2))
    noise = np.fft.ifft2(spectrum).real
    return noise / np.abs(noise).max()


def fibres(size: int, count: int, length: tuple[int, int]) -> np.ndarray:
    """Curved hair-thin strokes drawn on a 3x3 torus, 0..1."""
    scale = 2
    img = Image.new("L", (size * scale, size * scale), 0)
    draw = ImageDraw.Draw(img)
    for _ in range(count):
        x, y = rng.uniform(0, size, 2)
        angle = rng.uniform(0, 2 * math.pi)
        bend = rng.uniform(-0.09, 0.09)
        points = []
        for _ in range(int(rng.integers(*length))):
            points.append((x, y))
            x += math.cos(angle) * 2
            y += math.sin(angle) * 2
            angle += bend
        tone = int(rng.uniform(70, 230))
        for ox in (-size, 0, size):
            for oy in (-size, 0, size):
                draw.line([((a + ox) * scale, (b + oy) * scale) for a, b in points], fill=tone)
    return np.asarray(img.resize((size, size), Image.LANCZOS), dtype=float) / 255


def save(name: str, array: np.ndarray, mode: str, quality: int) -> None:
    path = os.path.join(OUT, name)
    Image.fromarray(array.clip(0, 255).astype("uint8"), mode).save(path, quality=quality)
    print(name, os.path.getsize(path))


# Washi: near-white, multiplied over the card colour.
S = 320
washi = 243 + 6 * tile_noise(S, 0.012) + 6 * tile_noise(S, 0.3)
washi = washi - 30 * fibres(S, 70, (12, 60)) + 14 * fibres(S, 50, (10, 40))
save("washi.webp", np.stack([washi, washi - 1, washi - 4], -1), "RGB", 88)

# Felt: mid-grey, soft-lit over the theme surface colour.
S = 256
felt = 128 + 60 * tile_noise(S, 0.22) + 20 * tile_noise(S, 0.03) + 60 * fibres(S, 420, (4, 14)) - 14
save("felt.webp", np.stack([felt] * 3, -1), "RGB", 45)

# Bamboo: a blurred leaf shadow falling across the desk, black + alpha.
W, H = 900, 700
leaves = Image.new("L", (W, H), 0)
draw = ImageDraw.Draw(leaves)


def leaf(x: float, y: float, angle: float, length: float) -> None:
    width = length * 0.075
    left, right = [], []
    for i in range(21):
        u = i / 20
        half = width * math.sin(math.pi * u**0.7) * (1 - u * 0.25)
        a = angle + 0.12 * u
        px, py = x + math.cos(a) * length * u, y + math.sin(a) * length * u
        left.append((px - math.sin(a) * half, py + math.cos(a) * half))
        right.append((px + math.sin(a) * half, py - math.cos(a) * half))
    draw.polygon(left + right[::-1], fill=255)


# Twigs come in from the top right; leaves hang from them in loose fans.
for sx, sy, direction in ((900, 30, 2.9), (900, 250, 3.0), (640, -20, 2.6)):
    x, y = float(sx), float(sy)
    for _ in range(7):
        nx, ny = x + math.cos(direction) * 88, y + math.sin(direction) * 88
        draw.line([(x, y), (nx, ny)], fill=200, width=4)
        fan = rng.uniform(1.3, 2.3)
        for k in range(int(rng.integers(2, 5))):
            leaf(nx, ny, fan + (k - 1.2) * rng.uniform(0.28, 0.42), rng.uniform(110, 215))
        x, y = nx, ny
        direction += rng.uniform(-0.12, 0.08)
leaves = leaves.filter(ImageFilter.GaussianBlur(7)).resize((W // 2, H // 2), Image.LANCZOS)
alpha = np.asarray(leaves, dtype=float)
save("bamboo-shadow.webp", np.dstack([np.zeros((H // 2, W // 2, 3)), alpha]), "RGBA", 40)


def light_patch(name: str, tint: tuple[int, int, int], angle: float, rects: list) -> None:
    """Window light on the desk: soft rotated rectangles, fading downwards."""
    side = 1000
    img = Image.new("L", (side, side), 0)
    pen = ImageDraw.Draw(img)
    for box in rects:
        pen.rectangle(box, fill=255)
    fade = np.linspace(1, 0.1, side)[:, None]
    img = Image.fromarray((np.asarray(img, dtype=float) * fade).astype("uint8"))
    img = img.rotate(-angle, center=(side / 2, 0), resample=Image.BICUBIC)
    img = img.filter(ImageFilter.GaussianBlur(10)).resize((side // 2, side // 2), Image.LANCZOS)
    # Fade at the sides so the image border never shows as a seam.
    x = np.linspace(0, 1, side // 2)
    a = np.asarray(img, dtype=float) * np.clip(np.minimum(x, 1 - x) * 5, 0, 1)
    rgb = np.broadcast_to(np.array(tint, dtype=float), (*a.shape, 3))
    save(name, np.dstack([rgb, a]), "RGBA", 40)


panes = [(x, y, x + 215, y + 170) for x in (270, 505) for y in range(-60, 900, 190)]
light_patch("moonlight.webp", (150, 178, 255), 24, panes)
light_patch("blinds.webp", (255, 214, 140), 18, [(180, y, 820, y + 28) for y in range(-60, 1000, 58)])
