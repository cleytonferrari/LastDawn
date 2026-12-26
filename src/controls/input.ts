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
  const indicator = document.querySelector<HTMLElement>('#gamepad')!
  function update(seconds: number) {
    // A lista atual também detecta controles conectados antes de abrir a página.
    const pads = getPads()
    const pad = readGamepads(pads)
    const hidden = !pad.connected
    if (indicator.hidden !== hidden) indicator.hidden = hidden
    const key = menuKey(pads)
    const focused = document.hasFocus()
    if (key && focused) screens.command(key)
    if (!focused || !playing()) {
      keyboard().clear()
      return { x: 0, z: 0 }
    }
    if (pad.zoom) zoom.change(pad.zoom * 60 * seconds)
    return direction(keyboard(), pad)
  }
  return { update, resize: () => zoom.change(0), reset: zoom.reset }
}
