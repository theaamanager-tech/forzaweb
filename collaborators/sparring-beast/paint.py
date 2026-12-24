from pathlib import Path
import numpy as np

PALETTE = {
    'ink': '0f0b1c 1b1226 24162a 312034 493049',
    'fur': '1a1327 2c1f33 443042 554055 736077',
    'coat': '25182a 3b2936 594051 755569 907281',
    'smoke': '392738 684b51 93716b b89480 d6b597',
    'mane': '622c2f b2623c eaa552 ffdc8f fffade',
    'cream': '925040 d08654 eabe83 ffe2ad fff7df',
    'ivory': 'a8634d e2aa74 f3ce9e fff3cf fffef9',
    'tooth': '9c5c49 dfa16b fdd594 fff1c7 fffffa',
    'plate': '160f23 24182c 342438 483449 6a5263',
    'slate': '170e1d 2b1b2a 492f3f 604157 896475',
    'ebony': '0d0916 181225 231c31 37304a 534f66',
    'wine': '301322 592031 862830 b64332 ec7741',
    'cinder': '180e21 451827 74212a 9c3928 d25a30',
    'leather': '261522 472330 6b3331 8b4940 b5764a',
    'maw': '130716 2c0b1d 520f25 891c32 bb3341',
    'tongue': '590d2c 942441 ce3e4c f05a50 ff9479',
    'bronze': '3b1922 622927 9a482b c47136 f2ab54',
    'gold': '7a3321 bd5b27 f69b31 ffd667 fff1ab',
    'glint': 'ae512a f69a32 ffd053 ffe98b ffffe4',
    'copper': '511e25 943526 cd5022 f87f23 ffba53',
    'bone': '643128 ac6237 e6a257 ffcd7d fff8cc',
    'obsidian': '0c0812 201323 2e1d28 503044 764755',
    'quartz': '580d28 a31529 df2223 ff4820 ffad35',
    'rust': '411222 6b1622 a82b20 dd4320 fa8039',
    'ember': '75071c b40b1c f22213 ff5810 ffaf21',
    'flare': 'd8180b ff3d05 ff6c0c ffae19 fff47c',
    'solar': 'ff5917 ff901a ffcd45 fff891 fffff0',
    'sun': 'ffbb3d ffd265 ffe989 fffbd5 ffffff',
    'ruby': '510a24 880e25 bf1122 f61a13 ff4b16',
    'blush': '722027 af302e d64426 ff7823 ffab51',
    'pearl': '805853 cd9973 f1cc9b fbe7bd fff9e3',
    'ash': '312335 574059 76566b 9a7985 c49c92',
}

def paint(path):
    from PIL import Image
    rng = np.random.default_rng(7859)
    n = 192
    canvas = np.zeros((n * 4, n * 8, 3), np.uint8)
    v, u = np.mgrid[0:n, 0:n] / (n - 1)
    v = 1 - v
    for i, (name, ramp) in enumerate(PALETTE.items()):
        c = np.array([list(bytes.fromhex(h)) for h in ramp.split()])
        w = u + .14 * v + .019 * np.sin(v * 8.3 + u * 13)
        g = np.sin(w * 112 + .91 * np.cos(w * 81 + .63))
        b = np.interp(w, np.linspace(0, 1.25, 95), rng.uniform(-1, 1, 95))
        a = np.interp(w, np.linspace(0, 1.25, 25), rng.uniform(-1, 1, 25))
        x = (v - .033) * 1.07 + .02 * a + .007 * b + .003 * g
        if name in ['plate', 'slate', 'ebony', 'obsidian', 'wine', 'gold', 'glint', 'bronze', 'copper', 'bone', 'quartz']:
            d = (u - .28 - v * .34 + .027 * np.sin(v * 5.3))
            x += .20 * np.maximum(0, 1 - np.abs(d) / .21) ** 2 - .06 * (d > .21)
            x += .13 * np.maximum(0, 1 - np.abs(d - .125) / .019) + .03 * g * (x > .76)
        elif i < 8:
            x += .042 * a * np.cos(u * 7 + v * 1.7) + .014 * b
        x = np.clip(x, 0, 1)
        z = np.minimum((x * 4).astype(int), 3)
        t = (x * 4 - z)
        t = .72 * t + .28 * np.clip((t - .39) * 10, 0, 1)
        rgb = c[z] + (c[z + 1] - c[z]) * t[:, :, None]
        y, x0 = (i // 8) * n, (i % 8) * n
        canvas[y:y+n, x0:x0+n] = np.clip(rgb, 0, 255).astype(np.uint8)
    Image.fromarray(canvas).save(path, optimize=True)

if __name__ == '__main__':
    paint(Path(__file__).with_name('sunwarden.png'))
