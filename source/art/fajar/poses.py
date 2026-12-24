from math import pi, sin, cos, sqrt

BASE=dict(lift=-.09,shift=.0,sway=0.,lean=8.,yaw=-25.,roll=0.,nod=-2.,look=6.,wind=0.,coat=5.,
          front=(.29,0.,0.),back=(-.273,0.,0.),base=.166,stance=12.,clav=0.,
          grip=(-.362,.233,1.012),blade=-18.,arc=-5.,twirl=1.,elbow=(-.82,-.92,-.24),
          left=(.324,.393,1.2),offTilt=54.,offTwist=22.,open=.64,
          turntable=0.,squint=.035,brow=0.,lag=0.,flutter=0.,drop=0.,flex=0.)
CLIPS={}
def pose(**vals):return {**BASE,**vals}
def blend(a,b,t):
    def mix(x,y):
        if isinstance(x,tuple):return tuple(mix(p,q)for p,q in zip(x,y))
        return x*(1-t)+y*t
    return {key:mix(val,b[key])for key,val in a.items()}
def track(name,markers):
    def frames(t):
        for j in range(1,len(markers)):
            end,b=markers[j]
            if t<=end:
                start,a=markers[j-1]
                f=(t-start)/(end-start)
                return blend(a,b,f*f*(3-2*f))
        return markers[-1][1]
    CLIPS[name]=(markers[-1][0],frames)
def idle(t):
    a=t*pi
    return pose(lean=7.3+sin(a),nod=-1.8+cos(a)*1.8,yaw=-25-1.75*sin(a),lift=-.085+.009*sin(a),
                blade=-18+3*sin(a-.6),grip=(-.362,.252,1.022+.016*sin(a+.2)),
                left=(.321,.394+.02*cos(a),1.184+.025*sin(a+.2)),wind=3.5*sin(a+.8)+1.8*cos(2*a),
                coat=5+3*cos(a*.999999),open=.58+.16*sin(a))
CLIPS['Idle']=(2.,idle)
def locomotion(t,run):
    length=.60 if run else .90
    u=t/length;phase=u*2*pi;speed=4.4 if run else 1.64
    def step(a):
        a%=1.
        f=.355 if run else .53
        stride=f*length*speed
        if a<=f:return ((.5-a/f)*stride,0.,0.)
        z=(a-f)/(1-f)
        return (-.5*stride*cos(z*pi)-(.136 if run else .04)*sin(z*2*pi),
                (.333 if run else .096)*sin(z*pi)**1.49,(46 if run else 21)*sin(z*pi)*(.6+cos(z*pi)))
    a=cos(phase-.48);b=sin(phase);s=sin(phase*2-.75)
    return pose(lean=(31 if run else 13)-s*2.7,yaw=-16+16*a,roll=5*b,nod=-8 if run else -5,look=3.,
        shift=0,sway=(.011 if run else .027)*sin(phase+.25),lift=(-.107 if run else -.057)+(.046 if run else .014)*s,front=step(u),back=step(u+.5),
        base=.105,stance=4,grip=(-.368,-.197+.192*a if run else .12+.21*a,1.042-.048*b if run else .941+.022*b),
        blade=-14+6*b if run else -18+6*b,arc=-164+10*a if run else -10-10*a,
        elbow=(-.76,-1.1,.05),twirl=-4+6*sin(phase-.41),clav=8*a,
        left=(.32,.077-.485*a if run else .065-.343*a,.996+(.376 if run else .174)*max(0,-a)-.03*b),
        offTilt=16-72*a,offTwist=10,wind=(13 if run else 5)+4*s,coat=(41 if run else 15)+6*cos(2*phase))
CLIPS['Walk']=(.90,lambda t:locomotion(t,False))
CLIPS['Run']=(.60,lambda t:locomotion(t,True))
neutral=pose()
brace=pose(shift=-.072,lift=-.173,lean=19,yaw=-50,grip=(-.36,.06,.912),blade=-3,arc=-27,
           left=(.245,.428,1.26),offTilt=78,nod=1,wind=10,coat=19)
crouch=pose(lift=-.261,lean=36,yaw=-29,grip=(-.392,.207,.742),blade=-12,arc=-25,
            left=(.302,.465,.928),offTilt=31,wind=14,coat=30,nod=-5,roll=6)
sprint=pose(lean=54,lift=-.211,shift=.134,front=(.427,.019,-6),back=(-.487,.224,37),base=.124,yaw=-28,
            grip=(-.36,-.081,.919),arc=-161,blade=-12,left=(.191,.682,1.164),offTilt=85,nod=-15,wind=19,coat=48)
track('Dash',[(0,brace),(.084,sprint),(.217,{**sprint,'shift':.20,'coat':58}),(.333,crouch)])
track('Dodge',[(0,brace),(.117,pose(lift=-.313,shift=-.042,sway=.041,lean=44,roll=23,
      yaw=-48,blade=-5,arc=-28,grip=(-.31,.21,.615),left=(.29,.47,.774),coat=50,nod=-13)),
      (.25,pose(lift=-.237,shift=-.139,lean=-17,yaw=-15,roll=-13,grip=(-.27,.382,.972),blade=31,arc=-19,
      left=(.442,-.037,.963),wind=-15,coat=-3)),(.45,neutral)])
track('Stop',[(0,sprint),(.112,pose(shift=-.121,front=(.38,0.,0.),lift=-.182,lean=-4,roll=-7,yaw=-43,blade=21,arc=-54,
      grip=(-.382,.006,1.09),left=(.43,.06,.946),coat=24,wind=-14)),(.317,neutral)])
track('Turn',[(0,neutral),(.095,pose(lift=-.178,shift=.043,lean=18,roll=8,yaw=27,look=32,blade=46,arc=-71,
      grip=(-.46,.322,1.166),left=(.316,-.133,.935),wind=-17,coat=19)),(.25,neutral)])
jump=pose(lift=.083,front=(.4,.327,-3),back=(-.338,.273,44),lean=9,roll=-7,yaw=-28,grip=(-.346,.323,1.475),
          blade=54,arc=-37,left=(.489,-.147,1.101),offTilt=-28,nod=-12,wind=-9,coat=13)
fall=pose(lift=.031,front=(.294,.151,21),back=(-.295,.277,47),lean=21,roll=7,yaw=-22,
          grip=(-.463,.399,1.152),blade=4,arc=-42,left=(.661,.108,1.423),offTilt=37,open=1,
          wind=23,coat=61,nod=4)
track('Jump',[(0,brace),(.077,pose(lift=.065,back=(-.341,.237,47),front=(.196,.174,22),blade=15,coat=5)),
      (.273,jump),(.45,blend(jump,fall,.31))])
track('DoubleJump',[(0,jump),(.114,pose(lift=-.03,back=(-.247,.43,64),front=(.371,.581,15),blade=0,arc=-77,
      lean=46,yaw=39,roll=19,nod=-6,grip=(-.5,.287,1.112),left=(.373,.285,.941),coat=60,wind=13)),
      (.26,{**jump,'blade':109,'grip':(-.271,.275,1.826),'coat':21,'wind':17}),(.44,fall)])
track('Fall',[(0,fall),(.38,{**fall,'coat':49,'wind':12,'blade':-9,'roll':1}),(.77,fall)])
track('Land',[(0,brace),(.078,{**crouch,'coat':54,'wind':28}),(.217,{**neutral,'coat':-2,'wind':-10}),(.29,neutral)])
up_prep=pose(lift=-.19,shift=-.105,lean=27,roll=10,yaw=-62,grip=(-.398,-.054,.726),
             blade=-17,arc=-61,twirl=12,left=(.096,.525,1.205),offTilt=70,coat=19,nod=-8)
strike=pose(lift=-.169,shift=.11,lean=28,roll=-5,yaw=18,grip=(-.267,.721,1.027),
            arc=-6,blade=3,left=(.402,-.25,.947),offTilt=-41,coat=31,wind=17,nod=-7)
lifted=pose(lift=-.074,shift=.1,lean=6,roll=-9,yaw=36,grip=(-.206,.591,1.561),blade=63,arc=7,
            left=(.411,-.248,.983),offTilt=-42,wind=11,coat=26,look=-13)
high=pose(lift=-.095,lean=-8,yaw=14,roll=-8,grip=(-.259,.168,1.844),blade=135,arc=-8,
          left=(.33,.359,1.216),offTilt=77,elbow=(-1.,-.23,.26),coat=16,wind=-4,nod=1)
low=pose(lift=-.203,lean=31,shift=.116,yaw=-44,roll=11,grip=(-.262,.415,.737),blade=-21,arc=-38,
         left=(.181,.567,1.062),offTilt=83,coat=24,wind=-12,nod=-6)
across=pose(lift=-.198,lean=16,shift=.11,yaw=67,roll=-9,grip=(.37,.525,1.219),blade=18,arc=62,twirl=8,
            left=(.319,-.342,1.101),offTilt=-41,open=.91,coat=32,wind=-12,look=-12)
track('Slash1',[(0,neutral),(.10,up_prep),(.18,strike),(.265,lifted),(.354,{**lifted,'blade':54}),(.53,neutral)])
track('Slash2',[(0,lifted),(.082,{**lifted,'yaw':49,'blade':81,'arc':48}),(.165,{**strike,'blade':18,'arc':12}),
      (.243,low),(.35,{**low,'blade':-13,'arc':-43}),(.50,neutral)])
track('Slash3',[(0,low),(.112,{**up_prep,'yaw':-79,'blade':9,'arc':-106,'grip':(-.44,.046,1.045)}),
      (.20,{**strike,'blade':7,'yaw':29}),(.293,across),(.413,{**across,'arc':40,'blade':43}),(.61,neutral)])
track('Slash4',[(0,across),(.118,high),(.211,{**high,'lean':-18,'blade':148,'lift':-.079,'grip':(-.243,-.016,1.848)}),
      (.28,{**strike,'blade':14,'shift':.16,'yaw':24}),(.369,{**strike,'blade':-22,'lift':-.247,'grip':(-.288,.594,.778)}),
      (.551,low),(.765,neutral)])
track('Heavy',[(0,neutral),(.141,brace),(.283,high),(.399,{**high,'blade':151,'yaw':-34,'wind':14,'coat':31,'lean':-13}),
      (.467,{**strike,'grip':(-.228,.802,1.134),'blade':7,'yaw':31,'lean':34}),
      (.545,{**low,'lift':-.249,'blade':-15,'yaw':8}),(.676,{**low,'wind':-18}),(.942,neutral)])
track('DashSlash',[(0,brace),(.101,sprint),(.187,{**sprint,'grip':(-.482,.541,1.034),'arc':-25,'blade':7,'yaw':-7}),
      (.275,{**across,'lean':41,'shift':.17,'grip':(.387,.641,1.086),'coat':48}),
      (.44,{**across,'yaw':45,'coat':23}),(.66,neutral)])
track('Launcher',[(0,neutral),(.143,{**up_prep,'lift':-.294,'grip':(-.378,.091,.614),'blade':-14}),
      (.22,strike),(.323,{**jump,'yaw':24,'grip':(-.23,.322,1.911),'blade':88,'lean':-13,'lift':.05}),
      (.422,{**jump,'blade':123,'grip':(-.247,.088,1.793)}),(.645,fall)])
track('AirSlash',[(0,{**jump,'grip':(-.3,.207,1.83),'blade':131}),(.075,{**jump,'blade':95,'grip':(-.31,.346,1.7)}),
      (.14,{**strike,'back':(-.295,.355,61),'front':(.331,.361,14),'blade':8}),
      (.228,{**fall,'lean':46,'yaw':18,'grip':(-.234,.658,1.006),'blade':-38,'coat':65}),(.452,fall)])
focus=pose(lift=-.168,shift=-.1,lean=8,yaw=-48,roll=-5,grip=(-.115,.498,1.222),
           blade=78,arc=18,elbow=(-1,-.2,-.31),left=(.107,.429,1.11),offTilt=68,open=.17,wind=22,coat=34,nod=11)
track('Eclipse',[(0,neutral),(.267,focus),(.559,{**focus,'wind':8,'nod':5,'coat':52}),
      (.72,{**high,'look':-7,'coat':41,'wind':18}),(.832,{**high,'yaw':-51,'blade':159,'lean':-16}),
      (.91,{**strike,'lean':36,'yaw':29,'blade':10,'shift':.178,'wind':30,'coat':62}),
      (1.04,{**across,'lean':37,'lift':-.261,'blade':-17,'arc':37,'grip':(.379,.612,.826),'coat':55}),
      (1.325,{**across,'blade':-9,'coat':24}), (1.65,neutral)])
recoil=pose(lift=-.138,shift=-.116,lean=-23,yaw=13,roll=-8,nod=-11,grip=(-.431,.25,1.339),
            blade=37,arc=-45,left=(.311,.4,1.407),offTilt=60,wind=-15,coat=9)
track('Hit',[(0,neutral),(.058,recoil),(.17,brace),(.36,neutral)])
track('Knockback',[(0,recoil),(.152,{**recoil,'front':(.401,.33,10),'back':(-.103,.221,28),'lean':-37,'shift':-.119,'coat':29}),
      (.313,crouch),(.584,neutral)])
fallen=pose(lift=-.504,lean=51,shift=-.081,yaw=-49,roll=11,front=(.285,0.,0.),back=(-.414,.098,67),
            nod=21,grip=(-.402,.434,.231),blade=-4,arc=-27,left=(.264,.581,.171),offTilt=25,
            wind=-18,coat=0)
track('Death',[(0,recoil),(.214,crouch),(.467,fallen),(.774,{**fallen,'lean':57,'nod':30,'wind':-12})])
track('Victory',[(0,neutral),(.291,brace),(.641,{**high,'blade':101,'yaw':-21,'grip':(-.322,.275,1.81)}),
      (1.275,pose(lift=-.031,base=.126,front=(.183,0.,0.),back=(-.129,0.,0.),lean=-6,yaw=-32,
      nod=-7,grip=(-.306,.214,1.956),blade=59,arc=18,left=(.243,.183,1.101),offTilt=70,wind=11,coat=16)),
      (1.916,neutral)])

def peace(t):
    p=t*pi*.5
    breath=sin(p*2-.36)
    return pose(lift=-.038+.006*breath,sway=-.022+.009*cos(p),shift=-.016,
                front=(.119,0.,0.),back=(-.106,0.,0.),base=.139,stance=10.,
                lean=1.8+.75*breath,yaw=-8+2.7*sin(p),roll=-2+1.3*cos(p),
                nod=-1.7+2.1*cos(p*2-.67),look=3.6+6*sin(p-.47),brow=-.68,squint=.012,
                grip=(-.353-.009*cos(p),-.035+.024*sin(p),.873+.01*breath),
                arc=-157+2.7*cos(p),blade=-25.7+1.75*sin(p*2-.84),twirl=9+4*cos(p),
                elbow=(-.62,-1,-.27),left=(.306,.085+.024*cos(p),.893+.013*breath),
                open=.68+.096*cos(p-.6),offTilt=-4.5+4*cos(p),offTwist=1,
                wind=2.6*sin(2*p+.41)+2*sin(3*p),coat=4+2*sin(2*p-.52))
CLIPS['Peace']=(4.,peace)
push=pose(lean=37,yaw=-39,lift=-.21,shift=.063,nod=-8,front=(.23,0.,3),back=(-.413,.09,33),
          left=(.256,.454,1.143),offTilt=72,grip=(-.425,.009,.856),arc=-71,blade=8,wind=12,coat=26)
track('Accelerate',[(0,neutral),(.067,brace),(.1667,push),
      (.2333,{**sprint,'front':(.342,.193,19),'back':(-.374,.074,27),'arc':-144,'lift':-.145}),
      (.30,locomotion(0,True))])
evade=pose(lift=.016,shift=-.163,sway=-.03,lean=-22,yaw=-13,roll=-10,
           front=(.428,.243,8),back=(-.241,.189,31),base=.12,nod=1,look=-2,
           left=(.338,.414,1.248),offTilt=68,offTwist=24,open=.9,
           grip=(-.32,.466,1.202),arc=-16,blade=36,twirl=-16,coat=11,wind=-23)
slide=pose(lift=-.245,lean=21,yaw=-40,roll=11,nod=-4,shift=-.122,front=(.45,0,-8),back=(-.251,0,0),
           grip=(-.431,.238,.688),blade=-13,arc=-36,twirl=-12,
           left=(.156,.519,1.132),offTilt=51,open=.75,coat=26,wind=9)
track('Backdash',[(0,neutral),(.05,{**brace,'lift':-.223,'shift':.053}),(.1333,evade),
      (.2167,{**evade,'front':(.46,.18,-6),'back':(-.284,.116,20),'lean':-4,'blade':17,'coat':-4}),
      (.2833,slide),(.3333,{**slide,'wind':22,'lift':-.188}),(.40,neutral)])
hang=pose(lift=.046,lean=6,yaw=-19,roll=-12,nod=4,look=1,front=(.353,.391,13),
          back=(-.267,.338,53),base=.147,left=(.616,.047,1.356),open=1.,offTilt=17,offTwist=44,
          grip=(-.462,.247,1.512),blade=37,arc=-52,twirl=14,coat=31,wind=7)
track('Apex',[(0,blend(jump,fall,.31)),(.1333,hang),(.2333,{**hang,'lean':15,'wind':19,'blade':16,'coat':51}),(.30,fall)])
dart=pose(lift=-.085,lean=62,yaw=-23,roll=12,shift=.127,nod=-19,look=5,
          front=(.245,.405,15),back=(-.601,.407,67),base=.112,stance=7,coat=72,wind=24,
          left=(.167,.778,1.194),open=.84,offTilt=78,offTwist=8,
          grip=(-.347,.017,1.053),blade=4,arc=-172,twirl=-21,elbow=(-.81,-1,.13))
track('AirDash',[(0,hang),(.05,{**dart,'arc':-115,'wind':5,'coat':39,'lean':53}),
      (.10,dart),(.1833,{**dart,'lean':54,'front':(.117,.428,38),'coat':68,'blade':-8,'roll':-6}),
      (.25,{**fall,'lean':35,'arc':-106,'blade':-13,'coat':69}),(.30,fall)])
def stun(t):
    p=t/.60*2*pi
    return pose(lift=-.212+.021*cos(2*p+.41),sway=.052*sin(p),lean=27+7*cos(p),
                yaw=-13+12*sin(p),roll=10*sin(p+.37),nod=15+8*sin(2*p),look=-6*cos(p),
                grip=(-.39,.327+.044*sin(p),.676+.038*cos(p)),arc=-34+11*cos(p),blade=-17+2*sin(p),
                left=(.221,.452,1.286+.043*sin(p)),offTilt=87,offTwist=-26,open=.91,
                coat=13+4*sin(p),wind=7*cos(p),squint=.73+.22*sin(p),brow=.63)
CLIPS['Stun']=(.60,stun)
flung=pose(lift=-.11,lean=-52,yaw=21,roll=-16,shift=-.109,nod=-7,
           front=(.564,.365,-18),back=(.128,.471,31),base=.196,
           grip=(-.472,.085,1.332),arc=-83,blade=56,twirl=21,elbow=(-.36,-1,.22),
           left=(.528,.141,1.221),offTilt=23,open=1,wind=16,coat=22,squint=.87,brow=1)
grounded=pose(lift=-.661,lean=63,yaw=-8,shift=-.127,roll=13,nod=12,look=-4,
              front=(.342,0,0),back=(-.419,.098,71),base=.196,stance=19,
              grip=(-.472,.398,.142),arc=-38,blade=-2.1,twirl=69,elbow=(-1,-.75,.16),
              left=(.319,.612,.161),offTilt=18,offTwist=21,open=1.0,wind=-13,coat=11,squint=.86,brow=.65)
track('Knockdown',[(0,recoil),(.15,flung),
      (.2833,{**flung,'lift':-.437,'lean':-17,'front':(.542,.07,-15),'back':(-.148,.232,43),
              'grip':(-.557,.04,.681),'blade':5,'wind':-21}),
      (.4333,{**grounded,'lean':49,'lift':-.583,'blade':7,'wind':18,'coat':28}),
      (.50,{**grounded,'lean':68,'lift':-.696,'squint':1,'wind':22}),
      (.5833,{**grounded,'lift':-.644,'coat':28}),(.70,grounded)])
recover=pose(lift=-.419,lean=34,shift=-.086,yaw=-32,roll=10,nod=-7,front=(.292,0,0),
             back=(-.395,.096,56),grip=(-.389,.479,.657),blade=-16,arc=-19,
             left=(.334,.536,.596),offTilt=19,offTwist=16,open=.81,coat=7,wind=-13)
track('Recovery',[(0,grounded),(.1167,{**grounded,'nod':-18,'squint':.13,'lean':54}),
      (.2333,recover),(.36,{**brace,'lean':26,'lift':-.253,'left':(.36,.182,.862),'wind':17,'coat':32}),
      (.4833,{**neutral,'lift':-.064,'blade':3,'wind':4,'coat':16}),(.60,neutral)])
def guard(t):
    p=2*pi*t/.8
    return pose(lift=-.164+.008*sin(p),lean=13+1.3*cos(p),yaw=-30,roll=-5,nod=-2,look=9,
                front=(.342,0,0),back=(-.307,0,0),base=.175,stance=15,brow=.84,squint=.10,
                grip=(-.307,.461,1.013+.014*sin(p)),blade=56+1.4*cos(p),arc=58,twirl=-15,
                left=(.053,.382,1.159+.008*cos(p)),offTilt=76,offTwist=-8,open=.43,
                coat=11+4*sin(p),wind=4*cos(p))
CLIPS['Guard']=(.80,guard)
channel=pose(lift=-.169,lean=-4,yaw=-55,roll=-7,nod=7,look=16,shift=-.044,
             grip=(-.369,-.032,1.06),arc=-81,blade=44,twirl=27,elbow=(-.82,-.72,-.19),
             left=(.101,.451,1.503),offTilt=105,offTwist=-23,open=.95,
             wind=-13,coat=25,squint=.51,brow=.76)
spell=pose(lift=-.191,lean=25,yaw=-47,shift=.131,roll=8,nod=-7,look=17,
           grip=(-.356,-.193,.958),arc=-144,blade=7,twirl=23,
           left=(.05,.881,1.363),offTilt=98,offTwist=-8,open=1.12,
           wind=28,coat=52,brow=1)
track('Cast',[(0,neutral),(.15,channel),(.30,{**channel,'lean':-12,'lift':-.1,'blade':65,'wind':9,'squint':.05}),
      (.40,spell),(.50,{**spell,'lift':-.237,'wind':22,'coat':67,'offTilt':79}),
      (.65,{**spell,'left':(.307,.538,1.177),'blade':-16,'arc':-77,'open':.7,'lean':13,'wind':5}),
      (.90,neutral)])
ascend=pose(lift=-.045,lean=-9,yaw=-5,roll=-3,look=4,nod=-16,front=(.15,0,0),
            back=(-.148,0,0),base=.18,grip=(-.367,.054,1.906),blade=81,arc=-41,twirl=41,
            elbow=(-1,-.161,.19),left=(.538,-.031,1.282),offTilt=-28,offTwist=46,open=1,
            wind=26,coat=58,brow=.93)
track('Awakening',[(0,neutral),(.1833,focus),
      (.45,{**focus,'nod':21,'left':(.111,.438,1.189),'blade':86,'wind':-8,'coat':15,'squint':1.}),
      (.65,{**focus,'lift':-.267,'nod':12,'wind':18,'coat':34,'squint':.96}),
      (.8167,{**ascend,'lean':-14,'blade':123,'grip':(-.257,.159,1.813),'wind':7,'coat':28}),
      (.90,ascend),(1.05,{**ascend,'lean':-12,'blade':95,'roll':-7,'wind':31,'coat':72}),
      (1.23,{**ascend,'blade':44,'arc':-63,'grip':(-.519,.213,1.435),'nod':-4,'wind':14,'coat':31}),
      (1.50,neutral)])
draw=pose(lift=-.261,lean=33,shift=-.113,yaw=-71,roll=14,nod=-4,look=23,stance=21,
          grip=(-.35,-.096,.751),blade=4,arc=-165,twirl=-42,left=(.126,.506,1.082),
          offTilt=89,offTwist=-8,open=.81,coat=42,wind=17,brow=.74)
cleave=pose(lift=-.232,lean=37,shift=.224,yaw=27,roll=-11,look=-9,nod=-9,
            front=(.506,0,0),back=(-.322,.064,27),base=.153,
            grip=(-.123,.943,1.158),blade=4,arc=1,twirl=16,left=(.428,-.282,1.09),
            offTilt=-37,offTwist=16,open=.91,wind=32,coat=66,brow=1)
through=pose(lift=-.329,lean=33,shift=.148,yaw=57,roll=-15,look=-14,nod=6,
             front=(.486,0,0),back=(-.353,.041,16),base=.161,
             grip=(.319,.691,.799),blade=-15,arc=46,twirl=33,left=(.437,-.261,.945),
             offTilt=-38,offTwist=12,open=.87,wind=5,coat=43,brow=.58)
track('Finisher',[(0,neutral),(.1333,brace),(.3833,draw),
      (.60,{**draw,'squint':.8,'wind':-12,'coat':24,'lean':28,'blade':-11}),
      (.7333,{**draw,'lift':-.207,'squint':.05,'arc':-107,'blade':28}),
      (.90,{**high,'arc':-31,'yaw':-37,'twirl':24,'wind':22,'coat':39}),
      (1.00,{**high,'lean':-19,'yaw':-47,'grip':(-.275,-.008,1.836),'blade':153,'wind':-9,'coat':29}),
      (1.10,cleave),(1.20,through),(1.3333,{**through,'lift':-.281,'blade':-11,'wind':-14,'coat':56}),
      (1.55,{**across,'lift':-.152,'arc':31,'grip':(.232,.519,1.174),'blade':29,'wind':12}),
      (1.80,neutral)])
def showcase(t):
    p=t/3*2*pi
    return {**peace(4*t/3),'turntable':120*t,'yaw':-6+5*sin(p),'look':1+5*sin(p-.34),
            'arc':-134+6*cos(p),'twirl':-17+7*sin(p),'coat':8+5*sin(p+.2)}
CLIPS['Showcase']=(3.,showcase)

BLINKS={'Peace':(.83,2.97),'Idle':(1.46,),'Showcase':(2.47,),'Victory':(.39,),'Hit':(.09,),
        'Death':(.35,), 'Land':(.09,), 'Knockback':(.1,), 'Eclipse':(.48,), 'Backdash':(.114,)}
LOOPS={'Idle','Peace','Showcase','Run','Walk','Guard','Stun','Fall'}
IMPACTS={'Slash1':11,'Slash2':10,'Slash3':12,'Slash4':17,'Heavy':28,'DashSlash':11,
         'Launcher':13,'AirSlash':8,'Eclipse':54,'Cast':24,'Awakening':54,'Finisher':66}

def sample_frame(name,t):
    length,at=CLIPS[name]
    loop=name in LOOPS
    t=min(t,length)
    k=at(t).copy()
    past=at((t-.073)%length if loop else max(0,t-.073))
    slow=at((t-.14)%length if loop else max(0,t-.14))
    k['lag']=max(-19,min(19,(past['coat']-k['coat'])*.47+(past['lean']-k['lean'])*.14))
    k['flutter']=3.5*sin(2*pi*t/length*round(2.34*length))+.18*(slow['yaw']-k['yaw'])
    k['drop']=3*sin(2*pi*t/length*round(3.85*length))+.35*(slow['roll']-k['roll'])-.29*k['roll']
    k['flex']=min(1,abs(k['blade']-past['blade'])/56)
    for blink in BLINKS.get(name,()):
        phase=(t-blink)/(.060 if t<blink else .096)
        k['squint']=max(k['squint'],max(0,1-abs(phase)**1.6)**2)
    if name=='Death':k['squint']=max(k['squint'],min(1,(t-.34)*6))
    if name in IMPACTS:k['brow']=max(k['brow'],max(0,1-abs(t-IMPACTS[name]/60)*2.8))
    return k
