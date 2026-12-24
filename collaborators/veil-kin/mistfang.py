import sys
from math import cos, sin, sqrt, pi, tau
from pathlib import Path

sys.dont_write_bytecode = True
sys.path.insert(0,str(Path(__file__).resolve().parent))
from loom import FROST, Loom, V, T, X, Y, Z, mix, plane, shift, oval, spline, rot, ease, curve


wolf = Loom('mistfang', 'Serigala Embun', 10, FROST)
loft, lock, cameo, stripe = wolf.loft, wolf.lock, wolf.cameo, wolf.stripe
SIDES = ((1, '.L'), (-1, '.R'))
TAIL = [(.52,0,.846), (.758,0,.908), (.988,.023,.868), (1.202,.038,.75),
        (1.445,.02,.697), (1.682,-.018,.793), (1.865,-.029,.997)]
LEGS = []


def anatomy():
    wolf.bone('Root', (0,0,0), (0,0,.25))
    wolf.bone('Body', (0,0,.805), (.38,0,.827), 'Root')
    wolf.bone('Spine', (.38,0,.827), (-.318,0,.877), 'Body')
    wolf.bone('Neck', (-.318,0,.877), (-.65,0,1.063), 'Spine')
    wolf.bone('Head', (-.65,0,1.063), (-1.065,0,1.043), 'Neck')
    wolf.bone('Jaw', (-.823,0,1.004), (-1.047,0,.95), 'Head')
    wolf.bone('Charm', (-.62,0,.833), (-.646,0,.602), 'Neck')
    wolf.bone('Ruff', (-.471,0,1.1), (-.133,0,1.301), 'Neck')
    for i, (a,b) in enumerate(zip(TAIL, TAIL[1:])):
        wolf.bone('Brush'+str(i), a, b, 'Brush'+str(i-1) if i else 'Body')
    for sign, suffix in SIDES:
        wolf.sign = sign
        wolf.bone('Ear'+suffix, (-.729,-.121,1.217), (-.628,-.21,1.529), 'Head')
        for front in (True, False):
            if front:
                chain = ['Shoulder','Radius','Paw']
                path = [(-.349,-.128,.853), (-.208-.021*sign,-.169,.546),
                        (-.38-.063*sign,-.163,.125), (-.49-.063*sign,-.163,.044)]
                parent = 'Spine'
            else:
                chain = ['Hip','Knee','Hock','Pad']
                path = [(.39,-.118,.82), (.224+.03*sign,-.166,.576), (.549+.038*sign,-.171,.346),
                        (.456+.092*sign,-.171,.125), (.346+.092*sign,-.171,.044)]
                parent = 'Body'
            names = [name+suffix for name in chain]
            for name, a, b in zip(names, path, path[1:]):
                wolf.bone(name, a, b, parent)
                parent = name
            LEGS.append((sign, names, [wolf.reflect(p) for p in path]))
            leg(front, names, list(map(V,path)))
    wolf.sign = 1


def leg(front, names, path):
    up, mid, foot = names[0], names[1], names[-1]
    a,b,c = path[:3]
    if front:
        upper = [(*a.lerp(b,-.33),.071,.09,mix(up,'Spine',.68)), (*a,.117,.145,mix(up,'Spine',.2)),
                 (*a.lerp(b,.46),.115,.124), (*a.lerp(b,.86),.076,.082,mix(up,mid,.26)),
                 (*b,.062,.074,mix(up,mid,.5)), (*b.lerp(c,.17),.066,.081,mid),
                 (*b.lerp(c,.45),.053,.059,mid), (*b.lerp(c,.72),.05,.051,mid),
                 (*b.lerp(c,.91),.054,.06,mix(mid,foot,.14)), (*c,.052,.055,mix(mid,foot,.41)),
                 (*c.lerp(path[-1],.36),.046,.056,foot)]
        loft(upper,up,['coat','coat','night','night','slate','slate','night','night','ink','ink'],14)
        lock((-.271,-.225,.782),(-.193,-.233,.674),(-.024,-.194,.633),.045,.075,up,'tuft')
        lock((-.292,-.23,.728),(-.198,-.24,.61),(-.091,-.209,.553),.038,.054,up,'snow')
        lock((*b.lerp(c,.24),), b.lerp(c,.18)+V((.132,0,0)), b+V((.155,.022,.067)),
             .032,.055,mid,'ice','facet',6)
    else:
        hock = names[2]
        d = path[3]
        upper = [(*a.lerp(b,-.39),.05,.108,mix(up,'Body',.81)), (*a.lerp(b,-.19),.099,.17,mix(up,'Body',.55)),
                 (*a,.132,.194,mix(up,'Body',.21)), (*a.lerp(b,.32),.128,.187),
                 (*a.lerp(b,.74),.113,.154,mix(up,mid,.15)), (*b,.081,.121,mix(up,mid,.47)),
                 (*b.lerp(c,.17),.075,.112,mix(up,mid,.79)), (*b.lerp(c,.44),.068,.086,mid),
                 (*b.lerp(c,.73),.046,.063,mid), (*c,.045,.065,mix(mid,hock,.5)),
                 (*c.lerp(d,.24),.04,.046,hock), (*c.lerp(d,.67),.036,.045,hock),
                 (*d,.048,.052,mix(hock,foot,.4)), (*d.lerp(path[-1],.43),.043,.049,foot)]
        loft(upper,up,['night','coat','coat','coat','slate','slate','night','night','ink','night','night','ink','ink'],14)
        lock(a+V((-.04,-.122,.069)),a+V((.124,-.135,.015)),a+V((.241,-.103,.071)),.025,.058,up,'tuft')
        lock(a+V((-.067,-.126,.052)),a+V((.081,-.158,-.065)),a+V((.21,-.114,-.046)),.019,.044,up,'snow')
        lock(a+V((-.12,-.126,.021)),a+V((-.022,-.151,-.098)),a+V((.113,-.141,-.118)),.013,.027,up,'lagoon')
        lock(c+V((0,0,-.041)),c+V((.084,0,.017)),c+V((.096,.015,.077)),.032,.045,hock,'tuft')
        b,c,mid = c,d,hock
    r = .068 if front else .056
    cuff = [(t,k) for t,k in ((.52,.93),(.55,1.027),(.59,1.045),(.61,.97),(.75,.955),(.78,1.015),(.81,1),(.835,.88))]
    loft([(*b.lerp(c,t),r*k,r*k*1.05) for t,k in cuff],mid,['brass','gilt','brass','ink','brass','gilt','brass'],12)
    jewel = plane(b.lerp(c,.675)-Y*r)
    wolf.gem(jewel, .032, .044, mid,'eye')
    x,y,z = path[-2]
    loft([(x-.141,y,.047,.017,.027),(x-.119,y,.053,.062,.042),(x-.08,y,.064,.082,.058),
          (x-.041,y,.075,.079,.071),(x+.006,y,.075,.066,.071),(x+.042,y,.065,.052,.054),
          (x+.054,y,.059,.027,.026)],foot,'ink',14,axis=X,bevel=.84)
    for i in (-1,0,1):
        tx = x-.132+abs(i)*.019
        ty = y+.047*i
        loft([(tx-.039,ty,.034,.02,.023),(tx-.018,ty,.043,.032,.038),(tx+.01,ty,.046,.033,.046),
              (tx+.036,ty,.052,.029,.045),(tx+.061,ty,.055,.02,.028)],foot,'night',9,axis=X)
        lock((tx-.026,ty,.036),(tx-.059,ty,.04),(tx-.07,ty,.007),.014,.019,foot,'pearl','hook',6)


def trunk():
    loft([(-.545,0,.839,.099,.126,'Neck'),(-.479,0,.841,.156,.184,mix('Neck','Spine',.42)),
          (-.377,0,.837,.188,.22),(-.288,0,.831,.191,.223),(-.163,0,.834,.17,.211),
          (-.01,0,.847,.147,.178,mix('Spine','Body',.25)),(.135,0,.851,.125,.141,mix('Spine','Body',.57)),
          (.244,0,.849,.129,.133,mix('Spine','Body',.8)),(.376,0,.82,.166,.189,'Body'),
          (.483,0,.821,.157,.176,'Body'),(.567,0,.82,.119,.122,'Body'),(.625,0,.832,.048,.055,'Body')],
         'Spine','coat',20,axis=X)
    loft([(-.272,0,.76,.151,.128,'Spine'),(-.393,0,.864,.214,.212,mix('Spine','Neck',.55)),
          (-.502,0,.956,.216,.226),(-.62,0,1.025,.192,.191),(-.69,0,1.064,.156,.154,mix('Neck','Head',.34)),
          (-.776,0,1.09,.085,.095,'Head')],'Neck','night',18)
    lock((-.56,0,.997),(-.77,0,.812),(-.52,0,.539),.163,.14,'Neck','snow',n=14)
    lock((-.456,0,.914),(-.67,0,.651),(-.38,0,.49),.146,.125,mix('Neck','Spine',.6),'tuft',n=12)
    lock((-.613,0,1.159),(-.437,0,1.397),(-.145,0,1.422),.093,.093,'Ruff','ice','facet')
    lock((-.466,0,1.12),(-.243,0,1.343),(.021,0,1.33),.09,.105,'Ruff','lagoon','facet')
    lock((-.278,0,1.038),(-.101,0,1.234),(.178,0,1.206),.085,.097,mix('Spine','Ruff',.51),'ice','facet')
    lock((-.188,0,.993),(.053,0,1.158),(.294,0,1.107),.089,.075,'Spine','tuft')
    lock((-.059,0,.962),(.16,0,1.058),(.414,0,1.029),.071,.058,mix('Spine','Body',.48),'night')
    loft([(-.588,0,.976,.231,.236),(-.579,0,.97,.241,.247),(-.568,0,.962,.245,.251),
          (-.556,0,.95,.242,.246),(-.52,0,.927,.249,.254),(-.51,0,.921,.257,.258),
          (-.501,0,.915,.253,.258),(-.495,0,.908,.249,.252)],'Neck',
         ['brass','gilt','brass','ink','brass','gilt','brass'],24,axis=(1,0,-.76))
    for sign, suffix in SIDES:
        wolf.sign = sign
        flank(suffix)
    wolf.sign = 1


def flank(suffix):
    for a,b,c,w,h,bone,col in [
            ((-.557,-.101,1.128),(-.394,-.154,1.343),(-.063,-.186,1.394),.063,.071,'Ruff','rime'),
            ((-.536,-.151,1.085),(-.301,-.206,1.265),(.088,-.146,1.255),.075,.091,'Ruff','ice'),
            ((-.462,-.136,1.008),(-.193,-.197,1.193),(.168,-.119,1.144),.08,.105,mix('Spine','Ruff',.42),'lagoon'),
            ((-.378,-.129,.964),(-.12,-.19,1.099),(.199,-.135,.992),.055,.091,'Spine','tuft'),
            ((-.503,-.175,1.036),(-.307,-.271,1.098),(-.027,-.232,1.091),.066,.082,'Neck','ice'),
            ((-.449,-.164,.993),(-.263,-.278,1.043),(.016,-.21,.932),.063,.076,mix('Neck','Spine',.52),'rime'),
            ((-.568,-.149,1.005),(-.444,-.283,.946),(-.167,-.266,.861),.061,.084,'Neck','lagoon'),
            ((-.524,-.161,.929),(-.357,-.309,.872),(-.158,-.228,.748),.048,.063,mix('Neck','Spine',.64),'ice'),
            ((-.631,-.117,.956),(-.595,-.194,.761),(-.395,-.18,.646),.056,.092,'Neck','snow'),
            ((-.583,-.128,.843),(-.568,-.156,.671),(-.417,-.146,.581),.045,.053,'Neck','rime')]:
        lock(a,b,c,w,h,bone,col,'facet' if col!='snow' else 'plume')
    stripe((-.451,-.219,1.104),(-.31,-.292,1.161),(-.113,-.248,1.112),.008,'Neck','rime')
    stripe((-.196,-.154,.863),(-.07,-.172,.943),(.15,-.123,.893),.022,'Spine','night')
    stripe((-.166,-.158,.856),(-.027,-.181,.898),(.084,-.144,.861),.012,'Spine','rime')
    stripe((-.136,-.165,.751),(-.018,-.163,.725),(.16,-.095,.787),.024,'Spine','snow')
    jewel = plane((-.559,-.236,.885),(-.29,-.946,.09))
    wolf.gem(jewel,.076,.101,'Neck','eye')
    stripe((-.575,-.231,.811),(-.593,-.22,.789),(-.61,-.199,.737),.011,'Charm','gilt',True)
    charm = shift(plane((-.62,-.201,.724),(-.47,-.88,.09)),angle=-13)
    cameo(charm,[(-.049,.032),(0,.064),(.049,.032),(.059,-.041),(0,-.085),(-.059,-.041)],
          'Charm',[(.9,-.024,'ink'),(1,0,'brass'),(.83,.016,'gilt'),(.68,.01,'brass'),(0,.021,'gilt')])
    wolf.gem(shift(charm,0,-.006,.019),.023,.042,'Charm','eye')
    lock(charm(0,-.076),charm(.001,-.114),charm(.052,-.162),.017,.015,'Charm','rose',guide=X)


def face():
    loft([(-.989,0,1.056,.064,.058),(-.939,0,1.061,.119,.115),(-.877,0,1.082,.163,.157),
          (-.812,0,1.091,.189,.185),(-.736,0,1.094,.194,.182),(-.662,0,1.099,.157,.152),
          (-.589,0,1.102,.076,.091)],'Head','night',24,axis=X)
    loft([(-1.112,0,1.023,.036,.021),(-1.072,0,1.025,.067,.053),(-1.021,0,1.036,.082,.071),
          (-.973,0,1.04,.101,.08),(-.923,0,1.052,.125,.094),(-.856,0,1.068,.144,.101)],
         'Head','snow',16,axis=X,bevel=.84)
    loft([(-1.085,0,.972,.04,.011),(-1.04,0,.953,.069,.022),(-.968,0,.947,.096,.035),
          (-.866,0,.968,.12,.049,mix('Head','Jaw',.27)),(-.789,0,1.006,.102,.062)],'Head','maw',14,axis=X)
    loft([(-1.076,0,.933,.047,.018),(-1.025,0,.926,.076,.03),(-.952,0,.925,.099,.044),
          (-.87,0,.951,.121,.07),(-.816,0,.994,.124,.083,mix('Jaw','Head',.24)),(-.756,0,1.024,.101,.086,'Head')],
         'Jaw','snow',14,axis=X)
    loft([(-1.081,0,.952,.048,.01),(-1.004,0,.956,.09,.015),(-.917,0,.962,.113,.019),(-.847,0,.995,.114,.024)],
         'Jaw','ink',14,axis=X)
    loft([(-1.138,0,1.043,.032,.018),(-1.127,0,1.049,.058,.033),(-1.102,0,1.052,.073,.044),
          (-1.069,0,1.057,.072,.042),(-1.049,0,1.051,.059,.032)],'Head','ink',14,axis=X,bevel=.72)
    lock((-1.09,0,1.069),(-.96,0,1.104),(-.857,0,1.223),.037,.021,'Head','night')
    lock((-.952,0,1.146),(-.843,0,1.308),(-.651,0,1.254),.06,.04,'Head','snow')
    lock((-.802,0,1.211),(-.722,0,1.34),(-.527,0,1.352),.066,.055,'Head','ice','facet')
    crest = plane((-.878,0,1.248),(-.68,0,.73),-Y)
    wolf.gem(crest,.047,.092,'Head','eye')
    for sign,suffix in SIDES:
        wolf.sign = sign
        muzzle(suffix)
    wolf.sign = 1


def muzzle(suffix):
    h,ear = 'Head','Ear'+suffix
    loft([(-.751,-.107,1.167,.07,.081),(-.742,-.133,1.223,.089,.099),(-.72,-.158,1.314,.079,.096),
          (-.684,-.186,1.404,.054,.063),(-.632,-.211,1.517,.017,.019),(-.605,-.22,1.56,.002,.002)],
         ear,['night','ink','night','tuft','rime'],12,guide=X,long=True)
    inner = plane((-.752,-.182,1.324),(-.742,-.641,.25),(.61,-.76,.05))
    cameo(inner,[(-.08,-.062),(-.061,.031),(.075,.217),(.091,.065),(.081,-.031),(.02,-.123)],
          ear,[(.9,-.041,'night'),(1,.002,'ink'),(.89,.016,'snow'),(.67,.013,'ice'),(.52,.015,'ink'),(0,.019,'night')])
    lock((-.785,-.17,1.219),(-.752,-.247,1.267),(-.679,-.25,1.371),.035,.026,ear,'snow')
    lock((-.762,-.155,1.214),(-.678,-.209,1.254),(-.59,-.221,1.29),.038,.032,ear,'ice')
    lock((-.812,-.138,1.071),(-.681,-.232,1.082),(-.499,-.221,1.206),.066,.076,h,'snow')
    lock((-.811,-.122,1.03),(-.689,-.239,1.013),(-.518,-.239,1.075),.059,.068,h,'tuft')
    lock((-.831,-.11,.991),(-.708,-.183,.941),(-.56,-.215,.933),.046,.053,h,'snow')
    lock((-.902,-.118,1.023),(-.798,-.192,.975),(-.624,-.206,.929),.032,.043,h,'rime')
    stripe((-.898,-.127,1.079),(-.787,-.228,1.059),(-.661,-.215,1.095),.026,h,'snow')
    eye = plane((-.877,-.155,1.114),(-.532,-.834,.137))
    shape = [(-.103,-.018),(-.063,.027),(.011,.049),(.107,.064),(.071,.007),(.021,-.034),(-.025,-.044),(-.07,-.039)]
    cameo(eye,shape,h,[(1,-.024,'ink'),(1,.003,'ink'),(.83,.013,'ink'),(.7,.016,'lagoon'),(.58,.023,'eye'),(0,.029,'eye')])
    cameo(shift(eye,-.015,.004,.029),[(0,.031),(.009,.008),(.003,-.026),(-.008,.008)],h,[(1,0,'ink'),(0,.003,'ink')])
    cameo(shift(eye,-.03,.018,.033),oval(.011,.009,7),h,[(1,0,'spark'),(0,.002,'spark')])
    lock(eye(-.099,-.004,.003),eye(-.037,.045,.037),eye(.132,.107,-.003),.014,.022,h,'ink')
    lock(eye(-.085,.016,-.005),eye(-.024,.081,.031),eye(.129,.128,-.012),.025,.027,h,'snow')
    lock(eye(-.046,.048,.01),eye(.023,.103,.024),eye(.121,.133,-.014),.013,.015,h,'ice')
    stripe(eye(.023,-.046,.011),eye(.066,-.032,.018),eye(.132,.022,-.007),.01,h,'gilt')
    stripe(eye(-.054,-.042,.004),eye(-.04,-.069,.012),eye(-.007,-.09,.014),.009,h,'lagoon')
    stripe((-1.125,-.055,1.068),(-1.111,-.074,1.059),(-1.091,-.078,1.057),.007,h,'slate')
    lock((-1.024,-.066,.986),(-1.027,-.088,.941),(-1,-.088,.902),.014,.018,h,'pearl','hook')
    lock((-.972,-.091,.965),(-.971,-.104,.935),(-.959,-.102,.917),.009,.012,h,'pearl','hook',6)


def brush():
    spine = list(map(V,TAIL))
    fur = [.076,.103,.16,.198,.164,.098,.003]
    def name(i):
        return 'Brush'+str(max(0,min(5,i)))
    def bend(t):
        i = min(5, int(t))
        return spine[i].lerp(spine[i+1],t-i)
    def weight(t):
        k = round(t)
        a = name(k-1) if k else 'Body'
        return mix(a,name(k),t-k+.5) if a!=name(k) else a
    rows = []
    for i in range(6):
        for dt in (0,.5):
            r = fur[i]*(1-dt)+fur[i+1]*dt
            rows.append((*bend(i+dt),r,r*1.11,weight(i+dt)))
    rows.append((*spine[-1],.003,.003,name(5)))
    loft(rows,'Body',['night']*3+['coat']*4+['tuft']*3+['rime']*2,16)
    def ribbon(start, end, middle, tip, base, height, col):
        rows = []
        for i, scale in enumerate((.24,.87,1,.96,.75,.37,.012)):
            t = i/6
            d = start+(end-start)*t
            p = bend(d)+spline(base,middle,tip,t)
            rows.append((*p,height*.74*scale,height*scale,weight(d)))
        loft(rows,'Body',col,8,long=True,smooth=col!='ice')
    ribbon(.42,3.95,(0,0,.30),(-.025,0,.22),(0,0,.044),.107,'tuft')
    ribbon(1.6,5.3,(0,0,.241),(.038,0,.206),(0,0,.107),.092,'ice')
    ribbon(2.32,5.85,(0,0,-.247),(.033,0,-.066),(0,0,-.095),.132,'snow')
    ribbon(3.48,6,(0,0,.126),(.039,0,.136),(0,0,.08),.092,'rime')
    for sign in (-1,1):
        ribbon(.31,3.73,(0,.173*sign,.206),(.063,.157*sign,.22),(0,.047*sign,.03),.08,'lagoon')
        ribbon(1.32,4.63,(0,.251*sign,.065),(0,.146*sign,.124),(0,.062*sign,.024),.105,'ice')
        ribbon(1.87,5.48,(0,.224*sign,-.105),(.084,.094*sign,.03),(0,.118*sign,0),.089,'tuft')
        ribbon(2.26,5.22,(0,.157*sign,-.228),(.047,.097*sign,-.101),(0,.101*sign,-.052),.08,'rime')
        ribbon(.78,3.49,(0,.184*sign,-.059),(0,.207*sign,-.103),(0,.051*sign,-.043),.064,'night')


def aim(a,b,start,end):
    rotation = (b-a).rotation_difference(end-start).to_matrix().to_4x4()
    return T(start) @ rotation @ T(-a)


def reach(p, sign, names, path, dx, lift, angle, heel, spread, air):
    fore = len(names)==3
    space = p.world['Body'] if air else p.world['Root']
    start = space.inverted() @ p.world[p.bones[names[0]][2]] @ path[0]
    target = path[-2]+V((dx,-sign*spread,lift))
    bend = rot(y=heel)
    if not fore:
        target += bend.to_3x3() @ (path[2]-path[3])
    a, b = (path[1]-path[0]).length, (path[2]-path[1]).length
    direction = target-start
    d = max(abs(a-b)+.0001,min(a+b-.0001,direction.length))
    direction.normalize()
    pole = V((1 if fore else -1,-.052*sign,0))
    pole = (pole-pole.dot(direction)*direction).normalized()
    x = (d*d+a*a-b*b)/(2*d)
    knee = start+x*direction+sqrt(max(0,a*a-x*x))*pole
    end = start+direction*d
    p.world[names[0]] = space @ aim(path[0],path[1],start,knee)
    p.world[names[1]] = space @ aim(path[1],path[2],knee,end)
    if not fore:
        p.world[names[2]] = space @ T(end) @ bend @ T(-path[2])
        end += bend.to_3x3() @ (path[3]-path[2])
    p.world[names[-1]] = space @ T(end) @ rot(0,angle,sign*spread*80) @ T(-path[-2])


def animate(p, clip, f, end):
    if clip=='Death':
        f = min(36,f)
    t = f/end
    a = tau*t
    pulse = sin(a)
    dx = dz = roll = pitch = yaw = arch = neck = nod = ear = tail = swing = reach_out = tuck = land = 0
    jaw = -3
    floor = 0
    air = False
    if clip=='Idle':
        listen = ease((f-27)/4)-ease((f-36)/6)
        dx, dz = .012*cos(a), .012*pulse
        roll, pitch, arch = 1.25*pulse, .57*pulse, .46*sin(a-.3)
        neck, nod = 1.15*sin(a-.6), -1.8*sin(a-1.1)+2*listen
        yaw, jaw = 2*pulse+5*listen, -4+1.9*sin(a+.4)
        ear = -19*(ease((f-35)/2)-ease((f-37)/5))
    elif clip=='Walk':
        dx, dz = .01*sin(2*a), -.035-.033*cos(2*a)
        roll, pitch, yaw = 3*pulse, 1.1*cos(a*2), 2.1*pulse
        arch,neck,nod = -2.2*sin(2*a), -5+2.8*sin(2*a-.6), 1.7*cos(2*a-.9)
        ear, jaw,tail = -14+4*pulse, -8+2.5*cos(2*a), 2.1
    elif clip=='Strike':
        dx,dz,pitch,neck,nod,jaw = curve(f,
            (0,0,0,0,0,0,-3),(5,.071,-.096,-3,-5,3,-8),(9,.143,-.197,-7,-6,6,-16),
            (11,.075,-.162,-3,2,7,-24),(13,-.224,.061,6,-1,1,-36),(15,-.486,.056,-4,-6,-2,-23),
            (17,-.478,-.061,-8,-7,-2,-1),(20,-.292,-.167,-5,2,5,-3),(26,-.023,-.014,2,-2,-3,-9),
            (30,0,0,0,0,0,-3))
        tuck,reach_out,land = curve(f,(0,0,0,0),(9,1,0,0),(11,.74,.11,0),(15,0,1,0),
                                    (17,0,.85,.17),(20,0,.32,1),(27,0,0,0))
        roll, yaw = 4*tuck-6*reach_out, -7*tuck+4*reach_out
        arch, ear = -3*tuck+1.8*reach_out, -39*reach_out-24*tuck
        tail, swing = -7*tuck+3.5*reach_out-4*land, -6*reach_out+5*tuck
        floor = .109*(ease((f-11)/3)-ease((f-14)/4))
    elif clip=='Hit':
        reach_out, land = curve(f,(0,0,0),(3,1,0),(5,.72,0),(9,0,1),(15,0,0))
        dx,dz = .173*reach_out, .03*reach_out-.105*land
        roll,pitch,yaw = -8*reach_out,9*reach_out-5*land,8*reach_out
        arch, neck, nod = 4*reach_out,10*reach_out-4*land,11*reach_out-3*land
        jaw,ear,tail = -4-23*reach_out,-31*reach_out, -4*reach_out+5*land
    elif clip=='Launch':
        air = True
        tuck = sin(pi*t)**1.5
        floor = None
        roll, pitch,yaw = 19*pulse*tuck, 360*t-18*pulse, 16*tuck
        dz = .57*tuck
        arch,neck,nod = -15*tuck, -8*tuck+9*pulse, 13*pulse-6*tuck
        jaw,ear,tail = -4-24*tuck,-36*tuck, 11*tuck+4*pulse
    elif clip=='Death':
        air = True
        reach_out,land,tuck = curve(f,(0,0,0,0),(4,1,0,0),(9,.63,.18,0),(17,0,1,.28),
                                    (21,0,.86,.91),(25,0,.98,.69),(32,0,1,.95),(36,0,1,1))
        floor = .15*(ease((f-2)/5)-ease((f-9)/8))+.046*(ease((f-17)/3)-ease((f-20)/5))
        dx = .14*reach_out+.212*land
        roll,pitch,yaw = -14*reach_out-83*land, 11*reach_out-4*land, -14*land
        arch,neck,nod = -5*land, 8*reach_out-9*land, 13*reach_out-14*tuck
        jaw, ear = -4-24*reach_out-8*tuck,-27*reach_out-28*land
        tail,swing = 4*land+4*reach_out, 13*land-8*tuck
    elif clip=='Spawn':
        tuck,reach_out,land = curve(f,(0,.81,0,0),(5,1,0,0),(10,.09,.79,0),(14,0,1,0),
                                    (17,0,.73,0),(21,0,0,1),(26,0,0,.24),(33,0,0,0))
        dx,dz = .091*tuck-.067*land,.036*reach_out-.218*tuck-.13*land
        roll,pitch,arch = 2.5*reach_out, 10*reach_out-5*tuck-4*land,6*reach_out-2*tuck
        neck,nod = 8*reach_out-6*tuck, 12*reach_out-5*tuck
        jaw,ear,tail = -3-31*reach_out,-32*tuck-13*reach_out,-6*tuck+6*reach_out-4*land
    p.bend('Body',roll,pitch,yaw*.47,(dx,0,dz))
    p.bend('Spine',-.32*roll,arch,-yaw*.27)
    p.bend('Neck',.36*roll,neck,.42*yaw)
    p.bend('Head',-.48*roll,nod,11+.72*yaw)
    p.bend('Jaw',0,jaw)
    p.bend('Charm',.72*roll,-.83*pitch-3*sin(a-.45)+swing,2*sin(a))
    p.bend('Ruff',.47*roll,-.62*neck+1.7*sin(a-.4),-yaw*.31)
    for sign, suffix in SIDES:
        p.bend('Ear'+suffix,sign*(.48*ear+3*sin(a)),ear+3.4*sin(a*2+.71*sign),sign*.25*ear)
    for i in range(6):
        wave = a-.52*i
        p.bend('Brush'+str(i), 2.5*sin(wave), 2.95*sin(wave-.32)+tail*(1.05-.094*i),
               5.3*cos(wave)+swing*(.57+.105*i))
    for sign,names,path in LEGS:
        front = len(names)==3
        x = lift = angle = heel = spread = 0
        if clip=='Walk':
            q = (t+(.5 if sign<0 else 0)+(.434 if not front else 0))%1
            x = .432*(q/.51-.5)
            if q>=.51:
                k = (q-.51)/.49
                x = .432*(.5-ease(k))
                lift = sin(k*pi)**1.38*(.174 if front else .149)
                angle,heel = -19*sin(tau*k)*sin(pi*k), -83*lift
            x += (.057 if front else -.08)*sign
        elif clip=='Strike':
            if front:
                x,lift,angle = curve(f+(.45 if sign<0 else 0),
                    (0,0,0,0),(8,.116,.068,-16),(11,.088,.197,-26),(13,-.379,.36,-6),
                    (15,-.624-.085*sign,.319+.071*sign,8),(17,-.595,.144,4),(19,-.502,0,0),
                    (22,-.438,0,0),(25,-.135,.12,-11),(29,0,0,0))
                spread = .075*reach_out
            else:
                x,lift,angle = curve(f,(0,0,0,0),(11,0,0,0),(14,-.089,.103,-18),(17,-.243,.137,-25),
                                      (21,-.244,0,0),(24,-.173,.089,-12),(29,0,0,0))
                heel = -12*tuck+11*reach_out
        elif clip=='Hit':
            x,lift,angle = .167*reach_out, (.289+.053*sign)*reach_out if front else 0, -22*reach_out if front else 0
        elif clip=='Launch':
            x = (.204 if front else -.166)*tuck
            lift = (.438 if front else .312)*tuck+.047*sign*tuck
            angle,heel,spread = -36*tuck,-27*tuck,.086*tuck
        elif clip=='Death':
            x = (.125*reach_out-(.251+.106*sign)*land) if front else (.153+.138*sign)*land
            lift = .087*land+.26*reach_out if front else (.126+.056*sign)*land
            angle,heel,spread = -21*reach_out-17*land, -14*land,.091*land+.06*reach_out
        elif clip=='Spawn':
            if front:
                x,lift,angle = .049*tuck+.117*reach_out-.116*land, (.364+.036*sign)*reach_out, -29*reach_out
            else:
                heel = -16*tuck-5*land
            spread = .049*tuck+.048*reach_out
        reach(p,sign,names,path,x,lift,angle,heel,spread,air)
    return floor


if __name__=='__main__':
    anatomy()
    trunk()
    face()
    brush()
    wolf.save(animate,dict(Idle=72,Walk=24,Strike=30,Hit=15,Launch=27,Death=42,Spawn=36))
