#!/usr/bin/env python3
"""Build every raster icon and the OG image from the MarketOS vector originals.

Source of truth (Google Drive folder "Logo | اللوجو", 2 Dec 2026 08:29):
  public/brand/marketos-app-icon.svg  - the app icon: dark rounded square + mark
  public/brand/marketos-mark-dark.svg - the mark alone (arc #f5f5f7, arrow #2997ff)

The SVG is rendered with rsvg (ImageMagick's svg delegate), so every size is
sharp and nothing is upscaled from a bitmap.

Run from the repo root:  python3 public/brand/build-icons.py
"""
from pathlib import Path

from PIL import Image, ImageDraw

BRAND = Path('public/brand')
ICONS = Path('public/icons')
BG = (14, 14, 16)  # #0e0e10, the app icon background
RENDER = 2048

import subprocess


def render(svg: Path, size: int, out: Path) -> None:
    subprocess.run(
        ['magick', '-background', 'none', str(svg), '-resize', f'{size}x{size}', str(out)],
        check=True,
    )


def render_trimmed_mark() -> Image.Image:
    """The mark alone on transparency, cropped to its ink."""
    tmp = Path('/tmp/marketos-mark-render.png')
    render(BRAND / 'marketos-mark-dark.svg', RENDER, tmp)
    im = Image.open(tmp).convert('RGBA')
    box = im.getbbox()
    return im.crop(box)


def compose(mark: Image.Image, size: int, coverage: float, rounded: bool) -> Image.Image:
    """Full-bleed square canvas with the mark centred at `coverage` of the width."""
    canvas = Image.new('RGB', (size, size), BG)
    if rounded:
        mask = Image.new('L', (size, size), 0)
        ImageDraw.Draw(mask).rounded_rectangle([0, 0, size - 1, size - 1], radius=round(size * 0.224), fill=255)
        canvas = Image.composite(canvas, Image.new('RGB', (size, size), (0, 0, 0)), mask)
    target = round(size * coverage)
    w, h = mark.size
    scale = target / max(w, h)
    m = mark.resize((max(1, round(w * scale)), max(1, round(h * scale))), Image.LANCZOS)
    canvas.paste(m, ((size - m.width) // 2, (size - m.height) // 2), m)
    return canvas


def og_image(mark: Image.Image) -> None:
    W, H = 1200, 630
    og = Image.new('RGB', (W, H), BG)
    px = og.load()
    for y in range(H):
        for x in range(W):
            dx, dy = (x - W / 2) / 560.0, (y - H / 2) / 400.0
            d = (dx * dx + dy * dy) ** 0.5
            if d < 1:
                f = (1 - d) ** 2 * 0.5
                px[x, y] = (
                    int(14 + (41 - 14) * f),
                    int(14 + (151 - 14) * f),
                    int(16 + (255 - 16) * f),
                )
    target = 470
    w, h = mark.size
    scale = target / max(w, h)
    m = mark.resize((round(w * scale), round(h * scale)), Image.LANCZOS)
    og.paste(m, ((W - m.width) // 2, (H - m.height) // 2), m)
    og.save('public/opengraph.png')


def main() -> None:
    ICONS.mkdir(parents=True, exist_ok=True)
    mark = render_trimmed_mark()
    app_icon = BRAND / 'marketos-app-icon.svg'

    # PWA / manifest icons: the rounded app icon exactly as drawn.
    for s in (32, 48, 72, 96, 128, 144, 192, 256, 384, 512):
        render(app_icon, s, ICONS / f'icon-{s}x{s}.png')

    # Browser tab + bookmarks.
    render(app_icon, 192, Path('public/favicon.png'))
    render(app_icon, 256, Path('/tmp/marketos-ico-base.png'))
    base = Image.open('/tmp/marketos-ico-base.png').convert('RGBA')
    base.save('public/favicon.ico', format='ICO', sizes=[(16, 16), (32, 32), (48, 48)])

    # Home-screen / store icon.
    render(app_icon, 1024, Path('public/app-icon.png'))
    render(app_icon, 512, Path('public/logo-mark.png'))  # header/footer mark, same artwork
    render(app_icon, 1024, BRAND / 'marketos-app-icon-1024.png')

    # iOS masks the corners itself: square, opaque, mark at 62%.
    compose(mark, 180, 0.62, rounded=False).save('public/apple-touch-icon.png')

    # Maskable keeps the mark inside the 80% safe circle.
    for s in (192, 512):
        compose(mark, s, 0.52, rounded=False).save(ICONS / f'maskable-{s}x{s}.png')

    og_image(mark)
    print('icons rebuilt from', app_icon)


if __name__ == '__main__':
    main()
