import type { Cue, Dungeon } from './dungeon.ts'
import { artwork } from '../src/resources.js'
import { airborne, skills } from './moves.ts'
import { chapters, clamp } from './route.ts'
import type { Options, View } from './view.ts'

export const el = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const fmt = new Intl.NumberFormat('id-ID')
const price = (skill: typeof skills[number]) => skill.cost ?
  `${skill.cost} MP · ${skill.cd.toLocaleString('id-ID')} dtk` : 'Tanpa mana'
const time = (t: number) => [Math.floor(t / 60), Math.floor(t % 60)].map(n => String(n).padStart(2, '0')).join(':')
const opening = 'Dekati lawan · Tahan Z untuk kombo'
const recordKey = (trial: boolean) => `silvershard.langit.best.${trial ? 'trial' : 'story'}`

function record(trial: boolean) {
  try {
    const data = JSON.parse(localStorage.getItem(recordKey(trial)) || 'null')
    if (['S','A','B','C'].includes(data?.rank) && Number.isFinite(data?.elapsed) && data.elapsed > 0) {
      return data as { rank: string, elapsed: number }
    }
  } catch {}
}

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
  const counter = el('counter')
  const mobile = document.querySelectorAll<HTMLElement>('#touchpad button')
  const floats: { node: HTMLElement, x: number, y: number, age: number, dir: number }[] = []
  let messageTime = 0, castTime = 0, room = -1, count = 0, serial = 0, kind = ''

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
    if (event === 'evade') message(`Hindaran sempurna${amount ? ` · +${amount} MP` : ''}`, 1.18)
    if (event === 'rage') message('Amukan Surya · Waspadai lima letusan!', 2.65)
    if (event === 'rescue') message('Angin mengangkatmu · Lompat lagi!', 1.9)
    if (event === 'round') {
      if (skill === 'reinforcement') message('Penjaga kedua mendekat!', 1.45)
      else if (skill === 'cinderhorn') message('Kumbang Bara · Lompati serudukannya', 2.2)
      else if (skill === 'crossing') message(touch ? 'Terus ke kanan · Ketuk ↑ lagi di udara' : 'Terus ke kanan · Tekan Spasi lagi di udara', 4)
      else message('Takhta Surya · HP dan MP dipulihkan sebagian', 2.6)
    }
    if (event === 'wind') {
      const name = skill === 'riposte' ? 'Balas Fajar' : skill === 'plunge' ? 'Tukik Ombak' : skills.find(s => s.id === skill)?.name
      if (name && skill !== 'ultimate') {
        cast.textContent = name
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
      const left = x + dir * (skill === 'beast' ? .41 : serial++ % 2 ? .21 : .97)
      for (const f of floats) {
        if (f.age < .32 && Math.abs(f.x - left) < 1.47) f.y = Math.max(f.y, y + 1.55 - f.age)
      }
      floats.push({ node, x: left, y: y + .94, age: 0, dir })
    }
  }

  function reset(trial: boolean, replay: boolean) {
    floats.length = 0
    damage.replaceChildren()
    serial = count = castTime = messageTime = 0
    room = -1
    combo.hidden = notice.hidden = warning.hidden = cast.hidden = eclipse.hidden = counter.hidden = true
    pain.style.opacity = '0'
    document.body.classList.toggle('replay', replay)
    el('endReplay').hidden = !replay
    for (const button of el('modes').querySelectorAll('button')) {
      button.setAttribute('aria-pressed', String((button.dataset.action === 'trial') === trial))
    }
    el('description').innerHTML = trial ? 'Hadapi tiga penjaga tanpa jeda.<br>Waspadai amukan terakhir Sunwarden.' :
      'Lompati pulau di atas awan.<br>Taklukkan Sunwarden di Takhta Surya.'
    el('rankTip').textContent = `Peringkat S · Menang dalam ${trial ? 80 : 55} dtk, capai 12 hit, jangan jatuh, dan terima maksimal 850 kerusakan.`
    const best = record(trial)
    el('record').hidden = !best
    if (best) el('record').textContent = `Rekor ${best.rank} · ${time(best.elapsed)}`
  }

  function chapter(game: Dungeon) {
    room = game.room
    const f = game.enemy
    kind = f.kind
    const place = chapters[room]
    const goal = room === 1 ? place.goal : `Kalahkan ${f.name}`
    el('chapter').textContent = el('place').textContent = place.name
    el('goal').textContent = goal
    view.canvas.setAttribute('aria-label', `${place.name} · ${goal}`)
    document.querySelectorAll('.path i').forEach((mark, i) => {
      mark.className = i < room ? 'past' : i === room ? 'current' : ''
    })
    el('foe').hidden = room === 1
    el('crossing').hidden = room !== 1
    el('enemyName').textContent = f.name
    el('kind').textContent = f.boss ? 'Boss' : f.beetle ? 'Elite' : ''
    el<HTMLImageElement>('enemyFace').src = artwork((f.boss ? 'sunwarden' : f.kind) + '.webp')
    if (room === 0 && !f.beetle) message(opening, 3.5)
  }
  function position(node: HTMLElement, x: number, y: number, scale = 1) {
    const point = view.screen(x, y)
    const w = view.canvas.clientWidth, h = view.canvas.clientHeight
    const left = clamp(point.x, w*.09, w*.91)
    const top = clamp(point.y, h*(node === warning || cast.hidden ? .17 : .24), h*.82)
    node.style.transform = `translate3d(${left}px, ${top}px, 0) translate(-50%, -50%) scale(${scale})`
  }
  function update(game: Dungeon, dt: number) {
    const p = game.hero, f = game.enemy
    if (room !== game.room || kind !== f.kind) chapter(game)
    hp(p.hp, p.max)
    mp(p.mp, 120)
    enemy(f.hp, f.max)
    text(clock, time(game.elapsed))
    guard.hidden = f.dead || f.spawn <= .5 && !game.furious && (!f.armored || f.y > 0 || !!f.stun)
    text(guard, f.spawn > .5 ? 'Kebal sesaat' : f.armored && !f.stun && !f.y ? 'Tahan interupsi' : 'Amukan Surya')
    counter.hidden = !p.riposte || !p.grounded || f.dead || Math.abs(f.x - p.x) >= 6.4
    if (!counter.hidden) counter.style.setProperty('--time', String(p.riposte / 1.18))
    for (const slot of slots) {
      const { button, skill, timer } = slot
      const cooldown = game.cooldowns[skill.id]
      const locked = !p.grounded && !airborne(skill.id)
      button.classList.toggle('dim', locked || p.mp < skill.cost)
      button.classList.toggle('ready', skill.id === 'ultimate' && !locked && p.mp >= skill.cost && !cooldown)
      button.classList.toggle('counter', skill.id === 'z' && !counter.hidden)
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
    if (!combo.hidden) combo.style.setProperty('--time', String(game.comboLife))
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
      text(warning.querySelector('span')!, f.style === 'pounce' ? 'Terkam' : f.style === 'rush' ? 'Seruduk' :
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
  function result(game: Dungeon, replay: boolean) {
    const win = game.winner === 'hero'
    el('resultMode').textContent = game.trial ? 'Ujian Senja' : 'Taman Langit'
    el('resultPage').classList.toggle('lost', !win)
    el('outcome').textContent = win ? 'Kemenangan' : 'Arka Tumbang'
    el('recap').textContent = win ? 'Sunwarden telah takluk. Taman Langit kembali tenang.' :
      game.room === 2 ? 'Lompati cakar Sunwarden dan jauhi lingkaran api.' :
        game.enemy.beetle ? 'Lompati serudukan Kumbang Bara, lalu serang dari belakang.' : 'Hindari cakar Serigala Embun saat tanah memerah.'
    el('defeated').textContent = `${game.defeated} / ${game.trial ? 3 : 2}`
    el('elapsed').textContent = time(game.elapsed)
    el('best').textContent = `${game.best} hit`
    el('details').textContent = `${game.dodges} hindaran sempurna · ${game.rescues} jatuh · ${fmt.format(game.damageTaken)} kerusakan diterima`
    el('rank').hidden = !win
    if (win) {
      const best = record(game.trial)
      const order = 'SABC'
      const improved = !best || order.indexOf(game.rank) < order.indexOf(best.rank) || game.rank === best.rank && game.elapsed < best.elapsed
      el('rank').textContent = `Peringkat ${game.rank}`
      if (improved && !replay) {
        try {
          localStorage.setItem(recordKey(game.trial), JSON.stringify({ rank: game.rank, elapsed: game.elapsed }))
          el('rank').textContent += ' · Rekor baru'
        } catch {}
      }
    }
  }
  return { reset, update, emit, result }
}
