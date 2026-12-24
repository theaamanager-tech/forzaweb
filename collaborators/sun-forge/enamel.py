from io import BytesIO
from math import cos, sin, pi
import numpy as np
from pathlib import Path


SWATCHES = {
    'ink': '080919 111227 17172e 242343 443653',
    'hide': '0d0c20 21162f 352340 5f415b 975269',
    'night': '0d0c1f 17172c 282444 433a62 807799',
    'steel': '12132c 242441 443856 786187 bba3cb',
    'plum': '180d2b 31163d 532456 853672 d57198',
    'wine': '210d2a 491435 882048 bb3159 f56870',
    'ruby': '2e0b29 711035 ac1833 e52d34 ff7660',
    'red': '58112c 9c1732 e33729 fc6133 ffaa64',
    'bronze': '371626 6e3328 b35520 e58d3f ffcc78',
    'gold': '713027 b75923 ee983e ffcd65 fff1b3',
    'sun': 'ac5727 f09847 ffd681 fff0b0 fffff1',
    'bone': '803c3c cc7458 eeba89 fff1c4 fffff7',
    'amethyst': '281039 511970 9230ae ba6cf1 e3b3ff',
    'pearl': '4b305e 8567a1 bda3e0 e5e0ff fffeff',
    'fire': '6e061f b70f23 eb2118 ff5b1c ffa63c',
    'light': 'e11913 fb5718 ff9425 ffce54 fff1b5',
}


def palette(knight):
    ramps = SWATCHES.copy()
    if knight:
        ramps.update(hide='090b21 171630 272141 473765 705886',
                     gold='572139 964328 cd753e f1b758 ffe79a',
                     fire='3a0862 581299 8c21db c145fc f08afe',
                     light='6b1ab7 9730f0 bd62ff e692ff fff1ff')
    return ramps


def ramp_color(colors, level):
    rgb = np.array([list(bytes.fromhex(h)) for h in colors.split()], dtype=np.float32)
    w = np.clip(level, 0, 1) * 4
    k = np.minimum(3, w.astype(int))
    v = w - k
    v = .72*v + .28*np.clip(6*v - 2, 0, 1)
    return np.uint8(rgb[k] + (rgb[k+1] - rgb[k]) * v[..., None])


def sweep(a, b, c, d, n=24):
    a, b, c, d = map(np.array, (a, b, c, d))
    return [tuple((1-t)**3*a + 3*t*(1-t)**2*b + 3*t*t*(1-t)*c + t**3*d)
            for t in np.linspace(0, 1, n)]


def ornament(knight, secondary, sheet):
    from PIL import Image, ImageDraw
    v, u = np.mgrid[0:512, 0:512] / 511
    g = u + .24*v - .06*np.sin(7*v)
    slope = (.84-.43*u-.52*v+.09*np.sin(v*4+u*3)
             +.17*np.maximum(0, 1-abs(g-.45)*6)
             +.1*np.maximum(0, 1-abs(g-.57)*40)
             +.08*(np.sin(9*g+v*2)>.65))
    paint = 'night' if knight else 'ruby'
    if secondary:
        paint = 'plum' if knight else 'red'
    plate = Image.fromarray(ramp_color(sheet[paint], slope))
    d = ImageDraw.Draw(plate)
    def line(pts, color, width):
        d.line(pts, '#'+color, width, joint='curve')
    def petal(a, b, c, e, f, h, color):
        d.polygon(sweep(a, b, c, e) + sweep(e, f, h, a), '#'+color)
    def star(x, y, w, h, color):
        d.polygon([(x,y-h), (x+w*.25,y-h*.2), (x+w,y), (x+w*.22,y+h*.18),
                   (x,y+h), (x-w*.25,y+h*.2), (x-w,y), (x-w*.25,y-h*.18)], '#'+color)
    if knight:
        for j in range(3):
            b = 40 + 103*j
            petal((18,b),(202,b+104),(266,b-13),(490,b+101),
                  (270,b+42),(233,b+162),'291639')
            petal((22,b),(198,b+95),(289,b-13),(489,b+101),
                  (276,b+7),(173,b+113),'8d4487' if secondary else '544075')
            line(sweep((0,b),(198,b+95),(289,b-13),(490,b+101)),'af669c' if secondary else '7e669e',3)
        petal((26,502),(302,364),(434,430),(494,118),
              (453,477),(273,387),'bc6d50')
        line(sweep((32,498),(285,398),(421,456),(494,118)),'ffcc7b',5)
        petal((164,392),(287,309),(421,357),(470,223),
              (410,387),(281,326),'ec9f60')
        petal((202,348),(227,274),(390,344),(440,224),
              (379,369),(254,294),'7736ae')
        for x,y,k in ((127,224,13),(157,205,6),(176,250,7),(230,367,14),(270,352,8),(309,345,4)):
            star(x,y,k,k*1.9,'ffe4a2')
        petal((0,0),(202,24),(398,-3),(512,229),(385,8),(201,45),'9e5484')
    else:
        petal((30,465),(183,407),(340,469),(511,64),
              (434,310),(359,514),'701533')
        petal((5,503),(140,355),(351,450),(506,43),
              (434,314),(370,443),'ff8633')
        petal((8,502),(140,389),(330,464),(495,96),
              (432,339),(362,426),'ffd875')
        petal((92,452),(129,324),(284,382),(353,194),
              (340,352),(139,356),'fc7733')
        petal((109,425),(161,332),(271,382),(353,194),
              (323,354),(182,353),'ffb245')
        petal((219,394),(286,345),(359,331),(435,176),
              (411,293),(322,366),'9e2032')
        petal((215,353),(336,277),(210,215),(358,71),
              (259,225),(337,254),'f55634')
        petal((246,326),(324,246),(251,201),(311,134),
              (270,220),(341,239),'ff9448')
        petal((80,58),(184,74),(276,36),(426,140),
              (245,45),(206,106),'fc6351')
        petal((96,70),(139,82),(213,69),(289,84),
              (217,80),(137,95),'ffc078')
        for x,y,k in ((110,329,9),(139,311,14),(163,282,6),(373,171,10),(409,137,5)):
            star(x,y,k,k*1.65,'ffda7d')
    return plate


def atlas(knight):
    from PIL import Image
    sheet = palette(knight)
    rng = np.random.default_rng(938 if knight else 407)
    art = Image.new('RGB', (1024, 1024))
    v, u = np.mgrid[0:256,0:128] / np.array([255,127])[:,None,None]
    for i, (key, colors) in enumerate(sheet.items()):
        brush = u + .23*v + .03*np.sin(v*7+u*5)
        grain = np.interp(brush, np.linspace(0,1.32,74), rng.normal(size=74))
        shade = 1-v + grain*.006 + .008*np.sin(brush*80)
        if key not in ('ink', 'hide', 'fire', 'light'):
            shade += (.11*np.maximum(0,1-abs(brush-.54)*6)
                      +.13*np.maximum(0,1-abs(brush-.67)*21)
                      -.045*(brush>.82))
        art.paste(Image.fromarray(ramp_color(colors, shade)), ((i % 8)*128, (i//8)*256))
    for i in range(2):
        art.paste(ornament(knight, i, sheet), (512*i,512))
    data = BytesIO()
    art.save(data, 'PNG', optimize=True)
    return data.getvalue()


if __name__ == '__main__':
    Path(__file__).with_name('cinderhorn.png').write_bytes(atlas(False))
