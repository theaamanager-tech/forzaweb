from pathlib import Path
import json
from PIL import Image, ImageDraw
import numpy as np

OUT = Path(__file__).resolve().parent
size = 512
palette = {
    'ink': '090f20', 'shadow': '13152b', 'navy': '24305a', 'fold': '31406d',
    'weave': '222b4e', 'brocade': '273969', 'lining': '197fa5', 'aqua': '3ed6ea',
    'pearl': 'f8f4e7', 'plate': 'dbe5f4', 'shade': '8494bd', 'trim': 'fff1bc',
    'gold': 'f1b646', 'bronze': 'ab5f24', 'sun': 'fff0a3', 'gun': '464e73',
    'skin': 'ffcdab', 'lip': '813b37', 'rose': 'e89576', 'ivory': 'fffaf3',
    'sclera': 'fffefd', 'iris': '12b3c6', 'pupil': '082341', 'brow': '2a1a28',
    'raven': '182032', 'locks': '27304b', 'frost': '343c5a', 'silver': 'c5d3ee',
    'night': '12182d', 'sapphire': '0078a7', 'crystal': '16deff', 'flame': 'adffff',
    'leather': '322937', 'boot': '272641', 'sole': '121627', 'edge': 'b6faff',
    'blue': '145888', 'steel': '6385b1', 'throat': '1f2242', 'glint': 'ffffff',
}
y,x=np.mgrid[0:size,0:size].astype(np.float32)/(size-1)
t=1-y
def band(a,b,val):
    return np.clip((val-a)/(b-a),0,1)
def gauss(z,w):
    return np.exp(-(z/w)**2)
def tile(name,hexcolor):
    col=np.array(list(bytes.fromhex(hexcolor)),dtype='f')
    val=.865+.135*np.sin(np.pi*t)+.10*np.cos((x-.52)*np.pi*2)
    val-=.10*(1-band(0,.08,t))
    if name in ('plate','gold','gun','trim','steel','bronze','shade','silver','pearl','sun','edge'):
        q=x+.13*np.sin(3.14*t)-.1*t
        val=.81+.19*t+.07*np.cos(2*np.pi*q)+.19*gauss(q-.58,.14)+.14*gauss(q-.27,.04)
        val+=.17*((q>.58)&(q<.62))-.13*((q>.73)&(q<.78))
        val+=.15*(t>.93)
        val-=.18*(t<.08)
    if name in ('weave','navy','fold','brocade','boot','throat','leather','lining'):
        q=x+.072*t+.03*np.sin(t*6+x*5)
        val=.71+.28*np.sin(np.pi*t*.79)+.16*np.cos(np.pi*2*x)+.1*np.sin(5*np.pi*q)
        val+=.16*gauss(q-.45,.05)-.15*gauss(q-.28,.035)
        val+=.028*np.cos(2*np.pi*x*83)*np.cos(2*np.pi*t*73)
        if name in ('brocade','weave','lining'):
            u=(x*8)%1-.5
            v=(t*5)%1-.5
            val+=.145*(abs(abs(u)+abs(v)-.48)<.027)+.055*(abs(u)+abs(v)<.14)
    if name in ('raven','locks','frost','night'):
        arc=t+.045*np.sin(6*x)-x*.064
        val=.55+.5*np.sin(2.85*x)+.24*t+.29*gauss(x-.63,.13)
        val+=.24*gauss(arc-.47,.116)+.44*((arc>.426)&(arc<.51)&(x>.2)&(x<.8))
        val+=.06*np.sin((x+.06*t)*63)+.05*np.sin((x-.06*t)*37)
        rgb=val[...,None]*col+[0,1,4]
        if name=='frost':
            mask=band(.43,.75,t+.17*np.cos(3.8*x)-.13*gauss(x-.64,.05))
            rgb=rgb*(1-mask[...,None])+mask[...,None]*np.array([190,208,243])*(.72+.42*x[...,None])
    elif name=='iris':
        val=.43+.94*y-.23*(t>.62)+.18*gauss(x-.48,.14)
        rgb=val[...,None]*col+[0,17,30]
    elif name in ('skin','sclera','glint','ivory','lip','brow','pupil','rose'):
        val=.93+.065*np.cos((x-.5)*np.pi*2)+.034*t
        rgb=val[...,None]*col
    elif name in ('crystal','sapphire','blue','flame'):
        val=.79+.23*np.cos(x*8+.22)+.26*t+.31*gauss(x-.34,.08)
        val+=.095*np.cos(t*46+x*4)+.12*(np.sin(x*9-t*17)>.8)
        rgb=val[...,None]*col
    else:
        rgb=val[...,None]*col
    img=Image.fromarray(np.clip(rgb,0,255).astype('uint8'))
    if name=='brocade':
        d=ImageDraw.Draw(img)
        for i in range(0,size,64):
            d.line([(i,64),(i+32,38),(i+64,64)],fill='#435780',width=4)
            d.polygon([(i+32,44),(i+38,54),(i+32,68),(i+26,54)],fill='#7c7f91')
    return img
atlas=Image.new('RGB',(size*8,size*8),'#16203a')
for i,(name,col) in enumerate(palette.items()):
    atlas.paste(tile(name,col),(i%8*size,(7-i//8)*size))
atlas.save(OUT/'Arka_Albedo_4K.png')
atlas.resize((2048,2048),Image.Resampling.LANCZOS).save(OUT/'Arka_Albedo_2K.png')
(OUT/'swatches.json').write_text(json.dumps(list(palette)))
