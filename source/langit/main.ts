import type { Cue } from './dungeon.ts'
import { Session } from './session.ts'
import { createHud, el } from './hud.ts'
import { controls } from './input.ts'
import { createSound } from './sound.ts'
import { createView, type Options } from './view.ts'

const query = new URLSearchParams(location.search)
const touch = matchMedia('(pointer: coarse)').matches || query.has('touch')
const storageKey = 'silvershard.langit.options'
const sheet = el<HTMLDialogElement>('sheet')
const settings: Options = {
  quality: touch ? 'low' : 'high', resolution: 0, sound: 74, music: 55,
  motion: !matchMedia('(prefers-reduced-motion: reduce)').matches, muted: false, stats: false
}
try {
  const saved = JSON.parse(localStorage.getItem(storageKey) || '{}')
  if (['low','high','ultra'].includes(saved.quality)) settings.quality = saved.quality
  if ([0,540,720,1080,1440,2160].includes(saved.resolution)) settings.resolution = saved.resolution
  for (const key of ['sound','music'] as const) {
    if (Number.isFinite(saved[key]) && saved[key] >= 0 && saved[key] <= 100) settings[key] = saved[key]
  }
  for (const key of ['muted','motion','stats'] as const) {
    if (typeof saved[key] === 'boolean') settings[key] = saved[key]
  }
} catch {}
document.body.classList.toggle('touch', touch)
const classic = document.querySelector<HTMLAnchorElement>('#classic')
if (classic && query.has('webgl')) classic.search = '?webgl'
el('retry').querySelector('button')!.onclick = () => location.reload()

function loading(percent: number) {
  el('loaded').style.width = percent + '%'
  el('status').textContent = percent < 35 ? 'Menumbuhkan Taman Langit…' :
    percent < 85 ? 'Menyiapkan Arka dan para penjaga…' : 'Menerangi Takhta Surya…'
}
function failure(error: unknown) {
  console.error(error)
  sheet.close()
  document.body.dataset.mode = 'loading'
  el('status').textContent = 'Arena 3D tidak bisa dimuat. Gunakan Chrome atau Edge dengan WebGPU atau WebGL 2. ' +
    (error instanceof Error ? error.message : String(error))
  el('retry').hidden = false
}

type Page = 'pause' | 'help' | 'options' | 'result'
async function main() {
  loading(4)
  const view = await createView(el('arena'), settings, loading)
  const audio = createSound(settings)
  const hud = createHud(view, settings, touch)
  const test = query.has('uji')
  const pages: Page[] = []
  let run = new Session(emit)
  let game = run.game
  let completed: Session | undefined
  let mode: 'title' | 'play' | 'result' = 'title'
  let previous = 0, dirty = true
  const active = () => mode === 'play' && !sheet.open && !game.winner
  const input = controls(() => run, () => active() && !run.replay, shortcut)

  function emit(cue: Cue) {
    if (cue.event === 'death' && game.over) input.reset()
    view.emit(cue)
    hud.emit(cue)
    audio.emit(cue)
    if (test) window.dispatchEvent(new CustomEvent('langit:cue', { detail: { ...cue } }))
  }
  if (test) {
    Object.defineProperty(window, 'langit', { get() {
      const p = game.hero, f = game.enemy
      return {
        room: game.room, elapsed: game.elapsed, clock: game.clock, winner: game.winner,
        trial: game.trial, replay: run.replay, tick: run.tick, defeated: game.defeated, rank: game.rank,
        dodges: game.dodges, rescues: game.rescues, riposte: p.riposte, best: game.best,
        x: p.x, y: p.y, grounded: p.grounded, clip: p.clip, hp: p.hp, mp: p.mp, phase: p.phase,
        ready: !p.action && !p.stun && !p.evade && p.grounded && !game.over,
        enemy: { x: f.x, y: f.y, hp: f.hp, clip: f.clip, attack: f.attack, style: f.style, boss: f.boss, kind: f.kind }
      }
    } })
  }

  function dimensions() {
    const label = `${view.api} · ${view.dimensions()}`
    el('renderer').textContent = label
    el('stats').textContent = `${label}${sheet.open ? ' · Jeda' : ''}`
  }
  function resize() {
    view.resize()
    dirty = true
    dimensions()
  }
  const audioButton = document.querySelector<HTMLButtonElement>('[data-action="audio"]')!
  const fullscreen = document.querySelector<HTMLButtonElement>('[data-action="fullscreen"]')!
  const fields = {
    quality: el<HTMLSelectElement>('quality'), resolution: el<HTMLSelectElement>('resolution'),
    sound: el<HTMLInputElement>('sound'), music: el<HTMLInputElement>('music'),
    muted: el<HTMLInputElement>('muted'), motion: el<HTMLInputElement>('motion'), stats: el<HTMLInputElement>('showStats')
  }
  function preferences() {
    document.body.classList.toggle('still', !settings.motion)
    el('stats').hidden = !settings.stats
    audioButton.querySelector('use')!.setAttribute('href', settings.muted ? '#silent' : '#speaker')
    audioButton.setAttribute('aria-pressed', String(!settings.muted))
    fullscreen.hidden = !document.fullscreenEnabled
    fullscreen.querySelector('use')!.setAttribute('href', document.fullscreenElement ? '#small' : '#full')
    fullscreen.setAttribute('aria-label', document.fullscreenElement ? 'Keluar layar penuh' : 'Layar penuh')
    for (const key of ['quality','resolution','sound','music'] as const) fields[key].value = String(settings[key])
    for (const key of ['motion','muted','stats'] as const) fields[key].checked = settings[key]
    for (const key of ['sound','music'] as const) {
      document.querySelector(`output[for="${key}"]`)!.textContent = `${settings[key]}%`
    }
    dimensions()
  }
  function save() {
    audio.levels()
    preferences()
    try { localStorage.setItem(storageKey, JSON.stringify(settings)) } catch {}
  }
  fields.quality.onchange = () => {
    settings.quality = fields.quality.value as Options['quality']
    view.quality()
    dirty = true
    save()
  }
  fields.resolution.onchange = () => {
    settings.resolution = Number(fields.resolution.value) as Options['resolution']
    resize()
    save()
  }
  for (const key of ['sound','music'] as const) {
    fields[key].oninput = () => {
      settings[key] = Number(fields[key].value)
      save()
    }
  }
  for (const key of ['motion','muted','stats'] as const) {
    fields[key].onchange = () => {
      settings[key] = fields[key].checked
      save()
    }
  }

  function close() {
    pages.length = 0
    sheet.close()
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
    previous = performance.now()
    dimensions()
  }
  function show(page: Page) {
    if (page === pages.at(-1)) return
    input.reset()
    if (mode === 'play') audio.pause()
    pages.push(page)
    sheet.dataset.page = page
    const content = el(page+'Page')
    for (const section of sheet.querySelectorAll('section')) section.hidden = section !== content
    el('back').hidden = page === 'result'
    sheet.setAttribute('aria-label', content.querySelector('h2')!.textContent!)
    if (!sheet.open) sheet.showModal()
    const target = content.querySelector<HTMLElement>('select, button')!
    target.focus({ preventScroll: true })
    sheet.scrollTop = 0
    dimensions()
  }
  function back() {
    if (!pages.length) return
    const last = pages.pop()
    if (last === 'result') return enter('title')
    const parent = pages.pop()
    if (parent) return show(parent)
    close()
    if (mode === 'play') audio.resume()
  }
  function enter(next: 'title' | 'play', trial = game.trial, replay = false) {
    const switching = mode === 'title' && next === 'title' && trial !== game.trial
    close()
    input.reset()
    mode = next
    document.body.dataset.mode = mode
    run = new Session(emit, trial, replay ? completed?.tape : undefined)
    if (!replay) completed = undefined
    game = run.game
    if (mode === 'title') game.hero.pose(trial ? 'Guard' : 'Peace', true)
    view.reset(game, switching)
    resize()
    hud.reset(game.trial, run.replay)
    if (mode === 'title') {
      view.canvas.setAttribute('aria-label', 'Arka di Taman Langit')
      audio.pause()
    } else {
      audio.start()
      hud.update(game, 0)
    }
    previous = performance.now()
  }
  function result(replay = run.replay) {
    if (!replay) completed = run
    mode = 'result'
    document.body.dataset.mode = mode
    hud.result(game, replay)
    show('result')
  }
  function action(id: string) {
    switch (id) {
      case 'story': case 'trial': if ((id === 'trial') !== game.trial) enter('title', id === 'trial'); break
      case 'start': enter('play'); break
      case 'replay': if (completed) enter('play', completed.game.trial, true); break
      case 'endReplay':
        if (run.replay && completed) {
          run = completed
          game = run.game
          view.reset(game)
          dirty = true
          audio.pause()
          result(true)
        }
        break
      case 'menu': enter('title'); break
      case 'pause': if (active()) show('pause'); break
      case 'help': case 'options': show(id); break
      case 'back': back(); break
      case 'audio': settings.muted = !settings.muted; save(); break
      case 'stats': settings.stats = !settings.stats; save(); break
      case 'fullscreen': {
        if (!document.fullscreenEnabled) break
        const task = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()
        void task.catch(() => {})
        break
      }
    }
  }
  function shortcut(code: string) {
    if (document.body.dataset.mode === 'loading') return false
    if (code === 'KeyM') action('audio')
    else if (code === 'KeyF') action('fullscreen')
    else if (code === 'F3') action('stats')
    else if (sheet.open) {
      if (code === 'Escape' || code === 'KeyP' && pages.at(-1) === 'pause' || code === 'KeyH' && pages.at(-1) === 'help') back()
      else return false
    } else if (code === 'KeyH') action('help')
    else if ((code === 'Escape' || code === 'KeyP') && active()) action('pause')
    else if (mode === 'title' && (code === 'Enter' || code === 'Space') && !document.activeElement?.matches('button,a')) action('start')
    else return false
    return true
  }

  await view.prepare(game)
  for (const button of document.querySelectorAll<HTMLButtonElement>('button[data-action]')) {
    if (button.dataset.action !== 'reload') button.onclick = () => action(button.dataset.action!)
  }
  sheet.oncancel = event => { event.preventDefault(); back() }
  window.addEventListener('resize', resize)
  document.addEventListener('fullscreenchange', preferences)
  function loseFocus() {
    input.reset()
    if (active()) show('pause')
  }
  window.addEventListener('blur', loseFocus)
  document.addEventListener('visibilitychange', () => {
    previous = performance.now()
    if (document.hidden) { loseFocus(); audio.pause() }
  })

  function render() {
    if (document.hidden || sheet.open && !dirty) return
    const now = performance.now()
    const dt = sheet.open ? 0 : Math.min(.1, Math.max(0, (now - previous) / 1000))
    previous = now
    dirty = false
    try {
      const title = mode === 'title'
      const advanced = title ? dt : run.update(dt)
      if (title) game.hero.phase += advanced
      else audio.tick()
      view.draw(game, dt, advanced, title)
      if (!title) hud.update(game, advanced)
      if (game.winner && mode !== 'result') result()
    } catch (error) {
      view.engine.stopRenderLoop(render)
      audio.pause()
      failure(error)
    }
  }
  preferences()
  enter('title')
  view.engine.runRenderLoop(render)
}

main().catch(failure)
