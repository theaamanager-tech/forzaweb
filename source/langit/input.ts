import type { Input, Session } from './session.ts'
import { commands, type Command } from './moves.ts'

type Key = Command | 'left' | 'right' | 'walk'
const keys: Record<string, Key> = {
  ...commands,
  KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', KeyC: 'walk'
}

export function controls(current: () => Session, active: () => boolean, shortcut: (code: string) => boolean,
                         send: (event: Input) => void) {
  const held = new Map<string | number, Key>()
  const buttons = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-input]'))
  const stick = document.getElementById('stick')!
  let pointer: number | null = null
  let axis = 0, aimUntil = 0, upward = false
  let previous = ''

  function refresh() {
    const down = new Set(held.values())
    for (const button of buttons) button.classList.toggle('pressed', down.has(button.dataset.input as Key))
    const move = axis ? Math.sign(axis) : Number(down.has('right')) - Number(down.has('left'))
    const walk = axis ? Math.abs(axis) < .55 : down.has('walk')
    const z = down.has('z')
    const signature = `${move},${walk},${z}`
    if (signature !== previous) send({ move, walk, z })
    previous = signature
  }

  function press(source: string | number, key: Key) {
    if (!active() || current().game.over || current().game.hero.dead || held.has(source)) return
    held.set(source, key)
    refresh()
    if (key === 'jump' && source !== 'Space' && current().game.branch) {
      aimUntil = performance.now() + 420
      return
    }
    if (key === 'left' || key === 'right' || key === 'walk') return
    const aim = upward || held.has('ArrowUp') || held.has('KeyW') || performance.now() < aimUntil
    send({ command: key === 'heavy' && aim ? 'lift' : key })
    if (key === 'heavy') aimUntil = 0
  }

  function release(source: string | number) {
    if (held.delete(source)) refresh()
  }

  function center() {
    pointer = null
    axis = 0
    upward = false
    stick.style.removeProperty('--axis')
    refresh()
  }
  function reset() {
    held.clear()
    center()
    previous = ''
    aimUntil = 0
    send({ release: true })
  }
  function drag(event: PointerEvent) {
    if (event.pointerId !== pointer) return
    const box = stick.getBoundingClientRect()
    const value = Math.max(-1, Math.min(1, (event.clientX - box.left) * 2 / box.width - 1))
    upward = event.clientY < box.top + box.height * .20
    axis = Math.abs(value) > .12 ? value : 0
    stick.style.setProperty('--axis', String(axis))
    refresh()
  }
  stick.addEventListener('pointerdown', event => {
    if (!active() || pointer !== null || event.button !== 0) return
    event.preventDefault()
    pointer = event.pointerId
    stick.setPointerCapture(pointer)
    drag(event)
  })
  stick.addEventListener('pointermove', drag)
  for (const button of buttons) {
    const key = button.dataset.input as Key
    button.addEventListener('pointerdown', event => {
      if (!active() || event.button !== 0) return
      event.preventDefault()
      button.setPointerCapture(event.pointerId)
      press(event.pointerId, key)
    })
    button.addEventListener('click', event => {
      if (event.detail || !active()) return
      press(key, key)
      release(key)
    })
  }
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) {
    window.addEventListener(name, event => {
      if (event.pointerId === pointer) center()
      release(event.pointerId)
    })
  }
  document.getElementById('hud')!.addEventListener('contextmenu', event => event.preventDefault())
  window.addEventListener('keydown', event => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return
    if (event.target instanceof HTMLInputElement && event.target.type === 'text') return
    const code = event.code.replace(/^Numpad([1-5])$/, 'Digit$1')
    if (!event.repeat && shortcut(code)) {
      event.preventDefault()
      return
    }
    if (!active() || !Object.hasOwn(keys, code)) return
    if (code === 'Space' && event.target instanceof HTMLButtonElement && event.target.matches(':focus-visible')) return
    event.preventDefault()
    if (!event.repeat) press(code, keys[code])
  })
  window.addEventListener('keyup', event => release(event.code.replace(/^Numpad([1-5])$/, 'Digit$1')))
  return { reset }
}
