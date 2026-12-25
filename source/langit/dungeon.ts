import { chestIsland, clamp, groundAt, highRoad, islands, smooth } from './route.ts'
import { airborne, moves, skills, type Attack, type Command, type Skill } from './moves.ts'
import { loadout, statsOf, type Loadout } from './equipment.ts'
import { freshProfile } from '../game/progress.ts'

export type Cue = {
  event: 'step' | 'wind' | 'slash' | 'hit' | 'warn' | 'attack' | 'death' | 'evade' |
    'round' | 'dry' | 'wait' | 'ground' | 'wave' | 'flare' | 'mark' | 'rage' | 'win' | 'loss' | 'rescue'
  skill: string
  x: number
  y: number
  dir: number
  amount: number
  seat?: number
}

class Body {
  x = 0
  y = 0
  face = 1
  vx = 0
  vy = 0
  max = 2450
  hp = this.max
  hit = 0
  stun = 0
  dead = false
  grounded = true
  floor = 0
  clip = 'Idle'
  phase = 0
  loop = true
  serial = 0

  pose(name: string, loop = false, restart = false) {
    if (name !== this.clip || restart) {
      this.serial++
      this.clip = name
      this.phase = 0
    }
    this.loop = loop
  }

  tick(dt: number) {
    this.phase += dt
    this.hit = Math.max(0, this.hit - dt)
    this.stun = Math.max(0, this.stun - dt)
  }
}

type Kind = 'mistfang' | 'cinderhorn' | 'beast'

export class Guardian extends Body {
  readonly kind: Kind
  think = 2
  attack = 0
  turns = 0
  spawn = 0
  pressure = 0
  windup = 0
  reach = 0
  heavy = false
  pace = 1
  style: 'claw' | 'pounce' | 'eruption' | 'rush' = 'claw'
  origin = 0
  target = 0
  slammed = false
  offset = 0

  get boss() {
    return this.kind === 'beast'
  }

  get beetle() {
    return this.kind === 'cinderhorn'
  }

  get name() {
    return this.boss ? 'Sunwarden' : this.beetle ? 'Kumbang Bara' : 'Serigala Embun'
  }

  get clearance() {
    return this.boss ? 1.98 : this.beetle ? 1.78 : 1.52
  }

  get counter() {
    return this.pressure >= (this.boss ? 4 : this.beetle ? 5 : 6)
  }

  get armored() {
    return this.counter || this.heavy && this.attack > .5
  }

  constructor(kind: Kind, x: number, trial = false) {
    super()
    this.kind = kind
    this.x = x
    this.hp = this.max = this.boss ? trial ? 35600 : 29600 : this.beetle ? 14800 : 12700
    this.face = -1
    if (this.boss || this.beetle) {
      this.spawn = 1.2
      this.think = .15
      this.pose('Spawn')
    }
  }
}

export class Swordsman extends Body {
  readonly seat: number
  readonly kit: Loadout
  readonly stats: ReturnType<typeof statsOf>
  readonly talent: string
  crit = 0
  mp = 120
  jumps = 0
  immune = 0
  evade = 0
  evadeDir = 0
  mobility = 0
  air = 0
  speed = 0
  stride = 0
  startRun = 0
  riposte = 0
  landing = 0
  action: { id: Attack, origin: number, travel: number, target: number, index: number } | null = null
  move = 0
  walk = false
  zHeld = false
  cooldowns = Object.fromEntries(skills.map(s => [s.id, 0])) as Record<Skill, number>
  streak = 0
  comboDamage = 0
  comboEnd = 0
  chainEnd = 0
  chainIndex = 0
  queue: { id: Command, expiry: number, dir: number } | null = null
  follow: Command | null = null
  wave: { x: number, y: number, dir: number, life: number } | null = null
  safe = 0
  coyote = 0

  constructor(kit: Loadout, seat: number) {
    super()
    this.kit = kit
    this.seat = seat
    this.stats = statsOf(kit)
    this.hp = this.max = this.stats.maxHp
    this.talent = kit.rank ? kit.path : ''
    this.x = seat ? -.85 * seat : 0
  }

  release() {
    this.queue = this.follow = null
    this.zHeld = false
    this.walk = false
    this.move = 0
  }
}

const chain = ['z1', 'z2', 'z3', 'z4'] as const
const aerial = ['air', 'air2', 'air3'] as const
const flowing = ['air', 'air2', 'airPlus', 'air3'] as const
const gravity = 17.3

export class Dungeon {
  readonly players: Swordsman[]
  readonly local: number
  readonly hero: Swordsman
  enemies: Guardian[]
  readonly trial: boolean
  readonly adventure: boolean
  readonly total: number
  chest = false
  defeated = 0
  rescues = 0
  dodges = 0
  damageTaken = 0
  room = 0
  winner: 'hero' | 'beast' | null = null
  elapsed = 0
  clock = 0
  best = 0
  freeze = 0
  private flares: { x: number, delay: number }[] = []
  private finish = 0
  private send: (cue: Cue) => void

  constructor(send: (cue: Cue) => void = () => {}, trial = false, loadouts?: Loadout[], local = 0) {
    this.send = send
    this.trial = trial
    this.adventure = !!loadouts
    this.players = (loadouts ?? [loadout(freshProfile())]).map((kit, i) => new Swordsman(kit, i))
    this.local = local
    this.hero = this.players[local]
    this.enemies = this.adventure ? [6250, 3450, 3450].map((hp, i) => {
      const wolf = this.spawn('mistfang', 4.5 + i * 1.84, hp)
      wolf.think += i * .54
      wolf.offset = [0, -.46, .43][i]
      return wolf
    }) : [new Guardian('mistfang', 4.8)]
    this.total = this.enemies.length + (trial ? 2 : 1)
  }

  private spawn(kind: Kind, x: number, hp?: number) {
    const foe = new Guardian(kind, x, this.trial)
    foe.max = foe.hp = Math.round((hp ?? foe.max) * (1 + (this.players.length - 1) * .6))
    return foe
  }

  targetOf(p: Swordsman) {
    let target = this.enemies[0]
    for (const f of this.enemies) {
      if (target.dead ? !f.dead || f.phase < target.phase : !f.dead && Math.abs(f.x - p.x) < Math.abs(target.x - p.x)) target = f
    }
    return target
  }

  get enemy() { return this.targetOf(this.hero) }
  get move() { return this.hero.move }
  set move(value: number) { this.hero.move = value }
  get walk() { return this.hero.walk }
  set walk(value: boolean) { this.hero.walk = value }
  get zHeld() { return this.hero.zHeld }
  set zHeld(value: boolean) { this.hero.zHeld = value }
  get cooldowns() { return this.hero.cooldowns }
  get comboDamage() { return this.hero.comboDamage }
  get streak() { return this.hero.streak }

  get branch() {
    const p = this.hero
    return p.grounded && p.chainEnd >= this.clock && (p.chainIndex % 4 === 2 || p.chainIndex % 4 === 1 && p.queue?.id === 'z')
  }

  get enemyVisible() {
    return !this.enemy.dead || this.enemy.phase < 1.45
  }

  get over() {
    return this.players.every(p => p.dead) || this.enemies[0].dead && this.enemies[0].boss
  }

  get furious() {
    return this.trial && this.enemy.boss && this.enemy.hp <= this.enemy.max * .5
  }

  get beetleSpawn() {
    return (this.players.find(p => !p.dead) ?? this.players[0]).x < 3.3 ? 8.8 : -2.6
  }

  get eruptionEnd() {
    const f = this.enemy
    return this.bounded(f.x + f.face * (this.furious ? 9 : 6.04))
  }

  get lastMark() {
    return this.flares.at(-1)?.x
  }

  get landingPoint() {
    const p = this.hero
    if (this.room !== 1 || p.grounded || p.evade || p.action) return
    let soonest = Infinity
    let point
    for (const island of this.adventure ? highRoad : islands) {
      const speed2 = p.vy * p.vy + 2 * gravity * (p.y - island.top)
      if (speed2 < 0) continue
      const time = (p.vy + Math.sqrt(speed2)) / gravity
      if (time <= 0 || time >= soonest) continue
      const x = this.bounded(p.x + p.speed * time)
      if (x >= island.left && x <= island.right) {
        point = { x, y: island.top, time }
        soonest = time
      }
    }
    return point
  }

  get rank() {
    if (this.winner !== 'hero') return '—'
    const score = Number(!this.rescues) + Number(this.damageTaken <= 850 * this.players.length) +
      Number(this.best >= 12) + Number(this.elapsed <= (this.trial ? 80 : 55))
    return ['C', 'C', 'B', 'A', 'S'][score]
  }

  get comboLife() {
    return clamp((this.hero.comboEnd - this.clock) / 2.2, 0, 1)
  }

  get limits() {
    if (this.room === 2) return [28.75, 45.5]
    return [-4.25, this.room === 0 ? 10.8 : 45.5]
  }

  private bounded(x: number) {
    const [left, right] = this.limits
    return clamp(x, left, right)
  }

  private emit(event: Cue['event'], skill: string, actor: Body, x = actor.x, y = actor.y, amount = 0, dir = actor.face,
               seat = actor instanceof Swordsman ? actor.seat : undefined) {
    this.send({ event, skill, x, y, dir, amount, seat })
  }

  input(id: Command, dir = this.move, p = this.hero) {
    if (this.over || p.dead) return
    if (p.queue && p.queue.expiry >= this.clock) {
      if (id === 'z' && p.queue.id !== 'z') return
      if ((id === 'heavy' || id === 'lift') && p.queue.id === 'z' && p.chainIndex % 4 === 1 && p.chainEnd >= this.clock) {
        p.follow = id
        return
      }
    }
    p.follow = null
    p.queue = { id, expiry: this.clock + (id === 'jump' ? .2 : .38), dir }
  }

  release() {
    this.hero.release()
  }

  private act(p: Swordsman) {
    if (p.dead || p.stun || p.evade || this.over) return
    const f = this.targetOf(p)
    if (p.queue && p.queue.expiry < this.clock) p.queue = p.follow = null
    const up = p.queue?.id === 'lift'
    const id = p.queue?.id === 'lift' ? 'heavy' : p.queue?.id ?? (p.zHeld ? 'z' : null)
    if (!id) return
    if (p.action) {
      const { cancel, hits } = moves[p.action.id]
      const canDodge = id === 'dodge' && (p.action.id !== 'ultimate' || p.phase >= hits[0])
      const canDive = id === 'heavy' && p.action.id === 'air3' && !p.grounded && p.phase >= hits[0] + .04
      if (p.phase < cancel && !canDodge && !canDive) return
    }
    if (id === 'jump' && p.jumps >= 2) return
    if ((id === 'dodge' || id === 'step') && p.mobility > 0 && p.mobility <= .09) return
    if (!p.grounded && p.vy < 0 && p.y >= p.floor && p.y - p.floor < .5 &&
        id !== 'jump' && id !== 'step' && id !== 'dodge' && !airborne(id)) return
    const dir = p.queue?.dir || p.move
    const follow = p.follow
    p.queue = p.follow = null
    const gap = f.x - p.x
    const face = f.dead || Math.abs(gap) > 8 ? dir || p.face : Math.sign(gap) || p.face
    if (id === 'jump') {
      p.action = null
      p.grounded = false
      p.vy = p.jumps++ ? 7.18 : 7.96
      p.pose(p.jumps === 1 ? 'Jump' : 'DoubleJump', false, true)
      this.emit('step', 'jump', p, p.x, p.y, p.jumps - 1)
      return
    }
    if (id === 'step' || id === 'dodge') {
      if (p.mobility) return
      const dash = id === 'step'
      p.action = null
      p.speed = 0
      if (dash && !p.grounded) p.vy = .4
      p.face = dash ? dir || p.face : face
      p.evadeDir = dash ? p.face : -p.face
      p.evade = dash ? .30 : .40
      p.immune = dash ? .15 : .355
      p.mobility = dash ? .42 : .68
      p.pose(dash ? 'Dash' : 'Dodge', false, true)
      this.emit('step', dash ? 'dash' : 'dodge', p, p.x, p.y, Number(!p.grounded))
      return
    }
    const slot = skills.find(s => s.id === id)!
    if (p.cooldowns[id] > 0) return this.emit('wait', id, p)
    if (slot.cost > p.mp) return this.emit('dry', id, p)
    if (!p.grounded && !airborne(id)) return this.emit('ground', id, p)
    let strike: Attack
    if (id === 'heavy' && !p.grounded) {
      strike = 'plunge'
      p.vy = p.action?.id === 'air3' ? 0 : 1.25
      p.chainIndex = 0
    } else if (id === 'heavy' && p.chainIndex % 4 === 2 && p.chainEnd >= this.clock) {
      strike = up ? 'lift' : 'sweep'
      p.chainIndex = 0
    } else if (id === 'z' && !p.grounded) {
      const series = p.talent === 'arus' ? flowing : aerial
      if (p.air >= series.length) return
      strike = series[p.air++]
      p.vy = strike === 'air3' ? -.25 : Math.max(3.31, p.vy * .75)
    } else if (id === 'z' && p.riposte && !f.dead && Math.abs(gap) < 6.4) {
      strike = 'riposte'
      p.riposte = p.chainIndex = 0
    } else if (id === 'z') {
      if (this.clock > p.chainEnd) p.chainIndex = 0
      strike = chain[p.chainIndex++ % chain.length]
      p.chainEnd = this.clock + .97
      if (strike === 'z2' && follow) p.queue = { id: follow, expiry: this.clock + .44, dir }
    } else {
      strike = id
      p.chainIndex = 0
    }
    const spec = moves[strike]
    p.cooldowns[id] = slot.cd
    p.mp -= slot.cost
    p.speed = 0
    p.face = face
    p.immune = strike === 'ultimate' ? 1.33 : strike === 'riposte' ? .56 :
      strike === 'dash' || strike === 'rise' || strike === 'lift' ? .35 : 0
    const distance = f.dead ? Infinity : Math.abs(gap)
    const space = f.boss ? 2.03 : f.beetle ? 1.84 : 1.59
    const travel = strike === 'dash' ? Math.min(6.5, distance + space) :
      Math.min(spec.step, Math.max(0, distance - space))
    const target = this.bounded(p.x + face * clamp(f.dead ? 3 : distance, 1.35, spec.reach))
    p.action = { id: strike, origin: p.x, travel, target, index: 0 }
    p.pose(spec.clip, false, true)
    this.emit('wind', strike, p, strike === 'starfall' || strike === 'bloom' ? target : p.x)
  }

  private swing(p: Swordsman) {
    const a = p.action!
    if (a.id === 'plunge' && !p.grounded && p.phase >= .15) {
      p.vy = -15
      p.phase = Math.min(p.phase, .235)
    }
    const id = a.id, spec = moves[id], t = p.phase
    const side = p.face
    const at = t - spec.hits[0]
    const progress = id === 'dash' ? (at + .11) / .21 : id === 'riposte' ? (at + .57) / .6 : (at + .091) / .133
    p.x = this.bounded(a.origin + a.travel * side * smooth(progress))
    if (t + 1e-6 >= spec.hits[a.index] && (id !== 'plunge' || p.grounded)) {
      const aimed = id === 'bloom' || id === 'starfall'
      this.emit('slash', id, p, aimed ? a.target : p.x, p.y, a.index++)
      if (id === 'heavy') p.wave = { x: p.x + side * 1.1, y: p.y + .92, dir: side, life: .72 }
      const launcher = id === 'rise' || id === 'lift'
      if (launcher) {
        p.vy = 7.24
        p.jumps = 1
        p.grounded = false
      }
      const vertical = id === 'ultimate' || aimed ? 4.5 : launcher || id === 'plunge' || id.startsWith('air') ? 2.12 : 1.34
      const single = id === 'lift' || id === 'riposte' ? this.targetOf(p) : null
      for (const f of this.enemies) {
        if (f.dead || single && f !== single) continue
        const x = (f.x - p.x) * side, dy = f.y - p.y
        const pad = f.boss ? .92 : .57
        const within = aimed ? Math.abs(f.x - a.target) < 1.57 + pad :
          id === 'solstice' || id === 'plunge' || id === 'sweep' ? Math.abs(x) < spec.reach + pad :
          id === 'dash' ? (f.x - a.origin) * side >= -.25 && (f.x - a.origin) * side <= a.travel + pad :
          x >= -.45 && x <= spec.reach + pad
        if (within && Math.abs(dy) < vertical) this.hit(p, f, id, Math.sign(f.x - p.x) || side)
      }
    }
    if (p.phase >= spec.end) {
      p.action = null
      if (p.grounded) p.pose('Idle', true)
      else p.pose('Fall', true)
    }
  }

  private hit(p: Swordsman, f: Guardian, id: Attack | 'wave', dir: number) {
    if (f.dead || f.spawn > .5 || p.dead) return
    const spec = id === 'wave' ? { damage: 840, impulse: 1.93, stop: .041 } : moves[id]
    const finisher = p.talent === 'surya' && (id === 'z4' || id === 'sweep' || id === 'ultimate')
    p.crit += p.stats.crit
    const critical = p.crit >= 1 - 1e-8
    if (critical) p.crit -= 1
    const power = p.stats.power * (finisher ? 1.18 : 1) * (critical ? 1.5 : 1)
    const dealt = Math.min(f.hp, Math.round(spec.damage * power))
    const wasFurious = this.furious
    f.hp -= dealt
    f.hit = .146
    const launch = id === 'rise' || id === 'lift' || id === 'ultimate'
    if (!f.armored || launch || id === 'riposte' || f.y > 0 && !f.attack) {
      f.spawn = f.attack = 0
      f.pressure++
      f.stun = id === 'heavy' || id === 'z4' || id === 'riposte' || id === 'plunge' || id === 'sweep' ? .64 : .38
      f.think = f.counter ? 0 : .36
      f.vx = dir * spec.impulse
      if (launch) {
        f.vy = id === 'ultimate' ? 6.91 : 8.32
        f.stun = 1.03
      }
      if (id.startsWith('air')) {
        f.vy = id === 'air3' ? -10.2 : 2.96
        f.slammed = id === 'air3'
        f.stun = .61
      }
      if (id === 'z4' || id === 'bloom' || id === 'plunge' || id === 'sweep') f.vy = id === 'bloom' ? 4.8 : 2.8
      f.pose(launch || id === 'air3' ? 'Launch' : 'Hit', false, true)
    }
    p.streak++
    this.best = Math.max(this.best, p.streak)
    p.comboDamage += dealt
    p.comboEnd = this.clock + 2.2
    this.freeze = Math.max(this.freeze, spec.stop / Math.sqrt(this.players.length))
    p.mp = Math.min(120, p.mp + (id.startsWith('z') || id.startsWith('air') || id === 'riposte' ? 6 : 1))
    if (id === 'riposte' && p.talent === 'astral') p.hp = Math.min(p.max, p.hp + Math.ceil(p.max * .05))
    this.emit('hit', id, f, f.x - dir * (f.boss ? .73 : .5), f.y + (f.boss ? 1.27 : .93), dealt, dir, p.seat)
    if (!wasFurious && this.furious) this.emit('rage', 'beast', f)
    if (!f.hp) this.knockout(f)
  }

  private hurt(p: Swordsman, f: Guardian, amount: number) {
    if (p.dead || this.over) return
    if (p.immune) {
      if (p.evade) {
        const gain = Math.min(120 - p.mp, 12)
        p.mp += gain
        p.riposte = 1.18
        this.dodges++
        this.freeze = Math.max(this.freeze, .035)
        this.emit('evade', 'hero', p, p.x, p.y, Math.round(gain))
      }
      return
    }
    const heavy = amount >= 425
    const damage = Math.min(p.talent === 'astral' ? Math.round(amount * .88) : amount, p.hp)
    this.damageTaken += damage
    p.hp -= damage
    p.speed = p.riposte = 0
    p.hit = .19
    p.stun = heavy ? .51 : .29
    p.action = null
    p.evade = 0
    p.immune = .74
    if (heavy) { p.vy = 2.75; p.grounded = false }
    p.vx = f.face * (heavy ? 6.48 : 2.8)
    p.pose(heavy ? 'Knockback' : 'Hit', false, true)
    this.freeze = .065
    p.streak = p.comboDamage = p.chainIndex = 0
    this.emit('hit', 'beast', p, p.x, p.y + 1.04, damage, f.face)
    if (!p.hp) this.knockout(p)
  }

  private knockout(down: Guardian | Swordsman) {
    down.stun = down.vy = 0
    down.dead = true
    down.pose('Death', false, true)
    if (down instanceof Guardian) {
      down.attack = 0
      this.defeated++
      this.emit('death', 'beast', down)
      if (this.enemies.some(f => !f.dead)) return
    } else {
      down.release()
      down.wave = down.action = null
      this.emit('death', 'hero', down)
      if (!this.over) return
      for (const f of this.enemies) f.attack = 0
    }
    this.flares.length = 0
    for (const p of this.players) p.wave = null
    if (this.over) {
      this.finish = 2.15
      for (const p of this.players) p.release()
    } else if (this.trial && down instanceof Guardian && !down.beetle) {
      this.emit('round', 'reinforcement', down)
    } else {
      this.room = 1
      this.emit('round', 'crossing', down)
    }
  }

  private platform(p: Swordsman, dt: number) {
    let on = groundAt(p.x)
    if (this.adventure && this.room === 1) {
      for (let i = islands.length; i < highRoad.length; i++) {
        const ridge = highRoad[i]
        if (p.y >= ridge.top - .01 && p.x >= ridge.left - .12 && p.x <= ridge.right + .12) on = i
      }
    }
    p.floor = on < 0 ? -8 : highRoad[on].top
    if (p.grounded && p.y > p.floor + .001) {
      p.grounded = false
      p.coyote = .096
    }
    if (!p.grounded) {
      p.coyote = Math.max(0, p.coyote - dt)
      if (!p.coyote && !p.jumps) p.jumps = 1
      const prev = p.y
      if (!(p.clip === 'Dash' && p.evade > .16)) p.vy -= gravity * dt
      p.y += p.vy * dt
      if (prev >= p.floor - .01 && p.y <= p.floor && p.vy <= 0) {
        p.y = p.floor
        p.landing = clamp(-p.vy / 9, .25, 1)
        p.vy = p.jumps = p.air = 0
        p.grounded = true
        if (!p.stun && !p.action && !p.evade && !p.dead) p.pose('Land', false, true)
        if (p.action?.id !== 'plunge') this.emit('step', 'land', p, p.x, p.y, p.landing)
      }
      if (p.y < -1.05) {
        this.rescues++
        const ledge = highRoad[p.safe]
        p.x = p.safe === 0 ? ledge.right - 1.6 : (ledge.left + ledge.right) * .5
        p.y = p.floor = ledge.top
        p.vy = 8.9
        p.jumps = 1
        p.air = p.evade = p.mobility = p.speed = 0
        p.action = null
        p.pose('Jump', false, true)
        this.emit('rescue', 'jump', p)
      }
    }
    if (!p.grounded) return
    if (on >= 0) p.safe = on
    if (on === chestIsland && !this.chest && !p.dead) {
      this.chest = true
      this.emit('round', 'chest', p)
    }
    if (this.room === 1 && p.x >= 28.9 && !p.dead) {
      this.room = 2
      for (const ally of this.players) {
        if (ally !== p) {
          ally.x = 29.15 + ally.seat * .45
          ally.y = ally.floor = ally.speed = ally.vx = ally.vy = 0
          ally.action = null
          ally.jumps = ally.air = ally.evade = 0
          ally.grounded = true
          ally.dead = false
          ally.pose('Idle', true)
        }
        ally.mp = Math.min(120, ally.mp + 48)
        ally.hp = Math.min(ally.max, ally.hp + 640)
      }
      this.enemies = [this.spawn('beast', 35.5)]
      this.emit('round', 'boss', this.enemy)
    }
  }

  private locomotion(p: Swordsman, dt: number) {
    const f = this.targetOf(p)
    const target = p.move * (p.walk ? 1.64 : 4.4)
    const rate = !target ? 62 : target * p.speed < 0 ? 85 : p.grounded ? 48 : 41
    const previous = p.speed
    p.speed += clamp(target - p.speed, -rate * dt, rate * dt)
    const start = p.x
    const gap = f.x - start
    let distance = (previous + p.speed) * .5 * dt
    if (p.grounded && !f.dead && f.y <= 1.12 && gap * distance > 0) {
      const free = Math.max(0, Math.abs(gap) - f.clearance)
      if (Math.abs(distance) > free) {
        distance = Math.sign(distance) * free
        p.speed = 0
      }
    }
    p.x = this.bounded(start + distance)
    if (p.x === start && distance) p.speed = 0
    if (p.move) {
      if (p.face !== p.move && p.grounded) p.pose('Turn', false, true)
      p.face = p.move
    }
    if (!p.grounded) {
      if (p.vy < 0) p.pose('Fall', true)
      return
    }
    if (p.move && start !== p.x) {
      if (p.clip === 'Turn' && p.phase < .115 || p.clip === 'Land' && p.phase < .106) return
      const clip = p.walk ? 'Walk' : 'Run'
      if (p.clip !== clip) {
        const cold = p.clip === 'Idle' || p.clip === 'Stop'
        p.startRun = !p.walk && cold ? .192 : 0
        if (cold) p.stride = 0
        p.pose(clip, true)
      }
      if (p.phase < p.startRun) return
      const last = p.stride
      p.stride = (last + Math.abs(p.x - start) / (p.walk ? 1.41 : 2.58)) % 1
      if (Math.floor(last * 2) !== Math.floor(p.stride * 2)) {
        this.emit('step', p.walk ? 'walk' : 'run', p, p.x + p.face * .26)
      }
    } else {
      if (!f.dead && !p.move && Math.abs(f.x - p.x) > .05 && !p.speed) p.face = Math.sign(f.x - p.x)
      if (p.clip === 'Run') p.pose('Stop')
      else if (!(p.clip === 'Stop' && p.phase < .29 || p.clip === 'Land' && p.phase < .25)) p.pose('Idle', true)
    }
  }

  private player(p: Swordsman, dt: number) {
    if (p.dead || p.stun) {
      p.x = this.bounded(p.x + p.vx * dt)
      p.vx *= Math.exp(-5 * dt)
    } else if (p.action) this.swing(p)
    else if (p.evade) {
      const dash = p.clip === 'Dash'
      const duration = dash ? .30 : .40
      const t = 1 - p.evade / duration
      p.evade = Math.max(0, p.evade - dt)
      const distance = (smooth(1 - p.evade / duration) - smooth(t)) * (dash ? 2.94 : 2.55)
      p.x = this.bounded(p.x + p.evadeDir * distance)
    } else if (this.over && p.grounded) {
      p.pose('Victory')
    } else this.locomotion(p, dt)
    this.platform(p, dt)
  }

  private eruption(f: Guardian) {
    const count = this.furious ? 5 : 3
    const end = this.eruptionEnd
    const spacing = Math.min(2.12, Math.abs(end - f.x) / (count - 1))
    for (let i = 0; i < count; i++) {
      const x = end - f.face * (count - 1 - i) * spacing
      const delay = .79 + i * .25
      this.flares.push({ x, delay })
      this.emit('mark', 'beast', f, x, 0, delay)
    }
  }

  private guardian(f: Guardian, dt: number) {
    let p = this.players[0]
    for (const candidate of this.players) {
      if (!candidate.dead && (p.dead || Math.abs(candidate.x - f.x) < Math.abs(p.x - f.x))) p = candidate
    }
    const d = p.x - f.x, dist = Math.abs(d)
    if ((f.y > 0 || f.vy) && !(f.style === 'pounce' && f.attack > .5)) {
      f.vy -= gravity * dt
      f.y = Math.max(0, f.y + f.vy * dt)
      if (f.y === 0) {
        f.vy = 0
        this.emit('step', f.slammed ? 'slam' : 'land', f)
        f.slammed = false
      }
    }
    f.x = this.bounded(f.x + f.vx * dt)
    f.vx *= Math.exp(-6.7 * dt)
    if (f.dead || p.dead) return
    if (f.spawn) { f.spawn = Math.max(0, f.spawn - dt); return }
    if (f.stun || f.y > 0 && !f.attack) return
    if (f.attack) {
      const last = f.attack
      f.attack = Math.max(0, last - dt)
      if ((f.style === 'pounce' || f.style === 'rush') && last > .5) {
        const t = smooth((f.phase / f.windup - .43) / .57)
        f.x = f.origin + (f.target - f.origin) * t
        if (f.style === 'pounce') f.y = 1.26 * Math.sin(Math.PI * t)
      }
      if (last > .5 && f.attack <= .5) {
        f.y = f.vy = 0
        if (f.style === 'pounce') this.emit('step', 'slam', f)
        this.emit('attack', 'beast', f)
        const amount = f.boss ? f.heavy ? 496 : 310 : f.beetle ? f.heavy ? 410 : 265 : f.heavy ? 327 : 204
        for (const target of this.players) {
          const gap = (target.x - f.x) * f.face
          if (gap >= -.35 && gap <= f.reach && target.y < 1.15) this.hurt(target, f, amount)
        }
        if (!this.over && f.style === 'eruption') this.eruption(f)
      }
      if (!f.attack) {
        f.pressure = 0
        f.think = this.furious ? .56 : f.boss ? .86 : f.beetle ? .94 : 1.2
      }
      return
    }
    f.face = Math.sign(d) || f.face
    f.think = Math.max(0, f.think - dt)
    const pounce = f.boss && dist > 3.2 && dist < 8.5
    const rush = f.beetle && dist > 2.9 && dist < 9
    if (!f.think && (dist < (f.boss || f.beetle ? 2.75 : 2.22) || pounce || rush)) {
      f.turns++
      f.style = pounce ? 'pounce' : rush ? 'rush' : (f.boss || f.beetle) && f.turns % 2 === 0 ? 'eruption' : 'claw'
      f.heavy = f.counter || f.style !== 'claw' || f.turns % 3 === 0
      f.origin = f.x
      f.target = pounce || rush ? this.bounded(p.x - f.face * 1.93) : f.x
      f.reach = f.boss ? f.heavy ? 4 : 3.27 : f.heavy ? 3.15 : 2.68
      f.windup = pounce ? .98 : rush ? .92 : f.heavy ? .82 : .59
      f.attack = f.windup + .5
      f.pose('Strike', false, true)
      this.emit('warn', 'beast', f)
    } else if (f.think < 1 && dist > (f.boss ? 2.57 : f.beetle ? 2.37 : 2.06)) {
      const speed = f.boss ? 2.52 : f.beetle ? 1.81 : 2.08
      f.pace = speed * .88
      f.x = this.bounded(f.x + f.face * dt * speed)
      f.pose('Walk', true)
    } else f.pose('Idle', true)
  }

  private contacts(p: Swordsman, dt: number) {
    if (p.dead) return
    const w = p.wave
    if (w) {
      w.x += dt * w.dir * 11
      w.life -= dt
      const foe = this.enemies.find(f => !f.dead && Math.abs(w.x - f.x) < .98 && Math.abs(f.y + .85 - w.y) < 1.68 && f.spawn <= .5)
      if (foe) {
        this.hit(p, foe, 'wave', w.dir)
        p.wave = null
      } else if (w.life <= 0) p.wave = null
    }
    const f = this.targetOf(p)
    if (this.over || f.dead || p.evade || p.action?.id === 'dash' || p.y > 1.12 || f.y > 1.12) return
    const gap = f.x - p.x
    const overlap = f.clearance - Math.abs(gap)
    if (overlap <= 0) return
    const delta = (Math.sign(gap) || p.face) * Math.min(overlap, dt * 12)
    const next = this.bounded(p.x - delta)
    f.x = this.bounded(f.x + next - p.x + delta)
    if (p.action) p.action.origin += next - p.x
    p.x = next
  }

  private collisions(dt: number) {
    if (this.over) return
    for (let i = 0; i < this.enemies.length; i++) {
      const a = this.enemies[i]
      if (a.dead || a.y > .8) continue
      for (let j = i + 1; j < this.enemies.length; j++) {
        const b = this.enemies[j]
        if (b.dead || b.y > .8) continue
        const distance = b.x - a.x
        if (Math.abs(distance) >= 1.12) continue
        const shift = Math.min(dt * 4, (1.12 - Math.abs(distance)) * .5) * (Math.sign(distance) || 1)
        a.x = this.bounded(a.x - shift)
        b.x = this.bounded(b.x + shift)
      }
    }
    for (const p of this.players) this.contacts(p, dt)
    const f = this.enemies[0]
    for (const flare of this.flares) {
      flare.delay -= dt
      if (flare.delay <= 0) {
        this.emit('flare', 'beast', f, flare.x)
        for (const p of this.players) {
          if (Math.abs(p.x - flare.x) < .94 && p.y < 2.08) this.hurt(p, f, 310)
        }
      }
    }
    if (this.flares.length && this.flares[0].delay <= 0) this.flares.shift()
    if (this.trial && this.room === 0 && !this.over && this.enemies.every(foe => foe.dead && foe.phase >= 1.45)) {
      const beetle = this.spawn('cinderhorn', this.beetleSpawn)
      beetle.face = Math.sign(this.players.find(p => !p.dead)!.x - beetle.x)
      this.enemies = [beetle]
      this.emit('round', 'cinderhorn', beetle)
    }
  }

  private tickPlayer(p: Swordsman, step: number) {
    for (const { id } of skills) p.cooldowns[id] = Math.max(0, p.cooldowns[id] - step)
    p.mp = Math.min(120, p.mp + step * 6.4 * p.stats.regen)
    p.mobility = Math.max(0, p.mobility - step)
    p.riposte = Math.max(0, p.riposte - step)
    p.immune = Math.max(0, p.immune - step)
    p.tick(step)
    if (p.action?.id === 'riposte') p.phase += step * 1.5
    if (p.comboEnd < this.clock) p.streak = p.comboDamage = 0
    this.act(p)
    this.player(p, step)
  }

  update(dt: number) {
    let advanced = 0
    while (dt > 1e-7 && !this.winner) {
      const step = Math.min(dt, 1 / 120)
      dt -= step
      if (!this.over) this.elapsed += step
      if (this.freeze > 0) {
        this.freeze = Math.max(0, this.freeze - step)
        continue
      }
      advanced += step
      this.clock += step
      for (const f of this.enemies) f.tick(step)
      for (const p of this.players) this.tickPlayer(p, step)
      for (const f of this.enemies) this.guardian(f, step)
      this.collisions(step)
      if (this.finish) {
        this.finish -= step
        if (this.finish <= 0) {
          this.winner = this.enemies[0].boss && this.enemies[0].dead ? 'hero' : 'beast'
          this.emit(this.winner === 'hero' ? 'win' : 'loss', 'hero', this.players[0])
        }
      }
    }
    return advanced
  }
}
