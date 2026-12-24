from pathlib import Path

PALETTE = {
    'ink':'141932', 'midnight':'162c45', 'jade':'076465', 'verdigris':'0f9690',
    'peacock':'093c4f', 'water':'42d5c4',
    'cream':'fff0cd', 'silk':'fff6e7', 'shale':'8295ae', 'saffron':'edac41',
    'gold':'ffd572','foil':'fff1a8',
    'skin':'ffccac', 'blush':'e28c72', 'lips':'973e48', 'umber':'482538',
    'sclera':'fffafa','white':'ffffff',
    'iris':'2ec7bb', 'pupil':'15223e','pearl':'fdf5dd','moon':'edddd3',
    'silver':'b7b6ca', 'mist':'91cfd6',
    'glow':'0ce5d7','spark':'a5ffff','emerald':'03897e','berry':'ac4055',
    'leather':'45253a', 'shoe':'24213b',
    'damask':'085960','lotus':'faf2d9','ribbon':'068e90','tabard':'103b4b',
    'hairline':'886880','portrait':'ffd0b0'
}

def paint(path):
    import numpy as np
    from PIL import Image, ImageDraw
    size = 256
    atlas = Image.new('RGB',(size*6,size*6))
    y,u = np.mgrid[:size,:size].astype('f')/(size-1)
    v = 1-y
    def band(x,b,r):
        return np.exp(-((x-b)/r)**2)
    def fade(a,b,t):
        return np.clip((t-a)/(b-a),0,1)
    def tint(rgb,c,k):
        return rgb+(np.array(c)-rgb)*k[...,None]
    for index,(name,hexcolor) in enumerate(PALETTE.items()):
        base = np.array(list(bytes.fromhex(hexcolor)),dtype='f')
        h = .88+.1*np.sin(v*2.67)+.06*np.cos((u-.46)*6.28)
        if name in ('midnight','peacock','jade','verdigris','cream','silk','damask','tabard','lotus','ribbon'):
            a = u+.038*np.sin(v*4.5+u*11)
            h = .84+.12*np.sin(a*15-2.4)+.07*np.cos(a*38)+.115*np.sin(v*2.8)
            h += .04*(np.sin(a*31+v)>.45)+.09*band(a,.41,.09)
            if name in ('damask','lotus','tabard','ribbon'):
                h *= .85+.19*np.sin(3.45*v+.24)+.08*(v>.81)
        elif name in ('gold','saffron','foil','shale','water','emerald','glow','spark'):
            a = u+.08*np.cos(v*4)-.09*v
            h = .78+.17*v+.16*np.cos(6.28*a)+.42*band(a,.53,.123)
            h += .13*(a>.44)-.2*(a>.73)+.26*band(a,.82,.033)+.18*(v>.92)
        elif name in ('pearl','moon','silver','mist'):
            a = u+.065*np.sin(.3+v*4.3)
            h = .76+.22*np.sin(u*3.14)+.047*np.cos(a*35)+.12*band(a,.38,.08)
            h += .029*np.sin(a*81)+.03*(np.cos(a*26)>.8)
            arc = v+.049*np.sin(u*20)+.11*(u-.5)**2
            h += .12*band(arc,.47,.066)+.09*((arc>.385)&(arc<.46))
        elif name in ('skin','blush','lips','sclera','pupil','white','portrait'):
            h = .987+.013*np.sin(u*3.14159)
        elif name=='iris':
            h = .25+1.06*y-.16*(y<.42)+.06*np.sin(np.arctan2(y-.5,u-.5)*28)
        rgb = base*h[...,None]
        if name in ('gold','saffron'):
            rgb = tint(rgb,[180,74,25],.35*fade(1.1,.72,h))
            rgb = tint(rgb,[255,245,178],.87*fade(1.12,1.33,h))
        elif name in ('pearl','moon','silver','mist'):
            rgb = tint(rgb,[159,147,184],.48*fade(.95,.67,h))
            rgb = tint(rgb,[103,193,191],.31*fade(.56,1,v))
        elif name=='portrait':
            rgb = tint(rgb,[232,126,106],.34*band(v,.35,.086)*band(abs(u-.5),.087,.042))
            rgb = tint(rgb,[226,131,110],.39*fade(.53,.72,v))
            rgb = tint(rgb,[220,117,94],.44*band(v,.345,.049)*band(u,.5,.018))
        elif name=='iris':
            rgb = tint(rgb,[20,22,54],.78*fade(.65,.12,y))
            rgb = tint(rgb,[251,215,100],.88*fade(.7,.98,y))
        if name in ('damask','lotus','tabard','ribbon'):
            q = np.abs(((u*7+np.floor(v*5)*.5)%1)-.5)
            t = np.abs((v*5)%1-.5)
            motif = (np.abs(q+t-.44)<.021)|(np.abs(q*1.7+t-.24)<.026)
            rgb = tint(rgb,[255,223,149],motif*(.067 if name!='lotus' else .24))
        img = Image.fromarray(np.uint8(np.clip(rgb,0,255)))
        if name in ('lotus','damask','ribbon','tabard'):
            pen = ImageDraw.Draw(img)
            gold = '#e8ae50' if name=='lotus' else '#ffcd75'
            teal = '#09615d' if name=='lotus' else '#2fc3ac'
            accent = '#149588' if name=='lotus' else '#fff3b5'
            def line(points,c,width=2):
                pen.line(points,fill=c,width=width,joint='curve')
            def star(x,y,w,h,c):
                pen.polygon([(x,y-h),(x+w*.31,y-h*.26),(x+w,y),(x+w*.31,y+h*.26),
                             (x,y+h),(x-w*.31,y+h*.26),(x-w,y),(x-w*.31,y-h*.26)],fill=c)
            for x in (13,242):
                line([(x,0),(x,255)],gold,5)
            if name=='tabard':
                for x in (28,227):
                    line([(x,0),(x,255)],teal,6)
                for x in (0,255):
                    d = 1 if x==0 else -1
                    line([(x+40*d,250),(x+40*d,120),(x+127*d,58)],gold,4)
                    line([(x+40*d,20),(x+40*d,65),(x+127*d,129),(x+127*d,148)],gold,4)
                    line([(x+40*d,182),(x+86*d,211),(x+126*d,181)],teal,5)
                    line([(x+46*d,126),(x+125*d,69)],accent,2)
                star(127,95,40,31,teal)
                star(127,95,18,21,accent)
                star(127,167,35,16,gold)
                star(127,26,54,21,gold)
            else:
                for y0,c,w in [(238,gold,5),(228,teal,5),(224,gold,2)]:
                    line([(0,y0),(255,y0)],c,w)
                for x in (8,68,128,188,248):
                    line([(x-30,217),(x,186),(x+30,217)],gold,3)
                    line([(x-21,220),(x,199),(x+21,220)],teal,4)
                    star(x,177,8,19,teal)
                    star(x,214,7,7,accent)
                    star(x+30,193,5,10,gold)
        atlas.paste(img,((index%6)*size,(5-index//6)*size))
    atlas.save(path,optimize=True)

if __name__=='__main__':
    paint(Path(__file__).with_name('nara.png'))
