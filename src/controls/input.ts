import { createMenuReader, readGamepads } from './gamepad'
import type { createScreens } from '../ui/screens'
import { bindMovement, direction } from './movement'
import { bindZoom } from './zoom'

function getPads() {
  try {
    return navigator.getGamepads?.() ?? []
  } catch (error) {
    // A política de permissões de um iframe pode bloquear a Gamepad API.
    if (error instanceof DOMException && error.name === 'SecurityError') return []
    throw error
  }
}

export function createInputManager(
  canvas: HTMLCanvasElement,
  project: (zoom: number) => void,
  screens: ReturnType<typeof createScreens>,
) {
  const playing = () => screens.flow.playing
  const keyboard = bindMovement(playing)
  const zoom = bindZoom(canvas, project, playing)
  const menuKey = createMenuReader()
  let pending = false
  let gamepad = false
  window.addEventListener('keydown', (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return
    gamepad = false
    if (playing() && event.code === 'KeyE' && !event.repeat && !event.defaultPrevented)
      pending = true
  })
  window.addEventListener('blur', () => {
    pending = false
  })
  const indicator = document.querySelector<HTMLElement>('#gamepad')!
  function update(seconds: number) {
    // A lista atual também detecta controles conectados antes de abrir a página.
    const pads = getPads()
    const pad = readGamepads(pads)
    const hidden = !pad.connected
    if (indicator.hidden !== hidden) indicator.hidden = hidden
    const key = menuKey(pads, playing(), screens.flow.screen === 'inventory')
    const focused = document.hasFocus()
    const cross = playing() && key === 'confirm'
    if (!pad.connected) gamepad = false
    else if (key || pad.zoom || pad.right || pad.forward) gamepad = true
    if (pending || keyboard().size) gamepad = false
    const interact = pending || cross
    pending = false
    if (key && focused && !cross) screens.command(key)
    if (!focused || !playing()) {
      keyboard().clear()
      return { x: 0, z: 0, interact: false, gamepad }
    }
    if (pad.zoom) zoom.change(pad.zoom * 60 * seconds)
    return { ...direction(keyboard(), pad), interact, gamepad }
  }
  return {
    update,
    resize: () => zoom.change(0),
    reset: zoom.reset,
    clearAction: () => {
      pending = false
      keyboard().clear()
    },
  }
}
