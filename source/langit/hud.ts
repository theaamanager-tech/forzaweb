import type { Cue, Dungeon } from './dungeon.ts'
import { artwork } from '../src/resources.js'
import { skills } from './moves.ts'
import { chapters, clamp } from './route.ts'
import type { Options, View } from './view.ts'

export const el = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const fmt = new Intl.NumberFormat('id-ID')
const price = (skill: typeof skills[number]) => skill.cost ?
  `${skill.cost} MP · ${skill.cd.toLocaleString('id-ID')} dtk` : 'Tanpa mana'
const time = (t: number) => [Math.floor(t / 60), Math.floor(t % 60)].map(n => String(n).padStart(2, '0')).join(':')
const opening = 'Dekati lawan · Tahan Z untuk kombo'

function text(node: Element, value: string) {
  if (node.textContent !== value) node.textContent = value
}

function meter(id: string) {
  const node = el(id), label = node.querySelector('span')!
  let previous = -1, limit = -1
  return (amount: number, max: number) => {
    const value = Math.floor(amount)
    if (value === previous && limit === max) return
    previous = value
    limit = max
    node.setAttribute('aria-valuenow', String(value))
    node.setAttribute('aria-valuemax', String(max))
    node.style.setProperty('--value', String(value / max))
    text(label, `${fmt.format(value)} / ${fmt.format(max)} ${id === 'mana' ? 'MP' : 'HP'}`)
  }
}

export function createHud(view: View, settings: Options, touch: boolean) {
  const hp = meter('life'), mp = meter('mana'), enemy = meter('enemyLife')
  const combo = el('combo'), damage = el('damage'), warning = el('warning')
  const notice = el('notice'), cast = el('cast'), eclipse = el('eclipse')
  const clock = el('clock'), guard = el('guard'), pain = el('pain')
  const mobile = document.querySelectorAll<HTMLElement>('#touchpad button')
  const floats: { node: HTMLElement, x: number, y: number, age: number, dir: number }[] = []
  let messageTime = 0, castTime = 0, room = -1, count = 0, serial = 0

  el('walkTip').innerHTML = touch ?
    '<strong>Bergerak</strong> · Geser tuas sedikit untuk berjalan, lebih jauh untuk lari. Ketuk panah atas dua kali untuk lompat ganda. Tombol di atas tuas untuk hindar dan dash.' :
    '<strong>Bergerak</strong> · A/D atau ←/→ untuk lari, tahan C untuk jalan. Spasi dua kali untuk lompat ganda. E untuk dash, Shift untuk hindar.'

  const slots = skills.map(skill => {
    const { id, key, name, icon, tip } = skill
    const button = document.createElement('button')
    button.className = 'skill'
    button.dataset.input = id
    button.setAttribute('aria-label', `${name} (${key})`)
    const image = `<img draggable="false" src="${artwork(icon)}" alt="">`
    const details = `<b>${name}</b><small>${price(skill)}</small>${tip}`
    button.innerHTML = `<span class="art">${image}<i hidden></i></span><kbd>${key}</kbd><span class="tip">${details}</span>`
    el('skills').append(button)
    el('reference').insertAdjacentHTML('beforeend', `<article>${image}<kbd>${key}</kbd><div>${details}</div></article>`)
    return { skill, button, timer: button.querySelector('i')!, tick: 0 }
  })

  function message(line: string, duration = 1.45) {
    notice.textContent = line
    messageTime = duration
    notice.hidden = false
  }
  function emit(cue: Cue) {
    const { event, skill, amount, x, y, dir } = cue
    if (event === 'wait') message('Jurus belum siap')
    if (event === 'dry') message('Mana kurang · Pulihkan dengan Z')
    if (event === 'ground') message('Gunakan setelah mendarat')
    if (event === 'evade') message(`Hindaran sempurna${amount ? ` · +${amount} MP` : ''}`)
    if (event === 'rescue') message('Angin mengangkatmu · Lompat lagi!', 1.9)
    if (event === 'round') {
      if (skill === 'crossing') message(touch ? 'Terus ke kanan · Ketuk ↑ lagi di udara' : 'Terus ke kanan · Tekan Spasi lagi di udara', 4)
      else message('Takhta Surya · HP dan MP dipulihkan sebagian', 2.6)
    }
    if (event === 'wind') {
      const move = skills.find(s => s.id === skill)
      if (move && skill !== 'ultimate') {
        cast.textContent = move.name
        cast.hidden = false
        castTime = .95
      }
    }
    if (event === 'hit') {
      if (notice.textContent === opening) messageTime = 0
      const node = document.createElement('span')
      node.className = skill === 'beast' ? 'hurt' : amount >= 1000 ? 'strong' : ''
      node.textContent = (skill === 'beast' ? '−' : '') + fmt.format(amount)
      damage.append(node)
      const left = x + (serial++ % 2 ? .48 : -.48)
      for (const f of floats) {
        if (f.age < .28 && Math.abs(f.x - left) < 1.34) f.y = Math.max(f.y, y + 1.23 - f.age)
      }
      floats.push({ node, x: left, y: y + .69, age: 0, dir })
    }
  }

  function reset() {
    floats.length = 0
    damage.replaceChildren()
    serial = count = castTime = messageTime = 0
    room = -1
    combo.hidden = notice.hidden = warning.hidden = cast.hidden = eclipse.hidden = true
    pain.style.opacity = '0'
  }

  function chapter(index: number) {
    room = index
    const boss = room === 2
    const place = chapters[index]
    el('chapter').textContent = el('place').textContent = place.name
    el('goal').textContent = place.goal
    view.canvas.setAttribute('aria-label', `${place.name} · ${place.goal}`)
    document.querySelectorAll('.path i').forEach((mark, i) => {
      mark.className = i < room ? 'past' : i === room ? 'current' : ''
    })
    el('foe').hidden = room === 1
    el('crossing').hidden = room !== 1
    el('enemyName').textContent = boss ? 'Sunwarden' : 'Serigala Embun'
    el('kind').textContent = boss ? 'Boss' : ''
    el<HTMLImageElement>('enemyFace').src = artwork(boss ? 'sunwarden.webp' : 'mistfang.webp')
    if (room === 0) message(opening, 3.5)
  }
  function position(node: HTMLElement, x: number, y: number, scale = 1) {
    const point = view.screen(x, y)
    const w = view.canvas.clientWidth, h = view.canvas.clientHeight
    const left = clamp(point.x, w*.09, w*.91)
    const top = clamp(point.y, h*.17, h*.82)
    node.style.transform = `translate3d(${left}px, ${top}px, 0) translate(-50%, -50%) scale(${scale})`
  }
  function update(game: Dungeon, dt: number) {
    const p = game.hero, f = game.enemy
    if (room !== game.room) chapter(game.room)
    hp(p.hp, p.max)
    mp(p.mp, 120)
    enemy(f.hp, f.max)
    text(clock, time(game.elapsed))
    guard.hidden = !f.armored || f.dead || f.y > 0 || !!f.stun
    for (const slot of slots) {
      const { button, skill, timer } = slot
      const cooldown = game.cooldowns[skill.id]
      const airborne = !p.grounded && skill.id !== 'z' && skill.id !== 'dash'
      button.classList.toggle('dim', airborne || p.mp < skill.cost)
      button.classList.toggle('ready', skill.id === 'ultimate' && !airborne && p.mp >= skill.cost && !cooldown)
      timer.hidden = !cooldown
      if (cooldown) {
        text(timer, cooldown < 1 ? (Math.ceil(cooldown*10)/10).toFixed(1) : String(Math.ceil(cooldown)))
        const tick = Math.ceil(100 * cooldown / skill.cd)
        if (tick !== slot.tick) {
          timer.style.setProperty('--cool', `${tick}%`)
          slot.tick = tick
        }
      }
    }
    for (const button of mobile) button.classList.toggle('dim', p.mobility > 0)
    combo.hidden = game.streak < 2
    if (count !== game.streak) {
      count = game.streak
      text(combo.querySelector('strong')!, String(count))
      text(combo.querySelector('small')!, `${fmt.format(game.comboDamage)} kerusakan`)
      if (!combo.hidden && settings.motion) combo.animate([{ scale: 1.14 }, { scale: 1 }], { duration: 156 })
    }
    if (messageTime > 0) messageTime -= dt
    if (castTime > 0) castTime -= dt
    notice.hidden = messageTime <= 0 || game.over
    cast.hidden = castTime <= 0 || game.over || p.action?.id === 'ultimate'
    warning.hidden = f.attack <= .5 || game.over || p.action?.id === 'ultimate'
    if (!warning.hidden) {
      text(warning.querySelector('span')!, f.style === 'pounce' ? 'Terkam' :
        f.style === 'eruption' ? 'Letusan' : f.heavy ? 'Cakar kuat' : 'Cakar')
      warning.style.setProperty('--wind', String(Math.min(1, f.phase/f.windup)))
      position(warning, f.x, f.y + (f.boss ? 2.82 : 2.27))
    }
    pain.style.opacity = String(p.hit / .19)
    for (let i = floats.length-1; i >= 0; i--) {
      const n = floats[i], u = n.age/.81
      if (u >= 1) {
        n.node.remove()
        floats.splice(i, 1)
        continue
      }
      const scale = settings.motion ? .88+.34*Math.sin(Math.min(1, u*3.7)*Math.PI) : 1
      position(n.node, n.x+n.dir*.23*u, n.y+1.58*u-.61*u*u, scale)
      n.node.style.opacity = String(clamp((1-u)*4, 0, 1))
      n.age += dt
    }
    const t = p.action?.id === 'ultimate' ? p.phase : 1
    eclipse.hidden = t >= .8
    if (!eclipse.hidden) {
      const alpha = clamp(Math.min(t/.09, (.8-t)/.17), 0, 1)
      eclipse.style.opacity = String(alpha)
      eclipse.style.translate = settings.motion ? `${(alpha-1)*17}% 0` : '0'
    }
  }
  function result(game: Dungeon) {
    const win = game.winner === 'hero'
    el('resultPage').classList.toggle('lost', !win)
    el('outcome').textContent = win ? 'Kemenangan' : 'Arka Tumbang'
    el('recap').textContent = win ? 'Sunwarden telah takluk. Taman Langit kembali tenang.' :
      game.room === 2 ? 'Lompati cakar Sunwarden dan jauhi lingkaran api.' : 'Hindari cakar Serigala Embun saat tanah memerah.'
    el('defeated').textContent = `${win ? 2 : game.room === 2 ? 1 : 0} / 2`
    el('elapsed').textContent = time(game.elapsed)
    el('best').textContent = `${game.best} hit`
  }
  return { reset, update, emit, result }
}
