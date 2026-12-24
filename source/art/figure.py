from tailor import *

def face(m,expressive=False):
    head='Head'
    profile=[
        (1.598,.014,.019,.091),(1.608,.042,.056,.057),
        (1.625,.067,.082,.032),(1.648,.087,.099,.015),
        (1.675,.101,.108,.005),(1.703,.113,.117,.000),
        (1.733,.119,.122,-.004),(1.757,.121,.121,-.006),
        (1.778,.123,.127,-.007),(1.805,.122,.129,-.01),
        (1.839,.117,.124,-.012),(1.87,.1,.109,-.012),
        (1.895,.067,.077,-.012),(1.908,.024,.034,-.012)]
    def depth(x,z):
        k=next((i for i in range(len(profile)-1) if profile[i+1][0]>=z),len(profile)-2)
        a,b=profile[k:k+2];t=unit((z-a[0])/(b[0]-a[0]))
        w,r,cy=[a[j]*(1-t)+b[j]*t for j in (1,2,3)]
        tip=max(0,1-abs(x)/.025)**2*max(0,1-abs(z-1.691)/.052)*.015
        return cy+r*sqrt(max(0,1-(x/w)**2))+tip
    m.loft([(z,w,r,0,y) for z,w,r,y in profile],'skin',head,44,lambda x,y,z,a,i:(x,depth(x,z) if cos(a)>.01 else y,z))
    def coord(x,z,off):return V((x,depth(x,z)+off,z))
    def mark(path,width,col,off=.003,bone=head):
        m.line([coord(x,z,off) for x,z in path],width,col,bone,sub=9,n=6)
    def patch(x,z,w,h,c,ofs,lo=-1.,hi=1.):
        rows=[]
        for j in range(12):
            u=lo+(hi-lo)*j/11
            rows.append([coord(x+w*u,z+(k/4-1)*h*sqrt(max(.001,1-u*u)),ofs) for k in range(9)])
        m.sheet(rows,c,eye,flip=True)
    for s in [-1,1]:
        side='.R' if s<0 else '.L'
        eye='Eye'+side if expressive else head
        brow='Brow'+side if expressive else head
        m.oval((s*.117,-.004,1.695),.022,.022,.041,'skin',head)
        m.oval((s*.125,.011,1.695),.013,.009,.025,'rose',head)
        m.gem((s*.127,.012,1.663),.007,.007,.011,'gold',head)
        if s==-1:
            pendant='Pendant.R' if expressive else head
            m.line([(s*.127,.012,1.663),(s*.132,.018,1.64)],.0018,'sun',pendant)
            m.gem((s*.132,.018,1.625),.009,.009,.026,'gold',pendant)
            m.gem((s*.137,.021,1.626),.005,.006,.014,'crystal',pendant)
        upper=[.0,.008,.014,.017,.017,.016,.016,.014,.010,.004]
        lower=[.0,-.005,-.011,-.012,-.013,-.012,-.009,-.004,.002,.004]
        rows=[];top=[];base=[]
        for j in range(21):
            u=j/20;x=s*(.015+.079*u)
            z=1.732+.006*u
            tz=z+sample(upper,u);bz=z+sample(lower,u)
            top.append(coord(x,tz,.0056));base.append(coord(x,bz,.0049))
            rows.append([coord(x,bz+(tz-bz)*k/5,.0026) for k in range(6)])
        m.sheet(rows,'sclera',eye,flip=s>0)
        patch(.051*s,1.736,.0168,.015,'pupil',.0036)
        patch(.051*s,1.736,.0144,.0138,'iris',.0041)
        patch(.051*s,1.739,.0078,.0105,'pupil',.0048)
        patch(.051*s-.005,1.743,.0046,.0039,'glint',.0056)
        patch(.051*s+.006,1.728,.002,.0016,'flame',.0057)
        m.line(top,[.0007,.002,.0038,.0035,.00115],'brow',eye)
        m.line(base,[.0002,.0005,.0009,.0014,.0023],'brow',eye)
        mark([(s*.014,1.76),(s*.047,1.77),(s*.071,1.783),(s*.094,1.781)],[.001,.0049,.0039,.0003],'brow',bone=brow)
        mark([(s*.044,1.76),(s*.073,1.762),(s*.084,1.758)],[.0003,.00087,.00012],'lip')
        mark([(s*.069,1.75),(s*.089,1.753),(s*.103,1.759)],[.0014,.003,.0001],'brow',.0061,eye)
    mark([(-.032,1.66),(-.013,1.656),(.01,1.6555),(.026,1.658)],[.0002,.00155,.00122,.0002],'lip')
    mark([(-.005,1.651),(.007,1.65),(.013,1.651)],[.0001,.0014,.0001],'rose')
    mark([(-.004,1.692),(.001,1.686),(.01,1.686)],[.0004,.0014,.0001],'rose')
    m.loft([(1.47,.074,.068),(1.529,.061,.054),(1.57,.056,.056),(1.658,.051,.052,0,.014)],
           'skin',lambda p,t:mix('Neck',head,(p.z-1.577)/.06))

def hair(m):
    m.loft([(1.704,.11,.086,0,-.05),(1.741,.133,.118,0,-.032),(1.803,.14,.143,0,-.018),
            (1.859,.133,.143,0,-.017),(1.906,.091,.102,0,-.019),(1.934,.028,.041,0,-.025)],
           'raven','Head',32)
    def lock(path,w,c='locks',axis=(1,0,0),bone='Fringe'):
        bind=lambda p,t:mix('Head',bone,(t-.27)/.8)
        m.sweep(path,[.28*w,w,.79*w,.34*w,.0006],[.012,w*.62,w*.42,.0005],c,bind,axis,8,sub=9)
    bangs=[
        ((-.07,.038,1.895),(-.124,.091,1.815),(-.099,.099,1.709),.033,'frost'),
        ((-.06,.05,1.915),(-.101,.104,1.835),(-.141,.045,1.725),.034,'locks'),
        ((-.059,.059,1.908),(-.057,.129,1.835),(-.102,.088,1.758),.039,'frost'),
        ((-.03,.038,1.924),(-.026,.135,1.843),(-.069,.126,1.768),.043,'locks'),
        ((.002,.041,1.927),(.022,.137,1.841),(-.021,.143,1.733),.039,'frost'),
        ((.018,.051,1.921),(.06,.124,1.843),(.029,.136,1.772),.038,'locks'),
        ((.042,.052,1.907),(.095,.096,1.823),(.082,.102,1.754),.036,'locks'),
        ((.072,.041,1.884),(.126,.072,1.794),(.106,.073,1.681),.034,'frost')]
    for a,b,c,w,t in bangs:lock([a,b,c],w,t)
    for s in (-1,1):
        bn='Hair.R' if s==-1 else 'Hair.L'
        for j in range(6):
            a=j*.027
            lock([(s*.073,.03-a*.6,1.887-j*.012),(s*(.132+.014*sin(j)),.044-a,1.793-j*.015),
                  (s*(.12+.017*cos(j)),.055-a*1.57,1.662+.042*sin(j*1.15))],
                 .03 if j<3 else .043,'frost' if j==0 else ['raven','locks'][j%2],(0,1,.04),bn)
        for j in range(5):
            z=1.893-.021*j
            lock([(s*.049,.041-j*.022,z+.015),(s*.112,.061-j*.024,z-.042),
                  (s*(.159+.022*cos(j)),.023-j*.032,z-.058-.028*cos(j*2.4))],
                 .035,'frost' if j==4 else 'locks',(0,1,.03),bn)
    for i in range(11):
        a=-1.25+2.5*i/10
        x,y=sin(a),-cos(a)
        lock([(.09*x,.058*y,1.893),(.131*x,.144*y,1.777),
              (.118*x,.139*y,1.69),(.13*x-.022,.16*y,1.625+.061*sin(14*a))],
             .034,'raven',(cos(a),sin(a),0),'Nape')
        lock([(.037*x,.038*y,1.926),(.123*x,.144*y,1.837),
              (.169*x,.175*y,1.787+.048*sin(12*a))],
             .039,'locks',(cos(a),sin(a),0),'Nape')
    for j in range(6):
        x=(j-2.6)*.035
        lock([(x*.29,.076,1.885),(x,-.027,1.929+.015*sin(j)),
              (x*1.42-.05,-.135-.035*sin(j),1.92+.052*cos(j*1.82))],
             .037,'locks' if j%2 else 'raven',(1,0,0),'Nape')

def core_weights(p,t):
    if p.z<1.215:return mix('Hips','Spine',(p.z-1.046)/.165)
    return mix('Spine','Chest',(p.z-1.214)/.142)

def uniform(m):
    core=core_weights
    torso=[(.92,.182,.127),(.986,.183,.131),(1.067,.173,.116),(1.129,.151,.107),
           (1.171,.156,.103),(1.217,.17,.11),(1.29,.191,.121),(1.34,.208,.135),
           (1.392,.222,.138,0,.007),(1.432,.233,.131),(1.47,.23,.11),
           (1.5,.201,.094),(1.515,.115,.08),(1.535,.072,.07)]
    m.loft(torso,'weave',core,32)
    def depth(x,z):
        for j,(q,r) in enumerate(zip(torso,torso[1:])):
            if r[0]>=z:break
        t=unit((z-q[0])/(r[0]-q[0]))
        width=q[1]*(1-t)+r[1]*t
        return (q[2]*(1-t)+r[2]*t)*sqrt(max(.005,1-(x/width)**2))+.009
    def sash(path,w,color,b,offset=.005):
        path=curve(path,14)
        l=[];r=[]
        for j,(x,z) in enumerate(path):
            width=sample(w,j/(len(path)-1))
            l.append((x-width,depth(x-width,z)+offset,z))
            r.append((x+width,depth(x+width,z)+offset,z))
        m.sheet([[a,b_] for a,b_ in zip(l,r)],color,b)
        return l,r
    for s in [-1,1]:
        left,right=sash([(s*.046,1.114),(s*.069,1.247),(s*.116,1.36),(s*.167,1.444),(s*.159,1.50)],
                        [.009,.022,.048,.041,.005],'pearl',core,.007)
        m.line(left,.0052,'gold',core);m.line(right,.0041,'gold',core)
        m.line([(s*.092,.113,1.51),(s*.134,.127,1.435),(s*.028,.164,1.404),(0,.151,1.315)],
               [.005,.0038,.004,.0009],'gold',core)
        m.line([(s*.19,.059,1.424),(s*.135,.111,1.288),(s*.105,.107,1.141)],
               .0055,'shade',core,sub=10)
        for j in range(3):
            z=1.191+.056*j
            m.gem((s*.031,depth(.031,z)+.005,z),.009,.006,.013,'gold',core)
    m.line([(0,depth(0,z)+.007,z)for z in (1.11,1.2,1.3,1.392)],.005,'gold',core)
    m.loft([(1.477,.107,.098),(1.512,.104,.097),(1.594,.110,.1)],
           'navy','Chest',n=28,form=lambda x,d,z,a,i:(x,d,z-.065*max(0,cos(a))**3*(i/2)))
    m.loft([(1.579,.111,.102),(1.592,.112,.102)],'gold','Chest',n=28,
           form=lambda x,d,z,a,i:(x,d,z-.064*max(0,cos(a))**3))
    for s in [-1,1]:
        lapel=[(s*.019,.114,1.474),(s*.089,.065,1.576),(s*.134,.072,1.483),(s*.087,.141,1.415)]
        m.panel(lapel,(0,.006,.003),'fold','Chest')
        m.line(lapel+lapel[:1],.004,'gold','Chest')
        m.line([(s*.025,.129,1.49),(s*.065,.096,1.546),(s*.083,.08,1.569)],.006,'ivory','Chest')
    m.gem((0,.15,1.439),.045,.024,.062,'gold','Chest')
    m.gem((0,.17,1.439),.031,.019,.045,'crystal','Chest')
    m.gem((-.007,.18,1.451),.011,.01,.02,'flame','Chest')
    for z,w,r,h,c in [(1.09,.179,.124,.076,'boot'),(1.121,.18,.128,.009,'gold'),(1.06,.183,.129,.01,'bronze')]:
        m.loft([(z-h/2,w,r),(z+h/2,w,r)],c,'Hips',28)
    m.loft([(1.025,.199,.149),(1.061,.196,.148)],'leather','Hips',28,lambda x,y,z,a,i:(x,y,z+x*.355))
    m.gem((0,.156,1.088),.071,.014,.054,'gold','Hips')
    m.gem((0,.167,1.088),.046,.012,.032,'gun','Hips')
    m.gem((0,.176,1.088),.024,.008,.022,'crystal','Hips')
    for s in [-1,1]:
        m.panel([(s*.171,.09,1.073),(s*.198,.025,1.069),(s*.23,.04,.963),(s*.181,.11,.913),(s*.146,.13,.989)],
                (s*.012,.005,0),'navy','Hips')
        m.line([(s*.163,.134,.993),(s*.192,.111,.915),(s*.234,.05,.959)],.005,'gold','Hips')
        m.gem((s*.184,.11,1.019),.014,.012,.021,'gold','Hips')
        bow=[(s*.13,.115,1.054),(s*.2,.11,.968),(s*.232,.046,.941),(s*.225,-.05,1.02)]
        m.line(bow,.0035,'gold','Hips',sub=19)
        for i,p in enumerate(curve(bow,13)):
            if 0<i<12:m.gem(p,.005,.006,.006,'sun','Hips')

def tails(m):
    for s,side in [(-1,'.R'),(1,'.L')]:
        def coat(p,t):
            if t<.45:return mix('Hips','Skirt'+side,t/.45)
            return mix('Skirt'+side,'Tail'+side,(t-.45)/.35)
        rows=[]
        for i in range(14):
            t=i/13;ring=[]
            for j in range(11):
                v=j/10
                a=(.02+v*.48-.1*t)*pi
                x=s*(.202+.175*t+.03*t*t)*sin(a)
                d=-(.131+.087*t)*cos(a)-.253*t*t+.031*t*sin(v*pi*4)
                z=1.08-t*(.758-.251*v)+.106*t**4*(1-abs(1-2*v))
                ring.append((x,d,z))
            rows.append(ring)
        m.sheet(rows,'brocade',coat,flip=s<0)
        m.sheet([[(x*.965,d+.01,z)for x,d,z in row] for row in rows],'lining',coat,flip=s>0)
        for j in (0,10):
            m.line([row[j]for row in rows],.006,'gold',coat)
        m.sheet([[V(row[-3]),V(row[-2])+V((s*.002,0,0)),V(row[-1])]for row in rows],'plate',coat,flip=s<0)
        m.line(rows[-1],.007,'gold','Tail'+side)
        m.line(rows[-2],.0035,'pearl','Tail'+side)
        for j in (2,4,6):
            m.gem(V(rows[-3][j])+V((s*.004,-.006,0)),.018,.013,.042,'gold','Tail'+side)
        ribbon=[(s*.121,-.044,1.074),(s*.149,-.15,.94),(s*.228,-.336,.8),(s*.291,-.46,.64),(s*.213,-.566,.551)]
        m.sweep(ribbon,[.033,.056,.05,.035,0.001],.006,'aqua',coat,sides=5,sub=15)

def legs(m):
    for s,side in [(-1,'.R'),(1,'.L')]:
        upper='Thigh'+side;lower='Shin'+side;foot='Foot'+side;toes='Toe'+side
        def bind(p,t):
            if p.z>.85:return mix(upper,'Hips',(p.z-.85)/.198)
            if p.z>.24:return mix(lower,upper,(p.z-.47)/.15)
            return mix(foot,lower,(p.z-.075)/.157)
        def circ(series,c,b,form=None,n=18):
            m.loft([(z,w,r,s*(.111 if z>.57 else .108),d)for z,w,r,d in series],c,b,n,form)
        circ([(.181,.059,.057,-.01),(.285,.067,.063,-.005),(.398,.073,.072,.012),
              (.469,.057,.069,.02),(.508,.055,.07,.026),(.542,.065,.078,.034),
              (.586,.062,.077,.027),(.613,.071,.082,.029),(.634,.076,.083,.02),(.665,.074,.087,.017),
              (.718,.078,.095,.01),(.788,.087,.108,.007),(.867,.098,.124,.008),(.94,.096,.125,0),(.994,.086,.12,0)],
             'navy',bind)
        for a,w,k in [(.751,.087,.048),(.683,.081,.026)]:
            circ([(a,w,w+.018,.013),(a+k,w+.002,w+.02,.013)],'leather',upper,
                 lambda x,d,z,t,j:(x,d,z+.015*cos(t+.86*s)))
        m.line([(s*.198,0,.852),(s*.195,.02,.742),(s*.18,.025,.63)],.0047,'gold',upper,sub=9)
        circ([(.068,.055,.065,.013),(.151,.057,.056,.0),(.187,.059,.062,.002),(.217,.061,.058,.004),
              (.302,.075,.072,-.003),(.385,.082,.081,-.002),(.46,.074,.084,.015),(.496,.071,.078,.025)],'boot',bind)
        for height,w,d,c in [(.447,.078,.091,'gold'),(.409,.084,.088,'fold'),(.185,.068,.068,'gold'),(.213,.067,.071,'leather')]:
            circ([(height,w,d,.012),(height+.017,w,d,.012)],c,bind)
        def shield(outline,amount,c,b):
            m.panel([(s*(a+.109),d,z) for a,d,z in outline],(0,amount,0),c,b)
        shield([(-.047,.065,.496),(-.059,.069,.422),(-.04,.071,.326),(0,.077,.167),(.058,.051,.341),(.063,.064,.425),(.037,.077,.487)],.018,'plate',lower)
        m.line([(s*.108,.112,.473),(s*.109,.099,.351),(s*.109,.093,.188)],[.012,.007,.002],'gold',lower)
        m.gem((s*.109,.109,.402),.018,.012,.043,'gun',lower)
        m.gem((s*.109,.116,.409),.011,.009,.029,'crystal',lower)
        shield([(0,.112,.631),(.068,.067,.554),(.049,.089,.49),(0,.119,.454),(-.048,.085,.49),(-.061,.069,.551)],.013,'gun',bind)
        m.gem((s*.109,.118,.55),.061,.029,.079,'gold',bind)
        m.gem((s*.109,.134,.55),.046,.027,.062,'shade',bind)
        def shoe(p,t):return mix(foot,toes,(p.y-.101)/.07)
        def bootshape(x,d,z,a,i):
            return (x*(1 if d>.04 else .986),d,z+max(0,d-.109)*.051)
        circ([(.003,.074,.141,.067),(.015,.079,.146,.068),(.031,.08,.148,.068)],'sole',shoe,bootshape,22)
        circ([(.031,.08,.148,.068),(.041,.08,.147,.068)],'bronze',shoe,bootshape,22)
        circ([(.039,.079,.148,.068),(.071,.079,.137,.064),(.085,.076,.119,.056),
              (.106,.071,.088,.023),(.161,.056,.059,.004),(.204,.059,.06,0)],'boot',shoe,bootshape,22)
        shield([(-.071,.136,.074),(-.052,.183,.054),(-.021,.21,.049),(.021,.21,.049),(.056,.18,.059),(.07,.135,.074),(0,.097,.112)],.007,'shade',shoe)
        for j in range(3):
            y=.116-.022*j;z=.098+.015*j
            m.line([(s*.059,y-.012,z-.013),(s*.109,y,z),(s*.158,y-.012,z-.013)],.0052,'gold' if j==2 else 'leather',foot)
        m.oval((s*.168,.002,.159),.009,.028,.026,'gold',foot)
        m.gem((s*.175,.008,.166),.012,.019,.027,'gun',foot)

def fingers(s):
    for j in range(4):
        y=.13-j*.04
        yield ['Index','Middle','Ring','Little'][j],[(s*.364,y,.841),(s*.349,y,.789+.004*j),(s*.302,y,.787+.003*j),(s*.292,y,.825)]
    yield 'Thumb',[(s*.286,.08,.868),(s*.275,.124,.848),(s*.287,.136,.818),(s*.319,.139,.81)]

def arms(m):
    for s,side in [(-1,'.R'),(1,'.L')]:
        up='UpperArm'+side;fore='Forearm'+side;hand='Hand'+side
        def bind(p,t):
            if p.z>1.313:return mix(up,'Clavicle'+side,(p.z-1.418)/.103)
            if p.z>.966:return mix(fore,up,(p.z-1.116)/.127)
            return mix(hand,fore,(p.z-.872)/.096)
        m.loft([(z,w,r,x*s,d)for z,w,r,x,d in [
            (.903,.038,.044,.318,.036),(.97,.039,.049,.317,.015),(1.064,.053,.055,.315,-.005),
            (1.125,.056,.056,.309,-.033),(1.175,.055,.055,.306,-.04),
            (1.208,.066,.065,.298,-.029),(1.247,.064,.075,.289,-.024),
            (1.29,.074,.074,.279,-.019),(1.362,.078,.082,.26,-.012),
            (1.431,.09,.094,.236,.0),(1.481,.079,.076,.217,0),(1.51,.034,.051,.198,0)]],
            'weave',bind,18)
        for z,w,x,c,amount in [(1.31,.086,.275,'trim',.02),(1.236,.076,.292,'gun',.036),(1.133,.069,.311,'gold',.017),(.895,.061,.32,'gold',.022)]:
            y=(1.16-z)*.245 if z<1.175 else -.022
            m.loft([(z,w,w,x*s,y-.028 if z<1.175 else y),(z+amount,w*.99,w*.98,(x-.005)*s,y-.035 if z<1.175 else y)],c,bind,14)
        m.loft([(.899,.051,.052,s*.318,.039),(.93,.056,.059,s*.32,.032),(1.04,.061,.068,s*.314,0),(1.14,.065,.069,s*.31,-.026)],'gun',fore,12)
        vam=[(s*.358,.042,.892),(s*.365,.086,.972),(s*.371,.036,1.098),(s*.384,-.049,1.174),(s*.368,-.087,1.083),(s*.358,-.019,.967)]
        m.panel(vam,(s*.026,.004,0),'plate',fore)
        m.line([(x+s*.017,y,z)for x,y,z in vam]+[(s*.375,.042,.892)],.004,'gold',fore)
        m.gem((s*.405,.005,1.05),.01,.027,.069,'gold',fore)
        m.gem((s*.412,.005,1.051),.009,.016,.047,'crystal',fore)
        for j in range(2):
            c='plate' if (s<0 or not j) else 'shade'
            z=1.312+.067*j;cx=s*(.266-.022*j)
            def flare(x,d,h,a,k):
                return (x,d,h+(.01 if k<=1 else .022)*s*sin(a))
            m.loft([(z,.092,.104,cx,-.009),(z+.038,.099,.106,cx,0),(z+.092,.081,.099,cx-s*.019,0),(z+.116,.044,.052,cx-s*.036,0)],c,up,16,flare)
            m.loft([(z,.097,.109,cx,-.009),(z+.016,.103,.111,cx,-.007)],'gold',up,16,flare)
        shoulder='Clavicle'+side
        m.loft([(1.437,.139,.14,.219*s,0),(1.48,.137,.131,.214*s,0),(1.525,.112,.113,.201*s,0),
                (1.56,.066,.094,.191*s,0),(1.569,.023,.046,.188*s,0)],'pearl',shoulder,22,
                lambda x,d,z,a,k:(x,d,z-.062*max(0,s*sin(a))**2*(1-k*.22)))
        for z,h,c in [(1.437,.021,'gold'),(1.475,.007,'shade')]:
            m.loft([(z,.143,.143,s*.219,0),(z+h,.144,.143,s*.219,0)],c,shoulder,24,
                    lambda x,d,z,a,k:(x,d,z-.061*max(0,s*sin(a))**2))
        m.gem((s*.262,.134,1.478),.031,.011,.038,'gold',shoulder)
        m.gem((s*.265,.143,1.479),.015,.01,.021,'crystal',shoulder)
        m.loft([(.807,.033,.063,s*.345,.073),(.835,.039,.079,s*.343,.071),(.87,.034,.071,s*.325,.053),(.918,.036,.041,s*.319,.036)],'boot',hand,14)
        m.gem((s*.373,.076,.85),.011,.043,.032,'shade',hand)
        for name,chain in fingers(s):
            entry=name+side
            for j in range(3):
                bone=entry+'.'+str(j+1)
                size=.019*(1 if name not in ['Thumb','Little'] else 1.13 if name=='Thumb' else .84)
                m.sweep([chain[j],chain[j+1]],[size*1.03,size*.87],[size,size*.91],'leather' if j!=1 else 'gun',bone,sides=8)
                m.oval(chain[j],size*1.04,size*.93,size,'shade' if j==1 else 'boot',bone,n=7,m=4)

def blade(m):
    hand='WeaponSocket.R'
    def point(u,w,z=0):
        return (-.321+z,.066+u,.82+w)
    def ridge(rows,c,axis=(1,0,0),n=8):
        m.sweep([point(d,0) for d,w,h in rows],[r[1] for r in rows],[r[2] for r in rows],c,hand,axis,n,True)
    def facet(coords,s,offset,c):
        m.panel([point(u,w,s*z)for u,w,z in coords],(s*offset,0,0),c,hand)
    ridge([(-.32,.022,.022),(-.262,.027,.027),(.208,.028,.028)],'boot')
    for j in range(11):
        d=-.306+j*.042
        ridge([(d,.028,.028),(d+.008,.029,.029)],'gold' if not j%3 else 'shade')
    ridge([(-.39,.002,.002),(-.332,.054,.063),(-.272,.034,.035)],'gold',n=6)
    ridge([(.186,.033,.033),(.235,.057,.053),(.307,.049,.056)],'gold')
    blade=[(.272,.044,.08),(.337,.058,.127),(.49,.053,.121),(.77,.048,.11),(1.28,.038,.088),(1.42,.032,.091),(1.695,.001,.0009)]
    ridge(blade,'steel',n=4)
    for s in (-1,1):
        for f in (-1,1):
            facet([(.219,.016*f,.01),(.169,.16*f,.018),(.119,.246*f,.01),(.213,.196*f,.017),
                   (.295,.111*f,.037),(.472,.076*f,.035),(.526,.021*f,.027),(.37,.049*f,.04)],s,.022,'gold')
            m.gem(point(.174,.199*f,.018*s),.023,.032,.037,'crystal',hand)
            edge=[(.37,.118*f,.012),(.67,.112*f,.01),(1.406,.09*f,.006),(1.695,0,.0)]
            m.line([point(u,w,s*z)for u,w,z in edge],[.01,.009,.006,.001],'flame',hand,n=5)
            facet([(.425,.10*f,.018),(1.416,.093*f,.006),(1.695,0,.0),(1.379,.062*f,.021),(.68,.069*f,.031)],s,.005,'crystal')
            facet([(.653,.099*f,.027),(.727,.114*f,.018),(.807,.152*f,.014),(.779,.092*f,.012)],
                  s,.008,'edge')
        facet([(.315,0,.063),(.63,.051,.047),(1.388,.038,.035),(1.66,0,.005),(1.388,-.038,.035),(.63,-.051,.047)],s,.01,'sapphire')
        m.line([point(u,0,s*z)for u,z in [(.321,.071),(.631,.061),(1.389,.049),(1.681,.005)]],[.014,.011,.006,.001],'flame',hand)
        for i in range(3):
            m.gem(point(.615+i*.089,0,.063*s),.01,.044,.024,'sun' if not i else 'crystal',hand)
        m.gem(point(.257,0,.047*s),.041,.142,.101,'gold',hand)
        m.gem(point(.254,0,.078*s),.031,.079,.056,'crystal',hand)
        m.gem(point(.254,0,.102*s),.012,.046,.031,'flame',hand)
