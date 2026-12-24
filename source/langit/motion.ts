import type { Dungeon } from './dungeon.ts'
import { clamp, lane, smooth } from './route.ts'
import type { Model } from './trails.ts'

const B = BABYLON
const follow = (a: number, b: number, rate: number, dt: number) => a + (b - a) * (1 - Math.exp(-rate * dt))

class Spring {
  value = 0
  velocity = 0

  advance(target: number, frequency: number, dt: number) {
    while (dt > 1e-7) {
      const step = Math.min(dt, 1 / 120)
      this.velocity += ((target - this.value) * frequency - this.velocity * 1.36) * frequency * step
      this.value += this.velocity * step
      dt -= step
    }
    return this.value
  }
}

function poseOf(p: Dungeon['hero']) {
  if (p.action?.id === 'plunge') {
    if (p.grounded) return ['Bloom', .383 + Math.max(0, p.phase - .23) * 1.32, false] as const
    if (p.air === 3) return ['AirSlash3', .21 + p.phase * .59, false] as const
  }
  switch (p.clip) {
    case 'Walk': return ['Walk', p.stride * .90, true] as const
    case 'Run':
      if (p.phase < p.startRun) return ['Accelerate', .3 * p.phase / p.startRun, false] as const
      return ['Run', p.stride * .60, true] as const
    case 'Turn': return ['Turn', p.phase * 1.64, false] as const
    case 'Stop': return ['Stop', .026 + p.phase, false] as const
    case 'Land': return ['Land', p.phase * (1.5 - .5 * p.landing), false] as const
    case 'Dash': return [p.grounded ? 'Dash' : 'AirDash', p.phase, false] as const
    case 'Dodge': return [p.grounded ? 'Backdash' : 'Dodge', p.phase, false] as const
    case 'Fall':
      if (p.phase < .19 && p.vy > -3.5) return ['Apex', p.phase * 1.58, false] as const
      return ['Fall', Math.max(0, p.phase - .19), true] as const
    default: return [p.clip, p.phase, p.loop] as const
  }
}

export function animateArka(model: Model) {
  const { root, nodes } = model
  const joints = Object.entries(nodes).flatMap(([name, node]) => {
    const q = node.rotationQuaternion
    if (!q || /^(ElbowPole|KneePole|FootIK|HandIK|Eye|BladeTip|WeaponSocket|Arka|\d)/.test(name)) return []
    const lag = /^(Scarf|Skirt|Tail|Stream|Fringe|Nape|Hair|Pendant)/.test(name) ? 1.52 :
      /^(Head|Neck|Hand|Forearm)/.test(name) ? .81 : 1
    return [{ q, lag, previous: q.clone(), last: q.clone(), from: q.clone(), lead: q.clone() }]
  })
  const hips = nodes.Hips.position
  const hipStart = hips.clone()
  const eyes = [nodes['Eye.R'].scaling, nodes['Eye.L'].scaling]
  let eyeStart = 1
  const offset = B.Quaternion.Identity(), carried = B.Quaternion.Identity()
  const speed = new Spring(), air = new Spring(), pivot = new Spring()
  let serial = -1, label = '', blend = 0, fade = 0, lastDt = 0, lastX = 0
  let angle = 0, from = 0, face = 0, turn = 0, aim = 0

  function tilt(name: string, yaw: number, pitch: number, roll: number) {
    const q = nodes[name].rotationQuaternion!
    B.Quaternion.RotationYawPitchRollToRef(yaw, pitch, roll, offset)
    q.multiplyInPlace(offset)
  }

  function draw(game: Dungeon, dt: number, title: boolean, portrait: boolean) {
    const p = game.hero, f = game.enemy
    const [clip, seconds, loop] = poseOf(p)
    const reset = serial < 0
    if (!dt && !title && serial === p.serial && label === clip) return
    const moving = clip === 'Run' || clip === 'Walk'
    const passing = p.action?.id === 'dash' || clip === 'Dash' || clip === 'AirDash'
    const depth = passing ? Math.sin(Math.PI * clamp(p.phase / (p.action ? .36 : .30), 0, 1)) * .76 :
      clip === 'Finisher' ? .92 * smooth((p.phase - .55) / .5) * smooth((1.72 - p.phase) / .49) : 0
    const yaw = title ? game.trial ? portrait ? -.84 : .54 : -.59 : p.face * (clip === 'Run' ? 1.36 :
      clip === 'Walk' ? 1.27 : clip === 'Victory' ? .57 : 1.13)
    if (reset) {
      lastX = p.x
      angle = yaw
      face = p.face
      turn = 1
    }
    if (p.face !== face) {
      from = angle
      face = p.face
      turn = 0
    }
    const oldAngle = angle
    if (turn < 1) {
      turn = Math.min(1, turn + dt / (p.action ? .092 : p.grounded ? .142 : .115))
      angle = from + (yaw - from) * smooth(turn)
    } else angle = follow(angle, yaw, title ? 6 : 16, dt)
    root.rotation.y = angle
    root.position.set(p.x, p.y + .008, lane(p.x) + depth)

    if (serial !== p.serial || label !== clip) {
      fade = reset ? 0 : title ? .32 : p.hit > 0 ? .044 : p.action ? .068 : clip === 'Land' ? .059 :
        clip === 'Run' && label === 'Accelerate' ? .031 : clip === 'Turn' || clip === 'Stop' ? .067 :
        moving ? .115 : .108
      blend = 0
      for (const bone of joints) {
        bone.from.copyFrom(bone.last)
        const carry = lastDt > 0 ? Math.min(1.45, .024 / lastDt) : 0
        B.Quaternion.SlerpToRef(bone.previous, bone.last, 1 + carry, bone.lead)
      }
      hipStart.copyFrom(hips)
      eyeStart = eyes[0].y
      label = clip
      serial = p.serial
    }
    model.sample(clip, seconds, 0, 0, loop)
    blend += dt
    if (blend < fade) B.Vector3.LerpToRef(hipStart, hips, smooth(blend / fade), hips)
    for (const eye of eyes) {
      if (clip === 'Guard') eye.y *= 1 - .93 * smooth(1 - Math.abs(p.phase % 3.73 - 1.4) / .093)
      if (blend < fade) eye.y = eyeStart + (eye.y - eyeStart) * smooth(blend / fade)
    }
    for (const bone of joints) {
      if (blend < fade * bone.lag) {
        const t = blend / (fade * bone.lag)
        B.Quaternion.SlerpToRef(bone.from, bone.lead, 1 - (1 - t) ** 3, carried)
        B.Quaternion.SlerpToRef(carried, bone.q, smooth(t), bone.q)
      }
      if (dt || reset) {
        bone.previous.copyFrom(reset ? bone.q : bone.last)
        bone.last.copyFrom(bone.q)
      }
    }
    const vx = dt && Math.abs(p.x - lastX) < 1.7 ? clamp((p.x - lastX) / dt, -13, 13) : 0
    const stream = speed.advance(vx, 18, dt) * p.face
    const lift = air.advance(p.grounded ? 0 : clamp(p.vy, -9, 8), 16, dt)
    const bank = pivot.advance(dt ? clamp((angle - oldAngle) / dt, -16, 16) : 0, 20, dt)
    const t = title ? p.phase : game.clock
    const breath = Math.sin(t * 3.16) + .4 * Math.sin(t * 4.43 + .56)
    const rest = title || clip === 'Idle'
    const settle = clip === 'Land' ? p.landing * Math.sin(Math.PI * smooth(p.phase / .19)) : 0
    const gaze = !title && !p.dead && !f.dead && !p.action && (f.x-p.x)*p.face > 0 ?
      clamp((f.y - p.y + (f.boss ? .45 : -.5)) / (1 + Math.abs(f.x - p.x)), -.4, .4) : 0
    aim = follow(aim, gaze, 10, dt)
    tilt('Spine', 0, bank * .004, rest ? .012 * breath : moving ? (vx * p.face - stream) * .016 : .046 * settle)
    tilt('Head', -.007 * bank + (title ? -.21 * angle : 0), rest ? .015 * breath : 0, -.41 * aim)
    for (let i = 1; i <= 3; i++) {
      const wind = Math.sin(t * 5.63 - i * 1.1) + .51 * Math.sin(t * 8.4 - i * .67)
      tilt('Scarf.' + i, .017 * wind, .007 * bank + .025 * wind, .012 * lift - .009 * stream + .043 * wind + .033 * i * settle)
    }
    for (const side of ['.L', '.R']) {
      tilt('Stream' + side, 0, .008 * bank, -.016 * stream + .009 * lift)
      tilt('Tail' + side, 0, .004 * bank, -.008 * stream + .007 * lift)
      tilt('Hair' + side, 0, .003 * bank, .006 * lift + .013 * breath)
    }
    tilt('Nape', 0, 0, .006 * (lift - stream))
    tilt('Fringe', 0, 0, .003 * (lift - stream) + .012 * breath)
    lastX = p.x
    if (dt) lastDt = dt
  }

  function reset() {
    serial = -1
    lastDt = aim = 0
    for (const spring of [speed, air, pivot]) spring.value = spring.velocity = 0
  }
  return { draw, reset }
}
