import type { Session } from './session.ts'
import { commands, type Command } from './moves.ts'

type Key = Command | 'left' | 'right' | 'walk'
const keys: Record<string, Key> = {
  ...commands,
  KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', KeyC: 'walk'
}

export function controls(current: () => Session, active: () => boolean, shortcut: (code: string) => boolean) {
  const held = new Map<string | number, Key>()
  const buttons = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-input]'))
  const stick = document.getElementById('stick')!
  let pointer: number | null = null
  let axis = 0

  function refresh() {
    const down = new Set(held.values())
    for (const button of buttons) button.classList.toggle('pressed', down.has(button.dataset.input as Key))
    current().input({
      move: axis ? Math.sign(axis) : Number(down.has('right')) - Number(down.has('left')),
      walk: axis ? Math.abs(axis) < .55 : down.has('walk'),
      z: down.has('z')
    })
  }

  function press(source: string | number, key: Key) {
    if (!active() || current().game.over || held.has(source)) return
    held.set(source, key)
    refresh()
    if (key !== 'left' && key !== 'right' && key !== 'walk') current().input({ command: key })
  }

  function release(source: string | number) {
    if (held.delete(source)) refresh()
  }

  function center() {
    pointer = null
    axis = 0
    stick.style.removeProperty('--axis')
    refresh()
  }
  function reset() {
    held.clear()
    center()
    current().input({ release: true })
  }
  function drag(event: PointerEvent) {
    if (event.pointerId !== pointer) return
    const box = stick.getBoundingClientRect()
    const value = Math.max(-1, Math.min(1, (event.clientX - box.left) * 2 / box.width - 1))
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
