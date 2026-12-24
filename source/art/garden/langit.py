from math import sin, cos, pi
from tailor import mix, curve

EXTRA_HITS = {'Solstice': (30, 45), 'Starfall': (43, 53)}
SCARF = [(0, -.092, 1.519), (.088, -.389, 1.402), (.164, -.693, 1.238), (.233, -1.041, 1.163)]

def register(rig, p):
    for i in range(3):
        rig.joint(f'Scarf.{i+1}', 'Chest' if not i else f'Scarf.{i}', SCARF[i], SCARF[i+1])
    p.IMPACTS.update(AirSlash2=8, AirSlash3=12, Bloom=23, Solstice=15, Starfall=33)
    p.BLINKS.update(Bloom=(.178,), Starfall=(.21,))

    def vigil(t):
        a = t*pi*.5
        return dict(p.peace(t), stance=13, base=.169, front=(.213,0,0), back=(-.177,0,0),
                    grip=(-.382,.187,.951+.012*sin(a*2)), arc=-85+3*cos(a), blade=-29+2*sin(a*2),
                    yaw=-14+2.5*sin(a), look=3.2+4.4*sin(a-.47), twirl=7+3*cos(a))
    p.CLIPS['Peace'] = (4., vigil)

    def key(name, *frames):
        p.track(name, [(frame / 60, pose) for frame, pose in frames])

    tucked = dict(p.fall, lean=44, yaw=-51, roll=14, blade=-38, arc=-41, coat=64,
                  front=(.34, .48, 12), back=(-.38, .35, 49), grip=(-.341, .458, .784))
    upper = dict(p.jump, yaw=36, lean=-9, roll=-16, shift=.072, blade=79, arc=22,
                 grip=(-.164, .33, 1.887), left=(.46, -.285, 1.027), coat=54, wind=24)
    key('AirSlash2', (0, tucked), (4, dict(tucked, blade=-53, yaw=-68, arc=-66)),
        (8, dict(p.strike, front=(.38, .481, 6), back=(-.4, .388, 34), blade=9, coat=53)),
        (14, upper), (19, dict(upper, blade=118, lean=-18)), (26, p.fall))
    plunge = dict(p.cleave, front=(.297, .234, 23), back=(-.5, .472, 67),
                  grip=(-.263, .631, .835), shift=.097, lean=56, roll=-18, blade=-59, coat=72)
    key('AirSlash3', (0, upper),
        (7, dict(p.high, blade=155, front=(.28, .48, 23), back=(-.265, .367, 41), coat=31, wind=-7)),
        (12, dict(plunge, lean=39, blade=11, arc=-6, grip=(-.26, .738, 1.069), roll=-4)),
        (16, plunge), (23, dict(plunge, blade=-68, wind=29)), (35, p.fall))

    planted = p.pose(lift=-.244, lean=27, shift=.079, yaw=-15, roll=8, nod=15, wind=26,
                     grip=(-.214, .582, 1.186), blade=-77, arc=-12, elbow=(-1, -.036, .07),
                     left=(.031, .495, 1.251), offTilt=-28, offTwist=-19, open=.2, coat=39)
    key('Bloom', (0, p.neutral), (8, p.focus),
        (16, dict(planted, lean=-4, grip=(-.234, .44, 1.752), blade=-84, nod=2,
                  left=(.026, .382, 1.812), lift=-.066, coat=17, wind=-5)),
        (23, planted), (27, dict(planted, lift=-.296, coat=57, wind=33)),
        (36, dict(planted, nod=-9, left=(.33, .617, 1.323), open=1, wind=12)),
        (44, dict(p.low, blade=-28)), (51, p.neutral))

    spin = p.pose(lift=-.127, yaw=22, lean=13, roll=-7, front=(.182, 0, 0), back=(-.18, .067, 25),
                  grip=(-.339, .672, 1.004), blade=3, arc=-8, left=(.384, -.33, 1.191),
                  offTilt=-27, coat=59, wind=21, twirl=79, open=1)
    revolutions = [(0, p.neutral), (6, dict(p.draw, arc=-89, turntable=-61))]
    for i, frame in enumerate((15, 30, 45)):
        for j in (-1, 0, 1):
            revolutions.append((frame + 5*j,
                dict(spin, turntable=i*360+j*120, blade=(i-1)*13+j*6, roll=(1-i)*13+j*2,
                     grip=(-.367, .664, .902+.208*i), lean=24-9*i, wind=25+7*j, coat=52+i*7)))
    key('Solstice', *revolutions, (56, dict(p.across, turntable=987)), (62, dict(p.neutral, turntable=1080)))

    summon = dict(p.ascend, lean=-7, yaw=-32, blade=85, nod=-14, arc=-18,
                  left=(.293, .522, 1.472), offTilt=79, coat=38, wind=11)
    cast = dict(p.spell, blade=44, arc=-105, grip=(-.501, -.04, 1.29), left=(.14, .713, 1.574))
    key('Starfall', (0, p.neutral), (12, p.channel), (23, summon),
        (28, dict(summon, blade=93, coat=56, wind=29)), (33, cast),
        (39, dict(cast, left=(.406, .435, 1.498), roll=-8, yaw=-16, blade=29)),
        (43, dict(cast, left=(.016, .843, 1.331), wind=32, lean=33, offTilt=48)),
        (49, dict(p.lifted, blade=62, grip=(-.227, .434, 1.625))),
        (53, dict(p.strike, blade=26, coat=61, wind=31, lean=22)),
        (61, dict(p.strike, blade=-9, coat=29)), (71, p.neutral))

def wind(k, t, duration):
    phase = 2*pi * t / duration * max(1, round(1.52*duration))
    k['cloth'] = {}
    for i in range(3):
        angle = phase-i*1.28
        pitch = .5*k['coat']+.18*k['wind']+k['lag']*.41
        k['cloth'][f'Scarf.{i+1}'] = (pitch+(6+i*3)*sin(angle), k['roll']*.36+9*cos(angle),
                                     k['yaw']*(.52-.14*i)+7*cos(.42+angle)+2*i)

def regalia(m):
    def bind(p, t):
        if t < .45: return mix('Scarf.1', 'Scarf.2', (t-.18)/.24)
        return mix('Scarf.2', 'Scarf.3', (t-.51)/.29)

    for i, side in enumerate((-1, 1)):
        rows = []
        path = curve(SCARF, 25)
        for j, (x, y, z) in enumerate(path):
            t = j/24
            w = .022+.041*sin(pi*t)**.53
            stripe = []
            for u in (-1, -.81, -.61, .5, .75, 1):
                stripe.append((x+side*t*.165+.027*sin(t*9+i)+.037*u,
                               y+.21*t*i-t**8*.102*(1-abs(u)),
                               z+.14*side*t+.047*sin(t*7+i)+w*u))
            rows.append(stripe)
        bands = ['gold', 'sapphire', 'aqua' if i else 'lining', 'crystal', 'trim']
        m.sheet(rows, lambda j, k: bands[k], bind)
        m.line([row[0] for row in rows], .003, 'gold', bind)
        m.line([row[-1] for row in rows], .002, 'flame', bind)
        x, y, z = rows[-1][0]
        m.gem((x, y, z), .014, .033, .025, 'gold', 'Scarf.3')
        m.gem((x+.007, y, z), .012, .024, .016, 'crystal', 'Scarf.3')

    m.loft([(1.482,.118,.112), (1.534,.131,.124), (1.56,.115,.116)],
           'sapphire', 'Chest', 22, form=lambda x,y,z,a,i:(x,y,z-.026*cos(a)*i))
    m.line([(0,-.085,1.521), (0,-.12,1.516), (.026,-.16,1.49)], .047, 'gold', 'Chest')
    for s, side in [(-1, '.R'), (1, '.L')]:
        bone = 'Clavicle'+side
        for i in range(3):
            x, z, y = .221+.036*i, 1.47-.036*i, -.053-.006*i
            pts = [(s*x,y+.111,z), (s*(x+.039),y+.046,z+.065),
                   (s*(x+.173),y-.172,z+.171-.023*i), (s*(x+.104),y-.073,z+.008)]
            m.panel(pts, (s*.013, .012, .009), 'pearl' if i!=1 else 'sapphire', bone)
            m.line(pts+[pts[0]], .0054, 'gold', bone)
            m.line([pts[0],pts[2]], [.008,.001], 'crystal', bone)
        m.gem((.351*s, .014, 1.469), .026, .046, .062, 'gold', bone)
        m.gem((.366*s, .014, 1.469), .018, .03, .046, 'crystal', bone)
