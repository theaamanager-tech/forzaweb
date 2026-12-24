from pathlib import Path
from math import pi, cos, sin, sqrt
from random import Random
from PIL import Image, ImageDraw, ImageFilter

out = Path(__file__).resolve().parents[2] / 'src/forest-stage/forest'
rand = Random(1112)
r = rand.uniform
size = 1024
tau = 2 * pi

def ramp(colors, value):
    f = max(0, min(len(colors) - 1.0001, value * (len(colors) - 1)))
    i = int(f)
    return tuple(round(a + (b - a) * (f - i)) for a, b in zip(colors[i], colors[i + 1]))

def points(x, y, a, w, h, profile):
    return [(x + cos(a) * w * p - sin(a) * h * q, y + sin(a) * w * p + cos(a) * h * q)
            for p, q in profile]

petal = [(0, 0), (.35, -.94), (.86, -.79), (1, -.23), (.82, .04), (.97, .35),
         (.72, .89), (.23, .66)]
leaf = [(0, 0), (.45, -1), (1, -.25), (.63, .75), (.29, .81)]
palettes = [
    ['693055', 'b1356a', 'e85b88', 'ff86a4', 'ffb9c3', 'ffe0d6', 'fff8e4'],
    ['963747', 'cd4153', 'f46967', 'ff9179', 'ffba93', 'ffe6ad', 'fffbe0'],
    ['3c2855', '72346e', '9b3f78', 'ce5985', 'f089a1', 'ffb3b2', 'ffc9b8'],
    ['383459', '735498', '9773c0', 'bc8bd9', 'e6a1ea', 'ffd5f3', 'fff1ed']
]
palettes = [[tuple(bytes.fromhex(c)) for c in p] for p in palettes]

def flower(draw, x, y, span, colors, tint):
    a = r(0, tau)
    for i in range(5):
        t = a + tau * i / 5
        v = tint + r(-.13, .115) - sin(t) * .11
        draw.polygon(points(x, y, t, span, span * .52, petal), ramp(colors, v))
        draw.polygon(points(x, y, t, span * .7, span * .23, leaf), ramp(colors, v - .18))
    core = span * .12
    draw.ellipse((x-core, y-core, x+core, y+core), fill=(255, 217, 123))

def crown(colors):
    im = Image.new('RGBA', (size, size))
    g = ImageDraw.Draw(im)
    masses = [(512, 485, 318)]
    for i in range(21):
        a = tau * i / 21
        x, y = cos(a), sin(a)
        masses.append((512 + x * r(229, 329), 508 + y * r(195, 302), r(105, 170)))
    for i in range(9):
        masses.append((r(306, 706), r(304, 706), r(106, 212)))
    for cx, cy, radius in masses:
        k = .65 - cy * .00048
        g.ellipse((cx-radius, cy-radius*.73, cx+radius, cy+radius*.73), ramp(colors, k - .14))
        for _ in range(35):
            a = r(0, tau)
            g.polygon(points(cx+cos(a)*radius*.76, cy+sin(a)*radius*.7, a + r(-.8,.8),
                             r(.17,.58)*radius, r(8,23), leaf), ramp(colors, k + r(-.32,.07)))
    for cx, cy, radius in sorted(masses, key=lambda p: p[1] + .3*p[0], reverse=True):
        flakes = []
        for _ in range(155):
            a, d = r(0,tau), sqrt(r(0,1))
            dx, dy = cos(a)*d, sin(a)*d
            x, y = cx + dx * radius, cy + dy * radius * .95
            if x < 51 or x > 973 or y < 51 or y > 973:
                continue
            value = .84 - (cy + .22*cx) * .00064 - (dy + dx * .44) * .2 + r(-.09,.085)
            flakes.append((y, x, value, r(.085, .24) * radius))
        for y, x, value, span in sorted(flakes, reverse=True):
            if rand.random() < .26:
                flower(g, x, y, span, colors, value + .09)
            else:
                g.polygon(points(x, y, r(-pi,pi), span*1.35, span*.54, petal), ramp(colors, value))
        for _ in range(28):
            x, y = cx + r(-.74,.74)*radius, cy + r(-.91,.47)*radius
            g.polygon(points(x, y, r(-pi,pi), r(8,26), r(3,9), leaf), ramp(colors, 1.02 - cy * .00063))
    return im

def shade():
    im = Image.new('RGBA', (size, size))
    g = ImageDraw.Draw(im)
    for _ in range(84):
        a = r(0,tau)
        d = r(0,.44)
        x = size*(.5+d*cos(a))
        y = size*(.5+d*sin(a))
        for _ in range(32):
            u,v = x + r(-105,105), y + r(-76,76)
            alpha = round(max(0,1-((u-512)**2+(v-512)**2)/224000)*r(68,221))
            g.polygon(points(u, v, r(-pi,pi), r(39,121), r(15,45), leaf), (255,255,255,alpha))
    im.putalpha(im.getchannel('A').filter(ImageFilter.GaussianBlur(8)))
    return im

atlas = Image.new('RGBA', (size*2, size*2))
for i, palette in enumerate(palettes):
    atlas.paste(crown(palette), ((i%2)*size, (i//2)*size))
atlas.resize((1024,1024), Image.Resampling.LANCZOS).save(out / 'blossom.webp', quality=90, method=6)
shade().resize((512,512), Image.Resampling.LANCZOS).save(out / 'shade.webp', quality=85, method=6)
